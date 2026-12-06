// Frontmatter: a YAML subset of `key: value` lines between two `---` lines at the top of a
// file. Unknown keys, blank lines and comments stay where they are; a changed value
// rewrites only its own line.

import { insertLines, issue, lineAt, removeLines, replaceLine } from "./source";
import type { FormatIssue, Frontmatter, FrontmatterEntry, SourceText } from "./types";

const FENCE = /^---\s*$/;
const ENTRY = /^([A-Za-z_][\w.-]*)[ \t]*:(?:[ \t]+(.*?))?[ \t]*$/;
const PREFIX = /^(\s*[A-Za-z_][\w.-]*[ \t]*:[ \t]*)/;

const stripBom = (text: string): string => (text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);

export interface FrontmatterResult {
  frontmatter: Frontmatter | null;
  issues: FormatIssue[];
}

/** Reads the frontmatter block at the top of a file, if there is one. */
export const parseFrontmatter = (source: SourceText, file: string): FrontmatterResult => {
  if (source.lines.length === 0 || !FENCE.test(stripBom(source.lines[0].text))) {
    return { frontmatter: null, issues: [] };
  }
  const issues: FormatIssue[] = [];
  const entries: FrontmatterEntry[] = [];
  const seen = new Set<string>();
  for (let index = 1; index < source.lines.length; index += 1) {
    const text = source.lines[index].text;
    const line = index + 1;
    if (FENCE.test(text)) return { frontmatter: { entries, startLine: 1, endLine: line }, issues };
    if (text.trim() === "" || text.trimStart().startsWith("#")) continue;
    const match = ENTRY.exec(text);
    if (!match) {
      issues.push(issue(file, line, `This frontmatter line is not "key: value", so it is kept as it is.`, "warning"));
      continue;
    }
    const key = match[1];
    if (seen.has(key)) issues.push(issue(file, line, `"${key}" appears twice in the frontmatter. The first one is used.`, "warning"));
    seen.add(key);
    entries.push({ key, value: match[2] ?? "", line });
  }
  issues.push(issue(file, 1, "The frontmatter has no closing --- line, so it is read as plain text."));
  return { frontmatter: null, issues };
};

/** Removes matching quotes and YAML escapes from a raw value. */
export const unquote = (raw: string): string => {
  const value = raw.trim();
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
    return value.slice(1, -1).replace(/\\(["\\nt])/g, (_, char: string) => (char === "n" ? "\n" : char === "t" ? "\t" : char));
  }
  if (value.length >= 2 && value.startsWith("'") && value.endsWith("'")) return value.slice(1, -1).replace(/''/g, "'");
  return value;
};

/** Quotes a value only when plain YAML would misread it. */
export const quoteIfNeeded = (value: string): string => {
  const plain =
    value !== "" &&
    value === value.trim() &&
    !/^[-?:,[\]{}#&*!|>'"%@`]/.test(value) &&
    !/: |\s#/.test(value) &&
    !/[\r\n\t]/.test(value) &&
    !/^(true|false|null|yes|no|on|off|~)$/i.test(value);
  if (plain) return value;
  return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n").replace(/\t/g, "\\t")}"`;
};

/** The first entry for a key. */
export const frontmatterEntry = (frontmatter: Frontmatter | null, key: string): FrontmatterEntry | undefined =>
  frontmatter?.entries.find((entry) => entry.key === key);

/** The value for a key, unquoted, or undefined when the key is absent. */
export const frontmatterValue = (frontmatter: Frontmatter | null, key: string): string | undefined => {
  const entry = frontmatterEntry(frontmatter, key);
  return entry ? unquote(entry.value) : undefined;
};

/** Every key and its unquoted value, in file order. */
export const frontmatterRecord = (frontmatter: Frontmatter | null): Record<string, string> => {
  const record: Record<string, string> = {};
  for (const entry of frontmatter?.entries ?? []) if (!(entry.key in record)) record[entry.key] = unquote(entry.value);
  return record;
};

/**
 * Sets a key. An existing key keeps its line and its spacing before the value; a new key
 * goes on a new line before the closing `---`; a file without frontmatter gets one.
 */
export const setFrontmatterValue = (
  source: SourceText,
  frontmatter: Frontmatter | null,
  key: string,
  value: string,
): SourceText => {
  const written = quoteIfNeeded(value);
  const entry = frontmatterEntry(frontmatter, key);
  if (entry) {
    if (unquote(entry.value) === value) return source;
    const prefix = PREFIX.exec(lineAt(source, entry.line))?.[1] ?? `${key}: `;
    return replaceLine(source, entry.line, `${prefix.endsWith(":") ? `${prefix} ` : prefix}${written}`);
  }
  if (frontmatter) return insertLines(source, frontmatter.endLine - 1, [`${key}: ${written}`]);
  return insertLines(source, 0, ["---", `${key}: ${written}`, "---"]);
};

/** Removes a key's line. */
export const removeFrontmatterKey = (source: SourceText, frontmatter: Frontmatter | null, key: string): SourceText => {
  const entry = frontmatterEntry(frontmatter, key);
  return entry ? removeLines(source, entry.line) : source;
};

/** Writes a new frontmatter block, for new files. */
export const writeFrontmatter = (values: ReadonlyArray<readonly [string, string]>): string[] => [
  "---",
  ...values.map(([key, value]) => `${key}: ${quoteIfNeeded(value)}`),
  "---",
];
