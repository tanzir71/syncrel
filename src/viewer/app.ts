// The viewer's controller: picks the source from the URL or the Open a plan dialog, reads the
// plan, and puts it in the store.

import type { PlanEdit } from "../model/edits";
import { type PlanFiles as ParsedFolder, buildGraph, parsePlanFolder, reparsePlanFolder } from "../model/graph";
import { captureDrop, dropSource, fileListSource, pickFolderAsFiles } from "../sources/drop";
import { exampleName, exampleSource } from "../sources/example";
import { canPickFolders, ensurePermission, folderSource, pickFolder } from "../sources/folder";
import { formatSrc, githubSource, parseSrc } from "../sources/github";
import { type PlanSource, describeSourceError } from "../sources/types";
import { createActivity } from "../store/activity";
import { type Store, type SyncStatus, createStore, initialState } from "../store/app-state";
import { createEditHistory } from "./edit/history";
import { PLAN_PATH, applyEdit, createWriteQueue } from "./edit/writer";
import { installDropZone } from "./open/drop-zone";
import { closeOpenDialog, showOpenDialog } from "./open/open-dialog";
import { mountShell } from "./shell/shell";
import { DEFAULT_LENS, readViewState, sourceKey, viewSearch } from "./url-state";

export interface Viewer {
  store: Store;
  /** The source the open plan came from. */
  source(): PlanSource | null;
}

/** The recent-folders store loads only when needed: it brings IndexedDB (Dexie) with it. */
const recentStore = () => import("../store/recent");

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
          texts = files;
          parsed = reparsePlanFolder(parsed, files, paths);
          activity.record(now);
          const status: SyncStatus = !editable ? "read-only" : activity.writing(now) ? "writing" : "watching";
          store.set({ graph: buildGraph(parsed), sync: { status, updatedAt: now } });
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
      });
      // A card the plan doesn't have, or a lens that doesn't exist, drops out of the link.
      writeView("replace");
      watch(source);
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
        store.set({ graph: buildGraph(parsed), sync: { ...store.get().sync, updatedAt: Date.now(), author: "You" }, notice: null });
      }
      return true;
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
  });
  installDropZone((data) => {
    const items = captureDrop(data);
    closeOpenDialog();
    void load(() => dropSource(items)).then((opened) => opened && clearSourceFromUrl());
  });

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
