// Recent folders: the folder handles the person opened, kept in IndexedDB (Dexie) so the
// Open a plan dialog can offer them again. The browser asks for permission again on reopen.

import Dexie, { type Table } from "dexie";

export interface RecentFolderRow {
  id?: number;
  name: string;
  handle: FileSystemDirectoryHandle;
  openedAt: number;
}

const KEEP = 5;

class ViewerDatabase extends Dexie {
  folders!: Table<RecentFolderRow, number>;

  constructor() {
    super("syncrel-viewer");
    this.version(1).stores({ folders: "++id, openedAt" });
  }
}

let database: ViewerDatabase | null = null;
const db = (): ViewerDatabase => (database ??= new ViewerDatabase());

/** Newest first. Empty when IndexedDB is unavailable. */
export const listRecentFolders = async (): Promise<Array<{ id: string; name: string }>> => {
  try {
    const rows = await db().folders.orderBy("openedAt").reverse().limit(KEEP).toArray();
    return rows.map((row) => ({ id: String(row.id), name: row.name }));
  } catch {
    return [];
  }
};

export const recentFolderHandle = async (id: string): Promise<FileSystemDirectoryHandle | null> => {
  try {
    return (await db().folders.get(Number(id)))?.handle ?? null;
  } catch {
    return null;
  }
};

/** Remembers a folder, moving it to the top if it is already there. */
export const rememberFolder = async (handle: FileSystemDirectoryHandle, name: string = handle.name): Promise<void> => {
  try {
    const rows = await db().folders.toArray();
    for (const row of rows) {
      if (await row.handle.isSameEntry(handle)) await db().folders.delete(row.id as number);
    }
    await db().folders.add({ name, handle, openedAt: Date.now() });
    const all = await db().folders.orderBy("openedAt").reverse().toArray();
    await db().folders.bulkDelete(all.slice(KEEP).map((row) => row.id as number));
  } catch {
    // Without IndexedDB the folder simply isn't remembered.
  }
};
