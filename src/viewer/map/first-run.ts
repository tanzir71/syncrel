// First run (screen 05, Figma 19:1162). An empty plan that can be edited asks "What are you
// deciding?" with three starts, and previews the pointed-at start on the canvas as a chain of
// ghost cards joined by labelled arrows. Choosing a start, or clicking one of its ghost cards,
// writes it to plan.md. Start blank or Esc keeps an empty canvas.

import { DEFAULT_START, STARTS, type Start, startById } from "../../model/starts";
import type { AppState } from "../../store/app-state";
import { isEditable } from "../shell/banner";
import { ENTITY_META } from "../ui/entity";
import { glyph } from "../ui/glyph";
import { attrs, esc } from "../ui/html";

/** The picker shows on the map of an empty plan that can be edited, until the person starts blank. */
export const showsFirstRun = (state: AppState): boolean =>
  state.lens === "map" && state.graph !== null && state.graph.cards.length === 0 && isEditable(state) && !state.startBlank;

export interface FirstRunActions {
  /** Writes a start, then opens the card at `fill` (its place in the start) for naming. */
  choose(start: Start, fill: number): void;
  /** Start blank: keep the empty canvas. */
  blank(): void;
}

const rect = (className: string, x: number, y: number, width: number, height: number): string =>
  `<rect class="${className}" x="${x}" y="${y}" width="${width}" height="${height}"/>`;

/** The 84 × 60 thumbnails: a RICE scatter, an impact tree, and story-map lanes. */
const THUMBS: Record<Start["id"], string> = {
  rice: [
    rect("thumb-line", 41.5, 6, 1, 48),
    rect("thumb-line", 6, 29.5, 72, 1),
    ...[
      [16, 12],
      [54, 16],
      [24, 38],
      [60, 42],
      [48, 10],
    ].map(([x, y]) => rect("thumb-feature", x, y, 6, 6)),
  ].join(""),
  "impact-mapping": [
    rect("thumb-goal", 38, 6, 8, 8),
    rect("thumb-line", 41.5, 14, 1, 8),
    rect("thumb-line", 20, 21.5, 44, 1),
    rect("thumb-actor", 16, 24, 8, 8),
    rect("thumb-actor", 60, 24, 8, 8),
    rect("thumb-line", 19.5, 32, 1, 8),
    rect("thumb-line", 63.5, 32, 1, 8),
    rect("thumb-impact", 16, 40, 8, 8),
    rect("thumb-impact", 60, 40, 8, 8),
  ].join(""),
  "story-map": [
    rect("thumb-line", 6, 19.5, 72, 1),
    rect("thumb-line", 6, 39.5, 72, 1),
    ...[
      [8, 8, 22],
      [34, 8, 16],
      [8, 27, 14],
      [26, 27, 26],
      [56, 27, 18],
      [8, 46, 30],
    ].map(([x, y, width]) => rect("thumb-lane", x, y, width, 8)),
  ].join(""),
};

const thumb = (start: Start): string =>
  `<svg class="start-thumb" width="84" height="60" viewBox="0 0 84 60" aria-hidden="true" focusable="false">${THUMBS[start.id]}</svg>`;

const optionHtml = (start: Start, previewing: boolean): string =>
  `<button${attrs({ type: "button", class: "start-option", "data-start": start.id, "aria-current": previewing ? "true" : undefined })}>
      ${thumb(start)}
      <span class="start-option-text">
        <span class="start-option-title">${esc(start.title)}</span>
        <span class="start-option-method">${esc(`${start.name} · ${start.does}`)}</span>
        <span class="start-option-previewing"${previewing ? "" : " hidden"}>Previewing on the canvas</span>
      </span>
    </button>`;

const arrow = `<svg class="ghost-arrow-line" width="12" height="28" viewBox="0 0 12 28" aria-hidden="true" focusable="false"><path d="M6 0.5V27M1.5 22.5L6 27L10.5 22.5"/></svg>`;

/** The preview: the start's cards, as ghosts, joined by arrows that say how each leads on. */
export const previewHtml = (start: Start): string =>
  `<p class="start-preview-label">Preview · ${esc(start.name)}</p>
    <ol class="ghost-chain">${start.steps
      .map((step, index) => {
        const type = ENTITY_META[step.type].label;
        const link = step.link
          ? `<div class="ghost-arrow" aria-hidden="true">${arrow}<span class="ghost-arrow-words">${esc(step.link.words)}</span></div>`
          : "";
        return `<li class="ghost-step">${link}<button${attrs({
          type: "button",
          class: `ghost-card tone-${step.type}`,
          "data-fill": index,
          "aria-label": `Fill in the ${type.toLowerCase()}: ${step.question}`,
        })}><span class="ghost-card-type">${glyph(step.type)}<span>${esc(type)}</span></span> <span class="ghost-card-question">${esc(step.question)}</span></button></li>`;
      })
      .join("")}</ol>
    <p class="start-preview-hint">Click any ghost card to fill it in. Press Esc to keep a blank canvas.</p>`;

export const FIRST_RUN_HTML = (previewing: Start = DEFAULT_START): string => `
  <div class="first-run-inner">
    <section class="start-card" aria-labelledby="start-title">
      <h2 class="start-title" id="start-title">What are you deciding?</h2>
      <p class="start-lead">Pick a starting point. You can switch frameworks any time and your cards stay.</p>
      <div class="start-options" role="group" aria-labelledby="start-title">${STARTS.map((start) => optionHtml(start, start === previewing)).join("")}</div>
      <div class="start-footer">
        <button type="button" class="start-browse" data-action="browse-frameworks" aria-haspopup="dialog">Browse all 31 frameworks</button>
        <span class="start-spacer"></span>
        <a class="btn btn-secondary btn-text" href="?example=q3-product-strategy">Open an example</a>
        <button type="button" class="btn btn-ghost btn-text" data-start-blank>Start blank</button>
      </div>
    </section>
    <section class="start-preview" aria-label="Preview" data-start-preview>${previewHtml(previewing)}</section>
  </div>`;

export interface FirstRun {
  element: HTMLElement;
  destroy(): void;
}

/** Builds the picker. Pointing at a start (hover or focus) previews it; clicking chooses it. */
export const createFirstRun = (actions: FirstRunActions): FirstRun => {
  const element = document.createElement("div");
  element.className = "first-run";
  element.innerHTML = FIRST_RUN_HTML();
  const preview = element.querySelector<HTMLElement>("[data-start-preview]") as HTMLElement;
  let previewing = DEFAULT_START;

  const show = (start: Start): void => {
    if (start === previewing) return;
    previewing = start;
    for (const option of element.querySelectorAll<HTMLElement>("[data-start]")) {
      const on = option.dataset.start === start.id;
      if (on) option.setAttribute("aria-current", "true");
      else option.removeAttribute("aria-current");
      const note = option.querySelector<HTMLElement>(".start-option-previewing");
      if (note) note.hidden = !on;
    }
    preview.innerHTML = previewHtml(start);
  };

  const pointedAt = (event: Event): void => {
    const start = startById((event.target as HTMLElement).closest<HTMLElement>("[data-start]")?.dataset.start);
    if (start) show(start);
  };
  element.addEventListener("pointerover", pointedAt);
  element.addEventListener("focusin", pointedAt);

  element.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    const start = startById(target.closest<HTMLElement>("[data-start]")?.dataset.start);
    if (start) {
      actions.choose(start, 0);
      return;
    }
    const ghost = target.closest<HTMLElement>("[data-fill]");
    if (ghost) {
      actions.choose(previewing, Number(ghost.dataset.fill));
      return;
    }
    if (target.closest("[data-start-blank]")) actions.blank();
  });

  // Up and down move between the starts, as in a list.
  element.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const options = [...element.querySelectorAll<HTMLElement>("[data-start]")];
    const index = options.indexOf(document.activeElement as HTMLElement);
    if (index < 0) return;
    event.preventDefault();
    options[(index + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length]?.focus();
  });

  return { element, destroy: () => element.remove() };
};
