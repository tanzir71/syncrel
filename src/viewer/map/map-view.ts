// The map lens: a workspace canvas with a dot grid that pans and zooms. Drag the background,
// hold Space and drag anywhere, or scroll to move; Ctrl+scroll (or pinch) and the zoom control
// at the bottom right zoom. The view keeps its place while the plan updates underneath it.

import { CARD_WIDTH, type Layout, layoutGraph } from "../../model/layout";
import type { PlanGraph } from "../../model/types";
import type { AppState } from "../../store/app-state";
import { zoomTier } from "../ui/entity-card";
import { icon } from "../ui/icons";
import type { Rect } from "./edges";
import { boundsOf, drawCards, drawEdges, measureCards } from "./scene";
import {
  IDENTITY,
  PAN_STEP,
  type Viewport,
  fitView,
  gridFor,
  panBy,
  startView,
  stepZoom,
  wheelPixels,
  wheelZoomFactor,
  zoomAt,
  zoomLabel,
} from "./viewport";

export interface MapView {
  element: HTMLElement;
  update(state: AppState): void;
  /** Where the map is now, to hand to the next map view. */
  memory(): MapMemory;
  destroy(): void;
}

const MAP_HTML = `
  <div class="map-canvas" data-map-canvas tabindex="0" role="group" aria-label="Map" aria-describedby="map-help">
    <div class="map-world" data-map-world></div>
  </div>
  <div class="edge-tip" role="tooltip" hidden></div>
  <p class="sr-only" id="map-help">Drag or use the arrow keys to move around. Plus and minus zoom, 0 goes back to 100%, and Shift+1 fits the plan.</p>
  <div class="zoom-control" role="group" aria-label="Zoom">
    <button type="button" class="zoom-button" data-zoom="out" aria-label="Zoom out" title="Zoom out">${icon("zoomOut", { size: 14 })}</button>
    <button type="button" class="zoom-level" data-zoom="reset" title="Back to 100%"></button>
    <button type="button" class="zoom-button" data-zoom="in" aria-label="Zoom in" title="Zoom in">${icon("zoomIn", { size: 14 })}</button>
    <button type="button" class="zoom-button" data-zoom="fit" aria-label="Fit the plan on screen" title="Fit the plan on screen">${icon("fit", { size: 14 })}</button>
  </div>`;

/** Keys typed into these never pan the map. */
const isTyping = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

/** Where the map was left, so coming back to the lens finds it in the same place. */
export interface MapMemory {
  source: AppState["source"];
  view: Viewport;
}

export const createMapView = (memory: MapMemory | null = null): MapView => {
  const element = document.createElement("div");
  element.className = "map";
  element.innerHTML = MAP_HTML;
  const canvas = element.querySelector<HTMLElement>("[data-map-canvas]") as HTMLElement;
  const world = element.querySelector<HTMLElement>("[data-map-world]") as HTMLElement;
  const level = element.querySelector<HTMLElement>(".zoom-level") as HTMLElement;
  const tip = element.querySelector<HTMLElement>(".edge-tip") as HTMLElement;

  let view: Viewport = memory?.view ?? IDENTITY;
  let content: Rect = { x: 0, y: 0, width: 0, height: 0 };
  let source: AppState["source"] | undefined = memory ? memory.source : undefined;
  /** A start or fit waiting for the canvas to have a size. */
  let pending: "start" | "fit" | null = null;
  let focus: Rect | null = null;
  let drawn: { graph: PlanGraph; layout: Layout; hidden: AppState["hidden"]; selected: string | null } | null = null;
  let spaceHeld = false;
  let drag: { pointer: number; x: number; y: number } | null = null;
  let settleTimer: number | undefined;

  const size = () => ({ width: canvas.clientWidth, height: canvas.clientHeight });

  const apply = (next: Viewport, animate = false): void => {
    view = next;
    canvas.classList.toggle("is-animating", animate);
    window.clearTimeout(settleTimer);
    if (animate) settleTimer = window.setTimeout(() => canvas.classList.remove("is-animating"), 300);
    world.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`;
    // Semantic zoom: far away a card is a type bar, closer it gains its title, then everything.
    const tier = zoomTier(CARD_WIDTH * view.zoom);
    if (canvas.dataset.zoom !== tier) {
      canvas.dataset.zoom = tier;
      if (drawn) {
        const rects = measureCards(world, drawn.layout);
        drawEdges(world, drawn.graph, rects);
      }
    }
    const grid = gridFor(view);
    canvas.style.backgroundSize = `${grid.size}px ${grid.size}px`;
    canvas.style.backgroundPosition = `${grid.x}px ${grid.y}px`;
    const label = zoomLabel(view.zoom);
    level.textContent = label;
    level.setAttribute("aria-label", `Zoom ${label}. Back to 100%`);
  };

  const fit = (animate = false): void => {
    const frame = size();
    if (frame.width === 0 || frame.height === 0) {
      pending = "fit";
      return;
    }
    pending = null;
    apply(fitView(content, frame), animate);
  };

  /** Where a plan opens: readable, at its top, centred on the selected card or the first card. */
  const start = (): void => {
    const frame = size();
    if (frame.width === 0 || frame.height === 0) {
      pending = "start";
      return;
    }
    pending = null;
    apply(startView(content, frame, focus));
  };

  const centre = () => {
    const frame = size();
    return { x: frame.width / 2, y: frame.height / 2 };
  };

  const zoomButton = (kind: string | undefined): void => {
    if (kind === "in") apply(zoomAt(view, stepZoom(view.zoom, 1), centre()), true);
    else if (kind === "out") apply(zoomAt(view, stepZoom(view.zoom, -1), centre()), true);
    else if (kind === "reset") apply(zoomAt(view, 1, centre()), true);
    else if (kind === "fit") fit(true);
  };

  element.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLElement>("[data-zoom]");
    if (button) zoomButton(button.dataset.zoom);
  });

  canvas.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      const box = canvas.getBoundingClientRect();
      if (event.ctrlKey || event.metaKey) {
        const anchor = { x: event.clientX - box.left, y: event.clientY - box.top };
        apply(zoomAt(view, view.zoom * wheelZoomFactor(event.deltaY, event.deltaMode), anchor));
        return;
      }
      const dx = wheelPixels(event.deltaX, event.deltaMode);
      const dy = wheelPixels(event.deltaY, event.deltaMode);
      // Shift+wheel scrolls sideways on a mouse with one wheel.
      apply(event.shiftKey && dx === 0 ? panBy(view, -dy, 0) : panBy(view, -dx, -dy));
    },
    { passive: false },
  );

  // Hovering an edge shows its sentence: "Usage-based billing blocks Linear-ready engineering export".
  let hovered: SVGGElement | null = null;
  const placeTip = (event: PointerEvent) => {
    const box = element.getBoundingClientRect();
    tip.style.left = `${event.clientX - box.left + 12}px`;
    tip.style.top = `${event.clientY - box.top + 16}px`;
  };
  canvas.addEventListener("pointerover", (event) => {
    const edge = (event.target as Element).closest?.<SVGGElement>("g.edge") ?? null;
    if (edge === hovered) return;
    hovered?.classList.remove("is-hovered");
    hovered = edge;
    if (!edge || drag) {
      tip.hidden = true;
      return;
    }
    edge.classList.add("is-hovered");
    tip.textContent = edge.dataset.sentence ?? "";
    tip.hidden = false;
    placeTip(event);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (hovered && !drag) placeTip(event);
  });
  canvas.addEventListener("pointerleave", () => {
    hovered?.classList.remove("is-hovered");
    hovered = null;
    tip.hidden = true;
  });

  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 && event.button !== 1) return;
    const onBackground = event.target === canvas || event.target === world;
    if (!onBackground && !spaceHeld && event.button !== 1) return;
    event.preventDefault();
    canvas.focus({ preventScroll: true });
    drag = { pointer: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add("is-panning");
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.pointer) return;
    apply(panBy(view, event.clientX - drag.x, event.clientY - drag.y));
    drag = { ...drag, x: event.clientX, y: event.clientY };
  });
  const endDrag = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointer) return;
    drag = null;
    canvas.classList.remove("is-panning");
  };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  canvas.addEventListener("keydown", (event) => {
    if (event.target !== canvas || event.altKey || event.ctrlKey || event.metaKey) return;
    const step = event.shiftKey ? PAN_STEP * 4 : PAN_STEP;
    const moves: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    const move = moves[event.key];
    if (move) apply(panBy(view, move[0], move[1]));
    else if (event.key === "+" || event.key === "=") zoomButton("in");
    else if (event.key === "-" || event.key === "_") zoomButton("out");
    else if (event.key === "0") zoomButton("reset");
    else if (event.code === "Digit1" && event.shiftKey) zoomButton("fit");
    else return;
    event.preventDefault();
  });

  // Space held: drag anywhere to pan, as in most canvas tools.
  const onKey = (event: KeyboardEvent): void => {
    if (event.code !== "Space" || isTyping(event.target)) return;
    const down = event.type === "keydown";
    const onCanvas = event.target === canvas || event.target === document.body;
    if (down && !onCanvas && !spaceHeld) return;
    if (down) event.preventDefault();
    spaceHeld = down;
    canvas.classList.toggle("is-space-held", down);
  };
  const onBlur = () => {
    spaceHeld = false;
    canvas.classList.remove("is-space-held");
  };
  window.addEventListener("keydown", onKey);
  window.addEventListener("keyup", onKey);
  window.addEventListener("blur", onBlur);

  const resize = new ResizeObserver(() => {
    if (pending === "fit") fit();
    else if (pending === "start") start();
  });
  resize.observe(canvas);

  apply(view);

  return {
    element,
    update(state) {
      const graph = state.graph;
      if (!graph) return;
      // Only what the map shows matters: the sync pill changing doesn't redraw it.
      if (drawn && drawn.graph === graph && drawn.hidden === state.hidden && drawn.selected === state.selected && state.source === source) return;
      const layout = drawn?.graph === graph ? drawn.layout : layoutGraph(graph, graph.meta.direction);
      drawn = { graph, layout, hidden: state.hidden, selected: state.selected };
      drawCards(world, graph, layout, state.hidden, state.selected);
      const rects = measureCards(world, layout);
      drawEdges(world, graph, rects);
      content = boundsOf(rects);
      // A different plan opens at its start view; the same plan keeps its place as it changes.
      if (state.source !== source) {
        source = state.source;
        const top = [...rects.values()].sort((a, b) => a.y - b.y || a.x - b.x)[0] ?? null;
        focus = (state.selected ? rects.get(state.selected) : undefined) ?? top;
        start();
      }
    },
    memory: () => ({ source: source ?? null, view }),
    destroy() {
      resize.disconnect();
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("blur", onBlur);
      window.clearTimeout(settleTimer);
      element.remove();
    },
  };
};
