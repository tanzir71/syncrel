// Edges on the map: orthogonal routes between cards, with rounded bends, end markers and
// labels placed as in the map screen (Figma 10:2). Pure geometry, so it can be tested.
//
// - Drives and hands-off links follow the map's flow: out of the bottom of one card, a bend
//   in the gap between rows, into the top of the next.
// - Blocks and signal links go across: out of the facing sides, straight when the cards line
//   up, with one jog when they don't.
// - A route that would cross another card tries the other shapes and keeps the cleanest.

import type { MapDirection } from "../../format/types";
import type { RelationKind } from "../../model/types";

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type LabelPlacement = "above" | "right" | "left";

export interface RouteLabel {
  /** Where the label anchors, and which way it sits from that point. */
  at: Point;
  placement: LabelPlacement;
}

export interface Route {
  points: Point[];
}

/** Space between a card and the start of its edge, and between the arrow tip and the next card. */
export const START_GAP = 4;
export const SIDE_GAP = 2;
export const END_GAP = 2;
export const BEND_RADIUS = 6;

/** Where a sideways edge leaves a card that doesn't line up with the other: 32px down, at most 8px from the bottom. */
const SIDE_TOP = 32;
const SIDE_BOTTOM = 8;
/** The straight sideways line sits this far into the cards' shared height (the header row). */
const SIDE_LINE = 40;

const bottom = (rect: Rect): number => rect.y + rect.height;
const right = (rect: Rect): number => rect.x + rect.width;
const centreX = (rect: Rect): number => rect.x + rect.width / 2;
const centreY = (rect: Rect): number => rect.y + rect.height / 2;
const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));

/** Flows along x for left-to-right maps: route as if top-down, then swap the axes back. */
const transpose = (rect: Rect): Rect => ({ x: rect.y, y: rect.x, width: rect.height, height: rect.width });
const swap = (point: Point): Point => ({ x: point.y, y: point.x });

/** Drops repeated points and points that sit in the middle of a straight run. */
const tidy = (points: Point[]): Point[] => {
  const unique = points.filter((point, index) => index === 0 || point.x !== points[index - 1].x || point.y !== points[index - 1].y);
  return unique.filter((point, index) => {
    if (index === 0 || index === unique.length - 1) return true;
    const before = unique[index - 1];
    const after = unique[index + 1];
    return !((before.x === point.x && point.x === after.x) || (before.y === point.y && point.y === after.y));
  });
};

/** Down (or up) out of one card, across in the gap, into the other. `bend` picks where the jog sits. */
const flowRoute = (from: Rect, to: Rect, bend: "middle" | "target" | "source"): Point[] | null => {
  // Only between cards in different rows: there has to be a gap to bend in.
  if (to.y < bottom(from) + 8 && bottom(to) > from.y - 8) return null;
  const down = to.y >= from.y;
  const sx = centreX(from);
  const tx = centreX(to);
  const sy = down ? bottom(from) + START_GAP : from.y - START_GAP;
  const ty = down ? to.y - END_GAP : bottom(to) + END_GAP;
  const gapStart = down ? bottom(from) : from.y;
  const gapEnd = down ? to.y : bottom(to);
  const step = down ? 24 : -24;
  const y =
    bend === "middle" ? (gapStart + gapEnd) / 2 : bend === "target" ? gapEnd - step : gapStart + step;
  return tidy([{ x: sx, y: sy }, { x: sx, y }, { x: tx, y }, { x: tx, y: ty }]);
};

/** Out of the facing sides: a straight line when the cards share enough height, else one jog. */
const sideRoute = (from: Rect, to: Rect): Point[] | null => {
  const toRight = to.x >= right(from);
  const toLeft = right(to) <= from.x;
  if (!toRight && !toLeft) return null;
  const sx = toRight ? right(from) + SIDE_GAP : from.x - SIDE_GAP;
  const tx = toRight ? to.x - END_GAP : right(to) + END_GAP;
  const top = Math.max(from.y, to.y);
  const shared = Math.min(bottom(from), bottom(to)) - top;
  if (shared >= 24) {
    const y = top + Math.min(SIDE_LINE, shared / 2);
    return [{ x: sx, y }, { x: tx, y }];
  }
  const sy = clamp(centreY(to), from.y + SIDE_TOP, bottom(from) - SIDE_BOTTOM);
  const ty = clamp(centreY(from), to.y + SIDE_TOP, bottom(to) - SIDE_BOTTOM);
  const mid = toRight ? (right(from) + to.x) / 2 : (from.x + right(to)) / 2;
  return tidy([{ x: sx, y: sy }, { x: mid, y: sy }, { x: mid, y: ty }, { x: tx, y: ty }]);
};

/** Around the row: down out of both cards, along under everything between them. */
const underRoute = (from: Rect, to: Rect, obstacles: readonly Rect[]): Point[] => {
  const lowX = Math.min(from.x, to.x);
  const highX = Math.max(right(from), right(to));
  const lowY = Math.min(from.y, to.y);
  const between = obstacles.filter((rect) => rect.x < highX && right(rect) > lowX && rect.y < Math.max(bottom(from), bottom(to)) && bottom(rect) > lowY);
  const y = Math.max(bottom(from), bottom(to), ...between.map(bottom)) + 20;
  const lean = centreX(to) >= centreX(from) ? 1 : -1;
  const sx = centreX(from) + lean * 40;
  const tx = centreX(to) - lean * 40;
  return [{ x: sx, y: bottom(from) + START_GAP }, { x: sx, y }, { x: tx, y }, { x: tx, y: bottom(to) + END_GAP }];
};

/** How many other cards a route passes through. */
export const crossings = (points: readonly Point[], obstacles: readonly Rect[]): number => {
  let count = 0;
  for (const rect of obstacles) {
    const hit = points.some((point, index) => {
      if (index === 0) return false;
      const a = points[index - 1];
      const minX = Math.min(a.x, point.x);
      const maxX = Math.max(a.x, point.x);
      const minY = Math.min(a.y, point.y);
      const maxY = Math.max(a.y, point.y);
      return maxX > rect.x && minX < right(rect) && maxY > rect.y && minY < bottom(rect);
    });
    if (hit) count += 1;
  }
  return count;
};

/** About how wide an edge label is: 11px Inter, 6px padding a side, and the Blocks icon. */
export const labelWidth = (relation: RelationKind, text: string): number => Math.ceil(text.length * 6.2) + 12 + (relation === "blocks" ? 15 : 0);

const LABEL_HEIGHT = 18;

/**
 * The label's spot: above the longest level stretch, or beside the longest upright one, at its
 * middle. Null when the route has no stretch long enough to hold it, except for Blocks, which
 * is always labelled.
 */
export const labelFor = (relation: RelationKind, points: readonly Point[], width: number): RouteLabel | null => {
  let best = { length: -1, index: 1 };
  points.forEach((point, index) => {
    if (index === 0) return;
    const a = points[index - 1];
    const length = Math.abs(point.x - a.x) + Math.abs(point.y - a.y);
    if (length > best.length) best = { length, index };
  });
  const a = points[best.index - 1];
  const b = points[best.index];
  if (!a || !b) return null;
  const level = a.y === b.y;
  const room = best.length >= (level ? width : LABEL_HEIGHT + 8);
  if (!room && relation !== "blocks") return null;
  if (level) return { at: { x: (a.x + b.x) / 2, y: a.y - 8 }, placement: "above" };
  const mid = (a.y + b.y) / 2;
  return relation === "handoff" ? { at: { x: a.x - 14, y: mid }, placement: "left" } : { at: { x: a.x + 6, y: mid }, placement: "right" };
};

/** Routes one edge. `obstacles` are the other cards on the map. */
export const routeEdge = (
  relation: RelationKind,
  from: Rect,
  to: Rect,
  obstacles: readonly Rect[],
  direction: MapDirection = "TD",
): Route => {
  const sideways = direction === "LR" || direction === "RL";
  const f = sideways ? transpose(from) : from;
  const t = sideways ? transpose(to) : to;
  const others = sideways ? obstacles.map(transpose) : obstacles;
  const across = relation === "blocks" || relation === "signal";
  const side = sideRoute(f, t);
  const flows = (["middle", "target", "source"] as const).map((bend) => flowRoute(f, t, bend));
  const under = underRoute(f, t, others);
  const candidates = (across ? [side, ...flows, under] : [...flows, side, under]).filter(
    (points): points is Point[] => points !== null,
  );
  let best = candidates[0];
  let fewest = crossings(best, others);
  for (const points of candidates.slice(1)) {
    if (fewest === 0) break;
    const count = crossings(points, others);
    if (count < fewest) {
      best = points;
      fewest = count;
    }
  }
  return { points: sideways ? best.map(swap) : best };
};

/** SVG path data for an orthogonal route, with rounded bends. */
export const pathData = (points: readonly Point[], radius = BEND_RADIUS): string => {
  if (points.length === 0) return "";
  const round = (value: number) => Math.round(value * 100) / 100;
  let data = `M ${round(points[0].x)} ${round(points[0].y)}`;
  for (let index = 1; index < points.length; index += 1) {
    const point = points[index];
    const next = points[index + 1];
    if (!next) {
      data += ` L ${round(point.x)} ${round(point.y)}`;
      break;
    }
    const before = points[index - 1];
    const inLength = Math.abs(point.x - before.x) + Math.abs(point.y - before.y);
    const outLength = Math.abs(next.x - point.x) + Math.abs(next.y - point.y);
    const r = Math.min(radius, inLength / 2, outLength / 2);
    const inDir = { x: Math.sign(point.x - before.x), y: Math.sign(point.y - before.y) };
    const outDir = { x: Math.sign(next.x - point.x), y: Math.sign(next.y - point.y) };
    data += ` L ${round(point.x - inDir.x * r)} ${round(point.y - inDir.y * r)}`;
    data += ` Q ${round(point.x)} ${round(point.y)} ${round(point.x + outDir.x * r)} ${round(point.y + outDir.y * r)}`;
  }
  return data;
};

export type EndMarker = "arrow" | "dot" | "diamond";

export const END_MARKERS: Record<RelationKind, EndMarker> = {
  drives: "arrow",
  blocks: "arrow",
  signal: "dot",
  handoff: "diamond",
};

/** The end marker drawn at the route's last point, pointing along its last segment. */
export const markerPath = (marker: EndMarker, points: readonly Point[]): string => {
  const tip = points[points.length - 1];
  const before = points[points.length - 2] ?? tip;
  const d = { x: Math.sign(tip.x - before.x), y: Math.sign(tip.y - before.y) };
  const n = { x: -d.y, y: d.x };
  const at = (along: number, across: number) => `${Math.round((tip.x - d.x * along + n.x * across) * 100) / 100} ${Math.round((tip.y - d.y * along + n.y * across) * 100) / 100}`;
  if (marker === "arrow") return `M ${at(6, 5)} L ${at(0, 0)} L ${at(6, -5)}`;
  if (marker === "diamond") return `M ${at(0, 0)} L ${at(5, 3.5)} L ${at(10, 0)} L ${at(5, -3.5)} Z`;
  const r = 4;
  return `M ${at(0, 0)} m ${-r} 0 a ${r} ${r} 0 1 0 ${2 * r} 0 a ${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
};

/** What hovering an edge says: "Usage-based billing blocks Linear-ready engineering export". */
export const edgeSentence = (relation: RelationKind, from: string, to: string): string => {
  const verb = { drives: "drives", blocks: "blocks", signal: "is a signal for", handoff: "hands off to" }[relation];
  return `${from} ${verb} ${to}`;
};
