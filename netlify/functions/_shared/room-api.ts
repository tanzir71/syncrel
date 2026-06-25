import {
  applyRoomRecordVote,
  roomRecordFromState,
  validateRoomRecordAccess,
  type RemoteRoomAccessMode,
  type RemoteRoomRecord,
  type RemoteRoomVoteInput,
} from "../../../src/domain/remote-room-record";
import type { SyncrelState } from "../../../src/domain/types";

export interface RoomRecordStore {
  get(key: string): Promise<RemoteRoomRecord | null>;
  set(key: string, record: RemoteRoomRecord): Promise<void>;
}

interface SnapshotPayload {
  access?: RemoteRoomAccessMode;
  share?: string;
  state?: SyncrelState;
}

interface VotePayload {
  access?: RemoteRoomAccessMode;
  share?: string;
  vote?: RemoteRoomVoteInput;
}

export const handleRoomRequest = async (
  request: Request,
  store: RoomRecordStore,
  now = Date.now(),
): Promise<Response> => {
  const url = new URL(request.url);
  const roomId = roomIdFromPath(url.pathname);
  if (!roomId) return json({ error: "Invalid room id" }, 400);

  if (request.method === "GET") return handleGet(url, store, roomId);
  if (request.method === "PUT") return handlePut(request, store, roomId, now);
  if (request.method === "POST" && url.pathname.endsWith("/votes")) {
    return handleVote(request, store, roomId, now);
  }
  return json({ error: "Method not allowed" }, 405);
};

const handleGet = async (
  url: URL,
  store: RoomRecordStore,
  roomId: string,
): Promise<Response> => {
  const record = await store.get(roomId);
  if (!record) return json({ error: "Room not found" }, 404);

  const access = accessMode(url.searchParams.get("access"));
  const allowed = await validateRoomRecordAccess(record, access, url.searchParams.get("share"));
  if (!allowed) return json({ error: "Forbidden" }, 403);

  return json({
    roomId: record.roomId,
    name: record.name,
    updatedAt: record.updatedAt,
    schemaVersion: record.schemaVersion,
    access,
    snapshot: record.snapshot,
  });
};

const handlePut = async (
  request: Request,
  store: RoomRecordStore,
  roomId: string,
  now: number,
): Promise<Response> => {
  const payload = await readJson<SnapshotPayload>(request);
  if (payload.access !== "edit" || !payload.share?.trim() || !payload.state) {
    return json({ error: "Edit access and state are required" }, 400);
  }
  if (payload.state.workspace.room !== roomId) {
    return json({ error: "Room mismatch" }, 400);
  }

  const previous = await store.get(roomId);
  if (previous) {
    const allowed = await validateRoomRecordAccess(previous, "edit", payload.share);
    if (!allowed) return json({ error: "Forbidden" }, 403);
  } else if (payload.state.workspace.share?.editKey !== payload.share) {
    return json({ error: "Initial room save requires the edit key" }, 403);
  }

  await store.set(roomId, await roomRecordFromState(payload.state, now, previous));
  return new Response(null, { status: 204 });
};

const handleVote = async (
  request: Request,
  store: RoomRecordStore,
  roomId: string,
  now: number,
): Promise<Response> => {
  const record = await store.get(roomId);
  if (!record) return json({ error: "Room not found" }, 404);

  const payload = await readJson<VotePayload>(request);
  const access = accessMode(payload.access);
  const allowed = await validateRoomRecordAccess(record, access, payload.share);
  if (!allowed) return json({ error: "Forbidden" }, 403);
  if (!isVoteInput(payload.vote)) return json({ error: "Vote payload is required" }, 400);

  await store.set(roomId, applyRoomRecordVote(record, payload.vote, now));
  return new Response(null, { status: 204 });
};

const roomIdFromPath = (pathname: string): string | null => {
  const match = pathname.match(/\/api\/rooms\/([^/]+)(?:\/votes)?$/);
  if (!match) return null;
  const roomId = decodeURIComponent(match[1] ?? "");
  return /^[a-zA-Z0-9_-]{1,64}$/.test(roomId) ? roomId : null;
};

const accessMode = (value: string | null | undefined): RemoteRoomAccessMode => (
  value === "edit" ? "edit" : "view"
);

const readJson = async <T>(request: Request): Promise<T> => {
  try {
    return await request.json() as T;
  } catch {
    return {} as T;
  }
};

const isVoteInput = (value: unknown): value is RemoteRoomVoteInput => {
  const vote = value as Partial<RemoteRoomVoteInput> | null;
  return Boolean(
    vote &&
    typeof vote.entityId === "string" &&
    typeof vote.pollId === "string" &&
    typeof vote.optionId === "string" &&
    typeof vote.viewerId === "string",
  );
};

const json = (payload: unknown, status = 200): Response => new Response(JSON.stringify(payload), {
  status,
  headers: { "Content-Type": "application/json" },
});
