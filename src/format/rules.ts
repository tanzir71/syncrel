// rules.md: which plan checks are on. `[x]` turns a rule on. See ARCHITECTURE.md §4.6.

import { CHECKBOX_LINE, isChecked, setChecked } from "./checkbox";
import { issue, lineAt, toSource } from "./source";
import type { FormatIssue, Rule, RulesFile, SourceText } from "./types";
import { PART_SEPARATOR } from "./vocab";

export const RULES_TITLE = "# Plan rules";

/** The rules that apply when rules.md is missing, in the file's order. */
export const DEFAULT_RULES: ReadonlyArray<Omit<Rule, "line">> = [
  { id: "every-feature-has-goal", on: true, label: "Every feature traces back to a goal" },
  { id: "no-self-block", on: true, label: "Nothing blocks itself" },
  { id: "active-tasks-have-done-when", on: true, label: "Active tasks say when they are done" },
  { id: "specs-exist", on: true, label: "Specs named in plan.md exist" },
  { id: "map-and-table-agree", on: true, label: "The map and the cards table agree" },
  { id: "blockers-come-first", on: true, label: "Blocked tasks come after their blockers" },
  { id: "features-have-scores", on: true, label: "Every feature has a score" },
  { id: "musts-fit-capacity", on: false, label: "Musts fit in about 60% of the time you have" },
];

export const parseRules = (text: string, file = "rules.md"): RulesFile => parseRulesSource(toSource(text), file);

export const parseRulesSource = (source: SourceText, file = "rules.md"): RulesFile => {
  const issues: FormatIssue[] = [];
  const rules: Rule[] = [];
  const seen = new Set<string>();
  for (let line = 1; line <= source.lines.length; line += 1) {
    const box = CHECKBOX_LINE.exec(lineAt(source, line));
    if (!box) continue;
    const [id, ...label] = box[3].split(PART_SEPARATOR);
    const ruleId = id.trim();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(ruleId)) {
      issues.push(issue(file, line, `"${ruleId}" is not a rule id. Ids look like every-feature-has-goal.`, "warning"));
      continue;
    }
    if (seen.has(ruleId)) {
      issues.push(issue(file, line, `${ruleId} is listed twice. The first one is used.`, "warning"));
      continue;
    }
    seen.add(ruleId);
    rules.push({ id: ruleId, on: isChecked(box[2]), label: label.join(PART_SEPARATOR).trim(), line });
  }
  return { source, rules, issues };
};

/**
 * The rules in effect: those in the file, then any default rule the file does not list,
 * with its default setting. With no file, the defaults.
 */
export const effectiveRules = (file: Pick<RulesFile, "rules"> | null): Rule[] => {
  const listed = file?.rules ?? [];
  const ids = new Set(listed.map((rule) => rule.id));
  return [...listed, ...DEFAULT_RULES.filter((rule) => !ids.has(rule.id)).map((rule) => ({ ...rule, line: 0 }))];
};

/** Turns a rule on or off. Only its line changes. */
export const setRuleOn = (source: SourceText, rule: Pick<Rule, "line">, on: boolean): SourceText => setChecked(source, rule.line, on);

/** The text of a rules file with the defaults. */
export const writeDefaultRules = (): string =>
  `${[RULES_TITLE, ...DEFAULT_RULES.map((rule) => `- [${rule.on ? "x" : " "}] ${rule.id}${PART_SEPARATOR}${rule.label}`)].join("\n")}\n`;
