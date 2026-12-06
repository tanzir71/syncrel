// From a plan card to what its card on the map shows: status, one metric, the score and,
// for feedback and notes, where it came from.

import type { Card, PlanGraph } from "../../model/types";
import type { EntityCardData } from "../ui/entity-card";

/** "3" reads "+3"; a weight that already has a sign keeps it. */
export const weightLabel = (weight: string | undefined): string | undefined => {
  const text = weight?.trim();
  if (!text) return undefined;
  return /^[+-]/.test(text) || !/^\d/.test(text) ? text : `+${text}`;
};

export const cardData = (card: Card, graph: Pick<PlanGraph, "links" | "scores">): EntityCardData => {
  const score = graph.scores[card.id];
  const links = graph.links.filter((link) => link.from === card.id || link.to === card.id).length;
  const data: EntityCardData = { id: card.id, type: card.type, title: card.label, links };
  if (card.status) data.status = card.status;
  const metric = card.fields.metric ?? card.fields.value;
  if (metric && card.type !== "feedback" && card.type !== "note") data.metric = metric;
  if (score) data.score = score.value === null ? null : { value: score.value, level: score.level };
  if (card.type === "feedback") {
    const weight = weightLabel(card.fields.weight);
    if (weight) data.weight = weight;
    if (card.fields.source) data.source = card.fields.source;
  }
  if (card.type === "note" && card.fields.owner) data.source = card.fields.owner;
  return data;
};
