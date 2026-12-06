// What the agent panel and the map say about each change since the person last looked
// (screen 09): "New deliverable: Usage preview in admin console", "Score: Linear-ready
// engineering export, impact 3 → 2" with "RICE 731 → 487.", and who the agent is.

import { FRAMEWORK_GUIDE } from "../../model/framework-copy";
import type { ReviewItem, SeenPlan } from "../../model/review";
import { scoreCards } from "../../model/scores";
import type { Card, CardScore, PlanGraph } from "../../model/types";
import { ENTITY_META } from "../ui/entity";
import { formatScore } from "../ui/score";
import { edgeSentence } from "../map/edges";

/** The agent's name: the newest session in log.md that someone other than the person wrote. */
export const agentName = (graph: Pick<PlanGraph, "log">): string =>
  graph.log.find((entry) => entry.author && entry.author.toLowerCase() !== "you")?.author ?? "Your agent";

/** What the person asked for: a "Request" line in the agent's newest session that has one. */
export const requestOf = (graph: Pick<PlanGraph, "log">): { date: string; text: string } | null => {
  for (const entry of graph.log) {
    if (entry.author.toLowerCase() === "you") continue;
    const item = entry.items.find((candidate) => candidate.label.toLowerCase() === "request");
    if (item) return { date: entry.date, text: item.text };
  }
  return null;
};

/** "19:41" from "2026-12-05 19:41" (or "2026-12-05 15:10 to 16:02"); the date alone otherwise. */
export const clockOf = (date: string): string => /\b(\d{1,2}:\d{2})\b/.exec(date)?.[1] ?? date;

export interface ScoreShift {
  /** "RICE". */
  framework: string;
  before: string;
  after: string;
}

export interface ChangeWords {
  /** "New deliverable: Usage preview in admin console". */
  title: string;
  /** "Line 14 of plan.md." */
  detail: string;
  /** The score before and after, when the change moved it. */
  score?: ScoreShift;
}

/** The scores the plan had when the person last looked, for "731 → 487". */
export const seenScores = (seen: Pick<SeenPlan, "cards" | "links">, graph: Pick<PlanGraph, "meta">): Record<string, CardScore> =>
  scoreCards(seen.cards, seen.links, graph.meta.framework);

const FIELD_NAMES: Record<string, string> = { label: "name", type: "type", status: "status", horizon: "horizon", spec: "spec" };

const lineOf = (card: Card): number | null => card.line ?? card.rowLine;

const where = (line: number | null): string => (line === null ? "In plan.md." : `Line ${line} of plan.md.`);

const typeWord = (card: Card): string => ENTITY_META[card.type].label.toLowerCase();

const value = (text: string): string => text || "empty";

/** The words for one change, and the score it moved, if any. */
export const changeWords = (item: ReviewItem, graph: Pick<PlanGraph, "cards" | "scores" | "meta">, before: Record<string, CardScore>): ChangeWords => {
  const name = (id: string) => graph.cards.find((card) => card.id === id)?.label ?? id;
  switch (item.kind) {
    case "card-added":
      return { title: `New ${typeWord(item.card)}: ${item.card.label}`, detail: where(lineOf(item.card)) };
    case "card-removed":
      return { title: `Removed ${typeWord(item.before)}: ${item.before.label}`, detail: "No longer in plan.md." };
    case "link-added":
      return { title: `Link: ${edgeSentence(item.link.relation, name(item.link.from), name(item.link.to))}`, detail: where(item.link.line) };
    case "link-removed":
      return { title: `Removed link: ${edgeSentence(item.link.relation, name(item.link.from), name(item.link.to))}`, detail: "No longer in plan.md." };
    case "card-changed": {
      const score = graph.scores[item.card.id];
      const inputs = new Set(score?.inputs.map((input) => input.key.toLowerCase()) ?? []);
      const scored = item.changes.filter((change) => inputs.has(change.field.toLowerCase()));
      const fields = item.changes.map((change) => `${FIELD_NAMES[change.field] ?? change.field} ${value(change.before)} → ${value(change.after)}`).join(", ");
      const old = before[item.card.id]?.value ?? null;
      const now = score?.value ?? null;
      const framework = graph.meta.framework && graph.meta.framework !== "none" ? FRAMEWORK_GUIDE[graph.meta.framework].name : "Score";
      const shift = scored.length > 0 && old !== null && now !== null && old !== now ? { framework, before: formatScore(old), after: formatScore(now) } : undefined;
      if (scored.length > 0) {
        return {
          title: `Score: ${item.card.label}, ${fields}`,
          detail: shift ? `${framework} ${shift.before} → ${shift.after}.` : where(lineOf(item.card)),
          ...(shift ? { score: shift } : {}),
        };
      }
      return { title: `Changed: ${item.card.label}`, detail: `${fields[0]?.toUpperCase() ?? ""}${fields.slice(1)}.` };
    }
  }
};
