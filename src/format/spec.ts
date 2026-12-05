// specs/<ID>-<slug>.md: frontmatter (id, card, status), then a markdown body.
// See ARCHITECTURE.md §4.3. The viewer renders the body; here it is only split and kept.

import { CHECKBOX_LINE, isChecked, setChecked } from "./checkbox";
import { frontmatterValue, parseFrontmatter, setFrontmatterValue, writeFrontmatter } from "./frontmatter";
import { fromSource, issue, lineAt, toSource } from "./source";
import type { EntityStatus, FormatIssue, SourceText, SpecFile } from "./types";
import { isCardStatus } from "./vocab";

const FENCE_LINE = /^\s*(`{3,}|~{3,})/;

export const parseSpec = (text: string, path: string): SpecFile => parseSpecSource(toSource(text), path);

export const parseSpecSource = (source: SourceText, path: string): SpecFile => {
  const file = path;
  const issues: FormatIssue[] = [];
  const { frontmatter, issues: frontmatterIssues } = parseFrontmatter(source, file);
  issues.push(...frontmatterIssues);
  const id = frontmatterValue(frontmatter, "id");
  const card = frontmatterValue(frontmatter, "card");
  const rawStatus = frontmatterValue(frontmatter, "status");
  let status: EntityStatus | undefined;
  if (rawStatus !== undefined) {
    if (isCardStatus(rawStatus)) status = rawStatus;
    else {
      const line = frontmatter?.entries.find((entry) => entry.key === "status")?.line ?? 1;
      issues.push(issue(file, line, `"${rawStatus}" is not a status. Use planned, active, done or archived.`, "warning"));
    }
  }
  if (frontmatter && !card) issues.push(issue(file, frontmatter.startLine, "The spec's frontmatter has no card: line.", "warning"));

  const bodyLine = frontmatter ? frontmatter.endLine + 1 : 1;
  let title: string | undefined;
  let fence: string | null = null;
  for (let line = bodyLine; line <= source.lines.length && title === undefined; line += 1) {
    const text = lineAt(source, line);
    const opener = FENCE_LINE.exec(text);
    if (fence) {
      if (opener && opener[1][0] === fence[0] && text.trim() === opener[1]) fence = null;
      continue;
    }
    if (opener) {
      fence = opener[1];
      continue;
    }
    const heading = /^#\s+(.*?)\s*#*\s*$/.exec(text);
    if (heading) title = heading[1];
  }
  const body = fromSource({ ...source, lines: source.lines.slice(bodyLine - 1) });

  return {
    source,
    path,
    frontmatter,
    ...(id !== undefined ? { id } : {}),
    ...(card !== undefined ? { card } : {}),
    ...(status ? { status } : {}),
    ...(title !== undefined ? { title } : {}),
    body,
    bodyLine,
    issues,
  };
};

/** One checkbox in a spec body, such as a "Done when" item. */
export interface SpecCheckbox {
  done: boolean;
  text: string;
  line: number;
}

/** Every checkbox in the body, outside code blocks. */
export const specCheckboxes = (spec: Pick<SpecFile, "source" | "bodyLine">): SpecCheckbox[] => {
  const boxes: SpecCheckbox[] = [];
  let fence: string | null = null;
  for (let line = spec.bodyLine; line <= spec.source.lines.length; line += 1) {
    const text = lineAt(spec.source, line);
    const opener = FENCE_LINE.exec(text);
    if (fence) {
      if (opener && opener[1][0] === fence[0] && text.trim() === opener[1]) fence = null;
      continue;
    }
    if (opener) {
      fence = opener[1];
      continue;
    }
    const box = CHECKBOX_LINE.exec(text);
    if (box) boxes.push({ done: isChecked(box[2]), text: box[3].trim(), line });
  }
  return boxes;
};

/** Ticks or clears a checkbox in the body. Only its line changes. */
export const setSpecCheckbox = (source: SourceText, line: number, done: boolean): SourceText => setChecked(source, line, done);

/** Changes the spec's status. Only the status line changes. */
export const setSpecStatus = (spec: Pick<SpecFile, "source" | "frontmatter">, status: EntityStatus): SourceText =>
  setFrontmatterValue(spec.source, spec.frontmatter, "status", status);

/** A spec's file name: `specs/SR-15-shareable-trip-plans.md`. */
export const specPath = (id: string, title: string): string => {
  const slug = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .split("-")
    .slice(0, 4)
    .join("-");
  return `specs/${id}${slug ? `-${slug}` : ""}.md`;
};

/** The text of a new spec with the sections the design shows. */
export const writeNewSpec = (spec: { id: string; card: string; title: string; status?: EntityStatus }): string =>
  [
    ...writeFrontmatter([
      ["id", spec.id],
      ["card", spec.card],
      ["status", spec.status ?? "planned"],
    ]),
    `# ${spec.title}`,
    "",
    "## Problem",
    "",
    "## Proposal",
    "",
    "## Done when",
    "",
  ].join("\n");
