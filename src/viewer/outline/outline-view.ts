// The outline panel (screen 01): the plan as a tree, "Not linked yet", and Getting started.
// It lives as long as the shell, so what is collapsed and what is being searched for stay put
// while the plan changes. The tree follows the ARIA tree pattern: one tab stop, arrows to move,
// Right and Left to open and close, Enter or Space to select.

import type { EntityType } from "../../domain/types";
import { plural } from "../../model/framework-copy";
import type { Card, PlanGraph } from "../../model/types";
import type { AppState } from "../../store/app-state";
import { quote } from "../ui/entity-card";
import { ENTITY_META, ENTITY_TYPES } from "../ui/entity";
import { glyph } from "../ui/glyph";
import { attrs, cx, esc } from "../ui/html";
import { icon } from "../ui/icons";
import { formatScore } from "../ui/score";
import {
  type Outline,
  type OutlineRow,
  SHARED_KEY,
  ancestorsOf,
  filterOutline,
  gettingStarted,
  outlineOf,
  visibleRows,
} from "./tree";

export interface OutlineActions {
  /** Selects a card, as a click on the map does. */
  select(id: string): void;
  /** Shows or hides card types, as the legend does. */
  setHidden(hidden: EntityType[]): void;
}

export interface OutlineView {
  element: HTMLElement;
  update(state: AppState): void;
}

const HTML = `
  <div class="outline-header">
    <h2 class="outline-title">Outline</h2>
    <span class="outline-count" data-outline-count></span>
    <span class="outline-spacer"></span>
    <div class="outline-filter">
      <button${attrs({
        type: "button",
        class: "outline-tool",
        "data-action": "outline-filter-menu",
        "aria-haspopup": "menu",
        "aria-expanded": "false",
        "aria-controls": "outline-filter-menu",
        "aria-label": "Choose which cards show",
        title: "Choose which cards show",
      })}>${icon("filter", { size: 14 })}</button>
      <div class="menu outline-filter-menu" id="outline-filter-menu" role="menu" aria-label="Cards to show" hidden></div>
    </div>
    <button${attrs({
      type: "button",
      class: "outline-tool",
      "data-outline-action": "search",
      "aria-expanded": "false",
      "aria-controls": "outline-search",
      "aria-label": "Find a card",
      title: "Find a card",
    })}>${icon("search", { size: 14 })}</button>
  </div>
  <div class="outline-search" id="outline-search" hidden>
    <input type="search" class="outline-search-input" aria-label="Find a card" placeholder="Find a card" autocomplete="off" spellcheck="false">
  </div>
  <div class="outline-body" data-outline-body></div>
  <div class="outline-start" data-outline-start></div>`;

/** The ghost tree an empty plan shows (screen 05). */
const EMPTY_TREE = ["Your goal", "Who it affects", "What changes", "What you build"];

const blockedIds = (graph: Pick<PlanGraph, "links">): Set<string> =>
  new Set(graph.links.filter((link) => link.relation === "blocks").map((link) => link.to));

/** "800", "—" for a card the framework scores but hasn't yet, or "" for types it doesn't score. */
const scoreText = (graph: Pick<PlanGraph, "scores">, card: Card): { text: string; spoken: string } | null => {
  const score = graph.scores[card.id];
  if (!score) return null;
  if (score.value === null) return { text: "—", spoken: "not scored yet" };
  const text = formatScore(score.value);
  return { text, spoken: `score ${text}` };
};

interface RowOptions {
  card: Card;
  graph: PlanGraph;
  depth: number;
  selected: boolean;
  focusable: boolean;
  blocked: boolean;
  /** true or false for a card with children; null for a leaf. */
  expanded: boolean | null;
  level: number;
  position: number;
  siblings: number;
}

const row = (options: RowOptions): string => {
  const { card, graph, depth, selected, focusable, blocked, expanded } = options;
  const score = scoreText(graph, card);
  const label = card.type === "feedback" ? quote(card.label) : card.label;
  const name = [`${ENTITY_META[card.type].label}: ${label}`, blocked ? "blocked" : "", score?.spoken ?? ""].filter(Boolean).join(", ");
  const chevron = expanded === null ? "" : icon(expanded ? "chevronDown" : "chevronRight", { size: 10 });
  return `<li${attrs({
    role: "treeitem",
    id: `outline-row-${card.id}`,
    class: cx("outline-row", selected && "is-selected"),
    "data-card": card.id,
    "aria-label": name,
    "aria-level": options.level,
    "aria-posinset": options.position,
    "aria-setsize": options.siblings,
    "aria-expanded": expanded === null ? null : String(expanded),
    "aria-selected": String(selected),
    tabindex: focusable ? 0 : -1,
    style: `--depth: ${depth}`,
  })}><span class="outline-chevron" data-outline-toggle aria-hidden="true">${chevron}</span>${glyph(card.type)}<span class="outline-label">${esc(label)}</span>${
    blocked ? `<span class="outline-blocked" title="Blocked">${icon("blocked", { size: 12 })}</span>` : ""
  }${score ? `<span class="${cx("outline-score", score.text === "—" && "is-unscored")}">${esc(score.text)}</span>` : ""}</li>`;
};

export const createOutlineView = (actions: OutlineActions): OutlineView => {
  const element = document.createElement("div");
  element.className = "outline";
  element.innerHTML = HTML;
  const count = element.querySelector<HTMLElement>("[data-outline-count]") as HTMLElement;
  const menu = element.querySelector<HTMLElement>("#outline-filter-menu") as HTMLElement;
  const searchButton = element.querySelector<HTMLElement>('[data-outline-action="search"]') as HTMLElement;
  const searchRow = element.querySelector<HTMLElement>(".outline-search") as HTMLElement;
  const input = element.querySelector<HTMLInputElement>(".outline-search-input") as HTMLInputElement;
  const body = element.querySelector<HTMLElement>("[data-outline-body]") as HTMLElement;
  const start = element.querySelector<HTMLElement>("[data-outline-start]") as HTMLElement;

  let state: AppState | null = null;
  let outline: Outline = { roots: [], loose: [] };
  const collapsed = new Set<string>();
  let query = "";
  /** The card whose row holds the tab stop in each tree. */
  let focusId: string | null = null;
  /** Getting started: open or closed by the person, or null to follow the default. */
  let startOpen: boolean | null = null;
  let menuTypes = "";

  const shared = (): boolean => {
    try {
      return localStorage.getItem(SHARED_KEY) !== null;
    } catch {
      return false;
    }
  };

  const renderMenu = (graph: PlanGraph, hidden: readonly EntityType[]) => {
    const present = ENTITY_TYPES.filter((type) => graph.cards.some((card) => card.type === type));
    const key = present.join(",");
    if (key !== menuTypes) {
      menuTypes = key;
      menu.innerHTML = present
        .map(
          (type) =>
            `<button${attrs({ type: "button", class: "menu-item", role: "menuitemcheckbox", "aria-checked": "true", "data-outline-type": type })}><span class="menu-check"></span>${glyph(type, { size: 12 })}<span>${esc(ENTITY_META[type].plural)}</span></button>`,
        )
        .join("");
    }
    // Checks change in place, so the menu stays open, and focus stays, while types toggle.
    for (const item of menu.querySelectorAll<HTMLElement>("[data-outline-type]")) {
      const on = !hidden.includes(item.dataset.outlineType as EntityType);
      if (item.getAttribute("aria-checked") === String(on)) continue;
      item.setAttribute("aria-checked", String(on));
      (item.querySelector(".menu-check") as HTMLElement).innerHTML = on ? icon("check", { size: 14 }) : "";
    }
  };

  const renderBody = () => {
    if (!state?.graph) return;
    const { graph, selected } = state;
    const active = document.activeElement;
    const hadFocus = active instanceof HTMLElement && body.contains(active) && active.dataset.card !== undefined;
    if (graph.cards.length === 0) {
      body.innerHTML = `<ul class="outline-ghost" aria-hidden="true">${EMPTY_TREE.map(
        (label, depth) => `<li class="outline-ghost-row" style="--depth: ${depth}"><span class="outline-ghost-glyph"></span>${esc(label)}</li>`,
      ).join("")}</ul>
        <p class="outline-hint">Cards appear here as a tree, goal first, so you can find anything even when it is off screen.</p>`;
      return;
    }
    const searching = query.trim() !== "";
    const shown = searching ? filterOutline(outline, query) : outline;
    const rows = visibleRows(shown, searching ? new Set() : collapsed);
    const blocked = blockedIds(graph);
    const visible = new Set([...rows.map((entry) => entry.node.card.id), ...shown.loose.map((card) => card.id)]);
    if (!focusId || !visible.has(focusId)) focusId = selected && visible.has(selected) ? selected : null;
    const treeStop = rows.some((entry) => entry.node.card.id === focusId) ? focusId : rows[0]?.node.card.id;
    const looseStop = shown.loose.some((card) => card.id === focusId) ? focusId : shown.loose[0]?.id;

    const treeRow = (entry: OutlineRow) =>
      row({
        card: entry.node.card,
        graph,
        depth: entry.depth,
        selected: entry.node.card.id === selected,
        focusable: entry.node.card.id === treeStop,
        blocked: blocked.has(entry.node.card.id),
        expanded: entry.node.children.length === 0 ? null : searching || !collapsed.has(entry.node.card.id),
        level: entry.depth + 1,
        position: entry.position,
        siblings: entry.siblings,
      });
    const tree = rows.length ? `<ul class="outline-tree" role="tree" aria-label="Plan">${rows.map(treeRow).join("")}</ul>` : "";
    const loose = shown.loose.length
      ? `<section class="outline-loose" aria-labelledby="outline-loose-title">
          <div class="outline-loose-header"><h3 class="outline-loose-title" id="outline-loose-title">Not linked yet</h3><span class="outline-loose-count">${shown.loose.length}</span></div>
          <ul class="outline-tree" role="tree" aria-labelledby="outline-loose-title">${shown.loose
            .map((card, index) =>
              row({
                card,
                graph,
                depth: 0,
                selected: card.id === selected,
                focusable: card.id === looseStop,
                blocked: blocked.has(card.id),
                expanded: null,
                level: 1,
                position: index + 1,
                siblings: shown.loose.length,
              }),
            )
            .join("")}</ul>
        </section>`
      : "";
    const none = searching && !tree && !loose ? `<p class="outline-hint" role="status">No cards match “${esc(query.trim())}”.</p>` : "";
    body.innerHTML = tree + loose + none;
    if (hadFocus && focusId) body.querySelector<HTMLElement>(`[data-card="${CSS.escape(focusId)}"]`)?.focus();
  };

  const renderStart = () => {
    if (!state?.graph) return;
    const steps = gettingStarted(state.graph, shared());
    const done = steps.filter((step) => step.done).length;
    if (done === steps.length) {
      start.innerHTML = "";
      return;
    }
    const open = startOpen ?? done < 3;
    const current = steps.findIndex((step) => !step.done);
    const hadFocus = start.contains(document.activeElement);
    start.innerHTML = `<section class="getting-started" aria-labelledby="getting-started-title">
        <button${attrs({ type: "button", class: "getting-started-head", "data-outline-action": "start", "aria-expanded": String(open), "aria-controls": "getting-started-steps" })}>
          <span class="getting-started-title" id="getting-started-title">Getting started</span>
          <span class="getting-started-count" aria-label="${done} of ${steps.length} done">${done} / ${steps.length}</span>
        </button>
        <div class="getting-started-bar" aria-hidden="true">${steps.map((step) => `<span class="${cx("getting-started-segment", step.done && "is-done")}"></span>`).join("")}</div>
        <ol class="getting-started-steps" id="getting-started-steps"${open ? "" : " hidden"}>${steps
          .map(
            (step, index) =>
              `<li class="${cx("getting-started-step", step.done && "is-done", index === current && "is-current")}"><span class="getting-started-mark">${
                step.done ? icon("check", { size: 10 }) : ""
              }</span><span>${esc(step.label)}</span><span class="sr-only">${step.done ? ", done" : index === current ? ", next" : ""}</span></li>`,
          )
          .join("")}</ol>
      </section>`;
    if (hadFocus) start.querySelector<HTMLElement>(".getting-started-head")?.focus();
  };

  /** Opens the rows above a card, so a card selected elsewhere shows here. */
  const reveal = (id: string) => {
    for (const ancestor of ancestorsOf(outline, id)) collapsed.delete(ancestor);
  };

  const scrollToSelected = () => {
    const id = state?.selected;
    if (!id) return;
    body.querySelector<HTMLElement>(`[data-card="${CSS.escape(id)}"]`)?.scrollIntoView({ block: "nearest" });
  };

  const update = (next: AppState) => {
    const previous = state;
    state = next;
    if (!next.graph) return;
    const graph = next.graph;
    const total = graph.cards.length;
    count.textContent = `${total} ${plural(total, "card")}`;
    if (!previous || previous.graph !== graph || previous.hidden !== next.hidden) outline = outlineOf(graph, next.hidden);
    renderMenu(graph, next.hidden);
    const newSelection = next.selected !== null && next.selected !== previous?.selected;
    if (newSelection && next.selected) {
      reveal(next.selected);
      focusId = next.selected;
    }
    renderBody();
    if (!previous || previous.graph !== graph) renderStart();
    if (newSelection) scrollToSelected();
  };

  // ---- Input ----

  const rowsIn = (tree: Element): HTMLElement[] => [...tree.querySelectorAll<HTMLElement>('[role="treeitem"]')];

  const toggle = (id: string) => {
    if (collapsed.has(id)) collapsed.delete(id);
    else collapsed.add(id);
    focusId = id;
    renderBody();
  };

  const moveTo = (target: HTMLElement | undefined) => {
    if (!target) return;
    focusId = target.dataset.card ?? null;
    for (const item of rowsIn(target.closest('[role="tree"]') as Element)) item.tabIndex = item === target ? 0 : -1;
    target.focus();
  };

  element.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    const type = target.closest<HTMLElement>("[data-outline-type]");
    if (type && state) {
      const value = type.dataset.outlineType as EntityType;
      const hidden = state.hidden.includes(value) ? state.hidden.filter((entry) => entry !== value) : [...state.hidden, value];
      actions.setHidden(hidden);
      return;
    }
    const action = target.closest<HTMLElement>("[data-outline-action]")?.dataset.outlineAction;
    if (action === "search") {
      const open = searchRow.hidden;
      searchRow.hidden = !open;
      searchButton.setAttribute("aria-expanded", String(open));
      if (open) input.focus();
      else if (query) {
        query = input.value = "";
        renderBody();
      }
      return;
    }
    if (action === "start") {
      const head = target.closest<HTMLElement>(".getting-started-head") as HTMLElement;
      startOpen = head.getAttribute("aria-expanded") !== "true";
      renderStart();
      return;
    }
    const item = target.closest<HTMLElement>('[role="treeitem"]');
    const id = item?.dataset.card;
    if (!item || !id) return;
    if (target.closest("[data-outline-toggle]") && item.hasAttribute("aria-expanded")) {
      toggle(id);
      return;
    }
    focusId = id;
    actions.select(id);
  });

  element.addEventListener("keydown", (event) => {
    const target = event.target as HTMLElement;
    if (target === input) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        if (input.value) {
          query = input.value = "";
          renderBody();
        } else {
          searchRow.hidden = true;
          searchButton.setAttribute("aria-expanded", "false");
          searchButton.focus();
        }
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        moveTo(body.querySelector<HTMLElement>('[role="treeitem"]') ?? undefined);
      }
      return;
    }
    if (target.getAttribute("role") !== "treeitem") return;
    const id = target.dataset.card as string;
    const items = rowsIn(target.closest('[role="tree"]') as Element);
    const index = items.indexOf(target);
    const expanded = target.getAttribute("aria-expanded");
    const level = Number(target.getAttribute("aria-level"));
    switch (event.key) {
      case "ArrowDown":
        moveTo(items[index + 1]);
        break;
      case "ArrowUp":
        moveTo(items[index - 1]);
        break;
      case "Home":
        moveTo(items[0]);
        break;
      case "End":
        moveTo(items.at(-1));
        break;
      case "ArrowRight":
        if (expanded === "false") toggle(id);
        else if (expanded === "true") moveTo(items[index + 1]);
        break;
      case "ArrowLeft":
        if (expanded === "true" && !query.trim()) toggle(id);
        else moveTo(items.slice(0, index).reverse().find((item) => Number(item.getAttribute("aria-level")) === level - 1));
        break;
      case "Enter":
      case " ":
        focusId = id;
        actions.select(id);
        break;
      default:
        return;
    }
    event.preventDefault();
  });

  input.addEventListener("input", () => {
    query = input.value;
    renderBody();
  });

  return { element, update };
};
