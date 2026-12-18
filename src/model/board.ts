// The Roadmap lens (screen 03): features and deliverables on a Now / Next / Later board, one
// lane per impact, with how much work each horizon holds and whether blocked cards come after
// what blocks them.

import type { Horizon } from "../format/types";
import { impactOf } from "./fields";
import { layoutParents } from "./layout";
import { fieldValue, parseNumber } from "./scores";
import type { Card, PlanGraph } from "./types";

export const HORIZONS: readonly Horizon[] = ["now", "next", "later"];

/** Person-weeks per horizon when the plan doesn't say. */
export const DEFAULT_CAPACITY = 40;

export type LaneMode = "impact" | "none";
export type BoardCards = "both" | "features" | "deliverables";

export interface BoardOptions {
  lanes: LaneMode;
  cards: BoardCards;
}

export const DEFAULT_BOARD: BoardOptions = { lanes: "impact", cards: "both" };

export interface BoardLane {
  /** "impact:I1", "impact:none" or "all". */
  key: string;
  impact: Card | null;
  /** Who the impact is for: the actors that drive it. */
  actors: Card[];
  cells: Record<Horizon, Card[]>;
}

export interface HorizonLoad {
  id: Horizon;
  /** Person-weeks of the cards placed there. */
  used: number;
  capacity: number;
  /** Features placed there with no effort yet. */
  unestimated: number;
}

/** after: the blocked card comes later, as it should. same: they share a horizon. before: it comes first. */
export type Sequence = "after" | "same" | "before";

export interface BlockCheck {
  linkId: string;
  blocker: Card;
  blocked: Card;
  sequence: Sequence;
}

export interface Board {
  horizons: HorizonLoad[];
  lanes: BoardLane[];
  /** Cards of the shown types with no horizon yet, by lane key. */
  unplanned: Array<{ card: Card; lane: string }>;
  checks: BlockCheck[];
  /** Cards placed on the board. */
  placed: number;
}

/** A card's effort in person-weeks, or null when it has none. */
export const effortOf = (card: Card): number | null => {
  const value = parseNumber(fieldValue(card.fields, "effort"));
  return value !== null && value > 0 ? value : null;
};

const shows = (card: Card, cards: BoardCards): boolean =>
  cards === "both" ? card.type === "feature" || card.type === "deliverable" : card.type === (cards === "features" ? "feature" : "deliverable");

const emptyCells = (): Record<Horizon, Card[]> => ({ now: [], next: [], later: [] });

/** Which lane a card belongs in. */
export const laneKeyOf = (graph: Pick<PlanGraph, "cards" | "links">, card: Card, lanes: LaneMode, parents = layoutParents(graph.cards, graph.links)): string =>
  lanes === "none" ? "all" : `impact:${impactOf(graph, card.id, parents)?.id ?? "none"}`;

/** Whether a blocked card comes after its blocker on the roadmap. */
export const sequenceOf = (blocker: Horizon, blocked: Horizon): Sequence => {
  const gap = HORIZONS.indexOf(blocked) - HORIZONS.indexOf(blocker);
  return gap > 0 ? "after" : gap === 0 ? "same" : "before";
};

export const roadmapBoard = (graph: Pick<PlanGraph, "cards" | "links" | "meta">, options: BoardOptions = DEFAULT_BOARD): Board => {
  const parents = layoutParents(graph.cards, graph.links);
  const shown = graph.cards.filter((card) => shows(card, options.cards));
  // Features before deliverables, then plan order.
  const ordered = [...shown].sort((a, b) => (a.type === b.type ? 0 : a.type === "feature" ? -1 : 1));
  const lanes = new Map<string, BoardLane>();
  const laneFor = (key: string): BoardLane => {
    let lane = lanes.get(key);
    if (!lane) {
      const impact = key.startsWith("impact:") ? (graph.cards.find((card) => `impact:${card.id}` === key) ?? null) : null;
      const actors = impact
        ? graph.links
            .filter((link) => link.to === impact.id && link.relation === "drives")
            .map((link) => graph.cards.find((card) => card.id === link.from))
            .filter((card): card is Card => card?.type === "actor")
        : [];
      lane = { key, impact, actors, cells: emptyCells() };
      lanes.set(key, lane);
    }
    return lane;
  };
  const unplanned: Board["unplanned"] = [];
  for (const card of ordered) {
    const key = laneKeyOf(graph, card, options.lanes, parents);
    const lane = laneFor(key);
    if (card.horizon) lane.cells[card.horizon].push(card);
    else unplanned.push({ card, lane: key });
  }
  // Lanes follow the plan's order of impacts; cards under no impact come last.
  const order = new Map(graph.cards.map((card, index) => [`impact:${card.id}`, index]));
  const sortedLanes = [...lanes.values()].sort((a, b) => (order.get(a.key) ?? Number.MAX_SAFE_INTEGER) - (order.get(b.key) ?? Number.MAX_SAFE_INTEGER));

  const capacity = graph.meta.capacity ?? DEFAULT_CAPACITY;
  const horizons = HORIZONS.map((id) => {
    const placed = shown.filter((card) => card.horizon === id);
    return {
      id,
      used: placed.reduce((sum, card) => sum + (effortOf(card) ?? 0), 0),
      capacity,
      unestimated: placed.filter((card) => card.type === "feature" && effortOf(card) === null).length,
    };
  });

  const onBoard = new Map(shown.filter((card) => card.horizon).map((card) => [card.id, card]));
  const checks: BlockCheck[] = [];
  for (const link of graph.links) {
    if (link.relation !== "blocks") continue;
    const blocker = onBoard.get(link.from);
    const blocked = onBoard.get(link.to);
    if (!blocker?.horizon || !blocked?.horizon || blocker.status === "done" || blocker.status === "archived") continue;
    checks.push({ linkId: link.id, blocker, blocked, sequence: sequenceOf(blocker.horizon, blocked.horizon) });
  }

  return { horizons, lanes: sortedLanes, unplanned, checks, placed: onBoard.size };
};
