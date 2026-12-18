// The viewer shell: top bar, framework bar and the three-panel body. Each region re-renders
// when the state it shows changes, keeping keyboard focus where it was.

import type { EntityType } from "../../domain/types";
import { type PlanEdit, addCard, linkCards, setFramework } from "../../model/edits";
import { type Start, startPlan } from "../../model/starts";
import { type AppState, type LensId, type MapLayout, type MapTool, type Store, LENS_IDS, SELECT_TOOL, isLensId } from "../../store/app-state";
import { isEditable, readOnlyBanner } from "./banner";
import { frameworkBar } from "./framework-bar";
import { closeMenu, closeMenuWithin, installMenus, toggleMenu } from "./menu";
import { lensView } from "./panels";
import { syncDetail, syncSentence, topBar } from "./topbar";
import { showsFirstRun } from "../map/first-run";
import { type MapMemory, type MapView, createMapView } from "../map/map-view";
import { type OutlineView, createOutlineView } from "../outline/outline-view";
import { type InspectorView, createInspectorView } from "../inspector/inspector-view";
import { type FieldsView, createFieldsView } from "../fields/fields-view";
import { type RoadmapView, createRoadmapView } from "../roadmap/roadmap-view";
import { type SpecView, createSpecView } from "../spec/spec-view";
import { type ProgressView, createProgressView } from "../progress/progress-view";
import { type AgentPanel, createAgentPanel } from "../review/agent-panel";
import type { HistoryPanel } from "../history/history-panel";
import { appendReviewNote, noteDate, noteSentence, questionSubject } from "../../format/review";
import { drawDiagram } from "../spec/diagrams";
import { appendSpecDiagram } from "../../format/spec";
import { SHARED_KEY } from "../outline/tree";
import { type SourcePanel, createSourcePanel } from "../map/source-view";
import { type NewLink } from "../../model/edits";
import { newCardLabel, quickAddOptions, relationBetween } from "../edit/quick-add";
import { isMenuOpen } from "./menu";
import { isSearchOpen, openSearch } from "./search";
import { commandFor, isTypingTarget } from "./shortcuts";
import { esc } from "../ui/html";
import { TRACE_STEP_MS, type TraceCommand, activeTrace, traceStart } from "../map/trace-view";
import { icon } from "../ui/icons";

/** The framework guide: a lazy chunk, loaded the first time it opens. */
let guideModule: typeof import("./framework-guide") | null = null;
const loadGuide = () => import("./framework-guide").then((module) => (guideModule = module));
const isGuideOpen = (): boolean => guideModule?.isGuideOpen() ?? false;
const closeGuide = (restore?: boolean): void => guideModule?.closeGuide(restore);

interface Regions {
  shell: HTMLElement;
  topbar: HTMLElement;
  framework: HTMLElement;
  banner: HTMLElement;
  body: HTMLElement;
  outline: HTMLElement;
  source: HTMLElement;
  workspace: HTMLElement;
  inspector: HTMLElement;
  notice: HTMLElement;
}

const SHELL_HTML = `
  <div class="shell">
    <a class="skip-link" href="#workspace">Skip to the plan</a>
    <header class="topbar" data-region="topbar"></header>
    <div class="framework-bar" data-region="framework"></div>
    <div class="read-only-banner" data-region="banner" role="note" aria-label="Read-only" hidden></div>
    <div class="shell-body" data-region="body">
      <aside class="outline-panel" data-region="outline" aria-label="Outline"></aside>
      <aside class="source-panel" data-region="source" aria-label="Map source" hidden></aside>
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
  /** The Fields lens: it keeps its grouping, sort, filter and columns. */
  fields: FieldsView;
  /** The Roadmap lens: it keeps its lanes and card types. */
  roadmap: RoadmapView;
  /** The Spec lens: the chosen card's spec as a document. */
  spec: SpecView;
  /** The Progress lens: phases, the task under way, questions and the session log. */
  progress: ProgressView;
  /** The agent panel: the changes since the person last looked. It takes the inspector's place. */
  agent: AgentPanel;
  /** The history panel, once it has loaded (it is a lazy chunk); a placeholder until then. */
  history: HistoryPanel | null;
  historyPlaceholder: HTMLElement;
  /** Loads the history panel, then shows the shell again. */
  loadHistory(): void;
  /** The Mermaid source beside the map, while it is open. */
  source: SourcePanel | null;
  /** Makes the source panel when the split opens. */
  makeSource(): SourcePanel;
  /** Selects a card from the map. */
  select(id: string | null): void;
  /** Adds a card linked to another, as the + handle and "Add linked card" offer. */
  addLinked(from: string, type: EntityType): Promise<void>;
  /** The dock's Add: a card of a type, linked to the selected card when the type comes next. */
  addOfType(type: EntityType): Promise<void>;
  connect(from: string, to: string): Promise<void>;
  setTool(tool: MapTool): void;
  undo(): void;
  redo(): void;
  /** First run: writes a start and opens one of its cards for naming. */
  start(start: Start, fill: number): Promise<void>;
  startBlank(): void;
  /** Traces a card's path, from its first step. */
  trace(id: string): void;
  /** The playback bar's commands. */
  traceControl(command: TraceCommand): void;
  /** The compare banner's Restore and Back to now. */
  compareControl(command: "restore" | "exit" | "save"): void;
}

const renderWorkspace = (regions: Regions, views: Views, state: AppState): void => {
  if (state.graph && state.lens === "map") {
    if (!views.map) {
      closeMenuWithin(regions.workspace);
      views.map = createMapView(views.mapMemory, {
        select: views.select,
        addLinked: views.addLinked,
        addOfType: views.addOfType,
        connect: views.connect,
        setTool: views.setTool,
        undo: views.undo,
        redo: views.redo,
        start: views.start,
        startBlank: views.startBlank,
        trace: views.traceControl,
        compare: views.compareControl,
      });
      regions.workspace.replaceChildren(views.map.element);
    }
    // Comparing versions: the map draws the newer one with what the older one had and it doesn't.
    views.map.update(state.compare ? { ...state, graph: state.compare.diff.graph } : state);
    return;
  }
  if (views.map) {
    views.mapMemory = views.map.memory();
    views.map.destroy();
    views.map = null;
  }
  if (state.graph && state.lens === "roadmap") {
    if (regions.workspace.firstElementChild !== views.roadmap.element) {
      closeMenuWithin(regions.workspace);
      regions.workspace.replaceChildren(views.roadmap.element);
    }
    views.roadmap.update(state);
    return;
  }
  if (state.graph && state.lens === "spec") {
    if (regions.workspace.firstElementChild !== views.spec.element) {
      closeMenuWithin(regions.workspace);
      regions.workspace.replaceChildren(views.spec.element);
    }
    views.spec.update(state);
    return;
  }
  if (state.graph && state.lens === "progress") {
    if (regions.workspace.firstElementChild !== views.progress.element) {
      closeMenuWithin(regions.workspace);
      regions.workspace.replaceChildren(views.progress.element);
    }
    views.progress.update(state);
    return;
  }
  if (state.graph && state.lens === "fields") {
    if (regions.workspace.firstElementChild !== views.fields.element) {
      closeMenuWithin(regions.workspace);
      regions.workspace.replaceChildren(views.fields.element);
    }
    views.fields.update(state);
    return;
  }
  patch(regions.workspace, lensView(state));
};

/** The map split with its Mermaid source: the outline and inspector make room for it. */
const showsSource = (state: AppState): boolean => state.sourceOpen && state.lens === "map" && state.graph !== null;

const renderSource = (regions: Regions, views: Views, state: AppState): void => {
  if (showsSource(state)) {
    if (!views.source) {
      views.source = views.makeSource();
      regions.source.replaceChildren(views.source.element);
    }
    views.source.update(state);
    return;
  }
  if (views.source) {
    const hadFocus = regions.source.contains(document.activeElement);
    views.source.destroy();
    views.source = null;
    regions.source.replaceChildren();
    if (hadFocus) regions.framework.querySelector<HTMLElement>('[data-action="source"]')?.focus();
  }
};

const render = (regions: Regions, views: Views, state: AppState, previous: AppState | null, options: ShellActions): void => {
  if (changed(state, previous, ["graph", "source", "compare"])) {
    const banner = readOnlyBanner(state, options.canEditFolders);
    patch(regions.banner, banner);
    regions.banner.hidden = banner === "";
    // Editing controls carry data-edit; CSS hides them while the plan is read-only, and while
    // the map shows an older version.
    regions.shell.dataset.editable = String(isEditable(state) && !(state.compare && (state.compare.viewing !== null || state.compare.importing)));
  }
  if (changed(state, previous, ["graph", "source", "lens", "sync", "review", "agentOpen", "historyOpen", "copied"])) patch(regions.topbar, topBar(state));
  regions.framework.hidden = !state.graph;
  if (changed(state, previous, ["graph", "hidden", "layout", "lens", "sourceOpen"])) {
    patch(regions.framework, frameworkBar(state));
    if (isGuideOpen()) regions.framework.querySelector(".framework-button")?.setAttribute("aria-expanded", "true");
  }
  if (!state.graph && isGuideOpen()) closeGuide(false);
  if (changed(state, previous, ["graph", "lens", "sourceOpen", "selected", "agentOpen", "historyOpen"])) {
    const onMap = state.lens === "map" && state.graph !== null;
    const split = showsSource(state);
    // The roadmap uses the whole width until a card is chosen (screen 03).
    // The spec lens has its own outline and context panel (screen 04), Progress its log (screen 11).
    // The agent panel shows on any lens once it is opened (screen 09).
    const side = state.agentOpen || state.historyOpen;
    const wide = !side && ((state.lens === "roadmap" && !state.selected) || state.lens === "spec" || state.lens === "progress");
    regions.body.dataset.lens = state.graph ? state.lens : "none";
    regions.body.dataset.split = split ? "source" : "none";
    regions.body.dataset.inspector = wide ? "none" : "shown";
    regions.inspector.hidden = !state.graph || split || wide;
    if (state.historyOpen && !views.history) views.loadHistory();
    const panel = state.agentOpen
      ? views.agent.element
      : state.historyOpen
        ? (views.history?.element ?? views.historyPlaceholder)
        : views.inspector.element;
    if (regions.inspector.firstElementChild !== panel) {
      const hadFocus = regions.inspector.contains(document.activeElement);
      const closed = previous?.historyOpen && !state.historyOpen ? "history" : "agent";
      closeMenuWithin(regions.inspector);
      regions.inspector.replaceChildren(panel);
      regions.inspector.setAttribute("aria-label", state.agentOpen ? "Your agent" : state.historyOpen ? "History" : "Inspector");
      if (hadFocus) regions.topbar.querySelector<HTMLElement>(`[data-action="${closed}"]`)?.focus();
    }
    regions.outline.hidden = !onMap || split;
    regions.source.hidden = !split;
    if (!onMap) closeMenuWithin(regions.outline);
    regions.workspace.setAttribute("aria-labelledby", `lens-tab-${state.lens}`);
  }
  if (state.graph && state.lens === "map" && changed(state, previous, ["graph", "lens", "hidden", "selected"])) {
    views.outline.update(state);
  }
  if (changed(state, previous, ["graph", "lens", "layout", "hidden", "selected", "sync", "error", "tool", "history", "lastType", "startBlank", "sourceOpen", "trace", "review", "compare", "source"])) {
    renderWorkspace(regions, views, state);
  }
  if (changed(state, previous, ["graph", "selected", "sync", "source"])) views.inspector.update(state);
  if (state.agentOpen && changed(state, previous, ["graph", "sync", "source", "review", "agentWrites", "agentOpen"])) views.agent.update(state);
  if (state.historyOpen && views.history && changed(state, previous, ["graph", "source", "versions", "compare", "historyOpen"])) views.history.update(state);
  if (changed(state, previous, ["graph", "lens", "selected", "source", "sourceOpen"])) renderSource(regions, views, state);
  if (changed(state, previous, ["notice"])) {
    patch(regions.notice, noticeHtml(state));
    regions.notice.hidden = state.notice === null;
  }
  if (state.graph && changed(state, previous, ["graph"])) document.title = `${state.graph.meta.name || "Plan"} · Syncrel`;
};

/** Updates "updated 4s ago" without re-rendering the top bar or the inspector. */
const tickSync = (regions: Regions, views: Views, state: AppState): void => {
  views.inspector.tick();
  if (state.agentOpen) views.agent.tick();
  const pill = regions.topbar.querySelector<HTMLElement>(".sync-pill");
  const time = pill?.querySelector(".sync-time");
  if (!pill || !time) return;
  const detail = syncDetail(state.sync);
  if (time.textContent !== detail) time.textContent = detail;
  pill.title = `${syncSentence(state.sync)}. Open the history.`;
};

/** Copies the page's address, which names the plan, the lens and the card, and notes a link was shared. */
const copyViewLink = async (): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(location.href);
  } catch {
    return false;
  }
  try {
    localStorage.setItem(SHARED_KEY, new Date().toISOString());
  } catch {
    // Private windows may refuse; the link was still copied.
  }
  return true;
};

let copiedTimer = 0;

/** Share menu: copies a view link or the map as Mermaid, and says so on the Share button for a moment. */
const share = async (what: "link" | "mermaid", store: Store): Promise<void> => {
  const graph = store.get().graph;
  if (!graph) return;
  let copied = false;
  if (what === "link") copied = await copyViewLink();
  else {
    try {
      const { exportMermaid } = await import("../../model/transfer");
      await navigator.clipboard.writeText(exportMermaid(graph));
      copied = true;
    } catch {
      copied = false;
    }
  }
  if (!copied) {
    store.set({ notice: { message: "The browser didn't let Syncrel copy. Try again, or use Export… in the Share menu.", retry: false } });
    return;
  }
  window.clearTimeout(copiedTimer);
  store.set({ copied: what });
  copiedTimer = window.setTimeout(() => store.set({ copied: null }), 2000);
};

const toggleType = (hidden: readonly EntityType[], type: EntityType): EntityType[] =>
  hidden.includes(type) ? hidden.filter((candidate) => candidate !== type) : [...hidden, type];

/** Runs a shortcut. Returns whether it did anything, so the key's own meaning can stand otherwise. */
const runCommand = (command: NonNullable<ReturnType<typeof commandFor>>, store: Store, views: Views, search: () => void): boolean => {
  const state = store.get();
  if (!state.graph) return false;
  const editable = isEditable(state);
  switch (command.kind) {
    case "search":
      search();
      return true;
    case "lens":
      store.set({ lens: command.lens });
      return true;
    case "new":
      if (!editable) return false;
      void views.addOfType(state.lastType);
      return true;
    case "link":
      if (!editable || state.lens !== "map") return false;
      views.setTool({ kind: "connect", from: state.selected });
      return true;
    case "spec":
      if (!state.selected) return false;
      store.set({ lens: "spec" });
      return true;
    case "trace":
      if (state.lens !== "map" || !state.selected) return false;
      views.trace(state.selected);
      return true;
    case "undo":
      if (!editable || state.history.undo === 0) return false;
      views.undo();
      return true;
    case "redo":
      if (!editable || state.history.redo === 0) return false;
      views.redo();
      return true;
    case "escape":
      if (showsFirstRun(state)) views.startBlank();
      else if (state.tool.kind !== "select") views.setTool(SELECT_TOOL);
      else if (activeTrace(state)) views.traceControl("exit");
      else if (state.selected) store.set({ selected: null });
      else if (state.agentOpen || state.historyOpen) store.set({ agentOpen: false, historyOpen: false });
      else if (state.compare) store.set({ compare: null });
      else return false;
      return true;
  }
};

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
    // Focus goes back to the menu's button first, so the dialog returns it there when it closes.
    else if (action === "open-plan") {
      closeMenu();
      actions.openPlan();
    } else if (action === "transfer") {
      closeMenu();
      actions.openTransfer?.();
    } else if (action === "copy-view-link" || action === "copy-mermaid") {
      closeMenu();
      void share(action === "copy-view-link" ? "link" : "mermaid", store);
    } else if (action === "search") actions.search?.();
    else if (action === "framework") actions.guide?.({ toggle: true });
    else if (action === "how-it-works") actions.guide?.({});
    else if (action === "browse-frameworks") actions.guide?.({ all: true });
    else if (action === "source") store.set({ sourceOpen: !store.get().sourceOpen });
    else if (action === "agent") store.set({ agentOpen: !store.get().agentOpen, historyOpen: false, ...(store.get().sourceOpen ? { sourceOpen: false } : {}) });
    else if (action === "history") store.set({ historyOpen: !store.get().historyOpen, agentOpen: false, ...(store.get().sourceOpen ? { sourceOpen: false } : {}) });
    else if (action === "retry-edit") actions.retryEdit?.();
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
  /** Writes an edit to another plan file, such as a spec. Not part of Undo, which follows plan.md. */
  editFile?(path: string, edit: PlanEdit, options?: { create?: boolean }): Promise<boolean>;
  /** Tries the edit that did not save again. */
  retryEdit?(): void;
  undo?(): void;
  redo?(): void;
  /** Looks good: these changes since the person last looked (or all of them) count as seen. */
  approve?(keys: ReadonlySet<string> | "all"): void;
  /** Send back: appends the note to review.md, then counts the changes as seen. */
  sendBack?(keys: ReadonlySet<string> | "all", note: string): Promise<boolean>;
  /** History: compares the version on the map with another, or shows another on the map. */
  compareWith?(id: number): void;
  viewVersion?(id: number): void;
  /** Back to now: ends the comparison. */
  exitCompare?(): void;
  /** Writes a version back as a new change; resolves whether it was saved. */
  restoreVersion?(id: number): Promise<boolean>;
  /** Opens Import and export, from the plan menu. */
  openTransfer?(): void;
  /** Saves what was brought in, shown on the map. */
  saveImport?(): void;
  /** Opens search; the shell fills this in itself. */
  search?(): void;
  /** Opens the framework guide (or closes it, with toggle); the shell fills this in itself. */
  guide?(options: { all?: boolean; toggle?: boolean }): void;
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
    source: region("source"),
    workspace: region("workspace"),
    inspector: region("inspector"),
    notice: region("notice"),
  };
  installMenus();
  // The skip link moves focus past the bars without putting #workspace in the address.
  root.querySelector(".skip-link")?.addEventListener("click", (event) => {
    event.preventDefault();
    regions.workspace.focus();
  });
  const openSearchDialog = () => {
    const graph = store.get().graph;
    if (!graph) return;
    openSearch({
      graph,
      editable: isEditable(store.get()),
      pick: (result) => {
        if (result.kind === "card") store.set({ selected: result.card.id });
        else if (result.kind === "lens") store.set({ lens: result.lens });
        else void views.addOfType(result.type);
      },
    });
  };
  const guide = ({ all = false, toggle = false }: { all?: boolean; toggle?: boolean }) => {
    const state = store.get();
    if (!state.graph) return;
    if (toggle && isGuideOpen()) {
      closeGuide();
      return;
    }
    const framework = state.graph.meta.framework;
    void loadGuide().then((module) =>
      module.openGuide({
        current: framework && framework !== "none" ? framework : null,
        editable: isEditable(state),
        all,
        anchor: () => regions.framework.querySelector<HTMLElement>(".framework-button"),
        use: (id) => edit(setFramework(id)),
      }),
    );
  };
  bindEvents(root, regions, store, { ...actions, search: openSearchDialog, guide });
  /** Choosing a card shows it in the inspector, in place of the agent or history panel. */
  const select = (id: string | null) =>
    store.set({ selected: id, ...(id !== null && (store.get().agentOpen || store.get().historyOpen) ? { agentOpen: false, historyOpen: false } : {}) });
  const outline = createOutlineView({ select, setHidden: (hidden) => store.set({ hidden }) });
  regions.outline.replaceChildren(outline.element);
  const edit = actions.edit ?? NO_EDITS;
  /** Adds a card, then selects it ready to be named, even if its type was switched off. */
  const add = async (type: EntityType, link: NewLink | undefined): Promise<void> => {
    store.set({ lastType: type });
    const added = addCard(type, newCardLabel(type), link);
    if (!(await edit(added.edit))) return;
    inspector.beginRename(added.id());
    store.set({ selected: added.id(), hidden: store.get().hidden.filter((entry) => entry !== type), tool: SELECT_TOOL });
  };
  const optionFrom = (from: string | null, type: EntityType) => {
    const card = from ? store.get().graph?.cards.find((entry) => entry.id === from) : undefined;
    return card ? quickAddOptions(card).find((entry) => entry.type === type) : undefined;
  };
  const addLinked = async (from: string, type: EntityType): Promise<void> => {
    const choice = optionFrom(from, type);
    if (choice) await add(type, choice.link ?? undefined);
  };
  const addOfType = (type: EntityType): Promise<void> => add(type, optionFrom(store.get().selected, type)?.link ?? undefined);
  const connect = async (from: string, to: string): Promise<void> => {
    const cards = store.get().graph?.cards ?? [];
    const source = cards.find((entry) => entry.id === from);
    const target = cards.find((entry) => entry.id === to);
    if (!source || !target) return;
    store.set({ tool: SELECT_TOOL });
    if (await edit(linkCards(from, to, relationBetween(source, target)))) store.set({ selected: from });
  };
  const setTool = (tool: MapTool) => store.set({ tool });
  /** First run: the start's framework and ghost cards, then the chosen card ready to be named. */
  const start = async (chosen: Start, fill: number): Promise<void> => {
    const started = startPlan(chosen);
    if (!(await edit(started.edit))) return;
    const id = started.ids()[fill] ?? started.ids()[0];
    if (!id) return;
    inspector.beginRename(id);
    store.set({ selected: id, tool: SELECT_TOOL });
  };
  /** T on a card: its path from the goal down, played step by step from the first. */
  const trace = (id: string): void => {
    const graph = store.get().graph;
    if (!graph?.cards.some((card) => card.id === id)) return;
    const { first, playing } = traceStart(graph, id);
    store.set({ lens: "map", layout: "free", tool: SELECT_TOOL, trace: { cardId: id, playing }, selected: first });
  };
  const traceControl = (command: TraceCommand): void => {
    const state = store.get();
    const active = activeTrace(state);
    if (!active || !state.trace) return;
    const path = active.trace.path;
    const last = path.length - 1;
    if (command === "exit") store.set({ trace: null });
    else if (command === "pause") store.set({ trace: { ...state.trace, playing: false } });
    else if (command === "play") store.set({ trace: { ...state.trace, playing: true }, ...(active.step === last ? { selected: path[0] } : {}) });
    else store.set({ trace: { ...state.trace, playing: false }, selected: path[command === "back" ? Math.max(0, active.step - 1) : Math.min(last, active.step + 1)] });
  };
  let historyLoading = false;
  const inspector = createInspectorView({ select, openLens: (lens) => store.set({ lens }), edit, addLinked, trace });
  regions.inspector.replaceChildren(inspector.element);
  const views: Views = {
    map: null,
    mapMemory: null,
    outline,
    inspector,
    fields: createFieldsView({
      select,
      edit,
      addFeature: () => add("feature", undefined),
      scoreIt: (id) => {
        inspector.beginScoring(id);
        store.set({ selected: id });
      },
    }),
    roadmap: createRoadmapView({
      select,
      edit,
      copyViewLink,
    }),
    spec: createSpecView({
      select,
      draw: drawDiagram,
      addDiagram: (path, kind) => (actions.editFile ? actions.editFile(path, (text: string) => appendSpecDiagram(text, kind)) : Promise.resolve(false)),
      copyText: async (text) => {
        try {
          await navigator.clipboard.writeText(text);
          return true;
        } catch {
          return false;
        }
      },
      download: (name, text) => {
        const url = URL.createObjectURL(new Blob([text], { type: "text/markdown;charset=utf-8" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = name;
        document.body.append(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
    }),
    progress: createProgressView({
      openSpec: (cardId) => store.set({ lens: "spec", selected: cardId }),
      // The answer goes to review.md, which the agent reads before its next step.
      answer: (question, text) =>
        actions.editFile
          ? actions.editFile(
              "review.md",
              (review: string) =>
                appendReviewNote(review, { date: noteDate(), subject: questionSubject(question.taskId, question.text), text: `Answer: ${noteSentence(text)}` }),
              { create: true },
            )
          : Promise.resolve(false),
      openCard: (cardId) => store.set({ lens: "map", selected: cardId }),
      // A check the person asks about becomes a note the agent reads before its next step.
      ask: (subject, text) =>
        actions.editFile ? actions.editFile("review.md", (review: string) => appendReviewNote(review, { date: noteDate(), subject, text }), { create: true }) : Promise.resolve(false),
    }),
    agent: createAgentPanel({
      approve: (keys) => actions.approve?.(keys),
      sendBack: (keys, note) => (actions.sendBack ? actions.sendBack(keys, note) : Promise.resolve(false)),
      show: (id) => store.set({ selected: id }),
      changeFolder: () => actions.openPlan(),
    }),
    history: null,
    historyPlaceholder: Object.assign(document.createElement("div"), { className: "history-loading", textContent: "Loading history…" }),
    loadHistory: () => {
      if (historyLoading) return;
      historyLoading = true;
      void import("../history/history-panel").then(({ createHistoryPanel }) => {
        views.history = createHistoryPanel({
          compareWith: (id) => actions.compareWith?.(id),
          view: (id) => actions.viewVersion?.(id),
          restore: (id) => (actions.restoreVersion ? actions.restoreVersion(id) : Promise.resolve(false)),
          close: () => store.set({ historyOpen: false }),
        });
        // Show it now: the next render puts it in place.
        const state = store.get();
        if (state.historyOpen) render(regions, views, { ...state }, { ...state, historyOpen: false }, actions);
      });
    },
    source: null,
    makeSource: () => createSourcePanel({ edit }),
    select,
    addLinked,
    addOfType,
    connect,
    setTool,
    undo: () => actions.undo?.(),
    redo: () => actions.redo?.(),
    start,
    startBlank: () => store.set({ startBlank: true }),
    trace,
    traceControl,
    compareControl: (command) => {
      const compare = store.get().compare;
      if (!compare) return;
      if (command === "exit") actions.exitCompare?.();
      else if (command === "save") actions.saveImport?.();
      else void actions.restoreVersion?.(compare.base);
    },
  };
  // Shortcuts (DESIGN.md §7). Keys typed into a field stay there, except Ctrl+K.
  const onShortcut = (event: KeyboardEvent) => {
    if (event.defaultPrevented || isMenuOpen() || isSearchOpen() || isGuideOpen() || event.repeat) return;
    const command = commandFor(event);
    if (!command || (command.kind !== "search" && isTypingTarget(event.target))) return;
    if (command.kind === "search" && (event.target as HTMLElement | null)?.closest?.("dialog")) return;
    if (runCommand(command, store, views, openSearchDialog)) event.preventDefault();
  };
  document.addEventListener("keydown", onShortcut);
  render(regions, views, store.get(), null, actions);
  const unsubscribe = store.subscribe((state, previous) => render(regions, views, state, previous, actions));
  // Trace playback: the next step after a pause; the trace ends when its selection leaves the path.
  let traceTimer = 0;
  const followTrace = (state: AppState, previous: AppState): void => {
    if (state.trace === previous.trace && state.selected === previous.selected && state.graph === previous.graph && state.lens === previous.lens && state.layout === previous.layout) return;
    window.clearTimeout(traceTimer);
    if (!state.trace) return;
    const active = activeTrace(state);
    if (!active) {
      store.set({ trace: null });
      return;
    }
    if (!active.playing) return;
    traceTimer = window.setTimeout(() => {
      const now = store.get();
      const live = activeTrace(now);
      if (!live || !now.trace?.playing) return;
      if (live.step < live.trace.path.length - 1) store.set({ selected: live.trace.path[live.step + 1] });
      else store.set({ trace: { ...now.trace, playing: false } });
    }, TRACE_STEP_MS);
  };
  const stopFollowing = store.subscribe(followTrace);
  const timer = window.setInterval(() => tickSync(regions, views, store.get()), 1000);
  return () => {
    document.removeEventListener("keydown", onShortcut);
    unsubscribe();
    stopFollowing();
    window.clearTimeout(traceTimer);
    window.clearInterval(timer);
    views.map?.destroy();
    views.source?.destroy();
  };
};
