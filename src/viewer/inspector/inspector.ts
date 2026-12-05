// What the inspector (screen 01) says about the selected card, as plain data and HTML strings:
// the header with its source line, the tabs, and each tab's content.

import type { Horizon, RelationKind } from "../../format/types";
import { capitalise, plural } from "../../model/framework-copy";
import { frameworkTemplate } from "../../domain/framework-manager";
import type { Card, CardScore, Link, PlanGraph } from "../../model/types";
import type { SyncState } from "../../store/app-state";
import { timeAgo } from "../shell/summary";
import { agentAvatar, avatar } from "../ui/controls";
import { quote } from "../ui/entity-card";
import { ENTITY_META } from "../ui/entity";
import { glyph } from "../ui/glyph";
import { attrs, cx, esc } from "../ui/html";
import { icon } from "../ui/icons";
import { formatScore } from "../ui/score";
import { statusBadge } from "../ui/status";
import { weightLabel } from "../map/cards";

export type InspectorTab = "overview" | "score" | "spec" | "links";

export const TAB_LABELS: Record<InspectorTab, string> = {
  overview: "Overview",
  score: "Score",
  spec: "Spec",
  links: "Links",
};

/** The tabs a card has: Score only for cards the plan's method scores. */
export const tabsFor = (card: Card, graph: Pick<PlanGraph, "scores">): InspectorTab[] =>
  graph.scores[card.id] ? ["overview", "score", "spec", "links"] : ["overview", "spec", "links"];

/** The tab to show: the one the person chose if the card has it, else Score, else Overview. */
export const tabToShow = (tabs: readonly InspectorTab[], chosen: InspectorTab | null): InspectorTab =>
  chosen && tabs.includes(chosen) ? chosen : tabs.includes("score") ? "score" : "overview";

export const titleOf = (card: Card): string => (card.type === "feedback" ? quote(card.label) : card.label);

// ---------- Links ----------

const OUT_WORDS: Record<RelationKind, string> = {
  drives: "Drives",
  blocks: "Blocks",
  signal: "Is a signal for",
  handoff: "Hands off to",
};

const IN_WORDS: Record<RelationKind, string> = {
  drives: "Driven by",
  blocks: "Blocked by",
  signal: "Signal from",
  handoff: "Handed off from",
};

export interface LinkRow {
  link: Link;
  other: Card;
  /** "Hands off to", "Blocked by": the words before the other card's name. */
  words: string;
}

/** The card's links, read from its side: what it points at first, then what points at it. */
export const linksOf = (card: Card, graph: Pick<PlanGraph, "cards" | "links">): LinkRow[] => {
  const byId = new Map(graph.cards.map((entry) => [entry.id, entry]));
  const rows = (outgoing: boolean): LinkRow[] =>
    graph.links.flatMap((link) => {
      if ((outgoing ? link.from : link.to) !== card.id) return [];
      const other = byId.get(outgoing ? link.to : link.from);
      return other ? [{ link, other, words: (outgoing ? OUT_WORDS : IN_WORDS)[link.relation] }] : [];
    });
  return [...rows(true), ...rows(false)];
};

/** Feedback that is a signal for this card: its evidence, in plan order. */
export const signalsFor = (card: Card, graph: Pick<PlanGraph, "cards" | "links">): Card[] => {
  const byId = new Map(graph.cards.map((entry) => [entry.id, entry]));
  return graph.links
    .filter((link) => link.relation === "signal" && link.to === card.id)
    .map((link) => byId.get(link.from))
    .filter((entry): entry is Card => entry !== undefined);
};

// ---------- Source line ----------

export interface SourceLine {
  /** "plan.md:19", or "" when the card has no line. */
  place: string;
  /** Who wrote the plan last, from log.md. */
  author: string | null;
  /** When the files last changed (ms), or null when only the log's date is known. */
  at: number | null;
  /** The log's date as written, when there is no time to count from. */
  date: string | null;
}

/** Reads "2026-12-05 19:41" (or "2026-12-05") as local time. */
const logTime = (date: string): number | null => {
  const match = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{1,2}:\d{2}))?/.exec(date.trim());
  if (!match) return null;
  const time = new Date(`${match[1]}T${(match[2] ?? "00:00").padStart(5, "0")}`).getTime();
  return Number.isFinite(time) ? time : null;
};

/** `plan.md:19 · by Claude Code, 4s ago`: where the card is written, and who wrote last. */
export const sourceLineOf = (card: Card, graph: Pick<PlanGraph, "log">, sync: SyncState): SourceLine => {
  const line = card.line ?? card.rowLine;
  const latest = [...graph.log].sort((a, b) => b.date.localeCompare(a.date))[0];
  const at = sync.updatedAt ?? (latest ? logTime(latest.date) : null);
  return {
    place: line === null ? "" : `plan.md:${line}`,
    author: latest?.author ?? null,
    at,
    date: at === null && latest ? latest.date : null,
  };
};

export const sourceWhen = (source: SourceLine, now: number = Date.now()): string =>
  source.at !== null ? timeAgo(source.at, now) : (source.date ?? "");

// ---------- Header ----------

const HORIZON_WORDS: Record<Horizon, string> = { now: "Now", next: "Next", later: "Later" };

/** Initials alone ("TZ") show as an avatar; a name shows beside it. */
const owner = (name: string): string => {
  const initialsOnly = /^[A-Z]{1,3}$/.test(name.trim());
  return `<span class="inspector-owner" title="Owner: ${esc(name)}">${avatar({ name: `Owner: ${name}`, initials: initialsOnly ? name.trim() : undefined })}${
    initialsOnly ? "" : `<span>${esc(name)}</span>`
  }</span>`;
};

export const headerHtml = (card: Card, graph: PlanGraph, source: SourceLine, now: number = Date.now()): string => {
  const props = [
    card.status ? statusBadge(card.status, { className: "inspector-status" }) : "",
    card.horizon
      ? `<span class="inspector-horizon">${icon("roadmap", { size: 12 })}<span><span class="sr-only">When: </span>${HORIZON_WORDS[card.horizon]}</span></span>`
      : "",
    card.fields.owner ? owner(card.fields.owner) : "",
  ].filter(Boolean);
  const author = source.author;
  const who = author
    ? `<span class="inspector-source-who">· by ${esc(author)}, <span class="inspector-source-time" data-inspector-time>${esc(sourceWhen(source, now))}</span></span>`
    : "";
  const mark = author ? (/^you$/i.test(author) ? avatar({ name: "You", tone: "light" }) : agentAvatar(author)) : "";
  return `<div class="inspector-header">
      <div class="inspector-type-row">
        <span class="${cx("type-chip", `type-chip-${card.type}`)}">${glyph(card.type)}<span>${esc(ENTITY_META[card.type].label)}</span></span>
        <span class="inspector-id">${esc(card.id)}</span>
        <span class="inspector-spacer"></span>
        <button${attrs({ type: "button", class: "inspector-tool", "data-inspector-action": "close", "aria-label": "Close the card details", title: "Close" })}>${icon("close")}</button>
      </div>
      <h2 class="panel-title inspector-title">${esc(titleOf(card))}</h2>
      ${props.length ? `<div class="inspector-props">${props.join("")}</div>` : ""}
      ${source.place || who ? `<p class="inspector-source">${mark}${source.place ? `<span class="inspector-source-place">${esc(source.place)}</span> ` : ""}${who}</p>` : ""}
    </div>`;
};

// ---------- Tabs ----------

export const tabsHtml = (tabs: readonly InspectorTab[], current: InspectorTab, linkCount: number): string =>
  `<div class="inspector-tabs" role="tablist" aria-label="Card details">${tabs
    .map(
      (tab) =>
        `<button${attrs({
          type: "button",
          role: "tab",
          class: "inspector-tab",
          id: `inspector-tab-${tab}`,
          "data-inspector-tab": tab,
          "aria-selected": String(tab === current),
          "aria-controls": "inspector-tabpanel",
          tabindex: tab === current ? 0 : -1,
        })}>${TAB_LABELS[tab]}${tab === "links" && linkCount > 0 ? `<span class="inspector-tab-count">${linkCount}</span>` : ""}</button>`,
    )
    .join("")}</div>`;

// ---------- Score ----------

const sentenceHtml = (score: CardScore): string =>
  score.sentence.map((phrase) => (phrase.strong ? `<strong>${esc(phrase.text)}</strong>` : esc(phrase.text))).join("");

/** "Confidence · 80%, backed by 3 signals": the count becomes a link down to the evidence. */
const helperHtml = (helper: string, signals: number): string => {
  const match = /^(.*backed by )(\d+ signals?)$/.exec(helper);
  if (!match || signals === 0) return esc(helper);
  return `${esc(match[1])}<a class="inspector-link-inline" href="#inspector-evidence" data-inspector-action="evidence">${esc(match[2])}</a>`;
};

export interface Disclosures {
  math: boolean;
  evidence: boolean;
}

export const evidenceHtml = (signals: readonly Card[], open: boolean): string => {
  if (signals.length === 0) return "";
  const shown = open ? signals : signals.slice(0, 1);
  const rest = signals.length - 1;
  return `<section class="evidence" id="inspector-evidence" aria-labelledby="evidence-title" tabindex="-1">
      <div class="evidence-head"><h3 class="evidence-title" id="evidence-title">Evidence</h3><span class="evidence-count">${signals.length} ${plural(signals.length, "signal")}</span></div>
      <ul class="evidence-list">${shown
        .map((signal) => {
          const weight = weightLabel(signal.fields.weight);
          const source = signal.fields.source;
          return `<li class="signal"><button${attrs({ type: "button", class: "signal-body", "data-select-card": signal.id })}><span class="signal-quote">${esc(quote(signal.label))}</span>${
            source ? `<span class="signal-source">${esc(source)}</span>` : ""
          }</button>${weight ? `<span class="signal-weight" title="Weight ${esc(weight)}">${esc(weight)}</span>` : ""}</li>`;
        })
        .join("")}</ul>
      ${
        rest > 0
          ? `<button${attrs({ type: "button", class: "inspector-link", "data-inspector-action": "more-evidence", "aria-expanded": String(open) })}>${open ? "Show less" : `Show ${rest} more`}</button>`
          : ""
      }
    </section>`;
};

export const scoreHtml = (card: Card, graph: PlanGraph, open: Disclosures): string => {
  const score = graph.scores[card.id];
  if (!score) return "";
  const signals = signalsFor(card, graph);
  const ranked = score.value !== null && score.rank !== null;
  const method = graph.meta.framework && graph.meta.framework !== "none" ? frameworkTemplate(graph.meta.framework).shortLabel : "this method";
  const questions = score.inputs
    .map(
      (input) => `<div class="score-question">
          <dt class="score-ask">${esc(input.question)}</dt>
          <dd class="${cx("score-answer", !input.answer && "is-empty")}">${esc(input.answer || "Not answered")}</dd>
          <dd class="score-helper">${helperHtml(input.helper, signals.length)}</dd>
        </div>`,
    )
    .join("");
  return `<div class="score-hero">
        <span class="${cx("score-big", !ranked && "is-unscored")}">${ranked ? esc(formatScore(score.value as number)) : "—"}</span>
        <div class="score-rank">
          <span class="score-rank-line">${ranked ? `Rank ${score.rank} of ${score.of}` : "Not ranked yet"}</span>
          ${score.standing ? `<span class="score-standing">${esc(score.standing)}</span>` : ""}
        </div>
      </div>
      <p class="score-sentence">${sentenceHtml(score)}</p>
      <section class="score-inputs" aria-labelledby="score-inputs-title">
        <div class="score-inputs-head">
          <h3 class="inspector-label" id="score-inputs-title">What decides it</h3>
          <button type="button" class="inspector-link score-how" data-action="how-it-works">${icon("help", { size: 13 })}<span>How ${esc(method)} works</span></button>
        </div>
        <dl class="score-questions">${questions}</dl>
        ${
          score.math
            ? `<details class="score-math" data-disclosure="math"${open.math ? " open" : ""}><summary>${icon("chevronRight", { size: 11 })}<span>Show the math</span></summary><p class="score-math-text">${esc(score.math)}</p></details>`
            : ""
        }
      </section>
      ${evidenceHtml(signals, open.evidence)}`;
};

// ---------- Overview ----------

/** Fields the header, the Score tab or the card's own text already show. */
const SHOWN_ELSEWHERE = new Set(["owner", "source", "weight"]);

const fieldLabel = (key: string): string => capitalise(key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[-_]/g, " ").toLowerCase());

export const overviewHtml = (card: Card, graph: PlanGraph, open: Disclosures): string => {
  const score = graph.scores[card.id];
  const inputs = new Set(score?.inputs.map((input) => input.key) ?? []);
  const parts: string[] = [];
  if (card.type === "feedback") {
    const weight = weightLabel(card.fields.weight);
    const from = [card.fields.source, weight ? `weight ${weight}` : ""].filter(Boolean).join(" · ");
    if (from) parts.push(`<p class="overview-from">${esc(from)}</p>`);
  }
  if (score) parts.push(`<p class="score-sentence">${sentenceHtml(score)}</p>`);
  const fields = Object.entries(card.fields).filter(([key]) => !SHOWN_ELSEWHERE.has(key) && !inputs.has(key));
  if (card.spec) fields.push(["spec", card.spec]);
  if (fields.length) {
    parts.push(
      `<dl class="overview-fields">${fields
        .map(
          ([key, value]) =>
            `<div class="overview-field"><dt>${esc(fieldLabel(key))}</dt><dd${key === "spec" ? ' class="is-path"' : ""}>${esc(value)}</dd></div>`,
        )
        .join("")}</dl>`,
    );
  }
  const phases = graph.phases.filter((phase) => phase.card === card.id);
  if (phases.length) {
    parts.push(
      `<section class="overview-work" aria-labelledby="overview-work-title"><h3 class="inspector-label" id="overview-work-title">Work</h3><ul class="overview-phases">${phases
        .map((phase) => {
          const done = phase.tasks.filter((task) => task.state === "done").length;
          return `<li class="overview-phase"><span class="overview-phase-name">Phase ${esc(phase.number)} · ${esc(phase.name)}</span><span class="overview-phase-count">${done} of ${phase.tasks.length} ${plural(phase.tasks.length, "task")} done</span></li>`;
        })
        .join("")}</ul></section>`,
    );
  }
  parts.push(evidenceHtml(signalsFor(card, graph), open.evidence));
  const body = parts.filter(Boolean).join("");
  return body || `<p class="inspector-quiet">Nothing else is written about this card yet.</p>`;
};

// ---------- Spec ----------

/** The spec's opening, as plain text: headings, lists and markup stripped. */
export const specPreview = (body: string, limit = 280): string => {
  const text = body
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter((block) => block && !block.startsWith("#") && !block.startsWith("```") && !block.startsWith("|"))
    .map((block) =>
      block
        .replace(/^\s*[-*+]\s+(\[[ x~]\]\s+)?/gm, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/[*_`>]/g, "")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .join(" ");
  return text.length > limit ? `${text.slice(0, limit).replace(/\s+\S*$/, "")}…` : text;
};

export const specHtml = (card: Card, graph: PlanGraph): string => {
  if (!card.spec) {
    return `<p class="inspector-quiet">No spec for this card yet. Your agent writes specs in <span class="inspector-path">.syncrel/specs/</span>, one file per card.</p>`;
  }
  const spec = graph.specs.find((entry) => entry.path === card.spec);
  if (!spec) {
    return `<p class="inspector-path">${esc(card.spec)}</p><p class="inspector-quiet">The plan points to this spec, but the file isn't in the folder yet.</p>`;
  }
  const preview = specPreview(spec.body);
  return `<div class="spec-summary">
      <p class="inspector-path">${esc(spec.path)}</p>
      <h3 class="spec-summary-title">${esc(spec.title ?? card.label)}</h3>
      ${spec.status ? statusBadge(spec.status) : ""}
      ${preview ? `<p class="spec-summary-text">${esc(preview)}</p>` : ""}
    </div>`;
};

// ---------- Links ----------

export const linksHtml = (card: Card, graph: PlanGraph): string => {
  const rows = linksOf(card, graph);
  if (rows.length === 0) return `<p class="inspector-quiet">Not linked to anything yet.</p>`;
  return `<ul class="link-list">${rows
    .map(
      (row) =>
        `<li class="link-row"><span class="link-words">${esc(row.words)}</span><button${attrs({
          type: "button",
          class: "link-card",
          "data-select-card": row.other.id,
          "aria-label": `${row.words} ${ENTITY_META[row.other.type].label}: ${titleOf(row.other)}`,
        })}>${glyph(row.other.type)}<span class="link-card-label">${esc(titleOf(row.other))}</span>${
          row.link.relation === "blocks" ? icon("blocked", { size: 12, className: "link-blocked" }) : ""
        }</button></li>`,
    )
    .join("")}</ul>`;
};

export const tabHtml = (tab: InspectorTab, card: Card, graph: PlanGraph, open: Disclosures): string => {
  if (tab === "score") return scoreHtml(card, graph, open);
  if (tab === "spec") return specHtml(card, graph);
  if (tab === "links") return linksHtml(card, graph);
  return overviewHtml(card, graph, open);
};
