import { describe, expect, it } from "vitest";
import { addSpecPoll } from "../src/data/mutations";
import { handleRoomRequest, type RoomRecordStore } from "../netlify/functions/_shared/room-api";
import type { RemoteRoomRecord } from "../src/domain/remote-room-record";
import type { SyncrelState } from "../src/domain/types";

const state = (): SyncrelState => ({
  version: 1,
  workspace: {
    id: "workspace-1",
    name: "Pricing strategy",
    room: "room-1",
    activeFramework: "rice",
    selectedEntityId: "feature-1",
    selectedRelationId: null,
    updatedAt: 1,
    share: {
      editKey: "edit_secret",
      viewKey: "view_secret",
    },
  },
  entities: [
    {
      id: "feature-1",
      type: "feature",
      name: "Usage-based billing",
      status: "active",
      fields: {},
      doc: "# Usage-based billing",
      position: { x: 100, y: 120 },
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

const memoryStore = (): RoomRecordStore & { records: Map<string, RemoteRoomRecord> } => {
  const records = new Map<string, RemoteRoomRecord>();
  return {
    records,
    async get(key) {
      return records.get(key) ?? null;
    },
    async set(key, record) {
      records.set(key, record);
    },
  };
};

describe("remote room API handler", () => {
  it("creates a room with hashed access and returns snapshots only for valid share links", async () => {
    const store = memoryStore();
    const created = await handleRoomRequest(new Request("https://syncrel.test/api/rooms/room-1", {
      method: "PUT",
      body: JSON.stringify({ access: "edit", share: "edit_secret", state: state() }),
    }), store, 1000);

    expect(created.status).toBe(204);
    expect(JSON.stringify(store.records.get("room-1"))).not.toContain("edit_secret");
    expect(JSON.stringify(store.records.get("room-1"))).not.toContain("view_secret");

    const denied = await handleRoomRequest(new Request("https://syncrel.test/api/rooms/room-1?access=edit&share=view_secret"), store, 1001);
    expect(denied.status).toBe(403);

    const loaded = await handleRoomRequest(new Request("https://syncrel.test/api/rooms/room-1?access=view&share=view_secret"), store, 1002);
    expect(loaded.status).toBe(200);
    await expect(loaded.json()).resolves.toMatchObject({
      access: "view",
      snapshot: {
        workspace: {
          room: "room-1",
          name: "Pricing strategy",
        },
      },
    });
  });

  it("lets view-only links persist unique poll votes without edit access", async () => {
    const withPoll = addSpecPoll(state(), "feature-1", 500);
    const poll = withPoll.entities[0].polls?.[0];
    const store = memoryStore();
    await handleRoomRequest(new Request("https://syncrel.test/api/rooms/room-1", {
      method: "PUT",
      body: JSON.stringify({ access: "edit", share: "edit_secret", state: withPoll }),
    }), store, 1000);

    const voted = await handleRoomRequest(new Request("https://syncrel.test/api/rooms/room-1/votes", {
      method: "POST",
      body: JSON.stringify({
        access: "view",
        share: "view_secret",
        vote: {
          entityId: "feature-1",
          pollId: poll?.id,
          optionId: poll?.options[1]?.id,
          viewerId: "viewer-1",
        },
      }),
    }), store, 1200);

    expect(voted.status).toBe(204);
    expect(store.records.get("room-1")?.snapshot.entities[0].polls?.[0].votes).toEqual([
      {
        viewerId: "viewer-1",
        optionId: poll?.options[1]?.id,
        votedAt: 1200,
      },
    ]);
  });
});
