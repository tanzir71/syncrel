// The inspector panel (screen 01, Figma "Inspector"). It lives as long as the shell, so the tab
// the person chose, "Show the math" and the scroll position survive the agent writing.

import type { LensId } from "../../store/app-state";
import type { AppState } from "../../store/app-state";
import { attrs } from "../ui/html";
import { icon } from "../ui/icons";
import {
  type Disclosures,
  type InspectorTab,
  headerHtml,
  linksOf,
  sourceLineOf,
  sourceWhen,
  tabHtml,
  tabToShow,
  tabsFor,
  tabsHtml,
} from "./inspector";

export interface InspectorActions {
  select(id: string | null): void;
  openLens(lens: LensId): void;
}

export interface InspectorView {
  element: HTMLElement;
  update(state: AppState): void;
  /** Keeps "4s ago" current. */
  tick(now?: number): void;
}

const EMPTY = `<div class="inspector-empty"><p>Select a card to see its details here.</p></div>`;

/** A selector that finds the same control after a re-render. */
const focusKey = (element: Element | null): string | null => {
  if (!(element instanceof HTMLElement)) return null;
  for (const name of ["data-inspector-tab", "data-inspector-action", "data-select-card", "data-disclosure"]) {
    const value = element.getAttribute(name) ?? element.closest(`[${name}]`)?.getAttribute(name);
    if (value) return `[${name}="${CSS.escape(value)}"]`;
  }
  return null;
};

export const createInspectorView = (actions: InspectorActions): InspectorView => {
  const element = document.createElement("div");
  element.className = "inspector";
  element.innerHTML = EMPTY;

  let state: AppState | null = null;
  let shownCard: string | null = null;
  let chosen: InspectorTab | null = null;
  let open: Disclosures = { math: false, evidence: false };
  let source: ReturnType<typeof sourceLineOf> | null = null;

  const render = () => {
    const graph = state?.graph;
    const card = state?.selected ? graph?.cards.find((entry) => entry.id === state?.selected) : undefined;
    const active = document.activeElement;
    const key = active && element.contains(active) ? focusKey(active) : null;
    if (!graph || !card || !state) {
      shownCard = null;
      source = null;
      element.innerHTML = graph ? EMPTY : "";
      return;
    }
    const sameCard = card.id === shownCard;
    const scroll = sameCard ? (element.querySelector(".inspector-body")?.scrollTop ?? 0) : 0;
    if (!sameCard) open = { math: false, evidence: false };
    shownCard = card.id;
    source = sourceLineOf(card, graph, state.sync);
    const tabs = tabsFor(card, graph);
    const tab = tabToShow(tabs, chosen);
    const footer = card.spec
      ? `<div class="inspector-footer"><button${attrs({ type: "button", class: "btn btn-primary", "data-inspector-action": "open-spec" })}>${icon("spec", { size: 14 })}<span>Open spec</span></button></div>`
      : "";
    element.innerHTML = `${headerHtml(card, graph, source)}
      ${tabsHtml(tabs, tab, linksOf(card, graph).length)}
      <div class="inspector-body" role="tabpanel" id="inspector-tabpanel" aria-labelledby="inspector-tab-${tab}" data-tab="${tab}">${tabHtml(tab, card, graph, open)}</div>
      ${footer}`;
    const body = element.querySelector<HTMLElement>(".inspector-body");
    if (body) body.scrollTop = scroll;
    if (key) element.querySelector<HTMLElement>(key)?.focus();
  };

  const update = (next: AppState) => {
    state = next;
    render();
  };

  const tick = (now: number = Date.now()) => {
    const time = element.querySelector<HTMLElement>("[data-inspector-time]");
    if (!time || !source) return;
    const text = sourceWhen(source, now);
    if (time.textContent !== text) time.textContent = text;
  };

  const showTab = (tab: InspectorTab, focus = false) => {
    chosen = tab;
    render();
    if (focus) element.querySelector<HTMLElement>(`[data-inspector-tab="${tab}"]`)?.focus();
  };

  element.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    const tab = target.closest<HTMLElement>("[data-inspector-tab]")?.dataset.inspectorTab as InspectorTab | undefined;
    if (tab) {
      showTab(tab);
      return;
    }
    const card = target.closest<HTMLElement>("[data-select-card]")?.dataset.selectCard;
    if (card) {
      actions.select(card);
      return;
    }
    const action = target.closest<HTMLElement>("[data-inspector-action]")?.dataset.inspectorAction;
    if (action === "close") actions.select(null);
    else if (action === "open-spec") actions.openLens("spec");
    else if (action === "more-evidence") {
      open = { ...open, evidence: !open.evidence };
      render();
    } else if (action === "evidence") {
      event.preventDefault();
      const evidence = element.querySelector<HTMLElement>("#inspector-evidence");
      evidence?.scrollIntoView({ block: "nearest" });
      evidence?.focus();
    }
  });

  // <details> opens itself; remember it so a re-render keeps it open.
  element.addEventListener(
    "toggle",
    (event) => {
      const details = event.target as HTMLDetailsElement;
      if (details.dataset.disclosure === "math") open = { ...open, math: details.open };
    },
    true,
  );

  // Tabs: arrows, Home and End move between tabs and show them.
  element.addEventListener("keydown", (event) => {
    const target = event.target as HTMLElement;
    if (!target.matches('[role="tab"]')) return;
    const tabs = [...element.querySelectorAll<HTMLElement>('[role="tab"]')].map((entry) => entry.dataset.inspectorTab as InspectorTab);
    const index = tabs.indexOf(target.dataset.inspectorTab as InspectorTab);
    const next =
      event.key === "ArrowRight" ? index + 1 : event.key === "ArrowLeft" ? index - 1 : event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : null;
    if (next === null) return;
    event.preventDefault();
    showTab(tabs[(next + tabs.length) % tabs.length], true);
  });

  return { element, update, tick };
};
