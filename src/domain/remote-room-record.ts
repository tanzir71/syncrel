import { voteSpecPoll } from "../data/mutations";
import { cloneState, type SyncrelState } from "./types";

export interface RemoteRoomAccess {
  editKeyHash: string;
  viewKeyHash: string;
  editKeyHashes?: string[];
  viewKeyHashes?: string[];
}

export interface RemoteRoomRecord {
  roomId: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  schemaVersion: 1;
  snapshot: SyncrelState;
  access: RemoteRoomAccess;
}

export interface RemoteRoomVoteInput {
  entityId: string;
  pollId: string;
  optionId: string;
  viewerId: string;
}

export type RemoteRoomAccessMode = "edit" | "view";

export const roomRecordFromState = async (
  state: SyncrelState,
  now = Date.now(),
  previous?: RemoteRoomRecord | null,
): Promise<RemoteRoomRecord> => {
  const share = state.workspace.share;
  if (!share?.editKey || !share.viewKey) {
    throw new Error("Remote room records require edit and view share keys");
  }

  const editKeyHash = await hashShareToken(share.editKey);
  const viewKeyHash = await hashShareToken(share.viewKey);

  return {
    roomId: state.workspace.room,
    name: state.workspace.name,
    createdAt: previous?.createdAt ?? now,
    updatedAt: now,
    schemaVersion: 1,
    snapshot: compactRemoteSnapshot(state),
    access: {
      editKeyHash,
      viewKeyHash,
      editKeyHashes: appendUnique(previousAccessHashes(previous?.access, "edit"), editKeyHash),
      viewKeyHashes: appendUnique(previousAccessHashes(previous?.access, "view"), viewKeyHash),
    },
  };
};

export const validateRoomRecordAccess = async (
  record: RemoteRoomRecord,
  mode: RemoteRoomAccessMode,
  shareKey: string | null | undefined,
): Promise<boolean> => {
  if (!shareKey?.trim()) return false;
  const hash = await hashShareToken(shareKey.trim());
  const editHashes = previousAccessHashes(record.access, "edit");
  const viewHashes = previousAccessHashes(record.access, "view");
  if (mode === "edit") return editHashes.includes(hash);
  return viewHashes.includes(hash) || editHashes.includes(hash);
};

export const applyRoomRecordVote = (
  record: RemoteRoomRecord,
  input: RemoteRoomVoteInput,
  now = Date.now(),
): RemoteRoomRecord => ({
  ...record,
  updatedAt: now,
  snapshot: compactRemoteSnapshot(voteSpecPoll(
    record.snapshot,
    input.entityId,
    input.pollId,
    input.optionId,
    input.viewerId,
    now,
  )),
});

export const compactRemoteSnapshot = (state: SyncrelState): SyncrelState => {
  const next = cloneState(state);
  delete next.workspace.share;
  return next;
};

export const hashShareToken = async (token: string): Promise<string> => {
  const bytes = new TextEncoder().encode(token);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
};

const previousAccessHashes = (
  access: RemoteRoomAccess | undefined,
  mode: RemoteRoomAccessMode,
): string[] => {
  if (!access) return [];
  return appendUnique(
    mode === "edit" ? access.editKeyHashes ?? [] : access.viewKeyHashes ?? [],
    mode === "edit" ? access.editKeyHash : access.viewKeyHash,
  );
};

const appendUnique = (values: string[], value: string): string[] => (
  Array.from(new Set([...values, value].filter(Boolean)))
);
