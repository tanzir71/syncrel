// Version history (ARCHITECTURE.md §7): what each saved version of the plan changed, the
// commits from `.git/logs/HEAD`, and two versions compared card by card for the map.

import { type FieldChange, diffGraphs } from "./diff";
import { describeFileChange } from "./review";
import type { Card, CardScore, Link, PlanGraph } from "./types";

/** Cards added, changed and removed by a version, for "+1 ~2". */
export interface VersionCounts {
  added: number;
  changed: number;
  removed: number;
}

/** One saved version: the plan files as Syncrel saw them, who wrote them and what they changed. */
export interface Snapshot {
  id: number;
  ts: number;
  /** "You" when Syncrel wrote it; otherwise the newest author in log.md. */
  author: string;
  /** "Added a deliverable; re-scored Linear-ready engineering export". */
  words: string;
  counts: VersionCounts;
}

/** A commit from `.git/logs/HEAD`. */
export interface Commit {
  hash: string;
  ts: number;
  author: string;
  message: string;
  /** The commit on GitHub, when the remote is known. */
  url?: string;
}

const capitalise = (text: string): string => (text ? text[0].toUpperCase() + text.slice(1) : text);

/** What a version changed, from the version before it: one phrase per file, joined with "; ". */
export const versionWords = (before: PlanGraph | null, after: PlanGraph, paths: readonly string[]): string => {
  if (!before) return "The plan as Syncrel first saw it";
  const order = (path: string) => (path === "plan.md" ? 0 : path.startsWith("specs/") ? 2 : 1);
  const phrases = [...new Set([...paths].sort((a, b) => order(a) - order(b) || a.localeCompare(b)).map((path) => describeFileChange(path, before, after)))];
  return capitalise(phrases.join("; ")) || "No changes to the plan";
};

export const versionCounts = (before: PlanGraph | null, after: PlanGraph): VersionCounts => {
  if (!before) return { added: 0, changed: 0, removed: 0 };
  const diff = diffGraphs(before, after);
  return { added: diff.cards.added.length, changed: diff.cards.changed.length, removed: diff.cards.removed.length };
};

/** "+1  ~2  −1": cards added, changed and removed; empty when a version changed no card. */
export const countsText = (counts: VersionCounts): string =>
  [counts.added ? `+${counts.added}` : "", counts.changed ? `~${counts.changed}` : "", counts.removed ? `−${counts.removed}` : ""].filter(Boolean).join("  ");

/** The paths whose text differs between two sets of plan files. */
export const changedPaths = (before: Record<string, string>, after: Record<string, string>): string[] =>
  [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((path) => before[path] !== after[path]).sort();

// ---------- Commits ----------

const LOG_LINE = /^([0-9a-f]{40}) ([0-9a-f]{40}) (.*?) <[^>]*> (\d+) [+-]\d{4}\t(.*)$/;

/**
 * The commits in `.git/logs/HEAD`, newest first. Only commits are kept (not checkouts, resets or
 * pulls), each once. Email addresses are not kept.
 */
export const parseGitLog = (text: string, remote?: string | null): Commit[] => {
  const commits = new Map<string, Commit>();
  for (const line of text.split(/\r?\n/)) {
    const match = LOG_LINE.exec(line);
    if (!match) continue;
    const [, , hash, author, seconds, entry] = match;
    const kind = /^commit(?: \((?:initial|amend|merge)\))?: (.*)$/.exec(entry);
    if (!kind) continue;
    commits.set(hash, { hash, ts: Number(seconds) * 1000, author, message: kind[1].trim(), ...(remote ? { url: `${remote}/commit/${hash}` } : {}) });
  }
  return [...commits.values()].sort((a, b) => b.ts - a.ts);
};

/** "https://github.com/owner/repo" from `.git/config`'s origin, when it is on GitHub. */
export const githubRemote = (config: string | null | undefined): string | null => {
  if (!config) return null;
  const origin = /\[remote "origin"\]([^[]*)/.exec(config)?.[1] ?? "";
  const url = /^\s*url\s*=\s*(\S+)/m.exec(origin)?.[1];
  const match = url && /github\.com[:/]([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/.exec(url);
  return match ? `https://github.com/${match[1]}/${match[2]}` : null;
};

// ---------- Two versions compared ----------

export interface ChangeChip {
  /** "Score", "Status", "Name"… */
  label: string;
  before: string;
  after: string;
}

export interface VersionDiff {
  /** The newer version with the cards and links the older one had and this one doesn't. */
  graph: PlanGraph;
  added: ReadonlySet<string>;
  removed: ReadonlySet<string>;
  /** For each changed card: its score chip and its first other change, as the map shows them. */
  changed: ReadonlyMap<string, { score?: ChangeChip; other?: ChangeChip; changes: FieldChange[] }>;
  linksAdded: ReadonlySet<string>;
  linksRemoved: ReadonlySet<string>;
  /** Cards and links added, changed or removed. */
  count: number;
}

const FIELD_LABELS: Record<string, string> = { label: "Name", type: "Type", status: "Status", horizon: "Horizon", spec: "Spec" };

const fieldLabel = (field: string): string => FIELD_LABELS[field] ?? capitalise(field);

const shown = (field: string, value: string): string => {
  if (!value) return "empty";
  return field === "status" || field === "horizon" ? capitalise(value) : value;
};

const scoreText = (score: CardScore | undefined): string | null => {
  const value = score?.value;
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  const rounded = Math.abs(value) >= 10 ? Math.round(value) : Math.round(value * 10) / 10;
  return rounded.toLocaleString("en-US");
};

/** Compares an older version (`base`) with a newer one (`viewing`), card by card. */
export const compareGraphs = (base: PlanGraph, viewing: PlanGraph): VersionDiff => {
  const diff = diffGraphs(base, viewing);
  const linkKey = (link: Link) => `${link.from}>${link.relation}>${link.to}>${link.text ?? ""}`;
  const removedLinks: Link[] = diff.links.removed.map((link, index) => ({ ...link, id: `removed-${index}-${link.id}` }));
  const removedCards: Card[] = diff.cards.removed;
  const changed = new Map<string, { score?: ChangeChip; other?: ChangeChip; changes: FieldChange[] }>();
  for (const change of diff.cards.changed) {
    const before = scoreText(base.scores[change.id]);
    const after = scoreText(viewing.scores[change.id]);
    const inputs = new Set((viewing.scores[change.id] ?? base.scores[change.id])?.inputs.map((input) => input.key.toLowerCase()) ?? []);
    const otherChange = change.changes.find((field) => !inputs.has(field.field.toLowerCase()));
    changed.set(change.id, {
      changes: change.changes,
      ...(before !== after ? { score: { label: "Score", before: before ?? "none", after: after ?? "none" } } : {}),
      ...(otherChange ? { other: { label: fieldLabel(otherChange.field), before: shown(otherChange.field, otherChange.before), after: shown(otherChange.field, otherChange.after) } } : {}),
    });
  }
  const added = new Set(diff.cards.added.map((card) => card.id));
  const addedKeys = new Map<string, number>();
  for (const link of diff.links.added) addedKeys.set(linkKey(link), (addedKeys.get(linkKey(link)) ?? 0) + 1);
  // The newest of each repeated link is the added one.
  const linksAdded = new Set<string>();
  for (const link of [...viewing.links].reverse()) {
    const left = addedKeys.get(linkKey(link)) ?? 0;
    if (left > 0) {
      linksAdded.add(link.id);
      addedKeys.set(linkKey(link), left - 1);
    }
  }
  const scores: Record<string, CardScore> = { ...viewing.scores };
  for (const card of removedCards) if (base.scores[card.id]) scores[card.id] = base.scores[card.id];
  return {
    graph: { ...viewing, cards: [...viewing.cards, ...removedCards], links: [...viewing.links, ...removedLinks], scores },
    added,
    removed: new Set(removedCards.map((card) => card.id)),
    changed,
    linksAdded,
    linksRemoved: new Set(removedLinks.map((link) => link.id)),
    count: added.size + removedCards.length + changed.size + linksAdded.size + removedLinks.length,
  };
};

// ---------- When ----------

const two = (value: number): string => String(value).padStart(2, "0");
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "19:41". */
export const clockLabel = (ts: number): string => {
  const date = new Date(ts);
  return `${two(date.getHours())}:${two(date.getMinutes())}`;
};

/** "Today", "Yesterday", "4 Dec" or "28 Dec 2025": the day a version belongs to. */
export const dayLabel = (ts: number, now: number): string => {
  const day = new Date(ts);
  day.setHours(0, 0, 0, 0);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const days = Math.round((today.getTime() - day.getTime()) / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return `${day.getDate()} ${MONTHS[day.getMonth()]}${day.getFullYear() === today.getFullYear() ? "" : ` ${day.getFullYear()}`}`;
};

/** "19:41" today, otherwise "Yesterday 19:41" or "4 Dec 19:41": a version named in a sentence. */
export const versionLabel = (ts: number, now: number): string => {
  const day = dayLabel(ts, now);
  return day === "Today" ? clockLabel(ts) : `${day} ${clockLabel(ts)}`;
};
