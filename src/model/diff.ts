// Compares two graphs: cards added, removed or changed (field by field) and links added or
// removed. Used by "changed since you looked" and by version compare.

import type { Card, Link, PlanGraph } from "./types";

export interface FieldChange {
  /** "label", "type", "status", "horizon", "spec", or a field such as "reach". */
  field: string;
  /** "" when the field was empty or absent. */
  before: string;
  after: string;
}

export interface CardChange {
  id: string;
  /** The card's label after the change. */
  label: string;
  changes: FieldChange[];
}

export interface GraphDiff {
  cards: { added: Card[]; removed: Card[]; changed: CardChange[] };
  links: { added: Link[]; removed: Link[] };
  /** True when nothing changed. */
  empty: boolean;
}

const OWN: (keyof Card)[] = ["label", "type", "status", "horizon", "spec"];

const text = (value: unknown): string => (value === null || value === undefined ? "" : String(value));

/** The field-by-field changes from one version of a card to another. */
export const cardChanges = (before: Card, after: Card): FieldChange[] => {
  const changes: FieldChange[] = [];
  for (const field of OWN) {
    if (text(before[field]) !== text(after[field])) changes.push({ field, before: text(before[field]), after: text(after[field]) });
  }
  const keys = [...new Set([...Object.keys(before.fields), ...Object.keys(after.fields)])];
  for (const key of keys) {
    const a = before.fields[key] ?? "";
    const b = after.fields[key] ?? "";
    if (a !== b) changes.push({ field: key, before: a, after: b });
  }
  return changes;
};

/** Links match by their ends and relation, not by line or position. */
export const linkKey = (link: Link): string => `${link.from}\u0000${link.relation}\u0000${link.to}\u0000${link.text ?? ""}`;

const countKeys = (links: readonly Link[]): Map<string, Link[]> => {
  const map = new Map<string, Link[]>();
  for (const link of links) map.set(linkKey(link), [...(map.get(linkKey(link)) ?? []), link]);
  return map;
};

export const diffGraphs = (before: Pick<PlanGraph, "cards" | "links">, after: Pick<PlanGraph, "cards" | "links">): GraphDiff => {
  const beforeCards = new Map(before.cards.map((card) => [card.id, card]));
  const afterCards = new Map(after.cards.map((card) => [card.id, card]));
  const added = after.cards.filter((card) => !beforeCards.has(card.id));
  const removed = before.cards.filter((card) => !afterCards.has(card.id));
  const changed: CardChange[] = [];
  for (const card of after.cards) {
    const old = beforeCards.get(card.id);
    if (!old) continue;
    const changes = cardChanges(old, card);
    if (changes.length > 0) changed.push({ id: card.id, label: card.label, changes });
  }

  const beforeLinks = countKeys(before.links);
  const afterLinks = countKeys(after.links);
  const linksAdded: Link[] = [];
  const linksRemoved: Link[] = [];
  for (const [key, links] of afterLinks) linksAdded.push(...links.slice(beforeLinks.get(key)?.length ?? 0));
  for (const [key, links] of beforeLinks) linksRemoved.push(...links.slice(afterLinks.get(key)?.length ?? 0));

  return {
    cards: { added, removed, changed },
    links: { added: linksAdded, removed: linksRemoved },
    empty: added.length + removed.length + changed.length + linksAdded.length + linksRemoved.length === 0,
  };
};
