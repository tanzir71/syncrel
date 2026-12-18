// "Changed since you looked" (ARCHITECTURE.md §7): the plan as the person last acknowledged
// it, what differs from it now, and acknowledging one change or all of them. The person's own
// edits are acknowledged as they are made, so only what someone else wrote is listed.

import { type FieldChange, diffGraphs, linkKey } from "./diff";
import { listWords } from "./framework-copy";
import type { Card, Link, PlanGraph } from "./types";

/** The plan as the person last acknowledged it: its cards and links. */
export interface SeenPlan {
  cards: Card[];
  links: Link[];
  /** When it was last updated (ms). */
  at: number;
}

export type ReviewItem =
  | { key: string; kind: "card-added"; card: Card }
  | { key: string; kind: "card-changed"; card: Card; before: Card; changes: FieldChange[] }
  | { key: string; kind: "card-removed"; before: Card }
  | { key: string; kind: "link-added"; link: Link }
  | { key: string; kind: "link-removed"; link: Link };

export const snapshotOf = (graph: Pick<PlanGraph, "cards" | "links">, at: number = Date.now()): SeenPlan => ({
  cards: [...graph.cards],
  links: [...graph.links],
  at,
});

/**
 * Keys for links that may repeat: the second "A hands off to B" is a change of its own. Keys go
 * into HTML attributes, so they hold no control characters: "link+:F1~handoff~D2~:0".
 */
const linkItems = (links: readonly Link[], sign: "+" | "-"): Array<{ key: string; link: Link }> => {
  const seen = new Map<string, number>();
  return links.map((link) => {
    const base = [link.from, link.relation, link.to, link.text ?? ""].map(encodeURIComponent).join("~");
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return { key: `link${sign}:${base}:${count}`, link };
  });
};

/** What differs from the snapshot: new cards, new links, changed cards, then what was removed. */
export const reviewItems = (seen: Pick<SeenPlan, "cards" | "links">, graph: Pick<PlanGraph, "cards" | "links">): ReviewItem[] => {
  const diff = diffGraphs(seen, graph);
  const before = new Map(seen.cards.map((card) => [card.id, card]));
  const after = new Map(graph.cards.map((card) => [card.id, card]));
  return [
    ...diff.cards.added.map((card): ReviewItem => ({ key: `card:${card.id}`, kind: "card-added", card })),
    ...linkItems(diff.links.added, "+").map(({ key, link }): ReviewItem => ({ key, kind: "link-added", link })),
    ...diff.cards.changed.map(
      (change): ReviewItem => ({
        key: `card:${change.id}`,
        kind: "card-changed",
        card: after.get(change.id) as Card,
        before: before.get(change.id) as Card,
        changes: change.changes,
      }),
    ),
    ...diff.cards.removed.map((card): ReviewItem => ({ key: `card:${card.id}`, kind: "card-removed", before: card })),
    ...linkItems(diff.links.removed, "-").map(({ key, link }): ReviewItem => ({ key, kind: "link-removed", link })),
  ];
};

const OWN_FIELDS = new Set(["label", "type", "status", "horizon", "spec"]);

/** A seen card with only the changed fields brought up to date, so other changes stay unacknowledged. */
const patchCard = (seen: Card, after: Card, changes: readonly FieldChange[]): Card => {
  const next: Card = { ...seen, fields: { ...seen.fields } };
  for (const change of changes) {
    if (OWN_FIELDS.has(change.field)) {
      (next as unknown as Record<string, unknown>)[change.field] = (after as unknown as Record<string, unknown>)[change.field];
    } else if (change.field in after.fields) {
      next.fields[change.field] = after.fields[change.field];
    } else {
      delete next.fields[change.field];
    }
  }
  return next;
};

/** The snapshot with these changes acknowledged. */
export const applyItems = (seen: SeenPlan, items: readonly ReviewItem[], at: number = Date.now()): SeenPlan => {
  const cards = [...seen.cards];
  const links = [...seen.links];
  const indexOf = (id: string) => cards.findIndex((card) => card.id === id);
  for (const item of items) {
    if (item.kind === "card-added") {
      const index = indexOf(item.card.id);
      if (index === -1) cards.push(item.card);
      else cards[index] = item.card;
    } else if (item.kind === "card-changed") {
      const index = indexOf(item.card.id);
      // A card the snapshot doesn't have stays new until it is acknowledged as new.
      if (index !== -1) cards[index] = patchCard(cards[index], item.card, item.changes);
    } else if (item.kind === "card-removed") {
      const index = indexOf(item.before.id);
      if (index !== -1) cards.splice(index, 1);
    } else if (item.kind === "link-added") {
      links.push(item.link);
    } else {
      const key = linkKey(item.link);
      const index = links.findIndex((link) => linkKey(link) === key);
      if (index !== -1) links.splice(index, 1);
    }
  }
  return { cards, links, at };
};

/** Looks good (or Send back) on some changes, or on all of them. */
export const acknowledge = (seen: SeenPlan, graph: Pick<PlanGraph, "cards" | "links">, keys: ReadonlySet<string> | "all", at: number = Date.now()): SeenPlan =>
  keys === "all"
    ? snapshotOf(graph, at)
    : applyItems(
        seen,
        reviewItems(seen, graph).filter((item) => keys.has(item.key)),
        at,
      );

/** The person's own edit, from `before` to `after`, acknowledged as it is made. */
export const absorb = (seen: SeenPlan, before: Pick<PlanGraph, "cards" | "links">, after: Pick<PlanGraph, "cards" | "links">, at: number = Date.now()): SeenPlan =>
  applyItems(seen, reviewItems(snapshotOf(before), after), at);

/** The subject of a Send back note in review.md: the card or link, or "Plan" for several changes. */
export const noteSubject = (items: readonly ReviewItem[], graph: Pick<PlanGraph, "cards">): string => {
  if (items.length !== 1) return "Plan";
  const item = items[0];
  if (item.kind === "card-added" || item.kind === "card-changed") return `${item.card.id} ${item.card.label}`;
  if (item.kind === "card-removed") return `${item.before.id} ${item.before.label}`;
  const name = (id: string) => graph.cards.find((card) => card.id === id)?.label ?? id;
  return `Link from ${name(item.link.from)} to ${name(item.link.to)}`;
};

/** The cards a review item is about, for its marks on the map. */
export const itemCards = (item: ReviewItem): string[] => {
  if (item.kind === "card-added" || item.kind === "card-changed") return [item.card.id];
  if (item.kind === "card-removed") return [];
  return [item.link.from, item.link.to];
};

// ---------- "What it wrote": one line per file the agent changed ----------

const article = (word: string): string => (/^[aeiou]/i.test(word) ? `an ${word}` : `a ${word}`);

const counted = (count: number, word: string): string => (count === 1 ? article(word) : `${count} ${word}s`);

/** "added a deliverable and a link", "re-scored Linear-ready export": what a change to plan.md did. */
export const describePlanChange = (before: PlanGraph, after: PlanGraph): string => {
  const diff = diffGraphs(before, after);
  const parts: string[] = [];
  const added: string[] = [];
  const types = [...new Set(diff.cards.added.map((card) => card.type))];
  for (const type of types) added.push(counted(diff.cards.added.filter((card) => card.type === type).length, type));
  if (diff.links.added.length) added.push(counted(diff.links.added.length, "link"));
  if (added.length) parts.push(`added ${listWords(added)}`);

  const inputs = new Set(Object.values(after.scores).flatMap((score) => score.inputs.map((input) => input.key.toLowerCase())));
  const rescored = diff.cards.changed.filter((change) => change.changes.some((field) => inputs.has(field.field.toLowerCase())));
  const other = diff.cards.changed.filter((change) => !rescored.includes(change));
  if (rescored.length === 1) parts.push(`re-scored ${rescored[0].label}`);
  else if (rescored.length > 1) parts.push(`re-scored ${rescored.length} cards`);
  if (other.length === 1) parts.push(`changed ${other[0].label}`);
  else if (other.length > 1) parts.push(`changed ${other.length} cards`);

  const gone: string[] = [];
  if (diff.cards.removed.length === 1) gone.push(diff.cards.removed[0].label);
  else if (diff.cards.removed.length > 1) gone.push(`${diff.cards.removed.length} cards`);
  if (diff.links.removed.length) gone.push(counted(diff.links.removed.length, "link"));
  if (gone.length) parts.push(`removed ${listWords(gone)}`);

  const tasks = (graph: PlanGraph) => new Map(graph.phases.flatMap((phase) => phase.tasks.map((task) => [task.id, task] as const)));
  const was = tasks(before);
  const finished = [...tasks(after).values()].filter((task) => task.state === "done" && was.get(task.id)?.state !== "done");
  const started = [...tasks(after).values()].filter((task) => task.state === "doing" && was.get(task.id)?.state !== "doing");
  if (finished.length) parts.push(`finished ${listWords(finished.map((task) => task.id))}`);
  if (started.length) parts.push(`started ${listWords(started.map((task) => task.id))}`);
  if (after.decisions.length > before.decisions.length) parts.push(`noted ${counted(after.decisions.length - before.decisions.length, "decision")}`);
  const open = (graph: PlanGraph) => graph.questions.filter((question) => !question.answered).length;
  if (open(after) > open(before)) parts.push(`asked ${counted(open(after) - open(before), "question")}`);

  // Each part may have its own "and", so the parts are joined with commas.
  return parts.length ? parts.join(", ") : "edited the plan";
};

/** What a change to log.md, review.md, rules.md or a spec did. */
export const describeFileChange = (path: string, before: PlanGraph, after: PlanGraph): string => {
  if (path === "plan.md") return describePlanChange(before, after);
  if (path === "log.md") {
    const fresh = after.log.filter((entry) => !before.log.some((old) => old.date === entry.date && old.author === entry.author));
    if (fresh.length === 0) return "edited the session log";
    const labels = new Set(fresh.flatMap((entry) => entry.items.map((item) => item.label.toLowerCase())));
    return listWords(["session notes", ...(labels.has("next") ? ["next step"] : []), ...(labels.has("asked") ? ["a question"] : [])]);
  }
  if (path === "review.md") {
    const same = (a: { date: string; subject: string; text: string }, b: { date: string; subject: string; text: string }) =>
      a.date === b.date && a.subject === b.subject && a.text === b.text;
    const fresh = after.review.filter((note) => !before.review.some((old) => same(old, note)));
    const done = after.review.filter((note) => note.done && before.review.some((old) => same(old, note) && !old.done)).length;
    const sent = fresh.filter((note) => /^send back:/i.test(note.text)).length;
    const answered = fresh.filter((note) => /^answer:/i.test(note.text)).length;
    const other = fresh.length - sent - answered;
    const parts = [
      ...(sent ? [`sent back ${sent === 1 ? "a change" : `${sent} changes`}`] : []),
      ...(answered ? [`answered ${counted(answered, "question")}`] : []),
      ...(other ? [`added ${counted(other, "review note")}`] : []),
      ...(done ? [`dealt with ${counted(done, "review note")}`] : []),
    ];
    return parts.length ? listWords(parts) : "edited the review notes";
  }
  if (path === "rules.md") return "changed the plan rules";
  const spec = after.specs.find((entry) => entry.path === path);
  const name = spec?.id ?? path.replace(/^specs\//, "").replace(/\.md$/, "");
  return before.specs.some((entry) => entry.path === path) ? `edited spec ${name}` : `wrote spec ${name}`;
};
