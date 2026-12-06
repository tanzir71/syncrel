import type { EntityType } from "../../domain/types";
import { ENTITY_META } from "./entity";
import { attrs, cx } from "./html";

// Glyph shapes from Figma (Components, node 5:18), on a 16px grid. Each type has its own
// shape so the map still reads in greyscale. Colour comes from CSS: .glyph-<type>.
const GLYPH_SHAPES: Record<EntityType, string> = {
  goal: `<circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8" cy="8" r="2.5" fill="currentColor"/>`,
  actor: `<circle cx="8" cy="4.5" r="3" fill="currentColor"/><path d="M2 14.5A6 6 0 0 1 14 14.5Z" fill="currentColor"/>`,
  impact: `<path d="M8 1.5L14.06 10.88H1.94Z" fill="currentColor"/>`,
  feature: `<rect x="2" y="2" width="12" height="12" fill="currentColor"/>`,
  deliverable: `<path d="M8 1L14.06 4.5V11.5L8 15L1.94 11.5V4.5Z" fill="currentColor"/>`,
  feedback: `<path d="M8 1L15 8L8 15L1 8Z" fill="currentColor"/>`,
  note: `<rect x="3.5" y="3.5" width="9" height="9" fill="none" stroke="currentColor" stroke-width="2"/>`,
};

export interface GlyphOptions {
  /** 12 or 16 px. */
  size?: 12 | 16;
  /** Give the glyph an accessible name, for when no type label sits next to it. */
  labelled?: boolean;
  className?: string;
}

/** The type glyph in its entity strong colour. Decorative unless `labelled`. */
export const glyph = (type: EntityType, options: GlyphOptions = {}): string => {
  const { size = 16, labelled = false, className } = options;
  const a11y = labelled ? { role: "img", "aria-label": ENTITY_META[type].label } : { "aria-hidden": "true" };
  return `<svg${attrs({
    class: cx("glyph", `glyph-${type}`, className),
    width: size,
    height: size,
    viewBox: "0 0 16 16",
    focusable: "false",
    "data-type": type,
    ...a11y,
  })}>${GLYPH_SHAPES[type]}</svg>`;
};
