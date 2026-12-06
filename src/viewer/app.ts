// The viewer's controller: picks the source from the URL or the Open a plan dialog, reads the
// plan, and puts it in the store.

import type { PlanEdit } from "../model/edits";
import { type PlanFiles as ParsedFolder, buildGraph, parsePlanFolder, reparsePlanFolder } from "../model/graph";
import { type SeenPlan, absorb, acknowledge, describeFileChange, noteSubject, reviewItems, snapshotOf } from "../model/review";
import type { PlanGraph } from "../model/types";
import { appendReviewNote, noteDate, noteSentence } from "../format/review";
import { captureDrop, dropSource, fileListSource, pickFolderAsFiles } from "../sources/drop";
import { exampleName, exampleSource } from "../sources/example";
import { canPickFolders, ensurePermission, folderSource, pickFolder } from "../sources/folder";
import { formatSrc, githubSource, parseSrc } from "../sources/github";
import { type PlanSource, describeSourceError } from "../sources/types";
import { createActivity } from "../store/activity";
import { type AgentWrite, type SourceInfo, type Store, type SyncStatus, createStore, initialState } from "../store/app-state";
import { createEditHistory } from "./edit/history";
import { PLAN_PATH, applyEdit, createWriteQueue } from "./edit/writer";
import { installDropZone } from "./open/drop-zone";
import { closeOpenDialog, showOpenDialog } from "./open/open-dialog";
import { createVersions, outsideAuthor } from "./history/controller";
import { isEditable } from "./shell/banner";
import type { PendingImport } from "./transfer/transfer-dialog";
import type { ModelContext } from "./webmcp";
import { mountShell } from "./shell/shell";
import { DEFAULT_LENS, readViewState, sourceKey, viewSearch } from "./url-state";

/** Files Import and export can bring in. */
const IMPORTABLE = /\.(mmd|mermaid|md|markdown|csv|json)$/i;

export interface Viewer {
  store: Store;
  /** The source the open plan came from. */
  source(): PlanSource | null;
}

/** The recent-folders store loads only when needed: it brings IndexedDB (Dexie) with it. */
const recentStore = () => import("../store/recent");
/** The last-seen snapshots, kept in the same database. */
const seenStore = () => import("../store/seen");

/** How many of the agent's file writes the agent panel lists. */
const WRITES_KEPT = 6;

/**
 * Where a plan's last-seen snapshot is kept: by source and repository or plan name. An example
 * has none: its changes are the person's own and stay in the tab, so it starts fresh each time.
 */
const seenKeyOf = (info: SourceInfo, graph: PlanGraph): string | null =>
  info.kind === "example" ? null : `${info.kind}:${info.repo ?? graph.meta.repo ?? (graph.meta.name || "plan")}`;

export const startViewer = (element: HTMLElement): Viewer => {
  const startView = readViewState(location.search);
  const store = createStore(initialState({ lens: startView.lens ?? DEFAULT_LENS, sync: { status: "idle", updatedAt: null } }));
  /** The card the link asked for, selected once a plan opens that has it. */
  let wantedCard = startView.card;
  /** The `src` or `example` the open plan came from; null for a folder or a drop. */
  let openedFrom: string | null = null;
  /** Whether a change to the lens or the selection adds a history entry. Off while loading or going back. */
  let recordHistory = true;

  const writeView = (mode: "push" | "replace"): void => {
    const { lens, selected } = store.get();
    const search = viewSearch(location.search, { lens, card: selected });
    if (search === location.search) return;
    const url = `${location.pathname}${search}${location.hash}`;
    if (mode === "push") history.pushState(null, "", url);
    else history.replaceState(history.state, "", url);
  };

  store.subscribe((state, previous) => {
    // Trace playback moves the selection step by step: one history entry for the whole trace.
    if (recordHistory && (state.lens !== previous.lens || state.selected !== previous.selected)) writeView(state.trace && previous.trace ? "replace" : "push");
  });

  /** Sets state without adding a history entry. */
  const setQuietly = (patch: Parameters<Store["set"]>[0]): void => {
    recordHistory = false;
    try {
      store.set(patch);
    } finally {
      recordHistory = true;
    }
  };

  /** Drops the source parameters once a plan opened from a folder or a drop, which a link can't carry. */
  const clearSourceFromUrl = (): void => {
    const url = new URL(location.href);
    url.searchParams.delete("src");
    url.searchParams.delete("example");
    history.replaceState(history.state, "", `${url.pathname}${url.search}${url.hash}`);
    openedFrom = null;
  };

  let current: PlanSource | null = null;
  let parsed: ParsedFolder | null = null;
  /** The plan files as last read or written, so a write can re-parse just plan.md. */
  let texts: Record<string, string> = {};
  /** The edit the notice offers to try again. */
  let failedEdit: PlanEdit | null = null;
  const queue = createWriteQueue();
  /** The person's own edits, for Undo and Redo. */
  const steps = createEditHistory();
  let stopWatching: (() => void) | null = null;
  let settleTimer: number | undefined;
  const activity = createActivity();
  /** The plan as the person last acknowledged it, and where it is kept (null: only in this tab). */
  let seen: SeenPlan | null = null;
  let seenKey: string | null = null;

  /** Lists what differs from the snapshot; opening the agent panel when the first change arrives. */
  const showReview = (graph: PlanGraph, { open = false }: { open?: boolean } = {}): void => {
    if (!seen) return;
    const items = reviewItems(seen, graph);
    const state = store.get();
    const before = state.review?.items.length ?? 0;
    const opens = open && items.length > 0 && before === 0 && !state.selected && (state.lens === "map" || state.lens === "fields");
    store.set({ review: { seen, items }, ...(opens ? { agentOpen: true } : {}) });
  };

  const keepSeen = (next: SeenPlan): void => {
    seen = next;
    const key = seenKey;
    if (key) void seenStore().then((store) => store.saveSeen(key, next), () => undefined);
  };

  /** The person's own write is acknowledged as it is made, so only what someone else wrote is listed. */
  const absorbOwn = (before: PlanGraph | null, after: PlanGraph): void => {
    if (!seen || !before) return;
    keepSeen(absorb(seen, before, after));
    showReview(after);
  };

  /** Follows the source's changes: re-parse what changed, and keep the sync pill honest. */
  const watch = (source: PlanSource): void => {
    stopWatching?.();
    window.clearTimeout(settleTimer);
    const editable = !source.info.readOnly;
    const isCurrent = () => current === source;
    const setStatus = (status: SyncStatus) => store.set({ sync: { ...store.get().sync, status } });
    stopWatching =
      source.watch?.({
        changed: (files, paths) => {
          if (!isCurrent() || !parsed) return;
          const now = Date.now();
          const before = store.get().graph;
          texts = files;
          parsed = reparsePlanFolder(parsed, files, paths);
          activity.record(now);
          const status: SyncStatus = !editable ? "read-only" : activity.writing(now) ? "writing" : "watching";
          const graph = buildGraph(parsed);
          const writes: AgentWrite[] = before ? paths.map((path) => ({ at: now, path, words: describeFileChange(path, before, graph) })) : [];
          store.set({ graph, sync: { status, updatedAt: now }, agentWrites: [...store.get().agentWrites, ...writes].slice(-WRITES_KEPT) });
          showReview(graph, { open: true });
          versions.changed(files, graph, outsideAuthor(graph));
          window.clearTimeout(settleTimer);
          const settles = activity.settlesAt();
          if (editable && settles !== null) {
            settleTimer = window.setTimeout(() => {
              if (isCurrent() && store.get().sync.status === "writing") setStatus("watching");
            }, settles - now + 50);
          }
        },
        failed: () => {
          if (isCurrent() && editable) setStatus("offline");
        },
        ok: () => {
          if (isCurrent() && store.get().sync.status === "offline") setStatus("watching");
        },
      }) ?? null;
  };

  /** Reads a source into the store. On failure, keeps any open plan and says what went wrong. */
  const load = async (make: () => Promise<PlanSource> | PlanSource): Promise<boolean> => {
    const before = store.get();
    store.set({ sync: { status: "loading", updatedAt: null }, error: null });
    try {
      const source = await make();
      const files = await source.read();
      current = source;
      texts = files;
      failedEdit = null;
      steps.clear();
      parsed = parsePlanFolder(files);
      const graph = buildGraph(parsed);
      const live = source.info.kind === "folder" || source.info.kind === "github";
      const card = wantedCard !== null && graph.cards.some((candidate) => candidate.id === wantedCard) ? wantedCard : null;
      wantedCard = null;
      setQuietly({
        graph,
        source: source.info,
        selected: card,
        sync: {
          status: source.info.readOnly ? "read-only" : source.info.kind === "example" ? "example" : "watching",
          updatedAt: live ? Date.now() : null,
        },
        error: null,
        notice: null,
        history: steps.counts(),
        startBlank: false,
        trace: null,
        review: null,
        agentOpen: false,
        agentWrites: [],
        versions: null,
        compare: null,
      });
      // A card the plan doesn't have, or a lens that doesn't exist, drops out of the link.
      writeView("replace");
      watch(source);
      void loadSeen(source, graph);
      versions.opened(source, graph, files, seenKeyOf(source.info, graph));
      return true;
    } catch (error) {
      const message = describeSourceError(error);
      if (before.graph) {
        store.set({ sync: before.sync });
        void openPlan(message);
      } else {
        store.set({ error: message, sync: { status: "idle", updatedAt: null } });
      }
      return false;
    }
  };

  /** Reads the plan's last-seen snapshot, or takes one now: a plan seen for the first time has no changes. */
  const loadSeen = async (source: PlanSource, graph: PlanGraph): Promise<void> => {
    seen = null;
    seenKey = seenKeyOf(source.info, graph);
    const key = seenKey;
    const stored = key ? await seenStore().then((store) => store.loadSeen(key), () => null) : null;
    if (current !== source) return;
    const now = store.get().graph ?? graph;
    if (stored) seen = stored;
    else keepSeen(snapshotOf(graph));
    showReview(now, { open: true });
  };

  /** Looks good: the snapshot takes these changes (or all of them), so their marks go. */
  const approve = (keys: ReadonlySet<string> | "all"): void => {
    const graph = store.get().graph;
    if (!seen || !graph) return;
    keepSeen(acknowledge(seen, graph, keys));
    showReview(graph);
  };

  /** Send back: the note goes to review.md for the agent, then the changes count as seen. */
  const sendBack = async (keys: ReadonlySet<string> | "all", note: string): Promise<boolean> => {
    const graph = store.get().graph;
    const items = store.get().review?.items ?? [];
    if (!graph || !note.trim()) return false;
    const chosen = keys === "all" ? items : items.filter((item) => keys.has(item.key));
    const subject = noteSubject(chosen, graph);
    const saved = await editFile("review.md", (text: string) => appendReviewNote(text, { date: noteDate(), subject, text: `Send back: ${noteSentence(note)}` }), {
      create: true,
    });
    if (saved) approve(keys === "all" ? "all" : new Set(chosen.map((item) => item.key)));
    return saved;
  };

  const openFolder = async (handle: FileSystemDirectoryHandle): Promise<void> => {
    closeOpenDialog();
    if (await load(() => folderSource(handle))) {
      clearSourceFromUrl();
      const name = store.get().source?.repo ?? handle.name;
      void recentStore().then((recent) => recent.rememberFolder(handle, name));
    }
  };

  const openPlan = async (error?: string): Promise<void> => {
    const canEdit = canPickFolders();
    showOpenDialog(
      { recent: canEdit ? await recentStore().then((recent) => recent.listRecentFolders(), () => []) : [], canEdit, ...(error ? { error } : {}) },
      {
        chooseFolder: async () => {
          if (canPickFolders()) {
            const handle = await pickFolder().catch(() => null);
            if (handle) await openFolder(handle);
            return;
          }
          const files = await pickFolderAsFiles();
          if (!files) return;
          closeOpenDialog();
          if (await load(() => fileListSource(files))) clearSourceFromUrl();
        },
        openRecent: async (id) => {
          const handle = await recentStore().then((recent) => recent.recentFolderHandle(id), () => null);
          if (!handle || !(await ensurePermission(handle).catch(() => false))) {
            closeOpenDialog();
            void openPlan(handle ? "Syncrel needs your permission to read this folder." : "That folder is no longer in the recent list.");
            return;
          }
          await openFolder(handle);
        },
        loadGitHub: (ref) => location.assign(`?src=${formatSrc(ref)}`),
        openExample: (name) => location.assign(`?example=${name}`),
      },
    );
  };

  /**
   * Writes one edit to plan.md through the writer, then shows the plan as written. Resolves true
   * when the plan has the change (or already had it); false when it was not saved, which the
   * notice explains (with a Retry for an edit; Undo and Redo can only be tried again by hand).
   */
  const write = (next: () => PlanEdit | null, kind: "edit" | "undo" | "redo"): Promise<boolean> => {
    const source = current;
    return queue(async () => {
      // Undo and Redo pick their step once the writes before them are done.
      const planEdit = next();
      if (!planEdit || !source || current !== source || !parsed || source.info.readOnly) return false;
      const outcome = await applyEdit(source, planEdit);
      if (current !== source || !parsed) return false;
      if (outcome.status === "conflict" || outcome.status === "failed") {
        failedEdit = kind === "edit" ? planEdit : null;
        const message =
          kind !== "edit" && outcome.status === "conflict"
            ? `plan.md changed since your last edit, so ${kind === "undo" ? "Undo" : "Redo"} would overwrite those changes. Nothing was changed.`
            : outcome.message;
        store.set({ notice: { message, retry: kind === "edit" } });
        return false;
      }
      failedEdit = null;
      if (outcome.status === "saved") {
        if (kind === "edit") steps.record({ before: outcome.before, after: outcome.after });
        else if (kind === "undo") steps.undone();
        else steps.redone();
        texts = { ...texts, [PLAN_PATH]: outcome.after };
        parsed = reparsePlanFolder(parsed, texts, [PLAN_PATH]);
        const before = store.get().graph;
        const graph = buildGraph(parsed);
        const selected = store.get().selected;
        store.set({
          graph,
          // Undoing an added card takes its selection with it.
          selected: selected !== null && graph.cards.some((card) => card.id === selected) ? selected : null,
          sync: { ...store.get().sync, updatedAt: Date.now(), author: "You" },
          notice: null,
          history: steps.counts(),
        });
        absorbOwn(before, graph);
        versions.changed(texts, graph, "You");
      } else if (store.get().notice) {
        store.set({ notice: null });
      }
      return true;
    });
  };

  const edit = (planEdit: PlanEdit): Promise<boolean> => write(() => planEdit, "edit");

  /** Writes an edit to another file of the plan, such as a spec, then shows the plan as written. */
  const editFile = (path: string, fileEdit: PlanEdit, options: { create?: boolean } = {}): Promise<boolean> => {
    const source = current;
    return queue(async () => {
      if (!source || current !== source || !parsed || source.info.readOnly) return false;
      const outcome = await applyEdit(source, fileEdit, path, options);
      if (current !== source || !parsed) return false;
      if (outcome.status === "conflict" || outcome.status === "failed") {
        store.set({ notice: { message: outcome.message, retry: false } });
        return false;
      }
      if (outcome.status === "saved") {
        texts = { ...texts, [path]: outcome.after };
        parsed = reparsePlanFolder(parsed, texts, [path]);
        const before = store.get().graph;
        const graph = buildGraph(parsed);
        store.set({ graph, sync: { ...store.get().sync, updatedAt: Date.now(), author: "You" }, notice: null });
        absorbOwn(before, graph);
        versions.changed(texts, graph, "You");
      }
      return true;
    });
  };
  const versions = createVersions({ store, source: () => current, files: () => texts, editFile: (path, fileEdit, options) => editFile(path, fileEdit, options) });
  /** Something brought in from Import and export, on the map until it is saved or cancelled. */
  let pendingImport: PendingImport | null = null;

  /** Opens Import and export (a lazy chunk); with a dropped file, brings it in. */
  const openTransfer = (file?: File): void => {
    void import("./transfer/transfer-dialog").then(({ showTransferDialog }) =>
      showTransferDialog(
        {
          state: () => store.get(),
          files: () => texts,
          review: (pending) => {
            pendingImport = pending;
            const importing = { name: pending.name, mode: pending.mode, phases: pending.phases };
            store.set({ compare: { viewing: null, base: -1, diff: pending.diff, viewingLabel: "", baseLabel: "", importing }, lens: "map", selected: null, trace: null, agentOpen: false, historyOpen: false });
          },
        },
        file ? { file } : {},
      ),
    );
  };

  /** Writes what was brought in as one change: one version, and one step for Undo. */
  const saveImport = (): void => {
    const pending = pendingImport;
    if (!pending || !store.get().compare?.importing) return;
    pendingImport = null;
    void versions
      .record(`Imported ${pending.name}`, async () => {
        let saved = await write(() => pending.edit, "edit");
        for (const [path, text] of Object.entries(pending.files)) saved = (await editFile(path, () => text, { create: true })) && saved;
        return saved;
      })
      .then(() => {
        if (store.get().compare?.importing) store.set({ compare: null });
      });
  };

  const undo = (): void => void write(() => steps.undo(), "undo");
  const redo = (): void => void write(() => steps.redo(), "redo");

  mountShell(element, store, {
    openPlan: () => void openPlan(),
    canEditFolders: canPickFolders(),
    edit,
    editFile,
    undo,
    redo,
    retryEdit: () => {
      if (failedEdit) void edit(failedEdit);
    },
    approve,
    sendBack,
    compareWith: (id) => void versions.compareWith(id),
    viewVersion: (id) => void versions.view(id),
    exitCompare: () => versions.exit(),
    restoreVersion: (id) => versions.restore(id),
    openTransfer: () => openTransfer(),
    saveImport,
  });
  // WebMCP: a browser that offers navigator.modelContext gets the plan's tools, loaded as their own chunk.
  const modelContext = (navigator as Navigator & { modelContext?: ModelContext }).modelContext;
  if (modelContext) {
    void import("./webmcp").then(
      (module) => module.registerWebMcp(modelContext, { store, files: () => texts, approve, sendBack }),
      () => undefined,
    );
  }
  // One file dropped on a plan that can be edited is brought into it; anything else opens on its own.
  const importsDrop = (): boolean => isEditable(store.get()) && !store.get().compare;
  installDropZone(
    (data) => {
      const items = captureDrop(data);
      const single = items.files.length === 1 && !items.entries.some((entry) => entry.isDirectory) ? items.files[0] : null;
      if (single && importsDrop() && IMPORTABLE.test(single.name)) {
        openTransfer(single);
        return;
      }
      closeOpenDialog();
      void load(() => dropSource(items)).then((opened) => opened && clearSourceFromUrl());
    },
    () =>
      importsDrop()
        ? { title: "Drop to bring it into this plan", text: "A Mermaid, markdown, CSV or JSON file. You review its cards before they are saved. A folder opens as its own plan." }
        : null,
  );

  /** Opens the plan the URL names, or the Open a plan dialog when it names none. */
  const openFromUrl = (): void => {
    const params = new URLSearchParams(location.search);
    const src = params.get("src");
    const example = params.get("example");
    openedFrom = sourceKey(location.search);
    if (src !== null) {
      const ref = parseSrc(src);
      if (ref) void load(() => githubSource(ref));
      else store.set({ error: "That GitHub address isn't valid. Use gh:owner/repo." });
    } else if (example !== null) {
      const name = exampleName(example);
      if (name) void load(() => exampleSource(name));
      else store.set({ error: "That example name isn't valid." });
    } else {
      void openPlan();
    }
  };

  // Back and forward: show the lens and card the entry holds, or open its plan if it names another.
  window.addEventListener("popstate", () => {
    const view = readViewState(location.search);
    const from = sourceKey(location.search);
    if (from !== null && from !== openedFrom) {
      wantedCard = view.card;
      setQuietly({ lens: view.lens ?? DEFAULT_LENS });
      openFromUrl();
      return;
    }
    const graph = store.get().graph;
    const card = view.card !== null && graph?.cards.some((candidate) => candidate.id === view.card) ? view.card : null;
    setQuietly({ lens: view.lens ?? DEFAULT_LENS, selected: card });
  });

  openFromUrl();

  return { store, source: () => current };
};
