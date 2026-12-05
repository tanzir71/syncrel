// The score matrix layout (screen 06, Figma 21:1285), drawn into the map's world so the map's
// pan, zoom and Fit keep working. A white plot with dark axes and dashed centre lines; quadrants
// named in plain words, Quick wins the only one tinted; "More value" up and "More work" across;
// each scored card a dot with its name and score beside it; and a tray for cards not placed yet.

import { FRAMEWORK_GUIDE } from "../../model/framework-copy";
import { QUADRANTS, type Quadrant, type ScoreMatrix } from "../../model/matrix";
import type { Card, PlanGraph } from "../../model/types";
import { ENTITY_META } from "../ui/entity";
import { glyph } from "../ui/glyph";
import { attrs, cx, esc } from "../ui/html";
import { formatScore, scoreChip } from "../ui/score";
import type { Rect } from "./edges";

export const PLOT_WIDTH = 776;
export const PLOT_HEIGHT = 588;

/** What the matrix covers on the map, labels and tray included, for Fit. */
export const matrixBounds = (matrix: ScoreMatrix): Rect => ({
  x: -72,
  y: -16,
  width: PLOT_WIDTH + 72 + 16,
  height: PLOT_HEIGHT + 16 + (matrix.unplaced.length ? 96 : 48),
});

/** "16k", "8", "2.4": short tick labels. */
export const tickLabel = (value: number): string => {
  if (value >= 1e6) return `${Number((value / 1e6).toPrecision(3))}m`;
  if (value >= 1e3) return `${Number((value / 1e3).toPrecision(3))}k`;
  return String(Number(value.toPrecision(3)));
};

const QUADRANT_CORNERS: Array<[Quadrant, string]> = [
  ["quick-wins", "top left"],
  ["big-bets", "top right"],
  ["fill-ins", "bottom left"],
  ["time-sinks", "bottom right"],
];

const quadrantLabel = ([quadrant, corner]: [Quadrant, string]): string =>
  `<div class="${cx("matrix-quadrant", ...corner.split(" ").map((side) => `is-${side}`), quadrant === "quick-wins" && "is-quick-wins")}"><span class="matrix-quadrant-name">${esc(
    QUADRANTS[quadrant].name,
  )}</span><span class="matrix-quadrant-hint">${esc(QUADRANTS[quadrant].hint)}</span></div>`;

const axes = (matrix: ScoreMatrix): string => {
  const unit = matrix.workKey === "effort" ? " pw" : "";
  const across = matrix.work.ticks
    .map((tick, index, all) => {
      const left = (tick / matrix.work.max) * PLOT_WIDTH;
      const text = `${tickLabel(tick)}${index === all.length - 1 ? unit : ""}`;
      return `<span class="${cx("matrix-tick", "is-across", index === all.length - 1 && "is-last")}" style="left:${left}px">${esc(text)}</span>`;
    })
    .join("");
  const up = matrix.value.ticks
    .map((tick) => `<span class="matrix-tick is-up" style="top:${PLOT_HEIGHT - (tick / matrix.value.max) * PLOT_HEIGHT}px">${esc(tickLabel(tick))}</span>`)
    .join("");
  return `<div class="matrix-ticks" aria-hidden="true">${across}${up}</div>
    <p class="matrix-axis-title is-across" aria-hidden="true">More work <span class="matrix-arrow">→</span></p>
    <p class="matrix-axis-title is-up" aria-hidden="true">More value <span class="matrix-arrow">→</span></p>`;
};

const pointHtml = (card: Card, point: ScoreMatrix["points"][number], graph: Pick<PlanGraph, "scores">, selected: string | null): string => {
  const x = point.across * PLOT_WIDTH;
  const y = (1 - point.up) * PLOT_HEIGHT;
  const score = graph.scores[card.id];
  const chip = score && score.value !== null ? scoreChip({ value: score.value, level: score.level }) : "";
  // Near the right edge the name sits to the left of its dot, so it stays on the plot.
  const side = point.across > 0.62 ? `right:${PLOT_WIDTH - x + 12}px` : `left:${x + 12}px`;
  const words = [
    `${ENTITY_META[card.type].label}: ${card.label}`,
    score && score.value !== null ? `score ${formatScore(score.value)}` : "",
    QUADRANTS[point.quadrant].name.toLowerCase(),
  ]
    .filter(Boolean)
    .join(", ");
  return `<span class="matrix-dot tone-${card.type}" style="left:${x}px;top:${y}px" aria-hidden="true"></span><div${attrs({
    class: cx("matrix-point", card.id === selected && "is-selected"),
    style: `${side};top:${y}px`,
    "data-card-id": card.id,
    "data-quadrant": point.quadrant,
    role: "button",
    tabindex: 0,
    "aria-pressed": String(card.id === selected),
    "aria-label": words,
  })}>${glyph(card.type, { size: 12 })}<span class="matrix-point-name">${esc(card.label)}</span>${chip}</div>`;
};

const trayHtml = (matrix: ScoreMatrix, cards: Map<string, Card>, framework: string, selected: string | null): string => {
  if (matrix.unplaced.length === 0) return "";
  const items = matrix.unplaced
    .map((entry) => {
      const card = cards.get(entry.id);
      if (!card) return "";
      const needs = entry.missing.length ? `needs ${entry.missing.join(", ")}` : "not scored yet";
      return `<div${attrs({
        class: cx("matrix-tray-item", card.id === selected && "is-selected"),
        "data-card-id": card.id,
        role: "button",
        tabindex: 0,
        "aria-pressed": String(card.id === selected),
        "aria-label": `${ENTITY_META[card.type].label}: ${card.label}, ${needs}`,
      })}>${glyph(card.type, { size: 12 })}<span class="matrix-point-name">${esc(card.label)}</span><span class="matrix-tray-needs">${esc(needs)}</span>${scoreChip({ framework })}</div>`;
    })
    .join("");
  return `<div class="matrix-tray" style="top:${PLOT_HEIGHT + 46}px"><span class="matrix-tray-label">Not on the matrix</span>${items}</div>`;
};

/** Why there is nothing to place: the framework doesn't ask how much work a card is. */
export const unplottedNote = (framework: PlanGraph["meta"]["framework"]): string =>
  framework && framework !== "none"
    ? `${FRAMEWORK_GUIDE[framework].name} doesn't ask how much work a card is, so the score matrix has nothing to place. RICE, WSJF and Cost of delay do.`
    : "Choose a framework that scores cards, like RICE, and the score matrix places them by value against work.";

/** Draws the matrix into the map's world. */
export const drawMatrix = (world: HTMLElement, graph: PlanGraph, matrix: ScoreMatrix, selected: string | null): void => {
  const cards = new Map(graph.cards.map((card) => [card.id, card]));
  const framework = graph.meta.framework && graph.meta.framework !== "none" ? graph.meta.framework : "";
  const points = matrix.points
    .map((point) => {
      const card = cards.get(point.id);
      return card ? pointHtml(card, point, graph, selected) : "";
    })
    .join("");
  const plot = `<div class="matrix-plot" aria-hidden="true">
      <div class="matrix-zone"></div>
      <div class="matrix-centre is-across"></div>
      <div class="matrix-centre is-up"></div>
      <div class="matrix-axis is-across"></div>
      <div class="matrix-axis is-up"></div>
      ${matrix.plotted ? QUADRANT_CORNERS.map(quadrantLabel).join("") : ""}
    </div>`;
  const note = matrix.plotted ? "" : `<p class="matrix-note">${esc(unplottedNote(graph.meta.framework))}</p>`;
  world.innerHTML = `<div class="matrix" role="group" aria-label="Score matrix: more value up, more work across" style="width:${PLOT_WIDTH}px;height:${PLOT_HEIGHT}px">
      ${plot}${matrix.plotted ? axes(matrix) : ""}${note}${points}${trayHtml(matrix, cards, framework, selected)}
    </div>`;
};

/** Where each card on the matrix sits on the map, for revealing a card selected elsewhere. */
export const matrixRects = (world: HTMLElement): Map<string, Rect> => {
  const rects = new Map<string, Rect>();
  for (const element of world.querySelectorAll<HTMLElement>("[data-card-id]")) {
    let x = 0;
    let y = 0;
    for (let node: HTMLElement | null = element; node && node !== world; node = node.offsetParent as HTMLElement | null) {
      x += node.offsetLeft;
      y += node.offsetTop;
    }
    rects.set(element.dataset.cardId as string, { x, y, width: element.offsetWidth, height: element.offsetHeight });
  }
  return rects;
};
