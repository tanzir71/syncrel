// The Fields lens (screen 02): the plan's features as a table, grouped, sorted and filtered,
// each with a plain sentence saying why it ranks where it does.

import type { EntityStatus } from "../domain/types";
import { frameworkTemplate } from "../domain/framework-manager";
import { INPUT_COPY, impactWords, plural } from "./framework-copy";
import { layoutParents } from "./layout";
import { fieldValue, frameworkScores, phraseText, scoreInputKeys } from "./scores";
import type { Card, CardScore, PlanGraph } from "./types";

export type FieldsGroup = "impact" | "status" | "none";
export type FieldsSort = "value" | "name" | "plan";
export type StatusFilter = EntityStatus | "any";

export interface FieldsOptions {
  group: FieldsGroup;
  sort: FieldsSort;
  status: StatusFilter;
}

export const DEFAULT_FIELDS: FieldsOptions = { group: "impact", sort: "value", status: "any" };

export interface FieldRow {
  card: Card;
  /** null when the framework gives no scores. */
  score: CardScore | null;
  /** Cards that block this one and are not done yet. */
  waitsOn: Card[];
  /** "Why it ranks here": short, for the column. */
  why: string;
}

export interface FieldGroup {
  /** "impact:I1", "impact:none", "status:active", "status:none" or "all". */
  key: string;
  /** The impact the group is under, when grouped by impact. */
  impact: Card | null;
  /** The status the group holds, when grouped by status. */
  status: EntityStatus | null;
  rows: FieldRow[];
}

export interface FieldColumn {
  /** The cards table's column, as the writer names it. */
  key: string;
  /** A plain header: "People reached", or the column's own name. */
  header: string;
  /** A framework input that changes the score. */
  input: boolean;
}

export interface FieldsTable {
  groups: FieldGroup[];
  /** Features in the plan, before the status filter. */
  total: number;
  /** Features shown after the filter. */
  shown: number;
  /** Shown features the framework can't rank yet. */
  unscored: number;
  /** Whether the framework gives a score at all. */
  scores: boolean;
}

/** Columns every plan knows: they have their own places, not the All inputs view. */
const KNOWN_COLUMNS = new Set(["id", "card", "status", "horizon", "owner", "spec", "metric", "source", "weight", "value"]);

/** Plain headers for the framework inputs; others use the framework's own label. */
const PLAIN_HEADERS: Partial<Record<string, Record<string, string>>> = {
  rice: { reach: "People reached", impact: "Helps each", confidence: "How sure", effort: "Work" },
};

/** The All inputs columns: the framework's fields, then the plan's own fields. */
export const fieldColumns = (graph: Pick<PlanGraph, "meta" | "columns">): FieldColumn[] => {
  const framework = graph.meta.framework;
  const columns: FieldColumn[] = [];
  if (framework && framework !== "none") {
    const template = frameworkTemplate(framework);
    const inputs = frameworkScores(framework) ? scoreInputKeys(framework) : template.fields.map((field) => field.key);
    for (const key of inputs) {
      const field = template.fields.find((entry) => entry.key === key);
      const header = PLAIN_HEADERS[framework]?.[key] ?? INPUT_COPY[framework]?.[key]?.helper.split(" · ")[0] ?? field?.label ?? key;
      columns.push({ key, header, input: true });
    }
  }
  const taken = new Set(columns.map((column) => column.key.toLowerCase()));
  for (const column of graph.columns ?? []) {
    const lower = column.toLowerCase();
    if (KNOWN_COLUMNS.has(lower) || taken.has(lower)) continue;
    taken.add(lower);
    columns.push({ key: column, header: column, input: false });
  }
  return columns;
};

/** The impact a card works toward: the nearest impact above it in the map. */
export const impactOf = (graph: Pick<PlanGraph, "cards" | "links">, id: string, parents = layoutParents(graph.cards, graph.links)): Card | null => {
  const byId = new Map(graph.cards.map((card) => [card.id, card]));
  const seen = new Set<string>();
  let parent = parents.get(id);
  while (parent && !seen.has(parent)) {
    seen.add(parent);
    const card = byId.get(parent);
    if (card?.type === "impact") return card;
    parent = parents.get(parent);
  }
  return null;
};

/** Cards that block this one and are not done. */
export const waitsOnOf = (graph: Pick<PlanGraph, "cards" | "links">, id: string): Card[] => {
  const byId = new Map(graph.cards.map((card) => [card.id, card]));
  return graph.links
    .filter((link) => link.relation === "blocks" && link.to === id)
    .map((link) => byId.get(link.from))
    .filter((card): card is Card => card !== undefined && card.status !== "done" && card.status !== "archived");
};

const inputValue = (score: CardScore, key: string): number | null => score.inputs.find((input) => input.key === key)?.value ?? null;

/** "many people" when a card reaches two thirds of the widest reach or more, "some" from a third. */
const reachWords = (reach: number, widest: number): string | null => {
  const share = widest > 0 ? reach / widest : 0;
  if (share >= 2 / 3) return "many people";
  if (share >= 1 / 3) return "some people";
  return null;
};

const weeksText = (weeks: number): string => `${weeks.toLocaleString("en-US")} ${plural(weeks, "week")}`;

/** How a blocker is named: its rank when it has one ("#1"), otherwise its name. */
const blockerName = (graph: Pick<PlanGraph, "scores">, card: Card, short: boolean): string => {
  const rank = graph.scores[card.id]?.rank;
  return short && rank ? `#${rank}` : card.label;
};

const withoutStop = (text: string): string => text.replace(/\.$/, "");

const widestReach = (graph: Pick<PlanGraph, "scores">): number =>
  Math.max(0, ...Object.values(graph.scores).map((score) => (score.value === null ? 0 : (inputValue(score, "reach") ?? 0))));

/**
 * "Why it ranks here", short enough for a table cell: "Reaches many people and helps a lot,
 * for 24 weeks of work", "Helps a great deal for 12 weeks, but waits on #1", or what is missing.
 */
export const rankReason = (graph: Pick<PlanGraph, "scores" | "cards" | "links">, card: Card, waitsOn = waitsOnOf(graph, card.id)): string => {
  const score = graph.scores[card.id];
  if (!score) return "";
  if (score.value === null) return withoutStop(phraseText(score.sentence));
  const waits = waitsOn.length ? `, but waits on ${waitsOn.map((blocker) => blockerName(graph, blocker, true)).join(" and ")}` : "";
  if (score.framework === "rice") {
    const reach = inputValue(score, "reach") ?? 0;
    const impact = impactWords(inputValue(score, "impact") ?? 0);
    const weeks = weeksText(inputValue(score, "effort") ?? 0);
    const work = waits ? weeks : `${weeks} of work`;
    const people = reachWords(reach, widestReach(graph));
    return people ? `Reaches ${people} and helps ${impact}, for ${work}${waits}` : `Helps ${impact} for ${work}${waits}`;
  }
  return `${withoutStop(phraseText(score.sentence))}${waits}`;
};

/**
 * The longer reading for the score's hover: "It helps a great deal for 12 weeks of work. It
 * waits until Usage-based billing ships."
 */
export const rankWhy = (graph: Pick<PlanGraph, "scores" | "cards" | "links">, card: Card, waitsOn = waitsOnOf(graph, card.id)): string => {
  const score = graph.scores[card.id];
  if (!score) return "";
  if (score.value === null) return phraseText(score.sentence);
  let first: string;
  if (score.framework === "rice") {
    const reach = inputValue(score, "reach") ?? 0;
    const impact = impactWords(inputValue(score, "impact") ?? 0);
    const work = `${weeksText(inputValue(score, "effort") ?? 0)} of work`;
    const people = reachWords(reach, widestReach(graph));
    first = people ? `It reaches ${people} and helps each of them ${impact}, for ${work}.` : `It helps ${impact} for ${work}.`;
  } else {
    first = phraseText(score.sentence);
  }
  if (!waitsOn.length) return first;
  const names = waitsOn.map((blocker) => blockerName(graph, blocker, false));
  const joined = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
  return `${first} It waits until ${joined} ${names.length === 1 ? "ships" : "ship"}.`;
};

const STATUS_ORDER: ReadonlyArray<EntityStatus | null> = ["active", "planned", "done", "archived", null];

const compare = (sort: FieldsSort, graph: Pick<PlanGraph, "scores">, order: Map<string, number>) => (a: FieldRow, b: FieldRow): number => {
  const plan = (order.get(a.card.id) ?? 0) - (order.get(b.card.id) ?? 0);
  if (sort === "name") return a.card.label.localeCompare(b.card.label, "en", { sensitivity: "base" }) || plan;
  if (sort === "value") {
    const rankA = graph.scores[a.card.id]?.rank ?? Number.POSITIVE_INFINITY;
    const rankB = graph.scores[b.card.id]?.rank ?? Number.POSITIVE_INFINITY;
    if (rankA !== rankB) return rankA < rankB ? -1 : 1;
  }
  return plan;
};

/** The plan's features as the Fields lens shows them. */
export const fieldsTable = (graph: Pick<PlanGraph, "cards" | "links" | "scores" | "meta">, options: FieldsOptions = DEFAULT_FIELDS): FieldsTable => {
  const features = graph.cards.filter((card) => card.type === "feature");
  const order = new Map(graph.cards.map((card, index) => [card.id, index]));
  const shown = features.filter((card) => options.status === "any" || card.status === options.status);
  const rows: FieldRow[] = shown.map((card) => {
    const waitsOn = waitsOnOf(graph, card.id);
    return { card, score: graph.scores[card.id] ?? null, waitsOn, why: rankReason(graph, card, waitsOn) };
  });
  const sorted = [...rows].sort(compare(options.sort, graph, order));
  let groups: FieldGroup[];
  if (options.group === "impact") {
    const parents = layoutParents(graph.cards, graph.links);
    const byImpact = new Map<string, FieldRow[]>();
    for (const row of sorted) {
      const key = impactOf(graph, row.card.id, parents)?.id ?? "";
      byImpact.set(key, [...(byImpact.get(key) ?? []), row]);
    }
    const impacts = graph.cards.filter((card) => card.type === "impact" && byImpact.has(card.id));
    groups = impacts.map((impact) => ({ key: `impact:${impact.id}`, impact, status: null, rows: byImpact.get(impact.id) ?? [] }));
    if (byImpact.has("")) groups.push({ key: "impact:none", impact: null, status: null, rows: byImpact.get("") ?? [] });
  } else if (options.group === "status") {
    groups = STATUS_ORDER.map((status) => ({
      key: `status:${status ?? "none"}`,
      impact: null,
      status,
      rows: sorted.filter((row) => row.card.status === status),
    })).filter((group) => group.rows.length > 0);
  } else {
    groups = sorted.length ? [{ key: "all", impact: null, status: null, rows: sorted }] : [];
  }
  return {
    groups,
    total: features.length,
    shown: rows.length,
    unscored: rows.filter((row) => row.score !== null && row.score.value === null).length,
    scores: frameworkScores(graph.meta.framework),
  };
};

/** A card's cell for a column, as written in plan.md. */
export const cellOf = (card: Card, key: string): string => fieldValue(card.fields, key);
