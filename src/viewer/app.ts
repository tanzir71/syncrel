// The viewer's controller: picks the source from the URL or the Open a plan dialog, reads the
// plan, and puts it in the store.

import { type PlanFiles as ParsedFolder, buildGraph, parsePlanFolder, reparsePlanFolder } from "../model/graph";
import { captureDrop, dropSource, fileListSource, pickFolderAsFiles } from "../sources/drop";
import { exampleName, exampleSource } from "../sources/example";
import { canPickFolders, ensurePermission, folderSource, pickFolder } from "../sources/folder";
import { formatSrc, githubSource, parseSrc } from "../sources/github";
import { type PlanSource, describeSourceError } from "../sources/types";
import { createActivity } from "../store/activity";
import { type Store, type SyncStatus, createStore, initialState } from "../store/app-state";
import { installDropZone } from "./open/drop-zone";
import { closeOpenDialog, showOpenDialog } from "./open/open-dialog";
import { mountShell } from "./shell/shell";

export interface Viewer {
  store: Store;
  /** The source the open plan came from. */
  source(): PlanSource | null;
}

/** The recent-folders store loads only when needed: it brings IndexedDB (Dexie) with it. */
const recentStore = () => import("../store/recent");

/** Drops the source parameters once a plan opened from a folder or a drop, which a link can't carry. */
const clearSourceFromUrl = (): void => {
  const url = new URL(location.href);
  url.searchParams.delete("src");
  url.searchParams.delete("example");
  history.replaceState(history.state, "", `${url.pathname}${url.search}${url.hash}`);
};

export const startViewer = (element: HTMLElement): Viewer => {
  const store = createStore(initialState({ sync: { status: "idle", updatedAt: null } }));
  let current: PlanSource | null = null;
  let parsed: ParsedFolder | null = null;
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
      parsed = parsePlanFolder(files);
      const live = source.info.kind === "folder" || source.info.kind === "github";
      store.set({
        graph: buildGraph(parsed),
        source: source.info,
        selected: null,
        sync: {
          status: source.info.readOnly ? "read-only" : source.info.kind === "example" ? "example" : "watching",
          updatedAt: live ? Date.now() : null,
        },
        error: null,
      });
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

  mountShell(element, store, { openPlan: () => void openPlan(), canEditFolders: canPickFolders() });
  installDropZone((data) => {
    const items = captureDrop(data);
    closeOpenDialog();
    void load(() => dropSource(items)).then((opened) => opened && clearSourceFromUrl());
  });

  const params = new URLSearchParams(location.search);
  const src = params.get("src");
  const example = params.get("example");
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

  return { store, source: () => current };
};
