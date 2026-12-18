// Plan checks (screen 16, Figma 64:4857), in the Progress lens's right column. The rules that
// rules.md turns on, run on the plan as it is: problems first and open, each with Ask the agent
// and Open card; the passed rules after, the first six shown; then where else the same checks
// run. A lazy chunk: it loads the first time Checks opens.

import { type CheckResult, countChecks, runChecks } from "../../checks/checks";
import { listWords } from "../../model/framework-copy";
import { clockLabel } from "../../model/history";
import type { PlanGraph } from "../../model/types";
import { button } from "../ui/controls";
import { attrs, cx, esc } from "../ui/html";
import { icon } from "../ui/icons";

export interface ChecksPanelInfo {
  /** When the checks last ran: when the plan last changed. */
  ranAt: number;
  /** The plan before that change, to say which file changed; null when the plan just opened. */
  before: PlanGraph | null;
  /** All the passed rules, or the first six. */
  showAll: boolean;
  /** Whether review.md can be written. */
  editable: boolean;
}

/** Passed rules shown before "Show more". */
const SHOWN = 6;

/** Which of the plan's files differ between two reads of it: "log.md", "plan.md and log.md". */
export const changedFiles = (before: PlanGraph, after: PlanGraph): string[] => {
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  const files: string[] = [];
  if (!same([before.meta, before.cards, before.links, before.phases, before.decisions, before.questions], [after.meta, after.cards, after.links, after.phases, after.decisions, after.questions])) {
    files.push("plan.md");
  }
  if (!same(before.log, after.log)) files.push("log.md");
  if (!same(before.review, after.review)) files.push("review.md");
  if (!same(before.rules, after.rules)) files.push("rules.md");
  if (!same(before.specs, after.specs)) files.push("a spec");
  return files;
};

/** "Last run 19:42, when log.md changed". */
export const lastRunWords = (info: Pick<ChecksPanelInfo, "ranAt" | "before">, graph: PlanGraph): string => {
  const files = info.before ? changedFiles(info.before, graph) : [];
  const why = info.before === null ? "when the plan opened" : files.length ? `when ${listWords(files)} changed` : "when the plan was read again";
  return `Last run ${clockLabel(info.ranAt)}, ${why}`;
};

const PREFIX = "Check: ";

/** The note Ask the agent adds to review.md, after its date and subject. */
export const askText = (result: CheckResult): string =>
  // " · " separates a note's parts in review.md, so a message can't use it.
  `${PREFIX}${result.label}. ${result.findings.map((finding) => finding.message).join(" ")}`.replace(/\s+·\s+/g, ", ");

/** What the note is about: the card, when the check names one, else the plan. */
export const askSubject = (result: CheckResult, graph: PlanGraph): string => {
  const ids = [...new Set(result.findings.map((finding) => finding.cardId).filter((id): id is string => Boolean(id)))];
  const card = ids.length === 1 ? graph.cards.find((entry) => entry.id === ids[0]) : undefined;
  return card ? `${card.id} ${card.label}` : "Plan";
};

/** Whether review.md already asks the agent about this check, in a note not yet done. */
export const alreadyAsked = (result: CheckResult, graph: PlanGraph): boolean =>
  graph.review.some((note) => !note.done && note.text.startsWith(`${PREFIX}${result.label}.`));

const STATUS_WORDS: Record<CheckResult["status"], string> = { passed: "Passed", warning: "Warning", failing: "Failing" };

const openButton = (cardId: string, label: string, kind: "secondary" | "link"): string =>
  kind === "link"
    ? `<button${attrs({ type: "button", class: "checks-open-link", "data-check-open": cardId, "aria-label": `Open card ${label}` })}>Open card</button>`
    : button({ label: "Open card", kind: "secondary", attrs: { "data-check-open": cardId } });

const problemHtml = (result: CheckResult, graph: PlanGraph, editable: boolean): string => {
  const cards = [...new Set(result.findings.map((finding) => finding.cardId).filter((id): id is string => Boolean(id)))];
  const name = (id: string) => graph.cards.find((card) => card.id === id)?.label ?? id;
  const asked = alreadyAsked(result, graph);
  const findings = result.findings
    .map(
      (finding) =>
        `<li class="checks-finding">${esc(finding.message)}${cards.length > 1 && finding.cardId ? ` ${openButton(finding.cardId, name(finding.cardId), "link")}` : ""}</li>`,
    )
    .join("");
  const ask = asked
    ? `<p class="checks-asked" data-check-asked="${esc(result.id)}" tabindex="-1">${icon("check", { size: 14 })}<span>Asked. The note is in review.md for the next session.</span></p>`
    : button({ label: "Ask the agent", kind: "primary", disabled: !editable, attrs: { "data-check-ask": result.id } });
  return `<li class="${cx("checks-problem", `is-${result.status}`)}">
      <h4 class="checks-rule">${icon(result.status === "failing" ? "blocked" : "alert", { size: 14 })}<span class="sr-only">${STATUS_WORDS[result.status]}:</span> ${esc(result.label)}</h4>
      <ul class="checks-findings">${findings}</ul>
      <div class="checks-actions">${ask}${cards.length === 1 ? openButton(cards[0], name(cards[0]), "secondary") : ""}</div>
      ${asked ? "" : `<p class="checks-note">${editable ? "Asking adds a line to review.md for the next session." : "This plan is read-only here, so nothing can be added to review.md."}</p>`}
    </li>`;
};

const countHtml = (count: number, words: string, tone: CheckResult["status"]): string =>
  `<span class="${cx("checks-count", `is-${tone}`, count === 0 && "is-zero")}"><span class="checks-dot" aria-hidden="true"></span><strong>${count}</strong> ${words}</span>`;

const PLACES: [string, string][] = [
  ["Here", "every time a plan file changes"],
  ["<code>npx syncrel check</code>", "before the agent ends a session"],
  ["GitHub Action", "on every pull request"],
];

/** The panel's inside. */
export const checksPanelHtml = (graph: PlanGraph, info: ChecksPanelInfo): string => {
  const results = runChecks(graph);
  const counts = countChecks(results);
  const problems = results.filter((result) => result.status !== "passed");
  const passed = results.filter((result) => result.status === "passed");
  const shown = info.showAll ? passed : passed.slice(0, SHOWN);
  const hidden = passed.length - SHOWN;
  return `<div class="checks-head">
      <h3 class="checks-title" id="progress-checks-label">Checks</h3>
      <code class="checks-command">npx syncrel check</code>
    </div>
    <p class="checks-run">${esc(lastRunWords(info, graph))}</p>
    <p class="checks-counts">${[
      countHtml(counts.passed, "passed", "passed"),
      countHtml(counts.warnings, counts.warnings === 1 ? "warning" : "warnings", "warning"),
      countHtml(counts.failing, "failing", "failing"),
    ].join(" ")}</p>
    ${problems.length ? `<ul class="checks-problems" aria-label="To fix">${problems.map((result) => problemHtml(result, graph, info.editable)).join("")}</ul>` : ""}
    ${
      results.length === 0
        ? `<p class="checks-empty">rules.md turns no checks on. Tick a rule there to have it checked.</p>`
        : passed.length
          ? `<section class="checks-section" aria-labelledby="checks-passed-label">
      <h4 class="checks-label" id="checks-passed-label">Passed</h4>
      <ul class="checks-passed" id="checks-passed-list">${shown.map((result) => `<li class="checks-pass">${icon("check", { size: 14 })}<span class="sr-only">Passed:</span> ${esc(result.label)}</li>`).join("")}</ul>
      ${hidden > 0 ? `<button${attrs({ type: "button", class: "checks-more", "data-checks-more": "", "aria-expanded": String(info.showAll), "aria-controls": "checks-passed-list" })}>${info.showAll ? "Show fewer" : `Show ${hidden} more`}</button>` : ""}
    </section>`
          : ""
    }
    <section class="checks-section checks-places" aria-labelledby="checks-where-label">
      <h4 class="checks-label" id="checks-where-label">Where checks run</h4>
      <dl class="checks-place-list">${PLACES.map(([where, when]) => `<div class="checks-place"><dt>${where}</dt> <dd>${when}</dd></div>`).join(" ")}</dl>
      <p class="checks-rules-file">Rules live in <code>.syncrel/rules.md</code></p>
    </section>`;
};

/** The note for a check, as Ask the agent writes it; null when the check has nothing to ask. */
export const askFor = (graph: PlanGraph, id: string): { subject: string; text: string } | null => {
  const result = runChecks(graph).find((entry) => entry.id === id);
  if (!result || result.status === "passed") return null;
  return { subject: askSubject(result, graph), text: askText(result) };
};
