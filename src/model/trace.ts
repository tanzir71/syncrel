// Trace a path: from a card up to its goal and down to what ships, and the
// "why this card exists" sentence built from that chain.

import { layoutParents } from "./layout";
import type { Card, Link, Phrase, PlanGraph } from "./types";

export interface Trace {
  cardId: string;
  /** From the goal down to the card's parent: one chain, first parent at each step. */
  up: string[];
  /** What the card leads to, through drives and hands-off-to links, nearest first. */
  down: string[];
  /** Every card on the path in order: up, the card, down. */
  path: string[];
  /** Links along the path. */
  links: string[];
}

const carriesStructure = (link: Link): boolean => link.relation === "drives" || link.relation === "handoff";

export const traceCard = (graph: Pick<PlanGraph, "cards" | "links">, cardId: string): Trace => {
  const byId = new Map(graph.cards.map((card) => [card.id, card]));
  if (!byId.has(cardId)) throw new Error(`${cardId} is not in the plan.`);
  const parents = layoutParents(graph.cards, graph.links);
  const linkIds: string[] = [];
  const linkBetween = (from: string, to: string): Link | undefined =>
    graph.links.find((link) => link.from === from && link.to === to && carriesStructure(link));

  const up: string[] = [];
  const seen = new Set([cardId]);
  for (let current = cardId, parent = parents.get(current); parent && !seen.has(parent); parent = parents.get(current)) {
    up.unshift(parent);
    seen.add(parent);
    const link = linkBetween(parent, current);
    if (link) linkIds.unshift(link.id);
    current = parent;
  }

  const down: string[] = [];
  const queue = [cardId];
  while (queue.length > 0) {
    const current = queue.shift() as string;
    for (const link of graph.links) {
      if (link.from !== current || !carriesStructure(link) || seen.has(link.to)) continue;
      seen.add(link.to);
      down.push(link.to);
      linkIds.push(link.id);
      queue.push(link.to);
    }
  }
  return { cardId, up, down, path: [...up, cardId, ...down], links: linkIds };
};

/** A label inside a sentence: "Usage-based billing" reads "usage-based billing"; "SSO…" stays. */
export const inSentence = (label: string): string =>
  label.length > 1 && /^[A-Z][a-z]/.test(label) ? label[0].toLowerCase() + label.slice(1) : label;

const named = (card: Card, prefix = ""): Phrase => ({ text: `${prefix}${inSentence(card.label)}`, cardId: card.id });

/**
 * "To expand enterprise revenue, enterprise admins need faster self-serve upgrades. So we
 * build usage-based billing, which ships as the metered events API."
 * Feedback and notes have no chain, so they get an empty sentence.
 */
export const whyItExists = (graph: Pick<PlanGraph, "cards" | "links">, cardId: string): Phrase[] => {
  const trace = traceCard(graph, cardId);
  const byId = new Map(graph.cards.map((card) => [card.id, card]));
  const card = byId.get(cardId) as Card;
  if (card.type === "feedback" || card.type === "note") return [];
  if (card.type === "goal") return [{ text: card.label, cardId: card.id }, { text: " is a goal. Everything under it serves it." }];
  const chain = [...trace.up, cardId].map((id) => byId.get(id) as Card);
  const first = (type: Card["type"]) => chain.find((item) => item.type === type);
  const goal = first("goal");
  const actor = first("actor");
  const impact = first("impact");
  const feature = first("feature");
  const deliverable =
    card.type === "deliverable"
      ? card
      : card.type === "feature"
        ? trace.down.map((id) => byId.get(id) as Card).find((item) => item.type === "deliverable")
        : undefined;

  const phrases: Phrase[] = [];
  if (goal) {
    phrases.push({ text: "To " }, named(goal), { text: ", " });
    if (actor && impact) phrases.push(named(actor), { text: " need " }, named(impact), { text: "." });
    else if (impact) phrases.push({ text: "we need " }, named(impact), { text: "." });
    else if (actor) phrases.push({ text: "we serve " }, named(actor), { text: "." });
    else phrases.push({ text: "this is where it starts." });
  } else if (actor && impact) {
    phrases.push({ text: `${actor.label} need ` }, named(impact), { text: "." });
  }
  if (feature) {
    if (phrases.length > 0) phrases.push({ text: " " });
    phrases.push({ text: phrases.length > 0 ? "So we build " : "We build " }, named(feature));
    if (deliverable) phrases.push({ text: ", which ships as " }, named(deliverable, "the "));
    phrases.push({ text: "." });
  } else if (deliverable) {
    if (phrases.length > 0) phrases.push({ text: " " });
    phrases.push({ text: "It ships as " }, named(deliverable, "the "), { text: "." });
  }
  // Capitalise a sentence that starts with a label.
  if (phrases[0] && /^[a-z]/.test(phrases[0].text)) phrases[0] = { ...phrases[0], text: phrases[0].text[0].toUpperCase() + phrases[0].text.slice(1) };
  return phrases;
};
