import { getStore } from "@netlify/blobs";
import type { Config, Context } from "@netlify/functions";
import type { RemoteRoomRecord } from "../../src/domain/remote-room-record";
import { handleRoomRequest, type RoomRecordStore } from "./_shared/room-api";

const rooms = getStore({ name: "syncrel-rooms", consistency: "strong" });

const recordStore: RoomRecordStore = {
  async get(key) {
    return await rooms.get(key, { type: "json" }) as RemoteRoomRecord | null;
  },
  async set(key, record) {
    await rooms.setJSON(key, record, {
      metadata: {
        roomId: record.roomId,
        name: record.name,
        updatedAt: String(record.updatedAt),
        schemaVersion: String(record.schemaVersion),
      },
    });
  },
};

export default async (request: Request, _context: Context): Promise<Response> => (
  handleRoomRequest(request, recordStore)
);

export const config: Config = {
  path: ["/api/rooms/:roomId", "/api/rooms/:roomId/votes"],
  method: ["GET", "PUT", "POST"],
};
