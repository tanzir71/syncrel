// What the map draws: the cards where the layout puts them, then the edges between them,
// routed around the cards' real heights. Types switched off in the legend drop out with their
// edges; the rest stay where they were.

import type { EntityType } from "../../domain/types";
import { CARD_HEIGHT, CARD_WIDTH, type Layout } from "../../model/layout";
import { isGhostLabel } from "../../model/starts";
import type { Card, Link, PlanGraph } from "../../model/types";
import { RELATION_LABELS, edgeLabel } from "../ui/controls";
import { entityCard } from "../ui/entity-card";
import { attrs, esc } from "../ui/html";
import { cardData } from "./cards";
import { END_MARKERS, type Rect, type RouteLabel, edgeSentence, labelFor, labelWidth, markerPath, pathData, routeEdge } from "./edges";

export interface Scene {
  /** Where each shown card sits, with its measured height. */
  rects: Map<string, Rect>;
  /** The box around every shown card. */
  bounds: Rect;
}

/** Blocks is always labelled; signal and hands-off carry their relation; any link can carry its own text. */
const labelText = (link: Link): string | null => {
  if (link.text) return link.text;
  return link.relation === "drives" ? null : RELATION_LABELS[link.relation];
};

const shownCards = (graph: PlanGraph, hidden: readonly EntityType[]): Card[] => graph.cards.filter((card) => !hidden.includes(card.type));

/** Draws the cards. Edges come after, once the cards' heights are known. */
export const drawCards = (world: HTMLElement, graph: PlanGraph, layout: Layout, hidden: readonly EntityType[], selected: string | null): void => {
  const place = (card: Card) => layout.positions[card.id] ?? { x: 0, y: 0 };
  // Tab follows the screen: the cards are drawn row by row, each row from left to right.
  const cards = shownCards(graph, hidden)
    .sort((a, b) => place(a).y - place(b).y || place(a).x - place(b).x)
    .map((card) => {
      const at = place(card);
      // A card still named with its first-run question is drawn as a ghost until it gets a name.
      const className = isGhostLabel(card.type, card.label) ? "map-card is-ghost" : "map-card";
      const html = entityCard(cardData(card, graph), { selected: card.id === selected, interactive: true, className });
      return `<div class="map-card-slot" data-card-slot="${esc(card.id)}" style="left:${at.x}px;top:${at.y}px">${html}</div>`;
    })
    .join("");
  world.innerHTML = `<svg class="map-edges" aria-hidden="true"></svg><div class="map-labels" aria-hidden="true"></div><div class="map-cards">${cards}</div><ul class="sr-only map-link-list" aria-label="Links"></ul>`;
};

/** Each shown card's box, from the layout and the card's rendered height. */
export const measureCards = (world: HTMLElement, layout: Layout): Map<string, Rect> => {
  const rects = new Map<string, Rect>();
  for (const slot of world.querySelectorAll<HTMLElement>("[data-card-slot]")) {
    const id = slot.dataset.cardSlot as string;
    const at = layout.positions[id] ?? { x: 0, y: 0 };
    const card = slot.firstElementChild as HTMLElement | null;
    rects.set(id, { x: at.x, y: at.y, width: CARD_WIDTH, height: card?.offsetHeight || CARD_HEIGHT });
  }
  return rects;
};

export const boundsOf = (rects: Map<string, Rect>): Rect => {
  const all = [...rects.values()];
  if (all.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
  const x = Math.min(...all.map((rect) => rect.x));
  const y = Math.min(...all.map((rect) => rect.y));
  return {
    x,
    y,
    width: Math.max(...all.map((rect) => rect.x + rect.width)) - x,
    height: Math.max(...all.map((rect) => rect.y + rect.height)) - y,
  };
};

const PLACEMENT_TRANSFORM: Record<RouteLabel["placement"], string> = {
  above: "translate(-50%, -100%)",
  right: "translate(0, -50%)",
  left: "translate(-100%, -50%)",
};

/** Routes and draws the edges between shown cards, with their labels and spoken sentences. */
export const drawEdges = (world: HTMLElement, graph: PlanGraph, rects: Map<string, Rect>): void => {
  const svg = world.querySelector<SVGSVGElement>(".map-edges");
  const labels = world.querySelector<HTMLElement>(".map-labels");
  const list = world.querySelector<HTMLElement>(".map-link-list");
  if (!svg || !labels || !list) return;
  const names = new Map(graph.cards.map((card) => [card.id, card.label]));
  const paths: string[] = [];
  const tags: string[] = [];
  const sentences: string[] = [];
  for (const link of graph.links) {
    const from = rects.get(link.from);
    const to = rects.get(link.to);
    if (!from || !to || link.from === link.to) continue;
    const obstacles = [...rects.entries()].filter(([id]) => id !== link.from && id !== link.to).map(([, rect]) => rect);
    const route = routeEdge(link.relation, from, to, obstacles, graph.meta.direction);
    const d = pathData(route.points);
    const sentence = edgeSentence(link.relation, names.get(link.from) ?? link.from, names.get(link.to) ?? link.to);
    sentences.push(`<li>${esc(sentence)}</li>`);
    paths.push(
      `<g${attrs({ class: `edge edge-${link.relation}`, "data-link-id": link.id, "data-sentence": sentence })}>` +
        `<path class="edge-hit" d="${d}"/><path class="edge-line" d="${d}"/><path class="edge-end edge-end-${END_MARKERS[link.relation]}" d="${markerPath(END_MARKERS[link.relation], route.points)}"/></g>`,
    );
    const text = labelText(link);
    const label = text ? labelFor(link.relation, route.points, labelWidth(link.relation, text)) : null;
    if (text && label) {
      const { at, placement } = label;
      tags.push(
        `<div class="map-edge-label" data-link-id="${esc(link.id)}" style="left:${at.x}px;top:${at.y}px;transform:${PLACEMENT_TRANSFORM[placement]}">${edgeLabel(link.relation, text)}</div>`,
      );
    }
  }
  const bounds = boundsOf(rects);
  svg.setAttribute("width", String(Math.max(1, bounds.x + bounds.width)));
  svg.setAttribute("height", String(Math.max(1, bounds.y + bounds.height)));
  svg.innerHTML = paths.join("");
  labels.innerHTML = tags.join("");
  list.innerHTML = sentences.join("");
};
