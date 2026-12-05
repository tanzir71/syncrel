// The viewer's IndexedDB database (Dexie): recent folders, and the plan each person last
// acknowledged. Only local conveniences live here; the plan itself stays in the repo.

import Dexie, { type Table } from "dexie";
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

class ViewerDatabase extends Dexie {
  folders!: Table<RecentFolderRow, number>;
  seen!: Table<SeenRow, string>;

  constructor() {
    super("syncrel-viewer");
    this.version(1).stores({ folders: "++id, openedAt" });
    this.version(2).stores({ folders: "++id, openedAt", seen: "key" });
  }
}

let database: ViewerDatabase | null = null;

export const db = (): ViewerDatabase => (database ??= new ViewerDatabase());
