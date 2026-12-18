// The map lens: a workspace canvas with a dot grid that pans and zooms. Drag the background,
// hold Space and drag anywhere, or scroll to move; Ctrl+scroll (or pinch) and the zoom control
// at the bottom right zoom. The view keeps its place while the plan updates underneath it.

import type { EntityType } from "../../domain/types";
import { CARD_WIDTH, type Layout, layoutGraph } from "../../model/layout";
import type { Start } from "../../model/starts";
import type { PlanGraph } from "../../model/types";
import { scoreMatrix } from "../../model/matrix";
import type { ReviewItem } from "../../model/review";
import { changeWords, seenScores } from "../review/changes";
import { compareBannerHtml, markCompare } from "../history/compare-view";
import { esc } from "../ui/html";
import { type AppState, type MapLayout, type MapTool, SELECT_TOOL } from "../../store/app-state";
import { quickAddForKey, quickAddMenuHtml, quickAddOptions } from "../edit/quick-add";
import { isEditable } from "../shell/banner";
import { closeMenu, closeMenuWithin } from "../shell/menu";
import { zoomTier } from "../ui/entity-card";
import { icon } from "../ui/icons";
import type { Rect } from "./edges";
import { DOCK_HTML, moveInDock, updateDock } from "./dock";
import { type FirstRun, createFirstRun, showsFirstRun } from "./first-run";
import { drawMatrix, matrixBounds, matrixRects } from "./matrix-view";
import { boundsOf, drawCards, drawEdges, measureCards } from "./scene";
import { type ActiveTrace, type TraceCommand, activeTrace, traceBadgesHtml, traceBarHtml, whyHtml } from "./trace-view";
import {
  FIT_INSETS,
  IDENTITY,
  PAN_STEP,
  type Insets,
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
    <div class="map-grid" aria-hidden="true"></div>
    <div class="map-world" data-map-world></div>
  </div>
  <div class="edge-tip" role="tooltip" hidden></div>
  <button type="button" class="quick-add-handle" data-action="map-add-menu" aria-haspopup="menu" aria-expanded="false" aria-controls="map-add-menu" data-edit hidden>${icon("plus", { size: 12 })}</button>
  <div class="quick-add-layer" data-quick-add-layer></div>
  <p class="sr-only" id="map-help">Drag or use the arrow keys to move around. Plus and minus zoom, 0 goes back to 100%, and Shift+1 fits the plan.</p>
  <div class="zoom-control" role="group" aria-label="Zoom">
    <button type="button" class="zoom-button" data-zoom="out" aria-label="Zoom out" title="Zoom out">${icon("zoomOut", { size: 14 })}</button>
    <button type="button" class="zoom-level" data-zoom="reset" title="Back to 100%"></button>
    <button type="button" class="zoom-button" data-zoom="in" aria-label="Zoom in" title="Zoom in">${icon("zoomIn", { size: 14 })}</button>
    <button type="button" class="zoom-button" data-zoom="fit" aria-label="Fit the plan on screen" title="Fit the plan on screen">${icon("fit", { size: 14 })}</button>
  </div>
  <p class="map-hint" role="status"></p>
  <div class="trace-why-slot" data-trace-why></div>
  <div class="trace-bar-slot" data-trace-bar></div>
  <div class="compare-banner-slot" data-compare-banner></div>
  ${DOCK_HTML}`;

const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 };

/** Keys typed into these never pan the map. */
const isTyping = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

/** Where the map was left, so coming back to the lens finds it in the same place. */
export interface MapMemory {
  source: AppState["source"];
  view: Viewport;
}

/** What the map asks of the rest of the viewer. */
export interface MapActions {
  /** Selects a card, or clears the selection with null. */
  select(id: string | null): void;
  /** Adds a card linked to `from` (the + handle). */
  addLinked?(from: string, type: EntityType): Promise<void>;
  /** The dock: change tool, add a card of a type, link two cards, undo and redo. */
  setTool?(tool: MapTool): void;
  addOfType?(type: EntityType): Promise<void>;
  connect?(from: string, to: string): Promise<void>;
  undo?(): void;
  redo?(): void;
  /** First run: write a start and open its card at `fill` for naming, or keep a blank canvas. */
  start?(start: Start, fill: number): Promise<void>;
  startBlank?(): void;
  /** Trace playback: Back, Play, Pause, Next and Exit. */
  trace?(command: TraceCommand): void;
  /** Comparing versions: Restore the older one, or go back to now. */
  compare?(command: "restore" | "exit" | "save"): void;
}

export const createMapView = (memory: MapMemory | null = null, actions: MapActions = { select: () => {} }): MapView => {
  const element = document.createElement("div");
  element.className = "map";
  element.innerHTML = MAP_HTML;
  const canvas = element.querySelector<HTMLElement>("[data-map-canvas]") as HTMLElement;
  const world = element.querySelector<HTMLElement>("[data-map-world]") as HTMLElement;
  const dots = element.querySelector<HTMLElement>(".map-grid") as HTMLElement;
  const level = element.querySelector<HTMLElement>(".zoom-level") as HTMLElement;
  const tip = element.querySelector<HTMLElement>(".edge-tip") as HTMLElement;
  const handle = element.querySelector<HTMLButtonElement>(".quick-add-handle") as HTMLButtonElement;
  const addLayer = element.querySelector<HTMLElement>("[data-quick-add-layer]") as HTMLElement;
  const dock = element.querySelector<HTMLElement>(".dock") as HTMLElement;
  const hint = element.querySelector<HTMLElement>(".map-hint") as HTMLElement;
  const whySlot = element.querySelector<HTMLElement>("[data-trace-why]") as HTMLElement;
  const barSlot = element.querySelector<HTMLElement>("[data-trace-bar]") as HTMLElement;
  const compareSlot = element.querySelector<HTMLElement>("[data-compare-banner]") as HTMLElement;

  let view: Viewport = memory?.view ?? IDENTITY;
  let content: Rect = { x: 0, y: 0, width: 0, height: 0 };
  let source: AppState["source"] | undefined = memory ? memory.source : undefined;
  /** A start or fit waiting for the canvas to have a size. */
  let pending: "start" | "fit" | null = null;
  /** The import under review that the view last made room for. */
  let fittedImport: unknown = null;
  /** Whether the source split was open at the last update: opening or closing it fits the map. */
  let split: boolean | null = null;
  let focus: Rect | null = null;
  /** What is drawn: the plan's cards and links (free), or the score matrix. */
  let drawn: { graph: PlanGraph; layout: Layout; mode: MapLayout; hidden: AppState["hidden"]; selected: string | null } | null = null;
  let spaceHeld = false;
  let drag: { pointer: number; x: number; y: number } | null = null;
  /** A drag moved the map, so the click that ends it selects nothing. */
  let moved = false;
  let pressedAt = { x: 0, y: 0 };
  let settleTimer: number | undefined;
  /** The selected edge (map-only; it isn't in the URL), and the map point its popover hangs from. */
  let selectedEdge: string | null = null;
  let edgeAnchor: { x: number; y: number } | null = null;
  /** The card the last click on the map selected, so the map doesn't jump to it. */
  let clicked: string | null = null;
  /** Where each drawn card sits on the map, from the last measure. */
  let rects = new Map<string, Rect>();
  /** The card the + handle belongs to, when the plan can be edited. */
  let handleFor: string | null = null;
  /** The links added since the person last looked, drawn dashed (screen 09). */
  let newLinks = new Set<string>();
  let tool: MapTool = SELECT_TOOL;
  /** Card names, for the connect tool's hint. */
  let labels = new Map<string, string>();
  /** The first-run picker, while the plan is empty. */
  let firstRun: FirstRun | null = null;
  /** How many cards were drawn last (-1 before the first draw), so the first cards of an empty plan come into view. */
  let drawnCount = -1;
  /** The trace on screen, if any, and the card it traces. */
  let tracing: ActiveTrace | null = null;
  let tracedId: string | null = null;
  let tracedStep: string | null = null;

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
      if (drawn?.mode === "free") {
        rects = measureCards(world, drawn.layout);
        redrawEdges(rects);
      }
    }
    placePinned();
    placeHandle();
    // The dots slide with a transform on their own layer, so panning repaints nothing; they are
    // redrawn only when the zoom changes their spacing.
    const grid = gridFor(view);
    const spacing = `${grid.size}px ${grid.size}px`;
    if (dots.style.backgroundSize !== spacing) dots.style.backgroundSize = spacing;
    dots.style.transform = `translate(${grid.x - grid.size}px, ${grid.y - grid.size}px)`;
    // Only on a zoom: rewriting the same words would repaint the control on every frame of a pan.
    const label = zoomLabel(view.zoom);
    if (level.textContent !== label) {
      level.textContent = label;
      level.setAttribute("aria-label", `Zoom ${label}. Back to 100%`);
    }
  };

  /** The + handle sits on the middle of the selected card's right edge, and its menu beside it. */
  const placeHandle = (): void => {
    const rect = handleFor ? rects.get(handleFor) : undefined;
    if (handle.hidden !== !rect) handle.hidden = !rect;
    if (!rect) return;
    const x = (rect.x + rect.width) * view.zoom + view.x;
    handle.style.left = `${x}px`;
    handle.style.top = `${(rect.y + rect.height / 2) * view.zoom + view.y}px`;
    const menu = addLayer.querySelector<HTMLElement>(".quick-add-menu");
    if (menu) {
      menu.style.left = `${x + 36}px`;
      menu.style.top = `${rect.y * view.zoom + view.y}px`;
    }
  };

  /** The hand moves the map from anywhere; connect waits for two cards and says which it needs. */
  const showTool = (next: MapTool): void => {
    tool = next;
    canvas.classList.toggle("is-hand", tool.kind === "hand");
    canvas.classList.toggle("is-connecting", tool.kind === "connect");
    const from = tool.kind === "connect" ? tool.from : null;
    for (const slot of world.querySelectorAll<HTMLElement>("[data-card-slot]")) slot.classList.toggle("is-connect-source", slot.dataset.cardSlot === from);
    const text =
      tool.kind !== "connect"
        ? ""
        : from
          ? `Choose the card to link ${labels.get(from) ?? from} to. Esc stops.`
          : "Choose the card to link from. Esc stops.";
    if (hint.textContent !== text) hint.textContent = text;
  };

  /** A card picked with the connect tool: the first is where the link starts, the second ends it. */
  const connectTo = (id: string): void => {
    if (tool.kind !== "connect") return;
    if (!tool.from) actions.setTool?.({ kind: "connect", from: id });
    else if (tool.from !== id) void actions.connect?.(tool.from, id);
  };

  /** Points the + handle at the selected card, with the types that may come next. */
  const showHandle = (state: AppState): void => {
    const card = state.selected ? state.graph?.cards.find((entry) => entry.id === state.selected) : undefined;
    const next =
      card && actions.addLinked && isEditable(state) && state.layout === "free" && quickAddOptions(card).length > 0 && rects.has(card.id) ? card.id : null;
    if (next !== handleFor || !next) {
      closeMenuWithin(element);
      handleFor = next;
      addLayer.innerHTML = card && next ? quickAddMenuHtml(card, "map-add-menu") : "";
      if (card && next) handle.setAttribute("aria-label", `Add a card linked to ${card.label}`);
    }
    placeHandle();
  };

  /** The selected edge's popover sits above the middle of the edge and follows the map. */
  const placePinned = (): void => {
    if (!edgeAnchor) return;
    tip.style.left = `${edgeAnchor.x * view.zoom + view.x}px`;
    tip.style.top = `${edgeAnchor.y * view.zoom + view.y}px`;
  };

  /** Selecting an edge raises both its cards and dims everything else. */
  const showEdgeSelection = (): void => {
    const link = selectedEdge ? drawn?.graph.links.find((candidate) => candidate.id === selectedEdge) : undefined;
    const group = link ? world.querySelector<SVGGElement>(`g.edge[data-link-id="${CSS.escape(link.id)}"]`) : null;
    if (!link || !group) selectedEdge = null;
    canvas.classList.toggle("has-edge-selection", selectedEdge !== null);
    for (const edge of world.querySelectorAll<SVGGElement>("g.edge")) edge.classList.toggle("is-selected", edge === group);
    for (const label of world.querySelectorAll<HTMLElement>(".map-edge-label")) label.classList.toggle("is-selected", label.dataset.linkId === selectedEdge);
    for (const slot of world.querySelectorAll<HTMLElement>("[data-card-slot]")) {
      slot.classList.toggle("is-raised", link !== undefined && (slot.dataset.cardSlot === link.from || slot.dataset.cardSlot === link.to));
    }
    edgeAnchor = null;
    const line = group?.querySelector<SVGPathElement>(".edge-line");
    if (group && line && typeof line.getTotalLength === "function") {
      const middle = line.getPointAtLength(line.getTotalLength() / 2);
      edgeAnchor = { x: middle.x, y: middle.y };
    }
    tip.classList.toggle("is-pinned", edgeAnchor !== null);
    if (edgeAnchor && group) {
      tip.textContent = group.dataset.sentence ?? "";
      tip.hidden = false;
      placePinned();
    } else if (!hovered) {
      tip.hidden = true;
    }
  };

  const selectEdge = (id: string | null): void => {
    selectedEdge = id;
    showEdgeSelection();
  };

  const redrawEdges = (rects: Map<string, Rect>): void => {
    if (!drawn || drawn.mode !== "free") return;
    drawEdges(world, drawn.graph, rects);
    hovered = null;
    showEdgeSelection();
    markTrace();
    markNewLinks();
  };

  const markNewLinks = (): void => {
    for (const edge of world.querySelectorAll<SVGGElement>("g.edge")) edge.classList.toggle("is-new", newLinks.has(edge.dataset.linkId as string));
    for (const label of world.querySelectorAll<HTMLElement>(".map-edge-label")) label.classList.toggle("is-new", newLinks.has(label.dataset.linkId as string));
  };

  /**
   * "Changed since you looked" on the map (screen 09): a dashed outline and a New tag on cards the
   * agent added, a chip with the old and new score (or "Changed") on cards it changed, and its new
   * links dashed. Card names say it too, for screen readers.
   */
  const showMarks = (state: AppState): void => {
    const graph = state.graph;
    const added = new Set<string>();
    const changes = new Map<string, ReviewItem>();
    newLinks = new Set();
    for (const item of state.review?.items ?? []) {
      if (item.kind === "card-added") added.add(item.card.id);
      else if (item.kind === "card-changed") changes.set(item.card.id, item);
      else if (item.kind === "link-added") newLinks.add(item.link.id);
    }
    const before = state.review && graph && changes.size > 0 ? seenScores(state.review.seen, graph) : {};
    const agent = `<span class="agent-avatar agent-avatar-mark" aria-hidden="true">${icon("sparkle", { size: 10 })}</span>`;
    for (const slot of world.querySelectorAll<HTMLElement>("[data-card-slot]")) {
      const id = slot.dataset.cardSlot as string;
      const change = changes.get(id);
      const isNew = added.has(id);
      slot.querySelector(".review-mark")?.remove();
      slot.classList.toggle("is-new", isNew);
      slot.classList.toggle("is-changed", change !== undefined);
      const card = slot.querySelector<HTMLElement>("[data-card-id]");
      if (card) {
        const base = card.dataset.baseLabel ?? card.getAttribute("aria-label") ?? "";
        card.dataset.baseLabel = base;
        card.setAttribute("aria-label", isNew ? `${base}, new from your agent` : change ? `${base}, changed since you looked` : base);
      }
      if (isNew) {
        slot.insertAdjacentHTML("beforeend", `<span class="review-mark review-tag" aria-hidden="true">${agent}<span>New</span></span>`);
      } else if (change && graph) {
        const score = changeWords(change, graph, before).score;
        slot.insertAdjacentHTML(
          "beforeend",
          `<span class="review-mark review-chip" aria-hidden="true">${agent}${
            score ? `<s class="review-was">${esc(score.before)}</s>${icon("arrowRight", { size: 12 })}<span>${esc(score.after)}</span>` : "<span>Changed</span>"
          }</span>`,
        );
      }
    }
    markNewLinks();
  };

  /** Two versions compared (screen 12): the banner, and the marks in place of the review marks. */
  const showCompare = (state: AppState): void => {
    const compare = state.compare;
    element.classList.toggle("is-comparing", compare !== null);
    const html = compare ? compareBannerHtml(compare, isEditable(state)) : "";
    if (compareSlot.dataset.html !== html) {
      const action = (document.activeElement as HTMLElement | null)?.dataset?.compareAction;
      const hadFocus = compareSlot.contains(document.activeElement);
      compareSlot.dataset.html = html;
      compareSlot.innerHTML = html;
      if (action) compareSlot.querySelector<HTMLElement>(`[data-compare-action="${action}"]`)?.focus();
      else if (hadFocus) canvas.focus({ preventScroll: true });
    }
    if (drawn?.mode === "free") {
      showMarks(compare ? { ...state, review: null } : state);
      markCompare(world, compare);
    }
    // An import's new cards can land outside the view: fit the plan so the review shows them.
    if (!compare?.importing) fittedImport = null;
    else if (compare !== fittedImport && drawn?.mode === "free") {
      fittedImport = compare;
      const frame = size();
      const outside = [...compare.diff.added].some((id) => {
        const rect = rects.get(id);
        if (!rect || frame.width === 0) return false;
        const left = rect.x * view.zoom + view.x;
        const top = rect.y * view.zoom + view.y;
        return left < 0 || top < 0 || left + rect.width * view.zoom > frame.width || top + rect.height * view.zoom > frame.height;
      });
      if (outside) fit(true);
    }
  };

  /** Marks the traced path in what is drawn: its cards and links stay, the rest dims; badges number the steps. */
  const markTrace = (): void => {
    const cards = new Set(tracing?.trace.path ?? []);
    const links = new Set(tracing?.trace.links ?? []);
    for (const slot of world.querySelectorAll<HTMLElement>("[data-card-slot]")) slot.classList.toggle("is-traced", cards.has(slot.dataset.cardSlot as string));
    for (const edge of world.querySelectorAll<SVGGElement>("g.edge")) edge.classList.toggle("is-traced", links.has(edge.dataset.linkId as string));
    for (const label of world.querySelectorAll<HTMLElement>(".map-edge-label")) label.classList.toggle("is-traced", links.has(label.dataset.linkId as string));
    let badges = world.querySelector<HTMLElement>(".trace-badges");
    if (!tracing) {
      badges?.remove();
      return;
    }
    if (!badges) {
      badges = document.createElement("div");
      badges.className = "trace-badges";
      badges.setAttribute("aria-hidden", "true");
      world.append(badges);
    }
    badges.innerHTML = traceBadgesHtml(tracing, rects);
  };

  /** Replaces a slot's content, keeping focus on the same trace control. */
  const fill = (slot: HTMLElement, html: string): void => {
    if (slot.dataset.html === html) return;
    const active = document.activeElement;
    const role = active instanceof HTMLElement && slot.contains(active) ? active.dataset.traceRole : undefined;
    const hadFocus = active instanceof HTMLElement && slot.contains(active);
    slot.dataset.html = html;
    slot.innerHTML = html;
    if (role) slot.querySelector<HTMLElement>(`[data-trace-role="${role}"]:not(:disabled)`)?.focus();
    else if (hadFocus && html === "") canvas.focus({ preventScroll: true });
    if (hadFocus && document.activeElement === document.body) canvas.focus({ preventScroll: true });
  };

  /**
   * A new trace brings its path into view, clear of the why panel and the playback bar: the
   * whole path when it fits at a readable size, otherwise its top. Each step after that comes
   * into view as it is selected.
   */
  const traceInsets = (): Insets => ({ top: 40, right: size().width >= 760 ? 332 : 24, bottom: 112, left: 24 });
  const framePath = (path: readonly string[]): void => {
    const boxes = new Map(path.flatMap((id) => (rects.has(id) ? [[id, rects.get(id) as Rect] as const] : [])));
    const frame = size();
    if (boxes.size === 0 || frame.width === 0) return;
    apply(startView(boundsOf(boxes), frame, rects.get(path[0]) ?? null, traceInsets()), true);
  };

  /** Shows or ends the trace: the dimmed map, the badges, the why panel and the playback bar. */
  const showTrace = (state: AppState): void => {
    tracing = drawn?.mode === "free" ? activeTrace(state) : null;
    const traced = tracing?.trace.cardId ?? null;
    const step = tracing ? tracing.trace.path[tracing.step] : null;
    if (tracing && traced !== tracedId) framePath(tracing.trace.path);
    if (step && (step !== tracedStep || traced !== tracedId)) reveal(step, traceInsets());
    tracedId = traced;
    tracedStep = step;
    element.classList.toggle("is-tracing", tracing !== null);
    dock.hidden = tracing !== null;
    markTrace();
    fill(whySlot, tracing && state.graph ? whyHtml(state.graph, tracing.trace.cardId) : "");
    fill(barSlot, tracing ? traceBarHtml(tracing) : "");
  };

  /** Marks the selected card without redrawing, so keyboard focus stays where it is. */
  const markSelected = (id: string | null): void => {
    for (const card of world.querySelectorAll<HTMLElement>("[data-card-id][aria-pressed]")) {
      const on = card.dataset.cardId === id;
      card.classList.toggle("is-selected", on);
      card.setAttribute("aria-pressed", String(on));
    }
  };

  /**
   * Brings a card into view when it was selected from outside the map (the outline, a link,
   * back, a trace step), into the room `insets` leave clear. "centre" puts it in the middle of
   * that room; "nearest" moves the map only as far as it takes, for Tab from card to card.
   */
  const reveal = (id: string, insets: Insets = NO_INSETS, how: "centre" | "nearest" = "centre"): void => {
    const rect = !drawn ? undefined : drawn.mode === "free" ? measureCards(world, drawn.layout).get(id) : matrixRects(world).get(id);
    const frame = size();
    if (!rect || frame.width === 0) return;
    const left = rect.x * view.zoom + view.x;
    const top = rect.y * view.zoom + view.y;
    const inside =
      left >= insets.left &&
      top >= insets.top &&
      left + rect.width * view.zoom <= frame.width - insets.right &&
      top + rect.height * view.zoom <= frame.height - insets.bottom;
    if (inside) return;
    if (how === "nearest") {
      const right = left + rect.width * view.zoom;
      const bottom = top + rect.height * view.zoom;
      const dx = left < insets.left ? insets.left - left : right > frame.width - insets.right ? frame.width - insets.right - right : 0;
      const dy = top < insets.top ? insets.top - top : bottom > frame.height - insets.bottom ? frame.height - insets.bottom - bottom : 0;
      apply(panBy(view, dx, dy), true);
      return;
    }
    const centreX = (rect.x + rect.width / 2) * view.zoom + view.x;
    const centreY = (rect.y + rect.height / 2) * view.zoom + view.y;
    const roomX = insets.left + (frame.width - insets.left - insets.right) / 2;
    const roomY = insets.top + (frame.height - insets.top - insets.bottom) / 2;
    apply(panBy(view, roomX - centreX, roomY - centreY), true);
  };

  const select = (id: string | null): void => {
    clicked = id;
    selectEdge(null);
    actions.select(id);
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
    const target = event.target as HTMLElement;
    const button = target.closest<HTMLElement>("[data-zoom]");
    if (button) zoomButton(button.dataset.zoom);
    const toolButton = target.closest<HTMLElement>("[data-tool]")?.dataset.tool as MapTool["kind"] | undefined;
    if (toolButton) actions.setTool?.(toolButton === "connect" ? { kind: "connect", from: null } : { kind: toolButton });
    const dockAdd = target.closest<HTMLElement>("[data-dock-add]")?.dataset.dockAdd as EntityType | undefined;
    if (dockAdd) void actions.addOfType?.(dockAdd);
    const history = target.closest<HTMLElement>("[data-dock]")?.dataset.dock;
    if (history === "undo") actions.undo?.();
    else if (history === "redo") actions.redo?.();
    const compare = target.closest<HTMLElement>("[data-compare-action]")?.dataset.compareAction;
    if (compare === "restore" || compare === "exit" || compare === "save") actions.compare?.(compare);
    const trace = target.closest<HTMLButtonElement>("[data-trace]");
    if (trace && !trace.disabled) actions.trace?.(trace.dataset.trace as TraceCommand);
    const add = target.closest<HTMLElement>("[data-quick-add]")?.dataset.quickAdd as EntityType | undefined;
    if (add && handleFor) {
      closeMenu(false);
      void actions.addLinked?.(handleFor, add);
    }
  });

  dock.addEventListener("keydown", (event) => {
    if (moveInDock(dock, event.key)) event.preventDefault();
  });

  // In the Add linked card menu, the letter beside a type picks it.
  addLayer.addEventListener("keydown", (event) => {
    const menu = (event.target as HTMLElement).closest<HTMLElement>(".quick-add-menu");
    if (!menu || event.ctrlKey || event.metaKey || event.altKey) return;
    const item = quickAddForKey(menu, event.key);
    if (!item) return;
    event.preventDefault();
    item.click();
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
  const hideHoverTip = () => {
    if (!edgeAnchor) tip.hidden = true;
  };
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
    if (!edge || drag || edgeAnchor) {
      hideHoverTip();
      return;
    }
    edge.classList.add("is-hovered");
    tip.textContent = edge.dataset.sentence ?? "";
    tip.hidden = false;
    placeTip(event);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (hovered && !drag && !edgeAnchor) placeTip(event);
  });
  canvas.addEventListener("pointerleave", () => {
    hovered?.classList.remove("is-hovered");
    hovered = null;
    hideHoverTip();
  });

  // A click selects the card or edge under it; a click on the empty map clears the selection.
  canvas.addEventListener("click", (event) => {
    if (moved) {
      moved = false;
      return;
    }
    const target = event.target as Element;
    const card = target.closest<HTMLElement>("[data-card-id]");
    if (tool.kind === "hand") return;
    if (tool.kind === "connect") {
      if (card?.dataset.cardId) connectTo(card.dataset.cardId);
      else if (!target.closest("g.edge")) actions.setTool?.(SELECT_TOOL);
      return;
    }
    if (card) {
      select(card.dataset.cardId ?? null);
      return;
    }
    const edge = target.closest<SVGGElement>("g.edge");
    if (edge) {
      selectEdge(edge.dataset.linkId ?? null);
      return;
    }
    select(null);
  });

  canvas.addEventListener("pointerdown", (event) => {
    moved = false;
    pressedAt = { x: event.clientX, y: event.clientY };
    if (event.button !== 0 && event.button !== 1) return;
    const onBackground = event.target === canvas || event.target === world;
    if (!onBackground && !spaceHeld && tool.kind !== "hand" && event.button !== 1) return;
    event.preventDefault();
    canvas.focus({ preventScroll: true });
    drag = { pointer: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add("is-panning");
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.pointer) return;
    if (Math.abs(event.clientX - pressedAt.x) + Math.abs(event.clientY - pressedAt.y) > 3) moved = true;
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

  // Tab moves through the cards. For a card outside the view the browser scrolls the clipped canvas,
  // which the pan and zoom know nothing about; undo that and pan to the card instead, clear of the
  // zoom controls and the dock. Only for keyboard focus: a click lands on a card the person can
  // see, and moving the map under the pointer would lose the click.
  canvas.addEventListener("focusin", (event) => {
    const card = (event.target as Element).closest?.<HTMLElement>("[data-card-id]");
    if (!card?.dataset.cardId || !world.contains(card) || !card.matches(":focus-visible")) return;
    canvas.scrollTo(0, 0);
    reveal(card.dataset.cardId, FIT_INSETS, "nearest");
  });

  canvas.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Escape" && tool.kind !== "select") {
      event.preventDefault();
      actions.setTool?.(SELECT_TOOL);
      return;
    }
    if (event.key === "Escape" && (selectedEdge !== null || drawn?.selected)) {
      event.preventDefault();
      select(null);
      return;
    }
    const card = (event.target as Element).closest?.<HTMLElement>("[data-card-id]");
    if (card && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      if (tool.kind === "connect") connectTo(card.dataset.cardId ?? "");
      else select(card.dataset.cardId ?? null);
      return;
    }
    if (event.target !== canvas) return;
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

  /** Shows the first-run picker over the canvas of an empty plan, and takes it away after. */
  const showFirstRun = (state: AppState): void => {
    const wanted = showsFirstRun(state) && actions.start !== undefined;
    if (wanted && !firstRun) {
      firstRun = createFirstRun({
        choose: (start, fill) => void actions.start?.(start, fill),
        blank: () => actions.startBlank?.(),
      });
      canvas.after(firstRun.element);
    } else if (!wanted && firstRun) {
      const hadFocus = firstRun.element.contains(document.activeElement);
      firstRun.destroy();
      firstRun = null;
      if (hadFocus) canvas.focus({ preventScroll: true });
    }
    element.classList.toggle("is-first-run", firstRun !== null);
  };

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
      // The canvas is about to change size: once it has, show the map as it opens, around the
      // selected card (the score matrix fits whole).
      if (split !== null && split !== state.sourceOpen) {
        const top = [...rects.values()].sort((a, b) => a.y - b.y || a.x - b.x)[0] ?? null;
        focus = (state.selected ? rects.get(state.selected) : undefined) ?? top;
        pending = state.layout === "matrix" ? "fit" : "start";
      }
      split = state.sourceOpen;
      updateDock(dock, state);
      showFirstRun(state);
      // Only what the map shows matters: the sync pill changing doesn't redraw it.
      if (drawn && drawn.graph === graph && drawn.hidden === state.hidden && drawn.mode === state.layout && state.source === source) {
        if (drawn.selected !== state.selected) {
          drawn = { ...drawn, selected: state.selected };
          markSelected(state.selected);
          // A trace step comes into view with the trace (showTrace), clear of its panels.
          if (state.selected && state.selected !== clicked && !activeTrace(state)) reveal(state.selected);
          clicked = null;
        }
        showHandle(state);
        if (state.tool !== tool) showTool(state.tool);
        showTrace(state);
        showCompare(state);
        return;
      }
      const active = document.activeElement;
      const focusedCard = active instanceof HTMLElement && world.contains(active) ? active.dataset.cardId : undefined;
      const switched = drawn !== null && drawn.mode !== state.layout;
      const layout = drawn?.graph === graph ? drawn.layout : layoutGraph(graph, graph.meta.direction);
      drawn = { graph, layout, mode: state.layout, hidden: state.hidden, selected: state.selected };
      if (state.layout === "matrix") {
        // The score matrix: no links, no + handle; the whole plot fits on screen.
        const matrix = scoreMatrix(graph, state.hidden);
        drawMatrix(world, graph, matrix, state.selected);
        if (focusedCard) world.querySelector<HTMLElement>(`[data-card-id="${CSS.escape(focusedCard)}"]`)?.focus({ preventScroll: true });
        rects = matrixRects(world);
        content = matrixBounds(matrix);
        canvas.classList.add("is-matrix");
        if (state.source !== source || switched) {
          source = state.source;
          fit();
        }
        handleFor = null;
        showHandle(state);
        labels = new Map(graph.cards.map((card) => [card.id, card.label]));
        showTool(state.tool);
        showTrace(state);
        showCompare(state);
        return;
      }
      canvas.classList.remove("is-matrix");
      drawCards(world, graph, layout, state.hidden, state.selected);
      if (focusedCard) world.querySelector<HTMLElement>(`[data-card-id="${CSS.escape(focusedCard)}"]`)?.focus({ preventScroll: true });
      rects = measureCards(world, layout);
      redrawEdges(rects);
      content = boundsOf(rects);
      // A different plan opens at its start view; the same plan keeps its place as it changes,
      // except when an empty plan gets its first cards.
      const firstCards = drawnCount === 0 && rects.size > 0;
      drawnCount = rects.size;
      if (state.source !== source || firstCards || switched) {
        source = state.source;
        const top = [...rects.values()].sort((a, b) => a.y - b.y || a.x - b.x)[0] ?? null;
        focus = (state.selected ? rects.get(state.selected) : undefined) ?? top;
        start();
      }
      // A new card, a renamed one or a changed type: the handle's menu is written afresh.
      handleFor = null;
      showHandle(state);
      labels = new Map(graph.cards.map((card) => [card.id, card.label]));
      showTool(state.tool);
      showTrace(state);
      showCompare(state);
    },
    memory: () => ({ source: source ?? null, view }),
    destroy() {
      resize.disconnect();
      firstRun?.destroy();
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("blur", onBlur);
      window.clearTimeout(settleTimer);
      element.remove();
    },
  };
};
