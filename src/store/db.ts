// The viewer's IndexedDB database (Dexie): recent folders, the plan each person last
// acknowledged, and saved versions for history. Only local conveniences live here; the plan
// itself stays in the repo.

import Dexie, { type Table } from "dexie";
import type { Snapshot } from "../model/history";
import type { SeenPlan } from "../model/review";

export interface RecentFolderRow {
  id?: number;
  name: string;
  handle: FileSystemDirectoryHandle;
  openedAt: number;
}

/** The plan as last acknowledged, by plan key ("folder:acme-app", "gh:owner/repo"). */
export interface SeenRow extends SeenPlan {
  key: string;
}

/** A saved version of a plan, without its files (they are kept apart, so the list stays light). */
export interface VersionRow extends Omit<Snapshot, "id"> {
  id?: number;
  plan: string;
}

/** The plan files of a saved version, by the version's id. */
export interface VersionFilesRow {
  id: number;
  files: Record<string, string>;
}

class ViewerDatabase extends Dexie {
  folders!: Table<RecentFolderRow, number>;
  seen!: Table<SeenRow, string>;
  versions!: Table<VersionRow, number>;
  versionFiles!: Table<VersionFilesRow, number>;

  constructor() {
    super("syncrel-viewer");
    this.version(1).stores({ folders: "++id, openedAt" });
    this.version(2).stores({ folders: "++id, openedAt", seen: "key" });
    this.version(3).stores({ folders: "++id, openedAt", seen: "key", versions: "++id, plan, [plan+ts]", versionFiles: "id" });
  }
}

let database: ViewerDatabase | null = null;

export const db = (): ViewerDatabase => (database ??= new ViewerDatabase());
