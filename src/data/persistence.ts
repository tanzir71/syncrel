import Dexie, { type Table } from "dexie";
import type { SyncrelState } from "../domain/types";

export interface SnapshotRecord {
  id?: number;
  room: string;
  state: SyncrelState;
  savedAt: number;
}

class SyncrelDatabase extends Dexie {
  snapshots!: Table<SnapshotRecord, number>;

  constructor() {
    super("syncrel");
    this.version(1).stores({
      snapshots: "++id, room, savedAt",
    });
  }
}

const db = new SyncrelDatabase();

export const saveSnapshot = async (room: string, state: SyncrelState): Promise<void> => {
  await db.snapshots.add({
    room,
    state,
    savedAt: Date.now(),
  });

  const oldSnapshots = await db.snapshots
    .where("room")
    .equals(room)
    .reverse()
    .offset(20)
    .toArray();

  if (oldSnapshots.length > 0) {
    await db.snapshots.bulkDelete(oldSnapshots.map((snapshot) => snapshot.id).filter((id): id is number => typeof id === "number"));
  }
};

export const loadLatestSnapshot = async (room: string): Promise<SyncrelState | null> => {
  const snapshot = await db.snapshots
    .where("room")
    .equals(room)
    .reverse()
    .first();
  return snapshot?.state ?? null;
};
