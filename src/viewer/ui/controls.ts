import type { EntityType } from "../../domain/types";
import type { RelationKind } from "../../model/types";
import type { LensId } from "../../store/app-state";
import { ENTITY_META } from "./entity";
import { glyph } from "./glyph";
import { attrs, cx, esc } from "./html";
import { type IconName, icon } from "./icons";

type ExtraAttrs = Record<string, string | number | boolean | null | undefined>;

// ---------- Button (Components, node 9:188) ----------
// 28px high; Primary (ink fill), Secondary (white, 1px line), Ghost; optional 14px icon.

export type ButtonKind = "primary" | "secondary" | "ghost";

export interface ButtonOptions {
  label: string;
  kind?: ButtonKind;
  icon?: IconName;
  /** Show only the icon; the label becomes the accessible name and the tooltip. */
  iconOnly?: boolean;
  disabled?: boolean;
  className?: string;
  attrs?: ExtraAttrs;
}

export const button = (options: ButtonOptions): string => {
  const { label, kind = "secondary", iconOnly = false, disabled = false, className } = options;
  const iconHtml = options.icon ? icon(options.icon, { size: 14 }) : "";
  return `<button${attrs({
    type: "button",
    class: cx("btn", `btn-${kind}`, iconOnly && "btn-icon", !options.icon && "btn-text", className),
    disabled,
    "aria-label": iconOnly ? label : undefined,
    title: iconOnly ? label : undefined,
    ...options.attrs,
  })}>${iconHtml}${iconOnly ? "" : `<span>${esc(label)}</span>`}</button>`;
};

// ---------- Edge label (Components, node 9:200) ----------
// 18px high, padding 2/6. Blocks is the only relation that is always labelled.

export type { RelationKind };

export const RELATION_LABELS: Record<RelationKind, string> = {
  drives: "Drives",
  blocks: "Blocks",
  signal: "Signal from",
  handoff: "Hands off to",
};

export const edgeLabel = (relation: RelationKind, text: string = RELATION_LABELS[relation]): string =>
  `<span class="${cx("edge-label", `edge-label-${relation}`)}" data-relation="${relation}">${
    relation === "blocks" ? icon("blocked", { size: 11 }) : ""
  }<span>${esc(text)}</span></span>`;

// ---------- Lens tab (Components, node 9:215) ----------
// 30px high, icon + label + count; the active tab has a white fill and a strong line.

export type { LensId };

export const LENSES: ReadonlyArray<{ id: LensId; label: string; icon: IconName }> = [
  { id: "map", label: "Map", icon: "connector" },
  { id: "fields", label: "Fields", icon: "field" },
  { id: "roadmap", label: "Roadmap", icon: "roadmap" },
  { id: "spec", label: "Spec", icon: "spec" },
  { id: "progress", label: "Progress", icon: "history" },
];

export interface LensTabOptions {
  lens: LensId;
  active?: boolean;
  /** A count ("12") or a share ("60%"), shown in mono after the label. */
  count?: string | number;
  attrs?: ExtraAttrs;
}

export const lensTab = (options: LensTabOptions): string => {
  const lens = LENSES.find((entry) => entry.id === options.lens) ?? LENSES[0];
  const active = Boolean(options.active);
  const count =
    options.count === undefined || options.count === "" ? "" : ` <span class="lens-count">${esc(options.count)}</span>`;
  return `<button${attrs({
    type: "button",
    role: "tab",
    class: cx("lens-tab", active && "is-active"),
    "aria-selected": String(active),
    tabindex: active ? 0 : -1,
    "data-lens": lens.id,
    ...options.attrs,
  })}>${icon(lens.icon, { size: 15 })}<span class="lens-label">${esc(lens.label)}</span>${count}</button>`;
};

// ---------- Type filter (Components, node 9:290) ----------
// The legend chip is also the filter. Off fades the glyph and greys the label.

export interface TypeFilterOptions {
  type: EntityType;
  count?: number;
  on?: boolean;
  attrs?: ExtraAttrs;
}

export const typeFilter = (options: TypeFilterOptions): string => {
  const on = options.on ?? true;
  const plural = ENTITY_META[options.type].plural;
  const count = options.count === undefined ? "" : ` <span class="type-filter-count">${options.count}</span>`;
  return `<button${attrs({
    type: "button",
    class: cx("type-filter", !on && "is-off"),
    "aria-pressed": String(on),
    "data-type": options.type,
    title: `${on ? "Hide" : "Show"} ${plural.toLowerCase()}`,
    ...options.attrs,
  })}>${glyph(options.type, { size: 12 })}<span class="type-filter-label">${esc(plural)}</span>${count}</button>`;
};

// ---------- Avatars (Components, nodes 9:295 and 30:2851) ----------
// People are round with initials; agents are square with the sparkle mark.

export const initialsOf = (name: string): string => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
};

export interface AvatarOptions {
  name: string;
  /** Initials to show; worked out from the name when left out. */
  initials?: string;
  tone?: "ink" | "light";
  className?: string;
}

export const avatar = (options: AvatarOptions): string =>
  `<span${attrs({
    class: cx("avatar", `avatar-${options.tone ?? "ink"}`, options.className),
    role: "img",
    "aria-label": options.name,
    title: options.name,
  })}><span aria-hidden="true">${esc(options.initials ?? initialsOf(options.name))}</span></span>`;

export const agentAvatar = (name = "Your agent", className?: string): string =>
  `<span${attrs({ class: cx("agent-avatar", className), role: "img", "aria-label": name, title: name })}>${icon(
    "sparkle",
    { size: 14 },
  )}</span>`;

// ---------- Kbd (Components, node 9:296) ----------

export const kbd = (keys: string): string => `<kbd class="kbd">${esc(keys)}</kbd>`;
