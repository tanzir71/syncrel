// The Roadmap lens (screen 03, Figma 17:797): Now, Next and Later across, one lane per impact
// down. Each horizon shows the person-weeks it holds against the capacity. Cards drag between
// horizons in their own lane (or move with Alt and the arrow keys), which writes `horizon`.
// Blocking links cross the board, and a chip under it says whether the order holds.

import type { Horizon } from "../../format/types";
import {
  type Board,
  type BoardCards,
  type BoardLane,
  type BoardOptions,
  type BlockCheck,
  type HorizonLoad,
  type LaneMode,
  DEFAULT_BOARD,
  HORIZONS,
  effortOf,
  roadmapBoard,
} from "../../model/board";
import { type PlanEdit, setCapacity, setCardValue } from "../../model/edits";
import { formatNumber, plural } from "../../model/framework-copy";
import type { Card, PlanGraph } from "../../model/types";
import type { AppState } from "../../store/app-state";
import { cardData } from "../map/cards";
import { isEditable } from "../shell/banner";
import { closeMenu, closeMenuWithin, toggleMenu } from "../shell/menu";
import { edgeLabel } from "../ui/controls";
import { entityCard } from "../ui/entity-card";
import { glyph } from "../ui/glyph";
import { attrs, cx, esc } from "../ui/html";
import { icon } from "../ui/icons";
import { statusIcon } from "../ui/status";

export interface RoadmapActions {
  select(id: string | null): void;
  /** Writes an edit to plan.md; resolves true once the plan has it. */
  edit(edit: PlanEdit): Promise<boolean>;
  /** Copies a link to this view, when one can open the plan elsewhere. Resolves true once copied. */
  copyViewLink?(): Promise<boolean>;
}

export interface RoadmapView {
  element: HTMLElement;
  update(state: AppState): void;
}

const HORIZON_COPY: Record<Horizon, { name: string; does: string }> = {
  now: { name: "Now", does: "In flight this cycle" },
  next: { name: "Next", does: "Ready once Now clears" },
  later: { name: "Later", does: "Shaped, not committed" },
};

const LANES: ReadonlyArray<{ id: LaneMode; label: string }> = [
  { id: "impact", label: "Impact" },
  { id: "none", label: "None" },
];

const CARD_CHOICES: ReadonlyArray<{ id: BoardCards; label: string }> = [
  { id: "both", label: "features + deliverables" },
  { id: "features", label: "features only" },
  { id: "deliverables", label: "deliverables only" },
];

/** Now is a filled circle, Next half filled, Later a dashed ring. */
const horizonMarker = (horizon: Horizon): string =>
  horizon === "now"
    ? `<svg class="status-icon horizon-marker" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" focusable="false"><circle cx="6" cy="6" r="5.5" fill="currentColor"/></svg>`
    : statusIcon(horizon === "next" ? "active" : "planned").replace('class="status-icon"', 'class="status-icon horizon-marker"');

const pw = (value: number): string => `${formatNumber(Math.round(value * 10) / 10)}`;

// ---------- Pieces ----------

const choiceMenu = (id: string, label: string, choices: ReadonlyArray<{ value: string; label: string; checked: boolean }>): string =>
  `<div${attrs({ class: "menu roadmap-menu", id, role: "menu", "aria-label": label, hidden: true })}>${choices
    .map(
      (choice) =>
        `<button${attrs({ type: "button", class: "menu-item", role: "menuitemradio", "aria-checked": String(choice.checked), "data-roadmap-option": choice.value })}><span class="menu-check">${
          choice.checked ? icon("check", { size: 14 }) : ""
        }</span><span>${esc(choice.label)}</span></button>`,
    )
    .join("")}</div>`;

const toolbarMenu = (menu: string, label: string, shown: string, lead: string, choices: Parameters<typeof choiceMenu>[2]): string =>
  `<div class="menu-anchor"><button${attrs({
    type: "button",
    class: "fields-tool",
    "data-roadmap-menu": menu,
    "aria-haspopup": "menu",
    "aria-expanded": "false",
    "aria-controls": `roadmap-${menu}-menu`,
  })}>${lead}<span>${esc(label)}: ${esc(shown)}</span>${icon("chevronDown", { size: 12 })}</button>${choiceMenu(`roadmap-${menu}-menu`, label, choices)}</div>`;

const toolbarHtml = (options: BoardOptions, board: Board, capacity: number, editable: boolean, link: "ready" | "copied" | "none"): string => {
  const lanes = LANES.find((entry) => entry.id === options.lanes) ?? LANES[0];
  const cards = CARD_CHOICES.find((entry) => entry.id === options.cards) ?? CARD_CHOICES[0];
  const capacityControl = editable
    ? `<label class="roadmap-capacity"><span class="roadmap-capacity-label">Capacity per horizon</span><span class="roadmap-capacity-box"><input${attrs({
        class: "roadmap-capacity-input",
        type: "number",
        min: 1,
        step: 1,
        inputmode: "numeric",
        value: pw(capacity),
        "data-roadmap-capacity": "",
        "aria-describedby": "roadmap-capacity-unit",
      })}><span class="roadmap-capacity-unit" id="roadmap-capacity-unit" title="person-weeks">pw</span></span></label>`
    : `<span class="roadmap-capacity"><span class="roadmap-capacity-label">Capacity per horizon</span><span class="roadmap-capacity-box is-static">${esc(pw(capacity))} <span class="roadmap-capacity-unit">pw</span></span></span>`;
  const share =
    link === "none"
      ? ""
      : `<button type="button" class="btn btn-secondary btn-text roadmap-share" data-roadmap-action="share">${icon(link === "copied" ? "check" : "eye", { size: 14 })}<span>${link === "copied" ? "Link copied" : "Share view link"}</span></button>`;
  return `<div class="fields-toolbar roadmap-toolbar">
      <h2 class="fields-title">Roadmap</h2>
      <span class="fields-count">Now / Next / Later · ${board.placed} ${plural(board.placed, "card")}</span>
      ${toolbarMenu("lanes", "Lanes", lanes.label, icon("outline", { size: 14 }), LANES.map((entry) => ({ value: `lanes:${entry.id}`, label: entry.label, checked: entry.id === options.lanes })))}
      ${toolbarMenu("cards", "Cards", cards.label, "", CARD_CHOICES.map((entry) => ({ value: `cards:${entry.id}`, label: entry.label[0].toUpperCase() + entry.label.slice(1), checked: entry.id === options.cards })))}
      <span class="fields-spacer"></span>
      ${capacityControl}
      ${share}
    </div>`;
};

const horizonHeader = (load: HorizonLoad): string => {
  const copy = HORIZON_COPY[load.id];
  const over = load.used > load.capacity;
  const share = Math.min(1, load.capacity > 0 ? load.used / load.capacity : 0);
  const unestimated = load.unestimated ? ` ${load.unestimated} ${plural(load.unestimated, "feature has", "features have")} no effort yet.` : "";
  const title = `${pw(load.used)} of ${pw(load.capacity)} person-weeks planned for ${copy.name.toLowerCase()}.${over ? ` Over by ${pw(load.used - load.capacity)}.` : ""}${unestimated}`;
  return `<div${attrs({ class: cx("roadmap-horizon", over && "is-over"), role: "columnheader", "data-horizon": load.id })}>
      <div class="roadmap-horizon-line">
        ${horizonMarker(load.id)}
        <span class="roadmap-horizon-name">${copy.name}</span>
        <span class="roadmap-horizon-does">${copy.does}</span>
        <span class="roadmap-load" title="${esc(title)}">${over ? icon("alert", { size: 12 }) : ""}<span class="sr-only">${esc(title)}</span><span aria-hidden="true">${pw(load.used)} / ${pw(load.capacity)} pw</span></span>
      </div>
      <div class="roadmap-bar" aria-hidden="true"><span class="roadmap-bar-fill" style="width:${(share * 100).toFixed(1)}%"></span></div>
    </div>`;
};

const laneHeader = (lane: BoardLane): string => {
  if (lane.impact) {
    const actors = lane.actors.length
      ? `<span class="roadmap-lane-actors">${glyph("actor")}<span>${esc(lane.actors.map((actor) => actor.label).join(", "))}</span></span>`
      : "";
    return `<div class="roadmap-lane-head tone-impact" role="rowheader">
        <span class="roadmap-lane-kind">${glyph("impact")}<span>Impact</span></span>
        <button type="button" class="roadmap-lane-name" data-select-card="${esc(lane.impact.id)}">${esc(lane.impact.label)}</button>
        ${actors}
      </div>`;
  }
  return `<div class="roadmap-lane-head is-plain" role="rowheader"><span class="roadmap-lane-name">${lane.key === "all" ? "All cards" : "Not under an impact yet"}</span></div>`;
};

/** "$120k · 24 pw", "$60k · not estimated", "Sprint 42". */
const metricLine = (card: Card): string | undefined => {
  const metric = card.fields.metric ?? card.fields.value;
  const effort = effortOf(card);
  const work = effort !== null ? `${pw(effort)} pw` : card.type === "feature" ? "not estimated" : "";
  return [metric, work].filter(Boolean).join(" · ") || undefined;
};

const MOVE_KEYS = "Alt+ArrowLeft Alt+ArrowRight";

const cardHtml = (card: Card, graph: PlanGraph, selected: boolean, editable: boolean, lane: string): string => {
  const data = { ...cardData(card, graph), metric: metricLine(card) };
  const html = entityCard(data, { selected, interactive: true, zoom: "close", className: "roadmap-card" });
  const keys = editable ? html.replace("<div ", `<div aria-keyshortcuts="${MOVE_KEYS}" aria-roledescription="draggable card" `) : html;
  return `<div${attrs({ class: "roadmap-slot", draggable: editable ? "true" : undefined, "data-drag-card": card.id, "data-lane": lane })}>${keys}</div>`;
};

const cellHtml = (lane: BoardLane, horizon: Horizon, graph: PlanGraph, state: AppState, editable: boolean): string => {
  const cards = lane.cells[horizon];
  const name = HORIZON_COPY[horizon].name.toLowerCase();
  const hint = cards.length
    ? ""
    : editable
      ? `<p class="roadmap-drop-hint">${icon("plus", { size: 12 })}<span>Drag a card here to plan it for ${name}</span></p>`
      : `<p class="roadmap-drop-hint is-static"><span>Nothing planned for ${name}</span></p>`;
  return `<div${attrs({ class: "roadmap-cell", role: "cell", "data-drop-cell": "", "data-lane": lane.key, "data-horizon": horizon, "aria-label": `${HORIZON_COPY[horizon].name}, ${lane.impact?.label ?? "all cards"}` })}>${cards
    .map((card) => cardHtml(card, graph, state.selected === card.id, editable, lane.key))
    .join("")}${hint}</div>`;
};

const CHECK_WORDS: Record<BlockCheck["sequence"], string> = {
  after: "Sequenced after its blocker",
  same: "Same horizon as its blocker",
  before: "Planned before its blocker",
};

const checkChip = (check: BlockCheck): string => {
  const ok = check.sequence === "after";
  const sentence = ok
    ? `${check.blocked.label} comes after ${check.blocker.label}, which blocks it.`
    : `${check.blocker.label} blocks ${check.blocked.label}. Move ${check.blocked.label} to a later horizon, or ${check.blocker.label} to an earlier one.`;
  return `<span${attrs({ class: cx("roadmap-check", ok ? "is-ok" : "is-warning"), title: sentence, "data-check": check.linkId })}>${icon(ok ? "check" : "alert", { size: 12 })}<span class="sr-only">${esc(check.blocked.label)}: </span><span>${CHECK_WORDS[check.sequence]}</span></span>`;
};

const checksHtml = (board: Board): string => {
  if (!board.checks.length) return "";
  const columns = HORIZONS.map((horizon) => {
    const here = board.checks.filter((check) => check.blocked.horizon === horizon);
    return `<div class="roadmap-checks-cell">${here.map(checkChip).join("")}</div>`;
  }).join("");
  return `<div class="roadmap-checks" role="group" aria-label="Order checks"><div></div>${columns}</div>`;
};

const unplannedHtml = (board: Board, graph: PlanGraph, editable: boolean): string => {
  if (!board.unplanned.length) return "";
  const chips = board.unplanned
    .map(
      ({ card, lane }) =>
        `<button${attrs({
          type: "button",
          class: "roadmap-unplanned-card",
          draggable: editable ? "true" : undefined,
          "data-drag-card": card.id,
          "data-lane": lane,
          "data-select-card": card.id,
          "aria-keyshortcuts": editable ? "Alt+ArrowRight" : undefined,
          title: editable ? "Drag it onto the board, or press Alt and the right arrow to plan it for now" : undefined,
        })}>${glyph(card.type)}<span>${esc(card.label)}</span></button>`,
    )
    .join("");
  return `<div class="roadmap-unplanned"><span class="roadmap-unplanned-label">Not on the roadmap yet</span>${chips}</div>`;
};

// ---------- Blocking links ----------

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** A right-angled path from the blocker to the blocked card, and where its label sits. */
export const blockPath = (from: Box, to: Box): { d: string; label: { x: number; y: number }; end: { x: number; y: number; toLeft: boolean } } => {
  const y1 = (from.top + from.bottom) / 2;
  const y2 = (to.top + to.bottom) / 2;
  if (to.left > from.right + 24) {
    const x = Math.round((from.right + to.left) / 2);
    return { d: `M ${from.right} ${y1} H ${x} V ${y2} H ${to.left - 6}`, label: { x, y: (y1 + y2) / 2 }, end: { x: to.left, y: y2, toLeft: false } };
  }
  // The blocked card is not to the right: go round the right of both.
  const x = Math.max(from.right, to.right) + 20;
  return { d: `M ${from.right} ${y1} H ${x} V ${y2} H ${to.right + 6}`, label: { x, y: (y1 + y2) / 2 }, end: { x: to.right, y: y2, toLeft: true } };
};

// ---------- The view ----------

const FOCUS_KEYS = ["data-roadmap-menu", "data-roadmap-action", "data-roadmap-capacity", "data-select-card", "data-card-id"];

const focusKey = (element: Element | null): string | null => {
  if (!(element instanceof HTMLElement)) return null;
  for (const name of FOCUS_KEYS) {
    const value = element.getAttribute(name);
    if (value !== null) return value ? `[${name}="${CSS.escape(value)}"]` : `[${name}]`;
  }
  return null;
};

export const createRoadmapView = (actions: RoadmapActions): RoadmapView => {
  const element = document.createElement("div");
  element.className = "roadmap";
  element.dataset.lensView = "roadmap";

  let state: AppState | null = null;
  const options: BoardOptions = { ...DEFAULT_BOARD };
  let dragging: { id: string; lane: string } | null = null;
  let link: "ready" | "copied" | "none" = "none";
  let copiedTimer: number | undefined;
  let rendering = false;

  const render = () => {
    rendering = true;
    try {
      draw();
    } finally {
      rendering = false;
    }
  };

  const draw = () => {
    closeMenuWithin(element);
    const graph = state?.graph;
    if (!graph || !state) {
      element.innerHTML = "";
      return;
    }
    const active = document.activeElement;
    const key = active && element.contains(active) ? focusKey(active) : null;
    const scroller = element.querySelector(".roadmap-scroll");
    const scroll = [scroller?.scrollTop ?? 0, scroller?.scrollLeft ?? 0];
    const editable = isEditable(state);
    const board = roadmapBoard(graph, options);
    const capacity = board.horizons[0]?.capacity ?? 0;
    if (link !== "copied") link = actions.copyViewLink && (state.source?.kind === "example" || state.source?.kind === "github") ? "ready" : "none";
    const lanes = board.lanes
      .map((lane) => `<div class="roadmap-lane" role="row" data-lane-row="${esc(lane.key)}">${laneHeader(lane)}${HORIZONS.map((horizon) => cellHtml(lane, horizon, graph, state as AppState, editable)).join("")}</div>`)
      .join("");
    const empty = board.lanes.length
      ? ""
      : `<p class="roadmap-empty">No ${CARD_CHOICES.find((entry) => entry.id === options.cards)?.label ?? "cards"} yet. Add features on the map or in Fields, then set when they ship.</p>`;
    element.innerHTML = `${toolbarHtml(options, board, capacity, editable, link)}
      <div class="roadmap-scroll">
        <div class="roadmap-board" role="table" aria-label="Roadmap">
          <div class="roadmap-heads" role="row"><div role="columnheader"><span class="sr-only">Lane</span></div>${board.horizons.map(horizonHeader).join("")}</div>
          ${lanes}
          <svg class="roadmap-links" aria-hidden="true" focusable="false"><defs><marker id="roadmap-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M1 1L7 4L1 7" fill="none" stroke="currentColor" stroke-width="1.5"/></marker></defs></svg>
          <div class="roadmap-link-labels" aria-hidden="true"></div>
        </div>
        ${empty}
        ${checksHtml(board)}
        ${unplannedHtml(board, graph, editable)}
      </div>`;
    const next = element.querySelector(".roadmap-scroll");
    if (next) [next.scrollTop, next.scrollLeft] = scroll;
    drawLinks(board);
    if (key) element.querySelector<HTMLElement>(key)?.focus();
  };

  /** Draws each blocking link between its two cards, once the board is laid out. */
  const drawLinks = (board: Board = state?.graph ? roadmapBoard(state.graph, options) : ({ checks: [] } as unknown as Board)) => {
    const boardElement = element.querySelector<HTMLElement>(".roadmap-board");
    const svg = element.querySelector<SVGSVGElement>(".roadmap-links");
    const labels = element.querySelector<HTMLElement>(".roadmap-link-labels");
    if (!boardElement || !svg || !labels) return;
    const origin = boardElement.getBoundingClientRect();
    const boxOf = (id: string): Box | null => {
      const card = boardElement.querySelector<HTMLElement>(`.roadmap-card[data-card-id="${CSS.escape(id)}"]`);
      if (!card) return null;
      const rect = card.getBoundingClientRect();
      return { left: rect.left - origin.left, right: rect.right - origin.left, top: rect.top - origin.top, bottom: rect.bottom - origin.top };
    };
    const paths: string[] = [];
    const chips: string[] = [];
    for (const check of board.checks) {
      const from = boxOf(check.blocker.id);
      const to = boxOf(check.blocked.id);
      if (!from || !to) continue;
      const path = blockPath(from, to);
      paths.push(`<path class="${cx("roadmap-link", check.sequence !== "after" && "is-warning")}" d="${path.d}" marker-end="url(#roadmap-arrow)" data-link="${esc(check.linkId)}"/>`);
      chips.push(`<span class="roadmap-link-label" style="left:${path.label.x}px;top:${path.label.y}px">${edgeLabel("blocks")}</span>`);
    }
    svg.setAttribute("width", String(Math.ceil(origin.width)));
    svg.setAttribute("height", String(Math.ceil(origin.height)));
    const defs = svg.querySelector("defs")?.outerHTML ?? "";
    svg.innerHTML = defs + paths.join("");
    labels.innerHTML = chips.join("");
  };

  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(() => {
      if (element.isConnected) drawLinks();
    }).observe(element);
  }

  const write = (edit: PlanEdit) => actions.edit(edit);

  const move = (id: string, horizon: Horizon) => {
    const card = state?.graph?.cards.find((entry) => entry.id === id);
    if (!card || card.horizon === horizon) return;
    void write(setCardValue(id, "horizon", horizon)).then(() => {
      element.querySelector<HTMLElement>(`.roadmap-card[data-card-id="${CSS.escape(id)}"]`)?.focus();
    });
  };

  const saveCapacity = (input: HTMLInputElement) => {
    const value = Number(input.value);
    const current = state?.graph ? (state.graph.meta.capacity ?? roadmapBoard(state.graph, options).horizons[0].capacity) : null;
    if (!Number.isFinite(value) || value <= 0) {
      if (current !== null) input.value = pw(current);
      return;
    }
    if (value !== current) void write(setCapacity(value));
  };

  element.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    const menu = target.closest<HTMLElement>("[data-roadmap-menu]");
    if (menu) {
      toggleMenu(menu, event.detail === 0);
      return;
    }
    const option = target.closest<HTMLElement>("[data-roadmap-option]")?.dataset.roadmapOption;
    if (option) {
      closeMenu();
      const [kind, value] = option.split(":");
      if (kind === "lanes") options.lanes = value as LaneMode;
      else if (kind === "cards") options.cards = value as BoardCards;
      render();
      return;
    }
    if (target.closest('[data-roadmap-action="share"]') && actions.copyViewLink) {
      void actions.copyViewLink().then((copied) => {
        if (!copied) return;
        link = "copied";
        render();
        window.clearTimeout(copiedTimer);
        copiedTimer = window.setTimeout(() => {
          link = "ready";
          render();
        }, 2000);
      });
      return;
    }
    const select = target.closest<HTMLElement>("[data-select-card]")?.dataset.selectCard ?? target.closest<HTMLElement>(".roadmap-card")?.dataset.cardId;
    if (select) actions.select(select);
  });

  element.addEventListener("keydown", (event) => {
    const target = event.target as HTMLElement;
    if (target.matches("[data-roadmap-capacity]") && event.key === "Enter") {
      event.preventDefault();
      saveCapacity(target as HTMLInputElement);
      return;
    }
    const id = target.closest<HTMLElement>(".roadmap-card")?.dataset.cardId ?? target.closest<HTMLElement>(".roadmap-unplanned-card")?.dataset.dragCard;
    if (!id) return;
    if ((event.key === "Enter" || event.key === " ") && target.matches(".roadmap-card")) {
      event.preventDefault();
      actions.select(id);
      return;
    }
    if (!event.altKey || (event.key !== "ArrowLeft" && event.key !== "ArrowRight") || !state || !isEditable(state)) return;
    event.preventDefault();
    const card = state.graph?.cards.find((entry) => entry.id === id);
    if (!card) return;
    const at = card.horizon ? HORIZONS.indexOf(card.horizon) : -1;
    const step = event.key === "ArrowRight" ? 1 : -1;
    const next = HORIZONS[Math.max(0, Math.min(HORIZONS.length - 1, at + step))];
    if (at === -1 && step < 0) return;
    move(id, next);
  });

  element.addEventListener("change", (event) => {
    const target = event.target as HTMLElement;
    if (target.matches("[data-roadmap-capacity]") && !rendering) saveCapacity(target as HTMLInputElement);
  });

  // Drag a card to another horizon of its lane.
  const cellAt = (target: EventTarget | null): HTMLElement | null => (target as HTMLElement | null)?.closest?.<HTMLElement>("[data-drop-cell]") ?? null;
  const accepts = (cell: HTMLElement | null): cell is HTMLElement => cell !== null && dragging !== null && cell.dataset.lane === dragging.lane;

  element.addEventListener("dragstart", (event) => {
    const source = (event.target as HTMLElement).closest<HTMLElement>("[data-drag-card]");
    if (!source || !state || !isEditable(state)) return;
    dragging = { id: source.dataset.dragCard as string, lane: source.dataset.lane as string };
    event.dataTransfer?.setData("text/plain", dragging.id);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
    element.classList.add("is-dragging");
    for (const cell of element.querySelectorAll<HTMLElement>("[data-drop-cell]")) cell.classList.toggle("can-drop", cell.dataset.lane === dragging.lane);
    source.classList.add("is-lifted");
  });

  element.addEventListener("dragover", (event) => {
    const cell = cellAt(event.target);
    if (!accepts(cell)) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    for (const other of element.querySelectorAll(".roadmap-cell.is-over")) if (other !== cell) other.classList.remove("is-over");
    cell.classList.add("is-over");
  });

  element.addEventListener("dragleave", (event) => {
    const cell = cellAt(event.target);
    if (cell && !cell.contains(event.relatedTarget as Node | null)) cell.classList.remove("is-over");
  });

  const endDrag = () => {
    dragging = null;
    element.classList.remove("is-dragging");
    for (const cell of element.querySelectorAll(".roadmap-cell")) cell.classList.remove("can-drop", "is-over");
    for (const lifted of element.querySelectorAll(".is-lifted")) lifted.classList.remove("is-lifted");
  };

  element.addEventListener("drop", (event) => {
    const cell = cellAt(event.target);
    if (!accepts(cell) || !dragging) return;
    event.preventDefault();
    const { id } = dragging;
    endDrag();
    move(id, cell.dataset.horizon as Horizon);
  });

  element.addEventListener("dragend", endDrag);

  return {
    element,
    update(next) {
      const before = state;
      state = next;
      if (before && before.graph === next.graph && before.selected === next.selected && before.source === next.source) {
        drawLinks();
        return;
      }
      render();
    },
  };
};
