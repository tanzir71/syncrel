// The outline's content: the plan as a tree (goal first, each card under the card that drives
// it), the cards not placed in the tree yet, and the Getting started checklist.

import type { EntityType } from "../../domain/types";
import { TYPE_ROWS, layoutParents } from "../../model/layout";
import type { Card, PlanGraph } from "../../model/types";
import { isGhostLabel } from "../../model/starts";

export interface OutlineNode {
  card: Card;
  children: OutlineNode[];
}

export interface Outline {
  roots: OutlineNode[];
  /** "Not linked yet": cards the tree has no place for, in plan order. */
  loose: Card[];
}

const isStructural = (card: Card): boolean => TYPE_ROWS[card.type] !== null;

/**
 * The tree follows the map's structure: a card sits under the card that drives it or hands off
 * to it. A goal always starts the tree. Everything else (feedback, notes, and cards with nothing
 * above or below them) is "Not linked yet", as in the design: a signal line is evidence, not a
 * place in the plan. Types switched off in the legend drop out, and their children move up to
 * the nearest shown ancestor.
 */
export const outlineOf = (graph: Pick<PlanGraph, "cards" | "links">, hidden: readonly EntityType[] = []): Outline => {
  const { cards, links } = graph;
  const byId = new Map(cards.map((card) => [card.id, card]));
  const parents = layoutParents(cards, links);
  const parentIds = new Set(parents.values());
  const inTree = (card: Card) => isStructural(card) && (card.type === "goal" || parents.has(card.id) || parentIds.has(card.id));
  const shown = (card: Card) => !hidden.includes(card.type);
  /** The nearest ancestor that is shown, or null at the top. */
  const shownParent = (id: string): string | null => {
    const seen = new Set<string>();
    let parent = parents.get(id) ?? null;
    while (parent !== null && !seen.has(parent)) {
      seen.add(parent);
      const card = byId.get(parent);
      if (card && shown(card)) return parent;
      parent = parents.get(parent) ?? null;
    }
    return null;
  };

  const nodes = new Map<string, OutlineNode>();
  for (const card of cards) if (shown(card) && inTree(card)) nodes.set(card.id, { card, children: [] });
  const roots: OutlineNode[] = [];
  // Children keep plan order.
  for (const node of nodes.values()) {
    const parent = shownParent(node.card.id);
    const parentNode = parent ? nodes.get(parent) : undefined;
    if (parentNode) parentNode.children.push(node);
    else roots.push(node);
  }
  // Goals first, then whatever lost its parent to the filter, by map row.
  roots.sort((a, b) => (TYPE_ROWS[a.card.type] ?? 9) - (TYPE_ROWS[b.card.type] ?? 9));
  const loose = cards.filter((card) => shown(card) && !inTree(card));
  return { roots, loose };
};

/** The ids of a card's ancestors in the tree, nearest first. */
export const ancestorsOf = (outline: Outline, id: string): string[] => {
  const path: string[] = [];
  const walk = (nodes: readonly OutlineNode[], trail: string[]): boolean => {
    for (const node of nodes) {
      if (node.card.id === id) {
        path.push(...[...trail].reverse());
        return true;
      }
      if (walk(node.children, [...trail, node.card.id])) return true;
    }
    return false;
  };
  walk(outline.roots, []);
  return path;
};

export interface OutlineRow {
  node: OutlineNode;
  /** 0 at the top of the tree. */
  depth: number;
  /** The row's parent card, or null at the top. */
  parent: string | null;
  /** Position among its siblings, from 1, and how many siblings there are. */
  position: number;
  siblings: number;
}

/** The rows as they show, top to bottom, skipping the children of collapsed cards. */
export const visibleRows = (outline: Outline, collapsed: ReadonlySet<string>): OutlineRow[] => {
  const rows: OutlineRow[] = [];
  const walk = (nodes: readonly OutlineNode[], depth: number, parent: string | null) => {
    nodes.forEach((node, index) => {
      rows.push({ node, depth, parent, position: index + 1, siblings: nodes.length });
      if (!collapsed.has(node.card.id)) walk(node.children, depth + 1, node.card.id);
    });
  };
  walk(outline.roots, 0, null);
  return rows;
};

const matches = (card: Card, query: string): boolean =>
  card.label.toLowerCase().includes(query) || card.id.toLowerCase() === query;

/**
 * The outline narrowed to cards whose name contains `query` (or whose ID is `query`), with the
 * cards above them kept so each match still shows where it sits.
 */
export const filterOutline = (outline: Outline, query: string): Outline => {
  const needle = query.trim().toLowerCase();
  if (!needle) return outline;
  const prune = (nodes: readonly OutlineNode[]): OutlineNode[] =>
    nodes.flatMap((node) => {
      const children = prune(node.children);
      return matches(node.card, needle) || children.length > 0 ? [{ card: node.card, children }] : [];
    });
  return { roots: prune(outline.roots), loose: outline.loose.filter((card) => matches(card, needle)) };
};

/** Every card in the outline, tree first, then the loose ones. */
export const outlineCards = (outline: Outline): Card[] => {
  const cards: Card[] = [];
  const walk = (nodes: readonly OutlineNode[]) => {
    for (const node of nodes) {
      cards.push(node.card);
      walk(node.children);
    }
  };
  walk(outline.roots);
  return [...cards, ...outline.loose];
};

export interface ChecklistStep {
  id: string;
  label: string;
  done: boolean;
}

/** Getting started: the five steps from an empty folder to a plan worth sharing (screen 05). */
export const gettingStarted = (graph: Pick<PlanGraph, "meta" | "cards" | "scores">, shared = false): ChecklistStep[] => {
  // A card still named with its first-run question isn't named yet.
  const has = (type: EntityType) => graph.cards.some((card) => card.type === type && !isGhostLabel(type, card.label));
  const features = graph.cards.filter((card) => card.type === "feature");
  const scored = features.length > 0 && features.every((card) => (graph.scores[card.id]?.value ?? null) !== null);
  const framework = graph.meta.framework;
  return [
    { id: "decide", label: "Choose what to decide", done: framework !== null && framework !== "none" },
    { id: "goal", label: "Name the goal", done: has("goal") },
    { id: "actor", label: "Map who it affects", done: has("actor") },
    { id: "score", label: "Score your features", done: scored },
    { id: "share", label: "Share a view link", done: shared },
  ];
};

/** Set when the person copies a view link (M9), so the checklist can tick its last step. */
export const SHARED_KEY = "syncrel.shared-link";
