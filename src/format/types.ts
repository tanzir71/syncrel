// Types for the files in a `.syncrel` folder, as parsed. Pure data, no DOM.
//
// Every parsed value remembers the line it came from (1-based, counted in its own file),
// so errors can say "plan.md line 14" and writers can change exactly one line.
// The files themselves are kept as lines (see SourceText), which is how writing an
// unchanged file gives back the same bytes.

import type { EntityStatus, EntityType, FrameworkId } from "../domain/types";

export type { EntityStatus, EntityType, FrameworkId };

/** One line of a file and the line ending that followed it ("" for the last line). */
export interface SourceLine {
  text: string;
  eol: "" | "\n" | "\r\n" | "\r";
}

/** A file split into lines. Joining `text + eol` for every line gives the original bytes. */
export interface SourceText {
  lines: SourceLine[];
  /** The ending to use for new lines: the first one found in the file, else "\n". */
  eol: "\n" | "\r\n" | "\r";
}

export type IssueSeverity = "error" | "warning";

/** A problem found while reading a file. Lines are 1-based. */
export interface FormatIssue {
  file: string;
  line: number;
  severity: IssueSeverity;
  message: string;
}

// Frontmatter ---------------------------------------------------------------------------

/** A `key: value` line. `value` is the raw text after the colon, trimmed, quotes kept. */
export interface FrontmatterEntry {
  key: string;
  value: string;
  line: number;
}

/** The block between the opening and closing `---` lines. */
export interface Frontmatter {
  entries: FrontmatterEntry[];
  /** Line of the opening `---`. */
  startLine: number;
  /** Line of the closing `---`. */
  endLine: number;
}

// The map (Mermaid subset) ---------------------------------------------------------------

/** Card links. Each maps to one Mermaid arrow: --> drives, --x blocks, -.-> signal, ==> handoff. */
export type RelationKind = "drives" | "blocks" | "signal" | "handoff";

export type MapDirection = "TD" | "TB" | "LR" | "RL" | "BT";

/** How a node was written: `ID@{ shape: …, label: "…" }` or the classic brackets. */
export type NodeSyntax = "shape" | "classic";

export interface MapNode {
  id: string;
  type: EntityType;
  label: string;
  /** The shape name as written (new syntax) or the bracket pair (classic syntax). */
  shape: string;
  syntax: NodeSyntax;
  line: number;
}

export interface MapEdge {
  from: string;
  to: string;
  relation: RelationKind;
  /** Optional edge text from `A -->|text| B`. */
  text?: string;
  line: number;
}

/** A `%% @pos <id> <x> <y>` comment: a card the person dragged. */
export interface MapPin {
  id: string;
  x: number;
  y: number;
  line: number;
}

/** A line inside the map block, kept verbatim. */
export interface MapLine {
  text: string;
  line: number;
}

export interface MapBlock {
  keyword: "flowchart" | "graph";
  direction: MapDirection;
  /** Line of the opening ```mermaid fence. */
  startLine: number;
  /** Line of the closing fence, or the last line of the file when it is missing. */
  endLine: number;
  /** False when the closing fence is missing. */
  closed: boolean;
  /** Line of `flowchart TD` (or `graph LR`…), or null when it is missing. */
  headerLine: number | null;
  nodes: MapNode[];
  edges: MapEdge[];
  pins: MapPin[];
  /** `%%` comments other than pins. */
  comments: MapLine[];
  /** Lines the subset does not recognise. They are kept and reported, never deleted. */
  unknown: MapLine[];
}

// The cards table -----------------------------------------------------------------------

export type Horizon = "now" | "next" | "later";

export interface CardRow {
  id: string;
  /** Cell text by column name, trimmed. An empty string means unanswered. */
  cells: Record<string, string>;
  line: number;
}

export interface CardsTable {
  /** Column names in file order. `id` is one of them. */
  columns: string[];
  headerLine: number;
  /** Line of the `|----|` separator row. */
  dividerLine: number;
  rows: CardRow[];
}

// Phases and tasks ----------------------------------------------------------------------

/** `[ ]` to do, `[~]` in progress, `[x]` done, `[!]` blocked. */
export type TaskState = "todo" | "doing" | "done" | "blocked";

/** One acceptance criterion under `- done when:`. */
export interface Criterion {
  done: boolean;
  text: string;
  line: number;
}

export interface Task {
  id: string;
  title: string;
  state: TaskState;
  line: number;
  doneWhen: Criterion[];
  /** Task ids from a nested `- blocked by: …` line. */
  blockedBy: string[];
}

export interface Phase {
  /** The number from `### <n> <name>`, as written ("2"). */
  number: string;
  name: string;
  line: number;
  /** The card id from a `card:` line. */
  card?: string;
  /** Phase numbers from an `after:` line. */
  after: string[];
  tasks: Task[];
}

// Decisions and questions ---------------------------------------------------------------

export interface Decision {
  /** "2026-12-05 19:52" or "2026-12-04", as written. */
  date: string;
  text: string;
  line: number;
}

export interface Question {
  answered: boolean;
  date: string;
  /** The task the question holds up, when it names one. */
  taskId?: string;
  text: string;
  options: string[];
  /** Indented lines below the item. */
  context: string[];
  line: number;
}

// Plan sections and the whole plan ------------------------------------------------------

export type SectionKind = "map" | "cards" | "phases" | "decisions" | "questions" | "other";

/** A `## ` section. Lines run from the heading to the line before the next `## `. */
export interface PlanSection {
  kind: SectionKind;
  heading: string;
  line: number;
  endLine: number;
}

/** `plan.md`, parsed. */
export interface PlanFile {
  source: SourceText;
  frontmatter: Frontmatter | null;
  /** Known frontmatter values. Unknown keys stay in `frontmatter.entries`. */
  plan: string;
  /** The `framework:` value as written. The model checks it against the framework list. */
  framework: string | null;
  repo?: string;
  updated?: string;
  /** The `# ` heading. */
  title?: string;
  sections: PlanSection[];
  map: MapBlock | null;
  cards: CardsTable | null;
  phases: Phase[];
  decisions: Decision[];
  questions: Question[];
  issues: FormatIssue[];
}

// The other files -----------------------------------------------------------------------

/** `specs/<ID>-<slug>.md`. The body is markdown, rendered by the viewer. */
export interface SpecFile {
  source: SourceText;
  /** Path relative to `.syncrel/`, for example `specs/SR-14-usage-billing.md`. */
  path: string;
  frontmatter: Frontmatter | null;
  id?: string;
  card?: string;
  status?: EntityStatus;
  /** The first `# ` heading. */
  title?: string;
  /** The markdown after the frontmatter. */
  body: string;
  /** Line in the file where `body` starts. */
  bodyLine: number;
  issues: FormatIssue[];
}

/** One `- Label: text` line in a log entry. */
export interface LogItem {
  label: string;
  text: string;
  line: number;
}

/** A `## <date time> · <author>` session in `log.md`. */
export interface LogEntry {
  date: string;
  author: string;
  items: LogItem[];
  line: number;
}

export interface LogFile {
  source: SourceText;
  entries: LogEntry[];
  issues: FormatIssue[];
}

/** `- [ ] <date time> · <subject> · <text> done: <reply>` in `review.md`. */
export interface ReviewNote {
  done: boolean;
  date: string;
  /** What the note is about: "Plan", "F2 Shareable trip plans", "Question 2.4". */
  subject: string;
  /** The note, for example "Send back: Where does 280 come from?". */
  text: string;
  /** What the agent wrote after "done:". */
  reply?: string;
  line: number;
}

export interface ReviewFile {
  source: SourceText;
  notes: ReviewNote[];
  issues: FormatIssue[];
}

/** `- [x] <id> · <label>` in `rules.md`. `[x]` turns the rule on. */
export interface Rule {
  id: string;
  on: boolean;
  label: string;
  line: number;
}

export interface RulesFile {
  source: SourceText;
  rules: Rule[];
  issues: FormatIssue[];
}
