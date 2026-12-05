// plan.md: frontmatter, the title, and the `##` sections. Map, Cards, Phases, Decisions and
// Questions are read; every other section is kept untouched. See ARCHITECTURE.md §4.1.
//
// Writers return new source text and change as few lines as they can: a cell, a task
// box or a question box rewrites one line; a new card row adds one line.

import { setCheckboxMark } from "./checkbox";
import { frontmatterValue, parseFrontmatter, unquote, writeFrontmatter } from "./frontmatter";
import { findMermaidFence, parseMapBlock } from "./mermaid";
import { appendLines, insertLines, issue, lineAt, removeLines, replaceLine, toSource } from "./source";
import { cellValue, insertCell, isDividerRow, isTableLine, setCell, splitRow, writeDivider, writeRow } from "./table";
import type {
  CardRow,
  CardsTable,
  Decision,
  FormatIssue,
  Phase,
  PlanFile,
  PlanSection,
  Question,
  SectionKind,
  SourceText,
  Task,
  TaskState,
} from "./types";
import { MARK_STATES, PART_SEPARATOR, TASK_MARKS } from "./vocab";

const KNOWN_SECTIONS: Record<string, SectionKind> = {
  map: "map",
  cards: "cards",
  phases: "phases",
  decisions: "decisions",
  questions: "questions",
};

const FENCE_LINE = /^\s*(`{3,}|~{3,})/;
const H1 = /^#\s+(.*?)\s*#*\s*$/;
const H2 = /^##\s+(.*?)\s*#*\s*$/;
const H3 = /^###\s+(\S+)(?:\s+(.*?))?\s*$/;
const ITEM = /^(\s*)[-*+]\s+(.*)$/;
const BOX = /^\[([ xX~!])\]\s*(.*)$/;
const DATE = /^\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}(?::\d{2})?)?$/;

const indentWidth = (text: string): number => {
  let width = 0;
  for (const char of text) {
    if (char === " ") width += 1;
    else if (char === "\t") width += 4;
    else break;
  }
  return width;
};

const splitIds = (text: string): string[] => text.split(/[,\s]+/).map((part) => part.trim()).filter(Boolean);

// ---------- Sections ----------

/** Finds the `#` title and the `##` sections, skipping headings inside fenced code. */
export const findSections = (source: SourceText, from: number): { title?: string; titleLine?: number; sections: PlanSection[] } => {
  const sections: PlanSection[] = [];
  let title: string | undefined;
  let titleLine: number | undefined;
  let fence: string | null = null;
  const last = source.lines.length;
  for (let line = from; line <= last; line += 1) {
    const text = lineAt(source, line);
    const opener = FENCE_LINE.exec(text);
    if (fence) {
      if (opener && opener[1][0] === fence[0] && opener[1].length >= fence.length && text.trim() === opener[1]) fence = null;
      continue;
    }
    if (opener) {
      fence = opener[1];
      continue;
    }
    const h2 = H2.exec(text);
    if (h2) {
      const previous = sections.at(-1);
      if (previous) previous.endLine = line - 1;
      const heading = h2[1];
      sections.push({ kind: KNOWN_SECTIONS[heading.toLowerCase()] ?? "other", heading, line, endLine: last });
      continue;
    }
    if (title === undefined && sections.length === 0) {
      const h1 = H1.exec(text);
      if (h1) {
        title = h1[1];
        titleLine = line;
      }
    }
  }
  return { title, titleLine, sections };
};

// ---------- Cards ----------

const parseCardsTable = (source: SourceText, section: PlanSection, file: string, issues: FormatIssue[]): CardsTable | null => {
  let headerLine = 0;
  for (let line = section.line + 1; line <= section.endLine; line += 1) {
    if (isTableLine(lineAt(source, line))) {
      headerLine = line;
      break;
    }
  }
  if (headerLine === 0) {
    issues.push(issue(file, section.line, "The Cards section has no table.", "warning"));
    return null;
  }
  const dividerLine = headerLine + 1;
  if (dividerLine > section.endLine || !isDividerRow(splitRow(lineAt(source, dividerLine)))) {
    issues.push(issue(file, headerLine, "The cards table needs a |---| line under its header."));
    return null;
  }
  const columns = splitRow(lineAt(source, headerLine)).segments.map(cellValue);
  const idColumn = columns.find((column) => column.toLowerCase() === "id");
  if (!idColumn) issues.push(issue(file, headerLine, "The cards table needs an id column."));
  const rows: CardRow[] = [];
  const seen = new Set<string>();
  for (let line = dividerLine + 1; line <= section.endLine; line += 1) {
    const text = lineAt(source, line);
    if (!isTableLine(text)) break;
    const segments = splitRow(text).segments;
    if (segments.length > columns.length) {
      issues.push(issue(file, line, "This row has more cells than the table has columns. The extra cells are kept but not read.", "warning"));
    }
    const cells: Record<string, string> = {};
    columns.forEach((column, index) => {
      cells[column] = cellValue(segments[index] ?? "");
    });
    const id = idColumn ? cells[idColumn] : "";
    if (!id) {
      issues.push(issue(file, line, "This row has no id, so it is not read as a card.", "warning"));
      continue;
    }
    if (seen.has(id)) {
      issues.push(issue(file, line, `${id} has two rows in the cards table. The first one is used.`, "warning"));
      continue;
    }
    seen.add(id);
    rows.push({ id, cells, line });
  }
  return { columns, headerLine, dividerLine, rows };
};

// ---------- Phases ----------

const parsePhases = (source: SourceText, section: PlanSection, file: string, issues: FormatIssue[]): Phase[] => {
  const phases: Phase[] = [];
  let phase: Phase | null = null;
  let task: Task | null = null;
  let doneWhenIndent: number | null = null;
  for (let line = section.line + 1; line <= section.endLine; line += 1) {
    const text = lineAt(source, line);
    if (text.trim() === "") continue;
    const h3 = H3.exec(text);
    if (h3) {
      phase = { number: h3[1], name: h3[2] ?? "", line, after: [], tasks: [] };
      phases.push(phase);
      task = null;
      doneWhenIndent = null;
      continue;
    }
    if (!phase) continue;
    const item = ITEM.exec(text);
    const indent = indentWidth(text);
    if (!item) {
      const card = /^card:\s*(\S+)\s*$/i.exec(text);
      if (card) phase.card = card[1];
      const after = /^after:\s*(.+)$/i.exec(text);
      if (after) phase.after = splitIds(after[1]);
      continue;
    }
    const content = item[2];
    if (indent < 2) {
      const box = BOX.exec(content);
      doneWhenIndent = null;
      if (!box) {
        task = null;
        issues.push(issue(file, line, "This list item has no [ ] box, so it is not read as a task.", "warning"));
        continue;
      }
      const words = /^(\S+)(?:\s+(.*))?$/.exec(box[2].trim());
      task = {
        id: words?.[1] ?? "",
        title: words?.[2] ?? "",
        state: MARK_STATES[box[1]],
        line,
        doneWhen: [],
        blockedBy: [],
      };
      if (!task.id) issues.push(issue(file, line, "This task has no id.", "warning"));
      phase.tasks.push(task);
      continue;
    }
    if (!task) continue;
    if (/^done when:\s*$/i.test(content)) {
      doneWhenIndent = indent;
      continue;
    }
    const blocked = /^blocked by:\s*(.*)$/i.exec(content);
    if (blocked) {
      task.blockedBy.push(...splitIds(blocked[1]));
      doneWhenIndent = null;
      continue;
    }
    const box = BOX.exec(content);
    if (box && doneWhenIndent !== null && indent > doneWhenIndent) {
      task.doneWhen.push({ done: box[1] === "x" || box[1] === "X", text: box[2].trim(), line });
    }
  }
  return phases;
};

// ---------- Decisions and questions ----------

const splitDated = (text: string): { date: string; rest: string[] } => {
  const parts = text.split(PART_SEPARATOR);
  if (parts.length > 1 && DATE.test(parts[0].trim())) return { date: parts[0].trim(), rest: parts.slice(1) };
  return { date: "", rest: parts };
};

const parseDecisions = (source: SourceText, section: PlanSection): Decision[] => {
  const decisions: Decision[] = [];
  for (let line = section.line + 1; line <= section.endLine; line += 1) {
    const text = lineAt(source, line);
    const item = ITEM.exec(text);
    if (!item || indentWidth(text) >= 2) continue;
    const { date, rest } = splitDated(item[2].trim());
    decisions.push({ date, text: rest.join(PART_SEPARATOR).trim(), line });
  }
  return decisions;
};

const parseQuestions = (source: SourceText, section: PlanSection, file: string, issues: FormatIssue[]): Question[] => {
  const questions: Question[] = [];
  let current: Question | null = null;
  for (let line = section.line + 1; line <= section.endLine; line += 1) {
    const text = lineAt(source, line);
    if (text.trim() === "") {
      current = null;
      continue;
    }
    const item = ITEM.exec(text);
    if (item && indentWidth(text) < 2) {
      const box = BOX.exec(item[2]);
      if (!box) {
        current = null;
        issues.push(issue(file, line, "This question has no [ ] box.", "warning"));
        continue;
      }
      const { date, rest } = splitDated(box[2].trim());
      const parts = rest.map((part) => part.trim());
      let options: string[] = [];
      const last = parts.at(-1);
      if (last && /^options:/i.test(last)) {
        options = last.replace(/^options:\s*/i, "").split("|").map((option) => option.trim()).filter(Boolean);
        parts.pop();
      }
      let taskId: string | undefined;
      if (parts.length >= 2 && /^\S+$/.test(parts[0])) taskId = parts.shift();
      current = {
        answered: box[1] === "x" || box[1] === "X",
        date,
        ...(taskId ? { taskId } : {}),
        text: parts.join(PART_SEPARATOR),
        options,
        context: [],
        line,
      };
      questions.push(current);
      continue;
    }
    if (current && indentWidth(text) >= 2) current.context.push(text.trim());
    else current = null;
  }
  return questions;
};

// ---------- The whole plan ----------

export const parsePlan = (text: string, file = "plan.md"): PlanFile => parsePlanSource(toSource(text), file);

export const parsePlanSource = (source: SourceText, file = "plan.md"): PlanFile => {
  const issues: FormatIssue[] = [];
  const { frontmatter, issues: frontmatterIssues } = parseFrontmatter(source, file);
  issues.push(...frontmatterIssues);
  const plan = frontmatterValue(frontmatter, "plan");
  const framework = frontmatterValue(frontmatter, "framework");
  if (!frontmatter) issues.push(issue(file, 1, "plan.md should start with frontmatter that names the plan and its framework."));
  else {
    if (!plan) issues.push(issue(file, frontmatter.startLine, "The frontmatter has no plan: line."));
    if (!framework) issues.push(issue(file, frontmatter.startLine, "The frontmatter has no framework: line. Use framework: none until you pick one."));
  }

  const { title, sections } = findSections(source, frontmatter ? frontmatter.endLine + 1 : 1);
  const first = (kind: SectionKind) => sections.find((section) => section.kind === kind);
  for (const kind of ["map", "cards", "phases", "decisions", "questions"] as const) {
    const all = sections.filter((section) => section.kind === kind);
    for (const extra of all.slice(1)) issues.push(issue(file, extra.line, `There are two ${extra.heading} sections. Only the first is read.`, "warning"));
  }

  let map: PlanFile["map"] = null;
  const mapSection = first("map");
  if (mapSection) {
    const fence = findMermaidFence(source, mapSection.line + 1, mapSection.endLine);
    if (fence === null) issues.push(issue(file, mapSection.line, "The Map section has no ```mermaid block.", "warning"));
    else {
      const result = parseMapBlock(source, fence, file);
      map = result.map;
      issues.push(...result.issues);
    }
  }

  const cardsSection = first("cards");
  const phasesSection = first("phases");
  const decisionsSection = first("decisions");
  const questionsSection = first("questions");

  return {
    source,
    frontmatter,
    plan: plan ?? "",
    framework: framework ?? null,
    ...(frontmatterValue(frontmatter, "repo") !== undefined ? { repo: frontmatterValue(frontmatter, "repo") } : {}),
    ...(frontmatterValue(frontmatter, "updated") !== undefined ? { updated: frontmatterValue(frontmatter, "updated") } : {}),
    ...(title !== undefined ? { title } : {}),
    sections,
    map,
    cards: cardsSection ? parseCardsTable(source, cardsSection, file, issues) : null,
    phases: phasesSection ? parsePhases(source, phasesSection, file, issues) : [],
    decisions: decisionsSection ? parseDecisions(source, decisionsSection) : [],
    questions: questionsSection ? parseQuestions(source, questionsSection, file, issues) : [],
    issues,
  };
};

/** The text of a new, empty plan, like `examples/empty`. */
export const writeNewPlan = (name: string, framework = "none"): string =>
  [
    ...writeFrontmatter([
      ["plan", name],
      ["framework", framework],
    ]),
    "",
    `# ${name}`,
    "",
    "## Map",
    "",
    "```mermaid",
    "flowchart TD",
    "```",
    "",
    "## Cards",
    "",
    "| id | status |",
    "|----|--------|",
    "",
  ].join("\n");

/**
 * A plan around a Mermaid diagram that was dropped on its own (a `.mmd` file): the
 * diagram becomes the Map block. A Mermaid front-matter `title:` names the plan.
 */
export const planFromMermaid = (fallbackName: string, mermaid: string): string => {
  let body = mermaid.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  let name = fallbackName;
  const front = /^---\n([\s\S]*?)\n---\n/.exec(body);
  if (front) {
    const title = /^title:\s*(.+)$/m.exec(front[1])?.[1];
    if (title) name = unquote(title.trim());
    body = body.slice(front[0].length);
  }
  body = body
    .replace(/^\s*```(?:mermaid)?[ \t]*\n/, "")
    .replace(/\n```\s*$/, "")
    .replace(/^\n+|\s+$/g, "");
  const lines = body ? body.split("\n") : [];
  const first = lines.find((line) => line.trim() !== "" && !line.trim().startsWith("%%")) ?? "";
  const hasHeader = /^\s*(flowchart|graph)\b/.test(first);
  return [
    ...writeFrontmatter([
      ["plan", name],
      ["framework", "none"],
    ]),
    "",
    `# ${name}`,
    "",
    "## Map",
    "",
    "```mermaid",
    ...(hasHeader ? [] : ["flowchart TD"]),
    ...lines,
    "```",
    "",
  ].join("\n");
};

// ---------- Writing the cards table ----------

const tableOf = (plan: PlanFile): CardsTable => {
  if (!plan.cards) throw new Error("plan.md has no cards table.");
  return plan.cards;
};

const columnIndex = (table: CardsTable, column: string): number =>
  table.columns.findIndex((candidate) => candidate.toLowerCase() === column.toLowerCase());

/** Adds a column: the header, the divider and every row gain one cell. */
export const addCardColumn = (source: SourceText, plan: PlanFile, column: string, index?: number): SourceText => {
  const table = tableOf(plan);
  if (columnIndex(table, column) >= 0) return source;
  const at = index ?? table.columns.length;
  let next = replaceLine(source, table.headerLine, insertCell(lineAt(source, table.headerLine), at, ` ${column} `));
  next = replaceLine(next, table.dividerLine, insertCell(lineAt(next, table.dividerLine), at, "-".repeat(Math.max(3, column.length + 2))));
  for (let line = table.dividerLine + 1; line <= source.lines.length && isTableLine(lineAt(next, line)); line += 1) {
    next = replaceLine(next, line, insertCell(lineAt(next, line), at, " "));
  }
  return next;
};

/**
 * Sets one cell of a card's row. Only that line changes, unless the column is new: then the
 * column is added first (one more cell on every table line).
 */
export const setCardCell = (source: SourceText, plan: PlanFile, id: string, column: string, value: string): SourceText => {
  const table = tableOf(plan);
  const row = table.rows.find((candidate) => candidate.id === id);
  if (!row) throw new Error(`${id} has no row in the cards table.`);
  let index = columnIndex(table, column);
  if (index < 0) {
    const widened = addCardColumn(source, plan, column);
    index = table.columns.length;
    return replaceLine(widened, row.line, setCell(lineAt(widened, row.line), index, value));
  }
  if (row.cells[table.columns[index]] === value.trim()) return source;
  return replaceLine(source, row.line, setCell(lineAt(source, row.line), index, value));
};

/** Adds a card's row after the last row. Columns it names that the table lacks are added first. */
export const addCardRow = (source: SourceText, plan: PlanFile, values: Record<string, string>): SourceText => {
  const id = values.id?.trim();
  if (!id) throw new Error("A card row needs an id.");
  if (!plan.cards) {
    const columns = ["id", ...Object.keys(values).filter((key) => key !== "id")];
    const lines = ["## Cards", "", `| ${columns.join(" | ")} |`, writeDivider(columns), writeRow(columns.map((column) => values[column] ?? ""))];
    // appendLines writes after the last line that is not the empty one after a final break.
    const count = source.lines.length;
    const lastWritten = count > 1 && lineAt(source, count) === "" ? count - 1 : count;
    return appendLines(source, lineAt(source, lastWritten).trim() === "" ? lines : ["", ...lines]);
  }
  if (plan.cards.rows.some((row) => row.id === id)) throw new Error(`${id} already has a row in the cards table.`);
  let next = source;
  let table = plan.cards;
  for (const column of Object.keys(values)) {
    if (columnIndex(table, column) < 0) {
      next = addCardColumn(next, { ...plan, cards: table }, column);
      table = { ...table, columns: [...table.columns, column] };
    }
  }
  const after = table.rows.at(-1)?.line ?? table.dividerLine;
  const cells = table.columns.map((column) => {
    const key = Object.keys(values).find((candidate) => candidate.toLowerCase() === column.toLowerCase());
    return key ? values[key] : "";
  });
  return insertLines(next, after, [writeRow(cells)]);
};

/** Removes a card's row. */
export const removeCardRow = (source: SourceText, plan: PlanFile, id: string): SourceText => {
  const row = tableOf(plan).rows.find((candidate) => candidate.id === id);
  return row ? removeLines(source, row.line) : source;
};

// ---------- Writing tasks and questions ----------

const setBox = setCheckboxMark;

const findTask = (plan: PlanFile, taskId: string): Task => {
  for (const phase of plan.phases) {
    const task = phase.tasks.find((candidate) => candidate.id === taskId);
    if (task) return task;
  }
  throw new Error(`There is no task ${taskId}.`);
};

/** Ticks a task to a new state. Only its line changes. */
export const setTaskState = (source: SourceText, plan: PlanFile, taskId: string, state: TaskState): SourceText =>
  setBox(source, findTask(plan, taskId).line, TASK_MARKS[state]);

/** Ticks or clears one done-when criterion. Only its line changes. */
export const setCriterionDone = (source: SourceText, plan: PlanFile, taskId: string, index: number, done: boolean): SourceText => {
  const criterion = findTask(plan, taskId).doneWhen[index];
  if (!criterion) throw new Error(`Task ${taskId} has no criterion ${index + 1}.`);
  return setBox(source, criterion.line, done ? "x" : " ");
};

/** Marks a question answered or open. Only its line changes. */
export const setQuestionAnswered = (source: SourceText, question: Pick<Question, "line">, answered: boolean): SourceText =>
  setBox(source, question.line, answered ? "x" : " ");
