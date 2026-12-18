// The plan graph: what the viewer, the checks and the CLI work with.
// Built from the parsed files in src/format/ by src/model/graph.ts.

import type {
  Criterion,
  Decision,
  EntityStatus,
  EntityType,
  FormatIssue,
  FrameworkId,
  Horizon,
  LogEntry,
  LogItem,
  MapDirection,
  Phase,
  Question,
  RelationKind,
  ReviewNote,
  Rule,
  SpecFile,
  Task,
  TaskState,
} from "../format/types";

export type {
  Criterion,
  Decision,
  EntityStatus,
  EntityType,
  FormatIssue,
  FrameworkId,
  Horizon,
  LogEntry,
  LogItem,
  MapDirection,
  Phase,
  Question,
  RelationKind,
  ReviewNote,
  Rule,
  Task,
  TaskState,
};

/** A card: one node in the map, merged with its row in the cards table. */
export interface Card {
  id: string;
  type: EntityType;
  /** The map label. It wins over the table's `card` column. */
  label: string;
  /** null when the cell is empty (unanswered). */
  status: EntityStatus | null;
  horizon: Horizon | null;
  /**
   * Every other cell of the card's row, by column name: framework inputs (reach, impact…),
   * owner, metric, source, weight and custom fields. Empty cells are left out.
   */
  fields: Record<string, string>;
  /** Spec path relative to `.syncrel/`. */
  spec: string | null;
  /** Line of the node in `plan.md`, or null when the card is only in the table. */
  line: number | null;
  /** Line of the card's row in the cards table, or null when it has none. */
  rowLine: number | null;
  /** Where the person dragged it (`%% @pos`), or null. */
  pin: { x: number; y: number } | null;
}

/** A link between two cards: one arrow in the map. */
export interface Link {
  /** "F1-blocks-F4". Unique within a plan; a repeated arrow gets "#2", "#3". */
  id: string;
  from: string;
  to: string;
  relation: RelationKind;
  text?: string;
  line: number;
}

/** A spec file, without its raw lines. */
export type Spec = Omit<SpecFile, "source" | "issues">;

export type ScoreLevel = 0 | 1 | 2 | 3 | 4 | 5;

/** One framework input behind a score, with its plain-language reading. */
export interface ScoreInput {
  key: string;
  /** The term, for example "Reach". */
  label: string;
  /** The input asked as a question, for example "How many people does it reach?". */
  question: string;
  /** The cell as written ("80%"), or "" when unanswered. */
  raw: string;
  /** The parsed number, or null when unanswered or not a number. */
  value: number | null;
  /** The plain answer, for example "Fairly sure" or "about 12,000 people". */
  answer: string;
  /** The muted helper line, for example "Reach · people per quarter". */
  helper: string;
}

/** A piece of a plain-language sentence. Strong parts are the answers, shown in bold. */
export interface Phrase {
  text: string;
  strong?: boolean;
  /** The card a phrase names, so the viewer can colour it by type. */
  cardId?: string;
}

/** A card's score under the plan's framework. */
export interface CardScore {
  cardId: string;
  framework: FrameworkId;
  /** null when an input is missing: the card shows "Score it". */
  value: number | null;
  /** The 5-bar meter, by rank among scored cards of the same type: the top fifth gets five bars. */
  level: ScoreLevel;
  /** "Rank n of m" among scored cards of the same type; null when unscored. */
  rank: number | null;
  of: number;
  inputs: ScoreInput[];
  /** Labels of the inputs still unanswered. */
  missing: string[];
  /** The plain sentence built from the inputs, or why the card is not ranked yet. */
  sentence: Phrase[];
  /** The rank line's second half, for example "Best value for the effort so far". */
  standing: string;
  /** The arithmetic, for "Show the math": "12,000 × 2 × 80% ÷ 24 = 800". Empty when unscored. */
  math: string;
}

/** The plan's frontmatter and title. */
export interface PlanMeta {
  name: string;
  framework: FrameworkId | "none" | null;
  repo?: string;
  updated?: string;
  title?: string;
  /** Which way the map flows, from its `flowchart` line. */
  direction?: MapDirection;
  /** Person-weeks each roadmap horizon holds, from `capacity:`. */
  capacity?: number;
}

/** The Map block's text, for the source split: the lines between its fences. */
export interface MapText {
  /** The lines between the fences, joined with "\n". */
  text: string;
  /** The plan.md line of the first of them, so line 1 here is line `first` there. */
  first: number;
  /** The block has its closing ``` line, so it can be rewritten. */
  closed: boolean;
}

/** Everything in a `.syncrel` folder, as one graph. */
export interface PlanGraph {
  meta: PlanMeta;
  cards: Card[];
  links: Link[];
  phases: Phase[];
  decisions: Decision[];
  questions: Question[];
  specs: Spec[];
  log: LogEntry[];
  review: ReviewNote[];
  rules: Rule[];
  /** Scores by card id, for the cards the framework scores. */
  scores: Record<string, CardScore>;
  /** Problems found while reading, with file and line. */
  issues: FormatIssue[];
  /** The Map block's text, when plan.md has one. */
  mapText?: MapText;
  /** The cards table's columns, in order, as written. */
  columns?: string[];
}
