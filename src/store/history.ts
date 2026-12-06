// Saved versions of a plan (ARCHITECTURE.md §7): one each time the watcher sees new content or
// Syncrel writes, the last 300 per plan. They live in IndexedDB, or only in the tab for an
// example plan or when IndexedDB is unavailable. Loaded only when a plan opens.

import type { Snapshot } from "../model/history";
import { db } from "./db";

/** How many versions each plan keeps. */
export const KEEP_VERSIONS = 300;

export interface VersionStore {
  /** Every saved version, newest first, without files. */
  list(): Promise<Snapshot[]>;
  /** The newest version and its files, to compare the plan as it opens with. */
  newest(): Promise<{ snapshot: Snapshot; files: Record<string, string> } | null>;
  /** The files of a version, or null when it is gone. */
  files(id: number): Promise<Record<string, string> | null>;
  /** Saves a version; resolves with it as saved. */
  add(version: Omit<Snapshot, "id">, files: Record<string, string>): Promise<Snapshot>;
}

/** Versions kept in the tab only. */
export const memoryVersions = (keep: number = KEEP_VERSIONS): VersionStore => {
  const rows: Array<{ snapshot: Snapshot; files: Record<string, string> }> = [];
  let next = 1;
  return {
    list: async () => rows.map((row) => row.snapshot).reverse(),
    newest: async () => rows.at(-1) ?? null,
    files: async (id) => rows.find((row) => row.snapshot.id === id)?.files ?? null,
    async add(version, files) {
      const snapshot = { ...version, id: next++ };
      rows.push({ snapshot, files });
      if (rows.length > keep) rows.splice(0, rows.length - keep);
      return snapshot;
    },
  };
};

const fromRow = ({ plan: _plan, ...row }: { plan: string } & Omit<Snapshot, "id"> & { id?: number }): Snapshot => ({ ...row, id: row.id as number });

/** Versions kept in IndexedDB under the plan's key, falling back to the tab when it fails. */
export const storedVersions = (plan: string, keep: number = KEEP_VERSIONS): VersionStore => {
  const fallback = memoryVersions(keep);
  let failed = false;
  const tryDb = async <T>(work: () => Promise<T>, otherwise: () => Promise<T>): Promise<T> => {
    if (failed) return otherwise();
    try {
      return await work();
    } catch {
      failed = true;
      return otherwise();
    }
  };
  const range = () => db().versions.where("[plan+ts]").between([plan, -Infinity], [plan, Infinity]);
  return {
    list: () => tryDb(async () => (await range().reverse().toArray()).map(fromRow), fallback.list),
    newest: () =>
      tryDb(async () => {
        const row = await range().last();
        if (!row?.id) return null;
        const files = await db().versionFiles.get(row.id);
        return files ? { snapshot: fromRow(row), files: files.files } : null;
      }, fallback.newest),
    files: (id) => tryDb(async () => (await db().versionFiles.get(id))?.files ?? null, () => fallback.files(id)),
    add: (version, files) =>
      tryDb(
        () =>
          db().transaction("rw", db().versions, db().versionFiles, async () => {
            const id = await db().versions.add({ ...version, plan });
            await db().versionFiles.put({ id, files });
            const keys = await range().primaryKeys();
            if (keys.length > keep) {
              const old = keys.slice(0, keys.length - keep);
              await db().versions.bulkDelete(old);
              await db().versionFiles.bulkDelete(old);
            }
            return { ...version, id };
          }),
        () => fallback.add(version, files),
      ),
  };
};
