// The words and marks the `.syncrel` files use, in one place for the parsers and writers.

import type { EntityStatus, EntityType, Horizon, RelationKind, TaskState } from "./types";

export const CARD_TYPES: readonly EntityType[] = ["goal", "actor", "impact", "feature", "deliverable", "feedback", "note"];

export const CARD_STATUSES: readonly EntityStatus[] = ["planned", "active", "done", "archived"];

export const HORIZONS: readonly Horizon[] = ["now", "next", "later"];

/** Mermaid shape names (new syntax) and the card type each one stands for. */
export const SHAPE_TYPES: Readonly<Record<string, EntityType>> = {
  circle: "goal",
  stadium: "actor",
  tri: "impact",
  rect: "feature",
  hex: "deliverable",
  flag: "feedback",
  doc: "note",
};

/** The shape Syncrel writes for each card type. */
export const TYPE_SHAPES: Readonly<Record<EntityType, string>> = {
  goal: "circle",
  actor: "stadium",
  impact: "tri",
  feature: "rect",
  deliverable: "hex",
  feedback: "flag",
  note: "doc",
};

/** Classic bracket pairs, longest opener first so `((` wins over `(`. */
export const CLASSIC_BRACKETS: readonly { open: string; close: string; type: EntityType }[] = [
  { open: "((", close: "))", type: "goal" },
  { open: "([", close: "])", type: "actor" },
  { open: "{{", close: "}}", type: "deliverable" },
  { open: ">", close: "]", type: "feedback" },
  { open: "[", close: "]", type: "feature" },
];

/** Mermaid arrows and the relation each one writes. */
export const ARROW_RELATIONS: Readonly<Record<string, RelationKind>> = {
  "-->": "drives",
  "--x": "blocks",
  "-.->": "signal",
  "==>": "handoff",
};

export const RELATION_ARROWS: Readonly<Record<RelationKind, string>> = {
  drives: "-->",
  blocks: "--x",
  signal: "-.->",
  handoff: "==>",
};

/** Task checkbox marks. */
export const TASK_MARKS: Readonly<Record<TaskState, string>> = {
  todo: " ",
  doing: "~",
  done: "x",
  blocked: "!",
};

export const MARK_STATES: Readonly<Record<string, TaskState>> = {
  " ": "todo",
  "~": "doing",
  x: "done",
  X: "done",
  "!": "blocked",
};

/** Cards table columns with a fixed meaning. Framework inputs and custom fields are the rest. */
export const KNOWN_COLUMNS = ["id", "card", "status", "horizon", "owner", "metric", "source", "weight", "spec"] as const;

/** The separator between parts of a list item: "2026-12-05 19:52 · Text". */
export const PART_SEPARATOR = " · ";

export const isCardType = (value: string): value is EntityType => (CARD_TYPES as readonly string[]).includes(value);

export const isCardStatus = (value: string): value is EntityStatus =>
  (CARD_STATUSES as readonly string[]).includes(value);

export const isHorizon = (value: string): value is Horizon => (HORIZONS as readonly string[]).includes(value);
