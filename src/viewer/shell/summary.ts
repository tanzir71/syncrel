// Numbers and words the shell shows about the open plan: lens counts, legend counts,
// the people on it, and "updated 4s ago".

import type { EntityType } from "../../domain/types";
import type { PlanGraph } from "../../model/types";
import type { LensId } from "../../store/app-state";
import { ENTITY_TYPES } from "../ui/entity";

/** The count after each lens tab: cards, features, cards with a horizon, specs, tasks done. */
export const lensCounts = (graph: PlanGraph): Record<LensId, string> => {
  const tasks = graph.phases.flatMap((phase) => phase.tasks);
  const done = tasks.filter((task) => task.state === "done").length;
  return {
    map: String(graph.cards.length),
    fields: String(graph.cards.filter((card) => card.type === "feature").length),
    roadmap: String(graph.cards.filter((card) => card.horizon !== null).length),
    spec: String(graph.specs.length),
    progress: tasks.length > 0 ? `${Math.round((done / tasks.length) * 100)}%` : "",
  };
};

/** How many cards of each type, for the legend. */
export const typeCounts = (graph: PlanGraph): Record<EntityType, number> => {
  const counts = Object.fromEntries(ENTITY_TYPES.map((type) => [type, 0])) as Record<EntityType, number>;
  for (const card of graph.cards) counts[card.type] += 1;
  return counts;
};

/** Distinct owners named in the Cards table, in the order they first appear. */
export const planPeople = (graph: PlanGraph): string[] => {
  const people: string[] = [];
  for (const card of graph.cards) {
    const key = Object.keys(card.fields).find((column) => column.toLowerCase() === "owner");
    const owner = (key ? card.fields[key] : "").trim();
    if (owner && !people.includes(owner)) people.push(owner);
  }
  return people;
};

/** "just now", "4s ago", "3m ago", "2h ago", "5d ago". */
export const timeAgo = (then: number, now: number = Date.now()): string => {
  const seconds = Math.max(0, Math.floor((now - then) / 1000));
  if (seconds < 1) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
};
