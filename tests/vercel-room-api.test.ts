import { describe, expect, it } from "vitest";
import { createVercelRoomRequestHandler } from "../server/vercel-room-handler";
import {
  createUpstashRoomRecordStore,
  roomRecordRedisKey,
} from "../server/upstash-room-store";
import type { RemoteRoomRecord } from "../src/domain/remote-room-record";
import type { SyncrelState } from "../src/domain/types";

const state = (): SyncrelState => ({
  version: 1,
  workspace: {
    id: "workspace-1",
    name: "Vercel room",
    room: "room-1",
    activeFramework: "rice",
    selectedEntityId: "feature-1",
    selectedRelationId: null,
    updatedAt: 1,
  },
  entities: [
    {
      id: "feature-1",
      type: "feature",
      name: "Vercel persistence",
      status: "active",
      fields: {},
      doc: "",
      position: { x: 0, y: 0 },
      createdAt: 1,
      updatedAt: 1,
    },
  ],
  relations: [],
  schema: {
    fields: [],
    relationTypes: [],
  },
});

const record = (): RemoteRoomRecord => ({
  roomId: "room-1",
  name: "Vercel room",
  createdAt: 1,
  updatedAt: 1,
  schemaVersion: 1,
  snapshot: state(),
  access: {
    editKeyHash: "edit-hash",
    viewKeyHash: "view-hash",
  },
});

describe("Vercel room API adapter", () => {
  it("returns a local-first 503 response when Upstash env vars are absent", async () => {
    const handler = createVercelRoomRequestHandler(() => null);
    const response = await handler(new Request("https://syncrel.test/api/rooms/room-1"));

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      ok: false,
      error: "persistence not configured",
    });
  });

  it("adapts Upstash Redis to the room store interface", async () => {
    const saved = new Map<string, unknown>();
    const store = createUpstashRoomRecordStore({
      UPSTASH_REDIS_REST_URL: "https://example-upstash.test",
      UPSTASH_REDIS_REST_TOKEN: "token",
    }, (credentials) => {
      expect(credentials).toEqual({
        url: "https://example-upstash.test",
        token: "token",
      });
      return {
        async get<TData>(key: string) {
          return (saved.get(key) as TData | undefined) ?? null;
        },
        async set(key: string, value: unknown) {
          saved.set(key, value);
          return "OK";
        },
      };
    });

    const nextRecord = record();
    expect(store).not.toBeNull();
    await store?.set("room-1", nextRecord);

    expect(roomRecordRedisKey("room-1")).toBe("syncrel:room:room-1");
    expect(saved.get("syncrel:room:room-1")).toBe(nextRecord);
    await expect(store?.get("room-1")).resolves.toBe(nextRecord);
  });
});
