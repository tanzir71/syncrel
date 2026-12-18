// Trace a path (screen 15, Figma 63:4499): T on a card walks from its goal down to what ships.
// Everything off the path dims; the path's links turn ink; round numbered badges mark the
// steps; "Why this card exists" says it in one sentence with each card in its type colour; and
// a playback bar (Back, Play or Pause, Next, Exit) takes the dock's place. The step is the
// selected card's place on the path, so the outline and the inspector follow along.

import { type Trace, type TraceStep, traceCard, traceSteps, whyItExists } from "../../model/trace";
import type { PlanGraph } from "../../model/types";
import type { AppState } from "../../store/app-state";
import { ENTITY_META } from "../ui/entity";
import { attrs, cx, esc } from "../ui/html";
import type { Rect } from "./edges";

/** How long each step shows while playing. */
export const TRACE_STEP_MS = 2400;

export type TraceCommand = "back" | "next" | "play" | "pause" | "exit";

export interface ActiveTrace {
  trace: Trace;
  steps: TraceStep[];
  /** The selected card's place on the path, from 0. */
  step: number;
  playing: boolean;
}

const cache = new WeakMap<PlanGraph, Map<string, { trace: Trace; steps: TraceStep[] }>>();

const traced = (graph: PlanGraph, cardId: string): { trace: Trace; steps: TraceStep[] } => {
  let byCard = cache.get(graph);
  if (!byCard) {
    byCard = new Map();
    cache.set(graph, byCard);
  }
  let found = byCard.get(cardId);
  if (!found) {
    const trace = traceCard(graph, cardId);
    found = { trace, steps: traceSteps(graph, trace) };
    byCard.set(cardId, found);
  }
  return found;
};

/**
 * The trace on screen: on the map's free layout, while the selected card is on the traced path.
 * Null when there is none, or when it has ended (the selection left the path, the card is gone).
 */
export const activeTrace = (state: Pick<AppState, "trace" | "graph" | "selected" | "lens" | "layout" | "hidden">): ActiveTrace | null => {
  const { trace, graph, selected } = state;
  if (!trace || !graph || !selected || state.lens !== "map" || state.layout !== "free") return null;
  if (!graph.cards.some((card) => card.id === trace.cardId)) return null;
  const found = traced(graph, trace.cardId);
  const step = found.trace.path.indexOf(selected);
  return step < 0 ? null : { ...found, step, playing: trace.playing };
};

/** Where a card's path starts, for T: the first step, and whether there is more to play. */
export const traceStart = (graph: PlanGraph, cardId: string): { first: string; playing: boolean } => {
  const { trace } = traced(graph, cardId);
  return { first: trace.path[0], playing: trace.path.length > 1 };
};

const NOT_ON_A_PATH = "This card isn't on a path from a goal yet, so there is no chain to explain.";

/** "Why this card exists", each named card in its type colour, and how to trace another. */
export const whyHtml = (graph: Pick<PlanGraph, "cards" | "links">, cardId: string): string => {
  const types = new Map(graph.cards.map((card) => [card.id, card.type]));
  const phrases = whyItExists(graph, cardId);
  const sentence = phrases.length
    ? phrases
        .map((phrase) => {
          const type = phrase.cardId ? types.get(phrase.cardId) : undefined;
          return type ? `<span class="trace-why-name tone-${type}">${esc(phrase.text)}</span>` : esc(phrase.text);
        })
        .join("")
    : esc(NOT_ON_A_PATH);
  return `<section class="trace-why" aria-labelledby="trace-why-title">
      <h2 class="trace-why-title" id="trace-why-title">Why this card exists</h2>
      <p class="trace-why-text">${sentence}</p>
      <p class="trace-why-hint">Press <kbd class="kbd">T</kbd> on any card to trace it</p>
    </section>`;
};

/** The playback bar: Back, Play or Pause, Next, a segment per step, the step's line, Exit. */
export const traceBarHtml = (active: ActiveTrace): string => {
  const { steps, step, playing } = active;
  const current = steps[step];
  const last = steps.length - 1;
  const button = (role: string, command: TraceCommand, label: string, disabled = false, primary = false) =>
    `<button${attrs({ type: "button", class: cx("trace-button", primary && "is-primary"), "data-trace": command, "data-trace-role": role, disabled })}>${label}</button>`;
  return `<div class="trace-bar" role="group" aria-label="Trace playback">
      <div class="trace-controls">
        ${button("back", "back", "Back", step === 0)}
        ${button("toggle", playing ? "pause" : "play", playing ? "Pause" : "Play", last === 0, true)}
        ${button("next", "next", "Next", step === last)}
      </div>
      <div class="trace-progress" aria-hidden="true">${steps.map((_, index) => `<span class="${cx("trace-segment", index <= step && "is-done")}"></span>`).join("")}</div>
      <p class="trace-caption" aria-live="polite">
        <span class="trace-step">Step ${step + 1} of ${steps.length} · ${esc(ENTITY_META[current.type].label)}</span>
        <span class="trace-sentence">${esc(current.caption)}</span>
      </p>
      ${button("exit", "exit", "Exit").replace('class="trace-button"', 'class="trace-exit"')}
    </div>`;
};

/** The round step badges, on each traced card's top-left corner. */
export const traceBadgesHtml = (active: ActiveTrace, rects: Map<string, Rect>): string =>
  active.trace.path
    .map((id, index) => {
      const rect = rects.get(id);
      return rect
        ? `<span class="${cx("trace-badge", index === active.step && "is-current")}" style="left:${rect.x}px;top:${rect.y}px">${index + 1}</span>`
        : "";
    })
    .join("");
