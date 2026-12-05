// The viewer shell: top bar, framework bar and the three-panel body. Each region re-renders
// when the state it shows changes, keeping keyboard focus where it was.

import type { EntityType } from "../../domain/types";
import { type PlanEdit, addCard } from "../../model/edits";
import { type AppState, type LensId, type MapLayout, type Store, LENS_IDS, isLensId } from "../../store/app-state";
import { isEditable, readOnlyBanner } from "./banner";
import { frameworkBar } from "./framework-bar";
import { closeMenu, closeMenuWithin, installMenus, toggleMenu } from "./menu";
import { lensView } from "./panels";
import { syncDetail, syncSentence, topBar } from "./topbar";
import { type MapMemory, type MapView, createMapView } from "../map/map-view";
import { type OutlineView, createOutlineView } from "../outline/outline-view";
import { type InspectorView, createInspectorView } from "../inspector/inspector-view";
import { newCardLabel, quickAddOptions } from "../edit/quick-add";
import { esc } from "../ui/html";
import { icon } from "../ui/icons";

interface Regions {
  shell: HTMLElement;
  topbar: HTMLElement;
  framework: HTMLElement;
  banner: HTMLElement;
  body: HTMLElement;
  outline: HTMLElement;
  workspace: HTMLElement;
  inspector: HTMLElement;
  notice: HTMLElement;
}

const SHELL_HTML = `
  <div class="shell">
    <header class="topbar" data-region="topbar"></header>
    <div class="framework-bar" data-region="framework"></div>
    <div class="read-only-banner" data-region="banner" role="note" aria-label="Read-only" hidden></div>
    <div class="shell-body" data-region="body">
      <aside class="outline-panel" data-region="outline" aria-label="Outline"></aside>
      <main class="workspace" id="workspace" role="tabpanel" data-region="workspace" tabindex="-1"></main>
      <aside class="inspector-panel" data-region="inspector" aria-label="Inspector"></aside>
    </div>
    <div class="edit-notice" data-region="notice" role="alert" hidden></div>
  </div>`;

/** "plan.md changed while you were editing. Your change was not saved." with Retry. */
const noticeHtml = (state: AppState): string =>
  state.notice
    ? `<span class="edit-notice-text">${esc(state.notice.message)}</span>${
        state.notice.retry ? `<button type="button" class="btn btn-secondary btn-text" data-action="retry-edit">Retry</button>` : ""
      }<button type="button" class="inspector-tool" data-action="dismiss-notice" aria-label="Dismiss" title="Dismiss">${icon("close")}</button>`
    : "";

/** A selector that finds the same control after a re-render. */
const focusSelector = (element: Element | null): string | null => {
  if (!(element instanceof HTMLElement)) return null;
  for (const name of ["data-lens", "data-type", "data-action", "id"]) {
    const value = element.getAttribute(name);
    if (value) return `[${name}="${CSS.escape(value)}"]`;
  }
  return null;
};

/** Replaces a region's content, then puts focus back on the matching control. */
const patch = (region: HTMLElement, html: string): void => {
  closeMenuWithin(region);
  const active = document.activeElement;
  const selector = active && region.contains(active) ? focusSelector(active) : null;
  region.innerHTML = html;
  if (selector) region.querySelector<HTMLElement>(selector)?.focus();
};

const changed = (state: AppState, previous: AppState | null, keys: ReadonlyArray<keyof AppState>): boolean =>
  previous === null || keys.some((key) => state[key] !== previous[key]);

/** The live views that keep state between renders: the map keeps its pan and zoom, the
    outline what is collapsed and searched for. */
interface Views {
  map: MapView | null;
  mapMemory: MapMemory | null;
  outline: OutlineView;
  inspector: InspectorView;
  /** Selects a card from the map. */
  select(id: string | null): void;
  /** Adds a card linked to another, as the + handle and "Add linked card" offer. */
  addLinked(from: string, type: EntityType): Promise<void>;
}

const renderWorkspace = (regions: Regions, views: Views, state: AppState): void => {
  if (state.graph && state.lens === "map") {
    if (!views.map) {
      closeMenuWithin(regions.workspace);
      views.map = createMapView(views.mapMemory, { select: views.select, addLinked: views.addLinked });
      regions.workspace.replaceChildren(views.map.element);
    }
    views.map.update(state);
    return;
  }
  if (views.map) {
    views.mapMemory = views.map.memory();
    views.map.destroy();
    views.map = null;
  }
  patch(regions.workspace, lensView(state));
};

const render = (regions: Regions, views: Views, state: AppState, previous: AppState | null, options: ShellActions): void => {
  if (changed(state, previous, ["graph", "source"])) {
    const banner = readOnlyBanner(state, options.canEditFolders);
    patch(regions.banner, banner);
    regions.banner.hidden = banner === "";
    // Editing controls carry data-edit; CSS hides them while the plan is read-only.
    regions.shell.dataset.editable = String(isEditable(state));
  }
  if (changed(state, previous, ["graph", "source", "lens", "sync"])) patch(regions.topbar, topBar(state));
  regions.framework.hidden = !state.graph;
  if (changed(state, previous, ["graph", "hidden", "layout"])) patch(regions.framework, frameworkBar(state));
  if (changed(state, previous, ["graph", "lens"])) {
    const onMap = state.lens === "map" && state.graph !== null;
    regions.body.dataset.lens = state.graph ? state.lens : "none";
    regions.inspector.hidden = !state.graph;
    regions.outline.hidden = !onMap;
    if (!onMap) closeMenuWithin(regions.outline);
    regions.workspace.setAttribute("aria-labelledby", `lens-tab-${state.lens}`);
  }
  if (state.graph && state.lens === "map" && changed(state, previous, ["graph", "lens", "hidden", "selected"])) {
    views.outline.update(state);
  }
  if (changed(state, previous, ["graph", "lens", "layout", "hidden", "selected", "sync", "error"])) {
    renderWorkspace(regions, views, state);
  }
  if (changed(state, previous, ["graph", "selected", "sync", "source"])) views.inspector.update(state);
  if (changed(state, previous, ["notice"])) {
    patch(regions.notice, noticeHtml(state));
    regions.notice.hidden = state.notice === null;
  }
  if (state.graph && changed(state, previous, ["graph"])) document.title = `${state.graph.meta.name || "Plan"} · Syncrel`;
};

/** Updates "updated 4s ago" without re-rendering the top bar or the inspector. */
const tickSync = (regions: Regions, views: Views, state: AppState): void => {
  views.inspector.tick();
  const pill = regions.topbar.querySelector<HTMLElement>(".sync-pill");
  const time = pill?.querySelector(".sync-time");
  if (!pill || !time) return;
  const detail = syncDetail(state.sync);
  if (time.textContent !== detail) time.textContent = detail;
  pill.title = syncSentence(state.sync);
};

const toggleType = (hidden: readonly EntityType[], type: EntityType): EntityType[] =>
  hidden.includes(type) ? hidden.filter((candidate) => candidate !== type) : [...hidden, type];

const bindEvents = (root: HTMLElement, regions: Regions, store: Store, actions: ShellActions): void => {
  root.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    const lens = target.closest<HTMLElement>("[data-lens]");
    if (lens && regions.topbar.contains(lens)) {
      const id = lens.dataset.lens;
      if (isLensId(id)) store.set({ lens: id });
      return;
    }
    const type = target.closest<HTMLElement>(".type-filter[data-type]");
    if (type) {
      store.set({ hidden: toggleType(store.get().hidden, type.dataset.type as EntityType) });
      return;
    }
    const layout = target.closest<HTMLElement>("[data-layout]");
    if (layout) {
      closeMenu();
      store.set({ layout: layout.dataset.layout as MapLayout });
      return;
    }
    const control = target.closest<HTMLElement>("[data-action]");
    const action = control?.dataset.action;
    // A click from the keyboard (Enter or Space) has no pointer detail: focus the first item.
    if (control && action?.endsWith("-menu")) toggleMenu(control, event.detail === 0);
    else if (action === "open-plan") {
      closeMenu(false);
      actions.openPlan();
    } else if (action === "retry-edit") actions.retryEdit?.();
    else if (action === "dismiss-notice") store.set({ notice: null });
  });

  root.addEventListener("keydown", (event) => {
    const target = event.target as HTMLElement;
    // Lens tabs: arrows, Home and End move between tabs and open them (roving tabindex).
    if (target.matches?.('[role="tab"][data-lens]')) {
      const index = LENS_IDS.indexOf(target.dataset.lens as LensId);
      const next =
        event.key === "ArrowRight" ? index + 1 : event.key === "ArrowLeft" ? index - 1 : event.key === "Home" ? 0 : event.key === "End" ? LENS_IDS.length - 1 : null;
      if (next === null) return;
      event.preventDefault();
      store.set({ lens: LENS_IDS[(next + LENS_IDS.length) % LENS_IDS.length] });
      regions.topbar.querySelector<HTMLElement>(`[data-lens="${store.get().lens}"]`)?.focus();
      return;
    }
    if (target.matches?.('[aria-haspopup="menu"]') && event.key === "ArrowDown") {
      event.preventDefault();
      toggleMenu(target, true);
    }
  });
};

/** What the shell asks the rest of the viewer to do, and what it needs to know. */
export interface ShellActions {
  openPlan(): void;
  /** The browser can open folders for editing (File System Access). */
  canEditFolders: boolean;
  /** Writes an edit to plan.md; resolves true once the plan has it. Without it, nothing is written. */
  edit?(edit: PlanEdit): Promise<boolean>;
  /** Tries the edit that did not save again. */
  retryEdit?(): void;
}

const NO_EDITS = async (): Promise<boolean> => false;

/** Mounts the shell into `root` and keeps it in step with the store. */
export const mountShell = (
  root: HTMLElement,
  store: Store,
  actions: ShellActions = { openPlan: () => {}, canEditFolders: false },
): (() => void) => {
  root.innerHTML = SHELL_HTML;
  const region = (name: string) => root.querySelector<HTMLElement>(`[data-region="${name}"]`) as HTMLElement;
  const regions: Regions = {
    shell: root.querySelector<HTMLElement>(".shell") as HTMLElement,
    topbar: region("topbar"),
    framework: region("framework"),
    banner: region("banner"),
    body: region("body"),
    outline: region("outline"),
    workspace: region("workspace"),
    inspector: region("inspector"),
    notice: region("notice"),
  };
  installMenus();
  bindEvents(root, regions, store, actions);
  const select = (id: string | null) => store.set({ selected: id });
  const outline = createOutlineView({ select, setHidden: (hidden) => store.set({ hidden }) });
  regions.outline.replaceChildren(outline.element);
  const addLinked = async (from: string, type: EntityType): Promise<void> => {
    const card = store.get().graph?.cards.find((entry) => entry.id === from);
    const choice = card ? quickAddOptions(card).find((entry) => entry.type === type) : undefined;
    if (!choice) return;
    const added = addCard(type, newCardLabel(type), choice.link ?? undefined);
    if (!(await (actions.edit ?? NO_EDITS)(added.edit))) return;
    // The new card shows even if its type was switched off, and opens ready to be named.
    inspector.beginRename(added.id());
    store.set({ selected: added.id(), hidden: store.get().hidden.filter((entry) => entry !== type) });
  };
  const inspector = createInspectorView({ select, openLens: (lens) => store.set({ lens }), edit: actions.edit ?? NO_EDITS, addLinked });
  regions.inspector.replaceChildren(inspector.element);
  const views: Views = { map: null, mapMemory: null, outline, inspector, select, addLinked };
  render(regions, views, store.get(), null, actions);
  const unsubscribe = store.subscribe((state, previous) => render(regions, views, state, previous, actions));
  const timer = window.setInterval(() => tickSync(regions, views, store.get()), 1000);
  return () => {
    unsubscribe();
    window.clearInterval(timer);
    views.map?.destroy();
  };
};
