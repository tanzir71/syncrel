// Edits to plan.md, as the viewer makes them. Each edit is a function from the file's text to
// its new text, written as "set this cell of row F1" or "add this line", so the writer can run it
// again on a newer file when the agent wrote in the meantime (ARCHITECTURE.md §6). Each touches
// as few lines as it can: a status is one cell of one row, a new card one node line and one row.

import type { EntityType, FrameworkId } from "../domain/types";
import { setFrontmatterValue } from "../format/frontmatter";
import { addEdge, addNode, removeEdge, removeNode, setMapBlockText, setNodeLabel, setNodeType } from "../format/mermaid";
import { addCardColumn, addCardRow, parsePlanSource, removeCardRow, setCardCell } from "../format/plan";
import { fromSource, toSource } from "../format/source";
import type { MapBlock, PlanFile, RelationKind, SourceText } from "../format/types";

/** An edit that can't apply to the file as it is now: the card or link it needs is gone. */
export class EditConflict extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EditConflict";
  }
}

export type PlanEdit = (text: string) => string;

type Step = (source: SourceText, plan: PlanFile) => SourceText;

/** Runs steps in order, reading the plan again between them, since each moves lines. */
const edit =
  (...steps: Step[]): PlanEdit =>
  (text) => {
    let source = toSource(text);
    for (const step of steps) source = step(source, parsePlanSource(source));
    return fromSource(source);
  };

const mapOf = (plan: PlanFile): MapBlock => {
  if (!plan.map) throw new EditConflict("plan.md has no map.");
  return plan.map;
};

const hasNode = (plan: PlanFile, id: string): boolean => plan.map?.nodes.some((node) => node.id === id) ?? false;
const rowOf = (plan: PlanFile, id: string) => plan.cards?.rows.find((row) => row.id === id);
const hasCard = (plan: PlanFile, id: string): boolean => hasNode(plan, id) || rowOf(plan, id) !== undefined;

const needCard = (plan: PlanFile, id: string): void => {
  if (!hasCard(plan, id)) throw new EditConflict(`${id} is no longer in the plan.`);
};

/** Renames a card: its map label, and the table's `card` cell when the table has that column. */
export const renameCard = (id: string, label: string): PlanEdit =>
  edit(
    (source, plan) => {
      needCard(plan, id);
      return hasNode(plan, id) ? setNodeLabel(source, mapOf(plan), id, label) : source;
    },
    (source, plan) => (rowOf(plan, id) && hasColumn(plan, "card") ? setCardCell(source, plan, id, "card", label) : source),
  );

/**
 * Sets one value of a card: status, horizon, owner or a framework answer. One cell of one row
 * changes. A card with no row yet gets one; a column the table lacks is added.
 */
export const setCardValue = (id: string, column: string, value: string): PlanEdit =>
  edit((source, plan) => {
    needCard(plan, id);
    if (rowOf(plan, id)) return setCardCell(source, plan, id, column, value);
    if (!value.trim()) return source;
    return addCardRow(source, plan, { id, [column]: value });
  });

/** Sets how the plan decides: the `framework:` line of the frontmatter, and nothing else. */
export const setFramework = (framework: FrameworkId | "none"): PlanEdit =>
  edit((source, plan) => setFrontmatterValue(source, plan.frontmatter, "framework", framework));

/**
 * Replaces the Map block's text, as the source split writes it: the lines between the fences
 * change and nothing else does.
 */
export const setMapText = (text: string): PlanEdit =>
  edit((source, plan) => {
    const map = mapOf(plan);
    try {
      return setMapBlockText(source, map, text);
    } catch (error) {
      throw new EditConflict(error instanceof Error ? error.message : String(error));
    }
  });

/** Changes a card's type: the shape on its map line. */
export const setCardType = (id: string, type: EntityType): PlanEdit =>
  edit((source, plan) => {
    if (!hasNode(plan, id)) throw new EditConflict(`${id} is no longer on the map.`);
    return setNodeType(source, mapOf(plan), id, type);
  });

/** IDs start with a letter for their type and count up: G1, A2, F12. */
export const ID_PREFIX: Record<EntityType, string> = {
  goal: "G",
  actor: "A",
  impact: "I",
  feature: "F",
  deliverable: "D",
  feedback: "R",
  note: "N",
};

/** The next free ID for a type: one more than the highest of that letter. */
export const nextCardId = (plan: Pick<PlanFile, "map" | "cards">, type: EntityType): string => {
  const prefix = ID_PREFIX[type];
  const ids = [...(plan.map?.nodes.map((node) => node.id) ?? []), ...(plan.cards?.rows.map((row) => row.id) ?? [])];
  const pattern = new RegExp(`^${prefix}(\\d+)$`);
  const highest = ids.reduce((max, id) => Math.max(max, Number(pattern.exec(id)?.[1] ?? 0)), 0);
  let number = highest + 1;
  while (ids.includes(`${prefix}${number}`)) number += 1;
  return `${prefix}${number}`;
};

export interface NewLink {
  /** The card already in the plan. */
  other: string;
  relation: RelationKind;
  /** true: the new card points at `other`; false: `other` points at the new card. */
  outgoing: boolean;
}

export interface AddedCard {
  edit: PlanEdit;
  /** The new card's ID, known once the edit has run. */
  id(): string;
}

/** Types that move through statuses; a new one starts as planned. */
const STARTS_PLANNED = new Set<EntityType>(["goal", "actor", "impact", "feature", "deliverable"]);

const hasColumn = (plan: PlanFile, name: string): boolean => plan.cards?.columns.some((column) => column.toLowerCase() === name) ?? false;

/**
 * Adds a card: one node line, one table row when the plan has a table (with its name and a
 * planned status, where the table has those columns), and its link.
 */
export const addCard = (type: EntityType, label: string, link?: NewLink): AddedCard => {
  let id = "";
  const run = edit(
    (source, plan) => {
      if (link) needCard(plan, link.other);
      id = nextCardId(plan, type);
      return addNode(source, mapOf(plan), { id, type, label });
    },
    (source, plan) => {
      if (!plan.cards) return source;
      const row: Record<string, string> = { id };
      if (hasColumn(plan, "card")) row.card = label;
      if (hasColumn(plan, "status") && STARTS_PLANNED.has(type)) row.status = "planned";
      return addCardRow(source, plan, row);
    },
    (source, plan) => {
      if (!link) return source;
      const [from, to] = link.outgoing ? [id, link.other] : [link.other, id];
      return addEdge(source, mapOf(plan), { from, to, relation: link.relation });
    },
  );
  return { edit: run, id: () => id };
};

/** Links two cards: one new line in the map. */
export const linkCards = (from: string, to: string, relation: RelationKind): PlanEdit =>
  edit((source, plan) => {
    needCard(plan, from);
    needCard(plan, to);
    const map = mapOf(plan);
    if (map.edges.some((edge) => edge.from === from && edge.to === to && edge.relation === relation)) return source;
    return addEdge(source, map, { from, to, relation });
  });

/** Removes one link. Other links written on the same line stay. */
export const unlinkCards = (from: string, to: string, relation: RelationKind): PlanEdit =>
  edit((source, plan) => {
    const map = mapOf(plan);
    const found = map.edges.find((edge) => edge.from === from && edge.to === to && edge.relation === relation);
    if (!found) throw new EditConflict(`That link is no longer in the plan.`);
    return removeEdge(source, map, found);
  });

/** Removes a card: its node, its links, its pin and its row. */
export const removeCard = (id: string): PlanEdit =>
  edit(
    (source, plan) => {
      needCard(plan, id);
      return hasNode(plan, id) ? removeNode(source, mapOf(plan), id) : source;
    },
    (source, plan) => removeCardRow(source, plan, id),
  );

/** Adds a field: one more column in the cards table, empty on every row. */
export const addField = (name: string): PlanEdit =>
  edit((source, plan) => {
    const column = name.trim();
    if (!column) throw new EditConflict("A field needs a name.");
    if (/[|\n]/.test(column)) throw new EditConflict("A field name can't contain a | or a line break.");
    if (!plan.cards) throw new EditConflict("plan.md has no cards table yet. Add a card first.");
    if (plan.cards.columns.some((existing) => existing.toLowerCase() === column.toLowerCase())) {
      throw new EditConflict(`The cards table already has a ${column} field.`);
    }
    return addCardColumn(source, plan, column);
  });

/** Sets how many person-weeks each roadmap horizon holds: the `capacity:` line. */
export const setCapacity = (personWeeks: number): PlanEdit =>
  edit((source, plan) => {
    if (!Number.isFinite(personWeeks) || personWeeks <= 0) throw new EditConflict("Capacity needs a number of person-weeks above zero.");
    return setFrontmatterValue(source, plan.frontmatter, "capacity", String(Math.round(personWeeks * 10) / 10));
  });
