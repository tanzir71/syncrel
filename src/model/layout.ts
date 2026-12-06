// Where cards sit on the map. Deterministic: the same plan always lays out the same way.
//
// - Rows by type: goal, actor, impact, feature, deliverable.
// - Each card hangs under the card that drives it (or hands off to it), and siblings are
//   centred under their parent.
// - Feedback and notes sit beside the card they link to; unlinked ones sit after the rest.
// - `%% @pos` pins win.

import type { MapDirection } from "../format/types";
import type { Card, EntityType, Link, PlanGraph } from "./types";

export const CARD_WIDTH = 224;
/** A typical card's height, used to space cards along a row in left-to-right maps. */
export const CARD_HEIGHT = 104;
export const CARD_GAP = 56;
/** Distance between the tops of two rows in a top-down map. */
export const ROW_PITCH = 152;
/** Distance between the left edges of two columns in a left-to-right map. */
export const COLUMN_PITCH = CARD_WIDTH + 96;

export interface Point {
  x: number;
  y: number;
}

export interface Layout {
  /** Top-left corner of each card. */
  positions: Record<string, Point>;
  width: number;
  height: number;
}

export const TYPE_ROWS: Record<EntityType, number | null> = {
  goal: 0,
  actor: 1,
  impact: 2,
  feature: 3,
  deliverable: 4,
  feedback: null,
  note: null,
};

const isStructural = (card: Card): boolean => TYPE_ROWS[card.type] !== null;
const carriesStructure = (link: Link): boolean => link.relation === "drives" || link.relation === "handoff";

interface Node {
  card: Card;
  row: number;
  children: Node[];
  /** Feedback and notes placed beside this card. */
  beside: Card[];
  /** Width of the whole subtree. */
  span: number;
  /** Where the card sits from the left edge of its subtree. */
  offset: number;
  /** Where its children start, from the card's left edge (negative when they reach further left). */
  childStart: number;
}

/** The card each card hangs under: the closest-row card that drives or hands off to it. */
export const layoutParents = (cards: readonly Card[], links: readonly Link[]): Map<string, string> => {
  const byId = new Map(cards.map((card) => [card.id, card]));
  const parents = new Map<string, string>();
  for (const card of cards) {
    const row = TYPE_ROWS[card.type];
    if (row === null || row === 0) continue;
    let best: { id: string; row: number } | null = null;
    for (const link of links) {
      if (link.to !== card.id || !carriesStructure(link)) continue;
      const from = byId.get(link.from);
      const fromRow = from ? TYPE_ROWS[from.type] : null;
      if (fromRow === null || fromRow === undefined || fromRow >= row) continue;
      if (!best || fromRow > best.row) best = { id: link.from, row: fromRow };
    }
    if (best) parents.set(card.id, best.id);
  }
  return parents;
};

/** The structural card a feedback or note card belongs beside, if any. */
const besideTarget = (card: Card, links: readonly Link[], byId: Map<string, Card>): string | null => {
  for (const link of links) {
    const other = link.from === card.id ? link.to : link.to === card.id ? link.from : null;
    const target = other ? byId.get(other) : undefined;
    if (target && isStructural(target)) return target.id;
  }
  return null;
};

/** Lays out the map. Coordinates are in map units; (0, 0) is the top-left of the first card. */
export const layoutGraph = (graph: Pick<PlanGraph, "cards" | "links">, direction: MapDirection = "TD"): Layout => {
  const sideways = direction === "LR" || direction === "RL";
  const along = sideways ? CARD_HEIGHT : CARD_WIDTH;
  const pitch = sideways ? COLUMN_PITCH : ROW_PITCH;
  const { cards, links } = graph;
  const byId = new Map(cards.map((card) => [card.id, card]));
  const parents = layoutParents(cards, links);
  const nodes = new Map<string, Node>();
  const loose: Card[] = [];
  let deepest = 0;

  for (const card of cards) {
    const row = TYPE_ROWS[card.type];
    if (row === null) continue;
    deepest = Math.max(deepest, row);
    nodes.set(card.id, { card, row, children: [], beside: [], span: along, offset: 0, childStart: 0 });
  }
  for (const card of cards) {
    if (isStructural(card)) continue;
    const target = besideTarget(card, links, byId);
    const node = target ? nodes.get(target) : undefined;
    if (node) node.beside.push(card);
    else loose.push(card);
  }
  // Children in the order their links appear in the map.
  const roots: Node[] = [];
  const placed = new Set<string>();
  for (const link of links) {
    const parentId = parents.get(link.to);
    if (parentId !== link.from || placed.has(link.to)) continue;
    const child = nodes.get(link.to);
    const parent = nodes.get(parentId);
    if (child && parent) {
      parent.children.push(child);
      placed.add(link.to);
    }
  }
  for (const node of nodes.values()) if (!parents.has(node.card.id)) roots.push(node);
  roots.sort((a, b) => a.row - b.row || cards.indexOf(a.card) - cards.indexOf(b.card));

  // A card sits midway between its first and last child cards; beside cards extend to
  // its right. Positions here are relative to the left edge of the children.
  const measure = (node: Node): number => {
    let start = 0;
    let first = 0;
    let last = 0;
    node.children.forEach((child, index) => {
      measure(child);
      const centre = start + child.offset + along / 2;
      if (index === 0) first = centre;
      last = centre;
      start += child.span + CARD_GAP;
    });
    const groupEnd = node.children.length > 0 ? start - CARD_GAP : 0;
    const cardX = node.children.length > 0 ? (first + last) / 2 - along / 2 : 0;
    const blockRight = cardX + along + node.beside.length * (along + CARD_GAP);
    const left = Math.min(0, cardX);
    const right = Math.max(groupEnd, blockRight);
    node.offset = cardX - left;
    node.childStart = -cardX;
    node.span = right - left;
    return node.span;
  };

  const along_: Record<string, number> = {};
  const rowOf: Record<string, number> = {};
  const place = (node: Node, start: number): void => {
    const at = start + node.offset;
    along_[node.card.id] = at;
    rowOf[node.card.id] = node.row;
    node.beside.forEach((card, index) => {
      along_[card.id] = at + (index + 1) * (along + CARD_GAP);
      rowOf[card.id] = node.row;
    });
    let cursor = at + node.childStart;
    for (const child of node.children) {
      place(child, cursor);
      cursor += child.span + CARD_GAP;
    }
  };

  let cursor = 0;
  for (const root of roots) {
    measure(root);
    place(root, cursor);
    cursor += root.span + CARD_GAP;
  }
  for (const card of loose) {
    along_[card.id] = cursor;
    rowOf[card.id] = deepest;
    cursor += along + CARD_GAP;
  }

  const positions: Record<string, Point> = {};
  for (const card of cards) {
    const a = along_[card.id] ?? 0;
    const r = (rowOf[card.id] ?? 0) * pitch;
    positions[card.id] = card.pin ? { ...card.pin } : sideways ? { x: r, y: a } : { x: a, y: r };
  }
  if (direction === "RL" || direction === "BT") {
    const far = Math.max(0, ...Object.values(positions).map((point) => (direction === "RL" ? point.x : point.y)));
    for (const card of cards) {
      if (card.pin) continue;
      const point = positions[card.id];
      positions[card.id] = direction === "RL" ? { x: far - point.x, y: point.y } : { x: point.x, y: far - point.y };
    }
  }
  const points = Object.values(positions);
  return {
    positions,
    width: points.length ? Math.max(...points.map((point) => point.x)) + CARD_WIDTH : 0,
    height: points.length ? Math.max(...points.map((point) => point.y)) + CARD_HEIGHT : 0,
  };
};

/** Divisor inputs: the "work" axis of the score matrix. */
const WORK_INPUT = ["effort", "jobSize", "duration"];

export interface MatrixPoint {
  id: string;
  /** The score inputs other than effort, multiplied out (reach × impact × confidence for RICE). */
  value: number;
  effort: number;
  /** 0 to 1 along "More value" and "More work". */
  x: number;
  y: number;
}

/**
 * The score matrix: scored cards by value against effort. Only frameworks whose score
 * divides by an effort-like input have one.
 */
export const matrixPoints = (graph: Pick<PlanGraph, "scores">): MatrixPoint[] => {
  const raw: Omit<MatrixPoint, "x" | "y">[] = [];
  for (const score of Object.values(graph.scores)) {
    if (score.value === null) continue;
    const work = score.inputs.find((input) => WORK_INPUT.includes(input.key));
    if (!work || work.value === null) continue;
    raw.push({ id: score.cardId, value: score.value * work.value, effort: work.value });
  }
  const maxValue = Math.max(0, ...raw.map((point) => point.value)) || 1;
  const maxEffort = Math.max(0, ...raw.map((point) => point.effort)) || 1;
  return raw.map((point) => ({ ...point, x: point.value / maxValue, y: point.effort / maxEffort }));
};
