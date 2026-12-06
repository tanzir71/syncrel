// Small pieces the landing clips share (MOTION.md): an edge that can reveal, the drawn demo
// cursor, and stacks of text where one line swaps for another. Anything marked `lp-only-moving`
// is hidden in the resting frame and only shows while a clip plays.

/**
 * An edge in its own box, as the design's "Reveal" frames are: the box is what a clip clips, so
 * dashed lines stay dashed. `box` is x, y, width and height in stage coordinates; the paths inside
 * keep stage coordinates too.
 */
export const revealEdge = (box: readonly [number, number, number, number], attrs: string, inner: string): string => {
  const [x, y, w, h] = box;
  return `<div class="lp-reveal" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px" ${attrs}><svg class="lp-edges" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" focusable="false">${inner}</svg></div>`;
};

/** An open arrowhead with its tip at (x, y). */
export const arrowHead = (x: number, y: number, towards: "down" | "up" | "right" | "left"): string => {
  if (towards === "down") return `<path class="lp-arrow" d="M${x - 4} ${y - 5}L${x} ${y}L${x + 4} ${y - 5}"/>`;
  if (towards === "up") return `<path class="lp-arrow" d="M${x - 4} ${y + 5}L${x} ${y}L${x + 4} ${y + 5}"/>`;
  if (towards === "right") return `<path class="lp-arrow" d="M${x - 5} ${y - 4}L${x} ${y}L${x - 5} ${y + 4}"/>`;
  return `<path class="lp-arrow" d="M${x + 5} ${y - 4}L${x} ${y}L${x + 5} ${y + 4}"/>`;
};

/** The demo cursor: a drawn arrow, never the visitor's pointer. (x, y) is where it rests. */
export const demoCursor = (x: number, y: number, attrs: string): string =>
  `<span class="lp-cursor lp-only-moving" style="left:${x}px;top:${y}px" ${attrs} aria-hidden="true"><svg width="18" height="22" viewBox="0 0 18 22" focusable="false"><path transform="translate(1.5 1.5)" d="M0 0V15.5L4.1 11.7L6.9 18.7L9.8 17.5L7.1 10.7H12.7Z"/></svg></span>`;

/**
 * Lines that share one place, for hold-step swaps. The first is the resting line and the only one
 * a screen reader hears; the others show only while the clip plays.
 */
export const stack = (className: string, lines: readonly { html: string; attrs?: string; className?: string }[]): string =>
  `<span class="lp-stack ${className}">${lines
    .map(({ html, attrs = "", className: lineClass = "" }, i) =>
      i === 0 ? `<span class="${lineClass}" ${attrs}>${html}</span>` : `<span class="lp-only-moving ${lineClass}" aria-hidden="true" ${attrs}>${html}</span>`,
    )
    .join("")}</span>`;
