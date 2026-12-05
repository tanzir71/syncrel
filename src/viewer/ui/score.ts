import type { ScoreLevel } from "../../model/types";
import { attrs, cx, esc } from "./html";

export type { ScoreLevel };

// Score meter (Components, node 5:76): five bars, 2.4 wide, gap 2, 20 × 12, rising from
// 4.8 to 12 high. Lit bars are ink, the rest are --line-strong. Level 0 to 5 is the
// quintile of the score among cards of the same type.
const BAR_HEIGHTS = [4.8, 6.6, 8.4, 10.2, 12];

export const clampLevel = (level: number): ScoreLevel =>
  Math.max(0, Math.min(5, Math.round(Number.isFinite(level) ? level : 0))) as ScoreLevel;

export interface MeterOptions {
  /** Expose the meter to screen readers on its own (when no number sits next to it). */
  labelled?: boolean;
  className?: string;
}

export const scoreMeter = (level: number, options: MeterOptions = {}): string => {
  const lit = clampLevel(level);
  const bars = BAR_HEIGHTS.map(
    (height, index) =>
      `<rect class="${index < lit ? "meter-on" : "meter-off"}" x="${index * 4.4}" y="${12 - height}" width="2.4" height="${height}"/>`,
  ).join("");
  const a11y = options.labelled
    ? { role: "img", "aria-label": `Score level ${lit} of 5` }
    : { "aria-hidden": "true" };
  return `<svg${attrs({
    class: cx("score-meter", options.className),
    width: 20,
    height: 12,
    viewBox: "0 0 20 12",
    focusable: "false",
    "data-level": lit,
    ...a11y,
  })}>${bars}</svg>`;
};

export type ScoreTier = "top" | "default" | "unscored";

export interface ScoreChipOptions {
  /** The score as shown, for example 800. Leave out for an unscored card. */
  value?: number | string | null;
  /** Meter level 0 to 5. Level 5 (top 20%) gives the top tier: an ink number. */
  level?: number;
  /** Framework tag in Mono/10 Caps, for example "rice". Cards drop it; lists show it. */
  framework?: string;
  /** Render the unscored chip as a button ("Score it" is a call to action). */
  asButton?: boolean;
  className?: string;
}

/** Display a score: whole numbers get thousands separators; small fractions keep one decimal. */
export const formatScore = (value: number | string): string => {
  if (typeof value === "string") return value;
  if (!Number.isFinite(value)) return "–";
  const rounded = Math.abs(value) >= 10 ? Math.round(value) : Math.round(value * 10) / 10;
  return rounded.toLocaleString("en-US");
};

export const scoreTier = (value: unknown, level: number): ScoreTier =>
  value === null || value === undefined || value === "" ? "unscored" : clampLevel(level) === 5 ? "top" : "default";

/** Score chip (Components, node 5:98): tiers Top, Default and Unscored. */
export const scoreChip = (options: ScoreChipOptions = {}): string => {
  const { value, level = 0, framework, asButton = false, className } = options;
  const tier = scoreTier(value, level);
  const tag = framework ? `<span class="score-framework t-mono-10-caps">${esc(framework)}</span>` : "";
  if (tier === "unscored") {
    const tagName = asButton ? "button" : "span";
    return `<${tagName}${attrs({
      class: cx("score-chip", "score-chip-unscored", className),
      type: asButton ? "button" : undefined,
      "data-tier": tier,
    })}>${tag}<span class="score-cta">Score it</span></${tagName}>`;
  }
  const shown = formatScore(value as number | string);
  const lit = clampLevel(level);
  const label = `${framework ? `${framework.toUpperCase()} score` : "Score"} ${shown}, level ${lit} of 5`;
  return `<span${attrs({
    class: cx("score-chip", `score-chip-${tier}`, className),
    "data-tier": tier,
    role: "img",
    "aria-label": label,
  })}>${tag}<span class="score-value t-mono-12-strong">${esc(shown)}</span>${scoreMeter(lit)}</span>`;
};
