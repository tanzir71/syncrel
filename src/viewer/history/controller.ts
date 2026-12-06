// Keeps the plan's versions (ARCHITECTURE.md §7): saves one whenever the files change, lists
// them with the repo's commits for the history panel, compares two of them on the map, and
// restores one through the writer as a new change. The history model and its storage load
// only when a plan opens, outside the viewer's main chunk.

import type { PlanEdit } from "../../model/edits";
import { graphFromFolder } from "../../model/graph";
import type { PlanGraph } from "../../model/types";
import type { PlanSource } from "../../sources/types";
import type { Store } from "../../store/app-state";
import type { VersionStore } from "../../store/history";

type Helpers = typeof import("../../model/history");

const helpers = (): Promise<Helpers> => import("../../model/history");
const stores = () => import("../../store/history");

export interface VersionsDeps {
  store: Store;
  /** The source the open plan came from. */
  source(): PlanSource | null;
  /** The plan files as last read or written. */
  files(): Record<string, string>;
  editFile(path: string, edit: PlanEdit, options?: { create?: boolean }): Promise<boolean>;
}

export interface Versions {
  /** A plan opened: its versions, and one saved now if it changed since the newest. */
  opened(source: PlanSource, graph: PlanGraph, files: Record<string, string>, key: string | null): void;
  /** The files changed: by someone else (`author` from log.md) or by Syncrel ("You"). */
  changed(files: Record<string, string>, graph: PlanGraph, author: string): void;
  /** Lists the versions and commits again, for the history panel. */
  refresh(): Promise<void>;
  /** Compares the version on the map with this one. */
  compareWith(id: number): Promise<void>;
  /** Shows this version on the map, compared with the one before it (or the one compared with). */
  view(id: number): Promise<void>;
  /** Back to now: the plan as it is, with no comparison. */
  exit(): void;
  /** Writes a version's files back as a new change. Resolves whether every file was saved. */
  restore(id: number): Promise<boolean>;
  /** Runs writes that make one change, such as an import, and saves them as one version. */
  record(words: string, writes: () => Promise<boolean>): Promise<boolean>;
}

/** The session log and review notes are journals: a restore keeps what was said since. */
const JOURNALS = new Set(["log.md", "review.md"]);

/** Who wrote a change Syncrel didn't make: the newest session in log.md. */
export const outsideAuthor = (graph: PlanGraph): string => graph.log[0]?.author || "Your agent";

export const createVersions = (deps: VersionsDeps): Versions => {
  const { store } = deps;
  let versions: VersionStore | null = null;
  let last: { files: Record<string, string>; graph: PlanGraph; ts: number } | null = null;
  let model: Helpers | null = null;
  /** The version compared with, kept so a comparison with now follows the plan as it changes. */
  let base: { id: number; graph: PlanGraph } | null = null;
  /** While a restore or an import writes its files, they are saved as one version. */
  let restoring = false;
  let chain: Promise<unknown> = Promise.resolve();

  /** Runs one task after another, so versions are saved in order. */
  const queue = <T>(task: () => Promise<T>): Promise<T> => {
    const next = chain.then(task, task);
    chain = next.catch(() => undefined);
    return next;
  };

  const load = async (): Promise<Helpers> => (model ??= await helpers());

  const label = (id: number): string => {
    const snapshot = store.get().versions?.snapshots.find((entry) => entry.id === id);
    return snapshot && model ? model.versionLabel(snapshot.ts, Date.now()) : "an earlier version";
  };

  const list = async (): Promise<void> => {
    const source = deps.source();
    if (!versions || !source) return;
    const history = await load();
    const [snapshots, git] = await Promise.all([versions.list(), source.gitLog ? source.gitLog() : Promise.resolve(null)]);
    if (deps.source() !== source) return;
    store.set({ versions: { snapshots, commits: git ? history.parseGitLog(git.log, history.githubRemote(git.config)) : [] } });
  };

  /** Saves the files as a version when they differ from the last one. Runs inside the queue. */
  const add = async (files: Record<string, string>, graph: PlanGraph, author: string, words?: string): Promise<void> => {
    const source = deps.source();
    if (!versions) return;
    const history = await load();
    const paths = last ? history.changedPaths(last.files, files) : Object.keys(files);
    if (last && paths.length === 0) return;
    const saving = versions;
    const ts = Date.now();
    await saving.add({ ts, author, words: words ?? history.versionWords(last?.graph ?? null, graph, paths), counts: history.versionCounts(last?.graph ?? null, graph) }, files);
    if (deps.source() !== source || versions !== saving) return;
    last = { files, graph, ts };
    const compare = store.get().compare;
    if (compare?.viewing === null) store.set({ compare: { ...compare, viewingLabel: history.versionLabel(ts, Date.now()) } });
    if (store.get().historyOpen) await list();
  };

  const setCompare = (baseId: number, viewing: number | null, baseGraph: PlanGraph, viewGraph: PlanGraph): void => {
    if (!model) return;
    store.set({
      compare: { base: baseId, viewing, diff: model.compareGraphs(baseGraph, viewGraph), baseLabel: label(baseId), viewingLabel: viewing !== null ? label(viewing) : last ? model.versionLabel(last.ts, Date.now()) : "now" },
      lens: "map",
      trace: null,
    });
  };

  const show = (baseId: number, viewing: number | null): Promise<void> =>
    queue(async () => {
      if (!versions) return;
      await load();
      const baseFiles = await versions.files(baseId);
      const viewFiles = viewing === null ? null : await versions.files(viewing);
      const live = store.get().graph;
      if (!baseFiles || (viewing !== null && !viewFiles) || !live) return;
      const baseGraph = graphFromFolder(baseFiles);
      base = { id: baseId, graph: baseGraph };
      setCompare(baseId, viewing, baseGraph, viewFiles ? graphFromFolder(viewFiles) : live);
    });

  // A comparison with now follows the plan as it changes.
  store.subscribe((state, previous) => {
    if (state.historyOpen && !previous.historyOpen) void queue(list);
    if (state.compare?.viewing === null && state.graph && state.graph !== previous.graph && base?.id === state.compare.base) {
      setCompare(base.id, null, base.graph, state.graph);
    }
    if (!state.compare && previous.compare) base = null;
  });

  /** Runs the writes with per-file versions held back, then saves one version. Runs inside the queue. */
  const asOne = async (words: string, writes: () => Promise<boolean>): Promise<boolean> => {
    let saved = false;
    restoring = true;
    try {
      saved = await writes();
    } finally {
      restoring = false;
    }
    const graph = store.get().graph;
    if (versions && graph) await add(deps.files(), graph, "You", words);
    return saved;
  };

  const newestId = (): number | null => store.get().versions?.snapshots[0]?.id ?? null;

  return {
    opened(source, graph, files, key) {
      versions = null;
      last = null;
      base = null;
      void queue(async () => {
        const [kept] = await Promise.all([stores(), load()]);
        if (deps.source() !== source) return;
        versions = key ? kept.storedVersions(key) : kept.memoryVersions();
        const newest = await versions.newest();
        if (deps.source() !== source) return;
        if (newest) last = { files: newest.files, graph: graphFromFolder(newest.files), ts: newest.snapshot.ts };
        await add(files, graph, outsideAuthor(graph));
        if (store.get().historyOpen) await list();
      });
    },
    changed(files, graph, author) {
      if (restoring) return;
      void queue(() => add(files, graph, author));
    },
    refresh: () => queue(list),
    async compareWith(id) {
      const compare = store.get().compare;
      if (compare && (compare.viewing ?? newestId()) === id) return;
      await show(id, compare ? compare.viewing : null);
    },
    async view(id) {
      const compare = store.get().compare;
      const newest = newestId();
      const viewing = id === newest ? null : id;
      if (compare) {
        // Viewing the version compared with swaps the two.
        const other = compare.base === id ? (compare.viewing ?? newest) : compare.base;
        if (other === null || other === id) return;
        await show(other, viewing);
        return;
      }
      const snapshots = store.get().versions?.snapshots ?? [];
      const older = snapshots[snapshots.findIndex((entry) => entry.id === id) + 1];
      // The first version has nothing before it, so it is shown on its own.
      await show(older ? older.id : id, viewing);
    },
    exit() {
      store.set({ compare: null });
    },
    restore: (id) =>
      queue(async () => {
        if (!versions) return false;
        const history = await load();
        const files = await versions.files(id);
        if (!files) return false;
        const saved = await asOne(`Restored ${label(id)}`, async () => {
          let all = true;
          for (const path of history.changedPaths(deps.files(), files)) {
            if (!(path in files) || JOURNALS.has(path)) continue;
            const text = files[path];
            all = (await deps.editFile(path, () => text, { create: true })) && all;
          }
          return all;
        });
        store.set({ compare: null });
        return saved;
      }),
    record: (words, writes) => queue(() => asOne(words, writes)),
  };
};
