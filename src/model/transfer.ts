// Import and export (ARCHITECTURE.md §9), all in the browser.
//
// Bringing something in makes one edit to plan.md. A Mermaid diagram, a markdown plan or a
// spreadsheet adds its cards to the plan: a card with the same type and name is the same card,
// so its values are updated, and its links and phases come along. Another Syncrel plan, from a
// graph.json export or a public repo, takes the plan's place. The viewer shows the edit on the
// map before it is saved, and saving it makes a version, so it can be undone from History.

import { encodeCell, parseCsv } from "../domain/csv";
import type { EntityType } from "../domain/types";
import { writeFrontmatter } from "../format/frontmatter";
import { edgeLine, nodeLine } from "../format/mermaid";
import { parsePlan, planFromMermaid } from "../format/plan";
import { appendLines, fromSource, insertLines, lineAt, toSource } from "../format/source";
import { cellValue, isDividerRow, isTableLine, splitRow, writeDivider, writeRow } from "../format/table";
import type { RelationKind, TaskState } from "../format/types";
import { TASK_MARKS, isCardStatus, isCardType, isHorizon } from "../format/vocab";
import { type PlanEdit, ID_PREFIX, addCard, linkCards, setCardValue } from "./edits";
import { graphFromFolder } from "./graph";
import type { PlanGraph } from "./types";

/** Something brought in that can't become a plan: the message says why, in plain words. */
export class ImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImportError";
  }
}

export interface Imported {
  /** What was brought in, for the banner: "PLAN.md", "acme/app". */
  name: string;
  /** add: its cards join the plan. replace: its files take the plan's place. */
  mode: "add" | "replace";
  /** The plan it makes: plan.md, and for a whole plan its specs. */
  files: Record<string, string>;
}

// ---------- Writing a plan from cards ----------

interface NewCard {
  type: EntityType;
  label: string;
  values: Record<string, string>;
}

interface NewTask {
  state: TaskState;
  title: string;
  doneWhen: { done: boolean; text: string }[];
}

interface NewPhase {
  name: string;
  tasks: NewTask[];
}

interface NewPlan {
  name: string;
  cards: NewCard[];
  links?: { from: number; to: number; relation: RelationKind }[];
  phases?: NewPhase[];
}

/** The `## Phases` lines for phases numbered from `first`. */
const phaseLines = (phases: readonly NewPhase[], first: number): string[] =>
  phases.flatMap((phase, index) => {
    const number = first + index;
    return [
      `### ${number} ${phase.name}`,
      ...phase.tasks.flatMap((task, at) => [
        `- [${TASK_MARKS[task.state]}] ${number}.${at + 1} ${task.title}`,
        ...(task.doneWhen.length ? ["  - done when:", ...task.doneWhen.map((item) => `    - [${item.done ? "x" : " "}] ${item.text}`)] : []),
      ]),
      "",
    ];
  });

/** A whole plan.md from cards, links and phases, with IDs by type (F1, F2, D1…). */
const writePlan = (plan: NewPlan): string => {
  const counts = new Map<EntityType, number>();
  const ids = plan.cards.map((card) => {
    const next = (counts.get(card.type) ?? 0) + 1;
    counts.set(card.type, next);
    return `${ID_PREFIX[card.type]}${next}`;
  });
  const columns = ["id", "card", ...new Set(plan.cards.flatMap((card) => Object.keys(card.values)))];
  const lines = [
    ...writeFrontmatter([
      ["plan", plan.name],
      ["framework", "none"],
    ]),
    "",
    `# ${plan.name}`,
    "",
    "## Map",
    "",
    "```mermaid",
    "flowchart TD",
    ...plan.cards.map((card, index) => nodeLine({ id: ids[index], type: card.type, label: card.label })),
    ...(plan.links ?? []).map((link) => edgeLine({ from: ids[link.from], to: ids[link.to], relation: link.relation })),
    "```",
    "",
  ];
  if (plan.cards.length) {
    lines.push(
      "## Cards",
      "",
      writeRow(columns),
      writeDivider(columns),
      ...plan.cards.map((card, index) => writeRow(columns.map((column) => (column === "id" ? ids[index] : column === "card" ? card.label : (card.values[column] ?? ""))))),
      "",
    );
  }
  if (plan.phases?.length) lines.push("## Phases", "", ...phaseLines(plan.phases, 1));
  return lines.join("\n");
};

// ---------- Rows of a table or a spreadsheet ----------

const NAME_COLUMNS = ["card", "name", "title", "label", "feature", "item", "task"];
/** Worked out by Syncrel, so they aren't brought in. */
const COMPUTED_COLUMNS = new Set(["score", "rank", "id", "spec"]);

/** Cards from a header and rows: one card per row, each other column a field. */
const cardsFromRows = (header: readonly string[], rows: readonly string[][]): NewCard[] => {
  const keys = header.map((name) => name.trim());
  const lower = keys.map((key) => key.toLowerCase());
  const nameAt = NAME_COLUMNS.map((name) => lower.indexOf(name)).find((at) => at >= 0) ?? 0;
  const typeAt = lower.indexOf("type");
  const cards: NewCard[] = [];
  for (const row of rows) {
    const label = (row[nameAt] ?? "").trim();
    if (!label) continue;
    const type = (row[typeAt] ?? "").trim().toLowerCase();
    const values: Record<string, string> = {};
    keys.forEach((key, index) => {
      const value = (row[index] ?? "").trim();
      if (index === nameAt || index === typeAt || !key || !value || COMPUTED_COLUMNS.has(lower[index])) return;
      const column = lower[index] === "status" || lower[index] === "horizon" ? lower[index] : key;
      if (column === "status" && !isCardStatus(value.toLowerCase())) return;
      if (column === "horizon" && !isHorizon(value.toLowerCase())) return;
      values[column] = column === "status" || column === "horizon" ? value.toLowerCase() : value;
    });
    cards.push({ type: isCardType(type) ? type : "feature", label, values });
  }
  return cards;
};

const stripExtension = (name: string): string => name.replace(/\.[^.\\/]+$/, "");

// ---------- Mermaid ----------

const FIELD_COMMENT = /^\s*%%\s*([A-Za-z][\w-]*)\s+((?:[\w-]+=(?:"[^"]*"|\S+)\s*)+)$/;

/**
 * A Mermaid diagram: shapes become cards and arrows become links. Fields written as comments
 * (`%% F1 status=active reach=12000`, as the Mermaid export writes them) become the cards' values.
 */
export const importMermaid = (fileName: string, text: string): Imported => {
  const fields = new Map<string, Record<string, string>>();
  const kept: string[] = [];
  for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
    const match = FIELD_COMMENT.exec(line);
    if (!match) {
      kept.push(line);
      continue;
    }
    const values: Record<string, string> = {};
    for (const pair of match[2].matchAll(/([\w-]+)=("([^"]*)"|\S+)/g)) values[pair[1]] = pair[3] ?? pair[2];
    fields.set(match[1], values);
  }
  const name = stripExtension(fileName) || "Imported diagram";
  let plan = planFromMermaid(name, kept.join("\n"));
  let parsed = parsePlan(plan);
  // Mermaid draws a box for a bare ID in an arrow (A --> B); here each needs its own line.
  const named = new Set(parsed.map?.nodes.map((node) => node.id));
  const bare = [...new Set(parsed.map?.edges.flatMap((edge) => [edge.from, edge.to]) ?? [])].filter((id) => !named.has(id));
  if (bare.length) {
    plan = planFromMermaid(name, [...kept, ...bare.map((id) => nodeLine({ id, type: "feature", label: id }))].join("\n"));
    parsed = parsePlan(plan);
  }
  if (!parsed.map || parsed.map.nodes.length === 0) throw new ImportError(`${fileName} has no shapes Syncrel can read, so there was nothing to bring in.`);
  const ids = parsed.map.nodes.map((node) => node.id).filter((id) => fields.has(id));
  if (ids.length) {
    const columns = ["id", ...new Set(ids.flatMap((id) => Object.keys(fields.get(id) ?? {})))];
    plan = `${plan.replace(/\n*$/, "\n")}\n## Cards\n\n${writeRow(columns)}\n${writeDivider(columns)}\n${ids
      .map((id) => writeRow(columns.map((column) => (column === "id" ? id : (fields.get(id)?.[column] ?? "")))))
      .join("\n")}\n`;
  }
  return { name: fileName, mode: "add", files: { "plan.md": plan } };
};

// ---------- Markdown plans ----------

const CHECKBOX = /^(\s*)[-*+]\s+\[([ xX~!])\]\s+(.*)$/;
const HEADING = /^(#{1,6})\s+(.*?)\s*#*\s*$/;

/**
 * A markdown plan (PLAN.md, TODO.md, a handoff file). A Syncrel plan.md comes in as it is.
 * Otherwise headings become phases, checklists become their tasks (a nested checklist is a
 * task's done-when list), and tables become cards with a field for each column.
 */
export const importMarkdown = (fileName: string, text: string): Imported => {
  const clean = text.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  if (parsePlan(clean).map) return { name: fileName, mode: "add", files: { "plan.md": clean } };
  const lines = clean.split("\n");
  let name = stripExtension(fileName) || "Imported plan";
  const phases: NewPhase[] = [];
  const cards: NewCard[] = [];
  let heading = "";
  let phase: NewPhase | null = null;
  let fence = false;
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    if (fence) continue;
    const title = HEADING.exec(line);
    if (title) {
      if (title[1].length === 1 && !phases.length && !cards.length && heading === "") name = title[2];
      else heading = title[2];
      phase = null;
      continue;
    }
    const box = CHECKBOX.exec(line);
    if (box) {
      const mark = box[2].toLowerCase();
      const state: TaskState = mark === "x" ? "done" : mark === "~" ? "doing" : mark === "!" ? "blocked" : "todo";
      const task = phase?.tasks.at(-1);
      if (box[1].length >= 2 && task) {
        task.doneWhen.push({ done: state === "done", text: box[3].trim() });
        continue;
      }
      if (!phase) {
        phase = { name: heading || "Tasks", tasks: [] };
        phases.push(phase);
      }
      phase.tasks.push({ state, title: box[3].trim().replace(/^\d+(\.\d+)*\s+/, ""), doneWhen: [] });
      continue;
    }
    if (isTableLine(line) && isTableLine(lines[index + 1] ?? "") && isDividerRow(splitRow(lines[index + 1]))) {
      const header = splitRow(line).segments.map(cellValue);
      const rows: string[][] = [];
      index += 2;
      while (index < lines.length && isTableLine(lines[index])) {
        rows.push(splitRow(lines[index]).segments.map(cellValue));
        index += 1;
      }
      index -= 1;
      cards.push(...cardsFromRows(header, rows));
    }
  }
  if (!phases.length && !cards.length) throw new ImportError(`${fileName} has no checklists or tables, so there was nothing to bring in.`);
  return { name: fileName, mode: "add", files: { "plan.md": writePlan({ name, cards, phases }) } };
};

// ---------- Spreadsheets ----------

/** A CSV with one row per card. A name, card or title column names it; each other column is a field. */
export const importCsv = (fileName: string, text: string): Imported => {
  const rows = parseCsv(text.replace(/^﻿/, "")).filter((row) => row.some((cell) => cell.trim() !== ""));
  const cards = rows.length > 1 ? cardsFromRows(rows[0], rows.slice(1)) : [];
  if (!cards.length) throw new ImportError(`${fileName} has no rows with a name, so there was nothing to bring in.`);
  return { name: fileName, mode: "add", files: { "plan.md": writePlan({ name: stripExtension(fileName), cards }) } };
};

// ---------- Syncrel exports and other plans ----------

/** The files of a plan that another plan can take: plan.md and its specs. */
const planFilesOf = (files: Record<string, unknown>): Record<string, string> =>
  Object.fromEntries(Object.entries(files).filter((entry): entry is [string, string] => typeof entry[1] === "string" && (entry[0] === "plan.md" || /^specs\/[^/]+\.md$/.test(entry[0]))));

/** A graph.json export. With its files it takes the plan's place; without them its cards are added. */
export const importJson = (fileName: string, text: string): Imported => {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new ImportError(`${fileName} isn't valid JSON.`);
  }
  const record = (data ?? {}) as { files?: Record<string, unknown>; plan?: { name?: string }; cards?: unknown[]; links?: unknown[] };
  if (record.files && typeof record.files["plan.md"] === "string") return { name: fileName, mode: "replace", files: planFilesOf(record.files) };
  if (Array.isArray(record.cards)) {
    const cards: NewCard[] = [];
    const index = new Map<string, number>();
    for (const item of record.cards as { id?: string; type?: string; label?: string; status?: string; horizon?: string; fields?: Record<string, string> }[]) {
      if (!item?.label) continue;
      const values: Record<string, string> = {};
      if (item.status && isCardStatus(item.status)) values.status = item.status;
      if (item.horizon && isHorizon(item.horizon)) values.horizon = item.horizon;
      for (const [key, value] of Object.entries(item.fields ?? {})) if (value !== "" && value !== null && value !== undefined) values[key] = String(value);
      if (item.id) index.set(item.id, cards.length);
      cards.push({ type: item.type && isCardType(item.type) ? item.type : "feature", label: item.label, values });
    }
    const links = ((record.links ?? []) as { from?: string; to?: string; relation?: RelationKind }[])
      .map((link) => ({ from: index.get(link.from ?? "") ?? -1, to: index.get(link.to ?? "") ?? -1, relation: link.relation ?? "drives" }))
      .filter((link) => link.from >= 0 && link.to >= 0 && ["drives", "blocks", "signal", "handoff"].includes(link.relation));
    if (cards.length) return { name: fileName, mode: "add", files: { "plan.md": writePlan({ name: record.plan?.name || stripExtension(fileName), cards, links }) } };
  }
  throw new ImportError(`${fileName} isn't a Syncrel export: it has no files or cards.`);
};

/** Another repo's `.syncrel` folder: its plan and specs take this plan's place. */
export const importPlanFiles = (name: string, files: Record<string, string>): Imported => {
  const kept = planFilesOf(files);
  if (!kept["plan.md"]) throw new ImportError(`${name} has no .syncrel/plan.md.`);
  return { name, mode: "replace", files: kept };
};

/** Picks the importer by file name: .mmd, .md, .csv or .json. */
export const importFile = (fileName: string, text: string): Imported => {
  const lower = fileName.toLowerCase();
  if (/\.(mmd|mermaid)$/.test(lower)) return importMermaid(fileName, text);
  if (/\.(md|markdown|txt)$/.test(lower)) return importMarkdown(fileName, text);
  if (lower.endsWith(".csv")) return importCsv(fileName, text);
  if (lower.endsWith(".json")) return importJson(fileName, text);
  throw new ImportError(`Syncrel can't read ${fileName}. Bring in a .mmd, .md, .csv or .json file.`);
};

// ---------- Into the open plan ----------

const sameCard = (type: EntityType, label: string): string => `${type}:${label.trim().toLowerCase().replace(/\s+/g, " ")}`;

/** The plan's phases section lines, for adding phases after it. */
const addPhases = (text: string, phases: readonly NewPhase[]): string => {
  if (!phases.length) return text;
  const plan = parsePlan(text);
  const first = plan.phases.reduce((max, phase) => Math.max(max, Number.parseInt(phase.number, 10) || 0), 0) + 1;
  const lines = phaseLines(phases, first);
  const source = toSource(text);
  const section = plan.sections.find((entry) => entry.kind === "phases");
  if (section) {
    let end = section.endLine;
    while (end > section.line && lineAt(source, end).trim() === "") end -= 1;
    return fromSource(insertLines(source, end, ["", ...lines.slice(0, -1)]));
  }
  const count = source.lines.length;
  const last = count > 1 && lineAt(source, count) === "" ? count - 1 : count;
  return fromSource(appendLines(source, [...(lineAt(source, last).trim() === "" ? [] : [""]), "## Phases", "", ...lines.slice(0, -1)]));
};

/**
 * The edit that brings an import into a plan. Run on plan.md as it is when the edit is saved,
 * so a change the agent made meanwhile is kept.
 */
export const importEdit = (imported: Imported): PlanEdit => {
  if (imported.mode === "replace") {
    const plan = imported.files["plan.md"];
    return () => plan;
  }
  const incoming = graphFromFolder({ "plan.md": imported.files["plan.md"] });
  const phases: NewPhase[] = incoming.phases.map((phase) => ({
    name: phase.name,
    tasks: phase.tasks.map((task) => ({ state: task.state, title: task.title, doneWhen: task.doneWhen.map((item) => ({ done: item.done, text: item.text })) })),
  }));
  return (text) => {
    let next = text;
    const current = graphFromFolder({ "plan.md": next });
    const known = new Map(current.cards.map((card) => [sameCard(card.type, card.label), card.id]));
    const ids = new Map<string, string>();
    for (const card of incoming.cards) {
      const existing = known.get(sameCard(card.type, card.label));
      if (existing) {
        ids.set(card.id, existing);
        continue;
      }
      const added = addCard(card.type, card.label);
      next = added.edit(next);
      ids.set(card.id, added.id());
      known.set(sameCard(card.type, card.label), added.id());
    }
    for (const link of incoming.links) {
      const from = ids.get(link.from);
      const to = ids.get(link.to);
      if (from && to && from !== to) next = linkCards(from, to, link.relation)(next);
    }
    for (const card of incoming.cards) {
      const id = ids.get(card.id) as string;
      const values: Record<string, string> = { ...card.fields };
      if (card.status) values.status = card.status;
      if (card.horizon) values.horizon = card.horizon;
      for (const [column, value] of Object.entries(values)) {
        if (value.trim() && !COMPUTED_COLUMNS.has(column.toLowerCase())) next = setCardValue(id, column, value)(next);
      }
    }
    // A phase with the same name as one the plan has is the same phase.
    const named = new Set(current.phases.map((phase) => phase.name.trim().toLowerCase()));
    return addPhases(next, phases.filter((phase) => !named.has(phase.name.trim().toLowerCase())));
  };
};

// ---------- Taking it out ----------

/** The fields a card has, in the cards table's order: framework inputs, owner and custom fields. */
const fieldColumns = (graph: PlanGraph): string[] => {
  const skip = new Set(["id", "card", "status", "horizon", "spec"]);
  const ordered = (graph.columns ?? []).filter((column) => !skip.has(column.toLowerCase()));
  const extra = graph.cards.flatMap((card) => Object.keys(card.fields)).filter((key) => !ordered.includes(key));
  return [...ordered, ...new Set(extra)];
};

/** The plan's value as a spreadsheet: one row per card, its fields, and its score when it has one. */
export const exportCsv = (graph: PlanGraph): string => {
  const fields = fieldColumns(graph);
  const header = ["id", "type", "card", "status", "horizon", ...fields, "score"];
  const rows = graph.cards.map((card) => {
    const score = graph.scores[card.id]?.value;
    return [card.id, card.type, card.label, card.status ?? "", card.horizon ?? "", ...fields.map((field) => card.fields[field] ?? ""), score === null || score === undefined ? "" : String(Math.round(score * 100) / 100)];
  });
  return `${[header, ...rows].map((row) => row.map(encodeCell).join(",")).join("\n")}\n`;
};

/** graph.json: stable IDs, typed links and scores, for scripts and agents, with the files to restore from. */
export const exportGraphJson = (graph: PlanGraph, files: Record<string, string>): string =>
  `${JSON.stringify(
    {
      format: "syncrel-graph",
      version: 1,
      plan: { name: graph.meta.name, framework: graph.meta.framework },
      cards: graph.cards.map((card) => ({
        id: card.id,
        type: card.type,
        label: card.label,
        status: card.status,
        horizon: card.horizon,
        fields: card.fields,
        spec: card.spec,
        score: graph.scores[card.id] ? { value: graph.scores[card.id].value, rank: graph.scores[card.id].rank } : null,
      })),
      links: graph.links.map((link) => ({ id: link.id, from: link.from, to: link.to, relation: link.relation, ...(link.text ? { text: link.text } : {}) })),
      files: planFilesOf(files),
    },
    null,
    2,
  )}\n`;

const commentValue = (value: string): string => (/[\s"]/.test(value) ? `"${value.replace(/"/g, "'")}"` : value);

/** The map alone, for docs, slides and chat: the Map block, its title, and each card's fields as a comment. */
export const exportMermaid = (graph: PlanGraph): string => {
  const map = graph.mapText?.text.replace(/\n+$/, "") ?? "flowchart TD";
  const comments = graph.cards
    .map((card) => {
      const values = { ...(card.status ? { status: card.status } : {}), ...(card.horizon ? { horizon: card.horizon } : {}), ...card.fields };
      const pairs = Object.entries(values).map(([key, value]) => `${key.replace(/[^\w-]/g, "-")}=${commentValue(value)}`);
      return pairs.length ? `%% ${card.id} ${pairs.join(" ")}` : "";
    })
    .filter(Boolean);
  return `---\ntitle: ${graph.meta.name}\n---\n${map}\n${comments.length ? `${comments.join("\n")}\n` : ""}`;
};

/** The plan's files for a zip: everything in `.syncrel/`, under that folder. */
export const syncrelFiles = (files: Record<string, string>): Record<string, string> =>
  Object.fromEntries(
    Object.entries(files)
      .filter(([path]) => !path.startsWith("."))
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([path, text]) => [`.syncrel/${path}`, text]),
  );

/** "q3-product-strategy": a plan name as a file name. */
export const fileSlug = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "plan";
