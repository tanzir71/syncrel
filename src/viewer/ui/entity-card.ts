import type { EntityStatus, EntityType } from "../../domain/types";
import { ENTITY_META, STATUS_LABELS } from "./entity";
import { glyph } from "./glyph";
import { attrs, cx, esc } from "./html";
import { icon } from "./icons";
import { formatScore, scoreChip } from "./score";
import { statusBadge } from "./status";

// Entity card (Components, node 8:380). 224px wide. A header row (glyph, type label in the
// entity text colour, score on the right), the title, and a meta row (status plus one
// metric). Feedback gets a 3px left bar, quote text and its weight; notes a tinted fill.
// Default and Selected states for all seven types.

export type ZoomTier = "far" | "mid" | "close";

/** Semantic zoom tier from the card's on-screen width: under 80px far, 80 to 160 mid, over 160 close. */
export const zoomTier = (onScreenWidth: number): ZoomTier =>
  onScreenWidth < 80 ? "far" : onScreenWidth <= 160 ? "mid" : "close";

export interface EntityCardData {
  id: string;
  type: EntityType;
  title: string;
  status?: EntityStatus;
  /** One metric for the meta row, for example "$120k" or "42 accounts". */
  metric?: string;
  /** Score and its meter level. `null` shows the unscored chip; leave out for no chip. */
  score?: { value: number | string; level: number } | null;
  /** Feedback weight, for example "+3". */
  weight?: string;
  /** Where feedback came from, or who wrote a note and when. Shown in the meta row. */
  source?: string;
  /** Number of links, shown on hover. */
  links?: number;
}

export interface EntityCardOptions {
  selected?: boolean;
  /** Set a tier on the card itself. Usually the canvas sets data-zoom on an ancestor. */
  zoom?: ZoomTier;
  /** Make the card focusable and pressable (the map). Off for static previews. */
  interactive?: boolean;
  className?: string;
}

const QUOTED = /^["“'‘]/;

/** Feedback reads as a quote: “like this”, unless it already starts with one. */
export const quote = (text: string): string => (QUOTED.test(text.trim()) ? text : `“${text}”`);

/** The accessible name: type, title, status and score in one sentence. */
export const cardLabel = (card: EntityCardData): string => {
  const parts = [`${ENTITY_META[card.type].label}: ${card.title}`];
  if (card.status) parts.push(STATUS_LABELS[card.status]);
  if (card.score) parts.push(`score ${formatScore(card.score.value)}`);
  else if (card.score === null) parts.push("not scored yet");
  if (card.weight) parts.push(`weight ${card.weight}`);
  return parts.join(", ");
};

const linksCount = (links: number | undefined): string =>
  links && links > 0
    ? `<span class="card-links" title="${links} ${links === 1 ? "link" : "links"}">${icon("link", { size: 12 })}<span>${links}</span></span>`
    : "";

const typeLabel = (type: EntityType): string =>
  `<span class="card-type t-label-11">${esc(ENTITY_META[type].label)}</span>`;

const metaRow = (card: EntityCardData): string => {
  const items = [
    card.status ? statusBadge(card.status) : "",
    card.metric ? `<span class="card-metric">${esc(card.metric)}</span>` : "",
    card.source ? `<span class="card-metric">${esc(card.source)}</span>` : "",
  ].join("");
  const links = linksCount(card.links);
  if (!items && !links) return "";
  return `<div class="card-meta">${items}<span class="card-spacer"></span>${links}</div>`;
};

/** Goal, actor, impact, feature and deliverable: a 2px top bar in the type colour. */
const structuralCard = (card: EntityCardData): string => {
  const score = card.score === undefined ? "" : scoreChip(card.score ? { ...card.score } : {});
  return `<div class="card-header">${glyph(card.type)}${typeLabel(card.type)}<span class="card-spacer"></span>${score}</div>
<div class="card-body"><div class="card-title t-heading-14">${esc(card.title)}</div>${metaRow(card)}</div>`;
};

/** Feedback and notes: the type tag sits inside the body, the title reads as text. */
const textCard = (card: EntityCardData): string => {
  const weight = card.weight ? `<span class="card-weight t-mono-12-strong">${esc(card.weight)}</span>` : "";
  const title = card.type === "feedback" ? quote(card.title) : card.title;
  return `<div class="card-body"><div class="card-tag">${glyph(card.type)}${typeLabel(card.type)}<span class="card-spacer"></span>${weight}</div>
<div class="card-title card-text">${esc(title)}</div>${metaRow(card)}</div>`;
};

export const entityCard = (card: EntityCardData, options: EntityCardOptions = {}): string => {
  const { selected = false, zoom, interactive = false, className } = options;
  const isText = card.type === "feedback" || card.type === "note";
  return `<div${attrs({
    class: cx("entity-card", `entity-card-${card.type}`, selected && "is-selected", className),
    "data-card-id": card.id,
    "data-type": card.type,
    "data-zoom": zoom,
    // A card that is only shown is a named group: a name on a plain div is not allowed in ARIA.
    role: interactive ? "button" : "group",
    tabindex: interactive ? 0 : undefined,
    "aria-pressed": interactive ? String(selected) : undefined,
    "aria-label": cardLabel(card),
  })}>${isText ? textCard(card) : structuralCard(card)}</div>`;
};
