import { describe, expect, it, vi } from "vitest";
// @ts-expect-error This browser app does not ship Node types; Vitest still runs this contract in Node.
import { readFileSync } from "node:fs";
import {
  loadRemoteRoomSnapshot,
  remoteAccessFromUrl,
  saveRemotePollVote,
  saveRemoteRoomSnapshot,
} from "../src/data/remote-persistence";
import type { SyncrelState } from "../src/domain/types";

const storeSource = (): string => readFileSync(new URL("../src/data/syncrel-store.ts", import.meta.url), "utf8");

const state = (): SyncrelState => ({
  version: 1,
  workspace: {
    id: "workspace-1",
    name: "Pricing strategy",
    room: "room-1",
    activeFramework: "rice",
    selectedEntityId: null,
    selectedRelationId: null,
    updatedAt: 1,
    share: {
      editKey: "edit_secret",
      viewKey: "view_secret",
    },
  },
  entities: [],
  relations: [],
  schema: {
    fields: [],
    relationTypes: [],
  },
});

describe("remote persistence client", () => {
  it("reads remote access capabilities from workspace URLs", () => {
    expect(remoteAccessFromUrl("https://syncrel.test/app?room=room-1&access=edit&share=edit_secret"))
      .toEqual({ access: "edit", share: "edit_secret" });
    expect(remoteAccessFromUrl("https://syncrel.test/app?room=room-1&access=view&share=view_secret"))
      .toEqual({ access: "view", share: "view_secret" });
  });

  it("loads a remote room snapshot only through a share capability", async () => {
    const snapshot = state();
    const fetcher = vi.fn(async (_input: string, _init?: RequestInit) => new Response(JSON.stringify({ snapshot }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }));

    await expect(loadRemoteRoomSnapshot("room-1", {
      access: "view",
      share: "view_secret",
      fetcher,
    })).resolves.toEqual(snapshot);

    expect(fetcher).toHaveBeenCalledWith("/api/rooms/room-1?access=view&share=view_secret", {
      headers: { Accept: "application/json" },
      method: "GET",
    });
  });

  it("skips remote snapshot loading when no share capability is present", async () => {
    const fetcher = vi.fn();

    await expect(loadRemoteRoomSnapshot("room-1", { fetcher })).resolves.toBeNull();

    expect(fetcher).not.toHaveBeenCalled();
  });

  it("saves full room snapshots with the edit capability only", async () => {
    const fetcher = vi.fn(async (_input: string, _init?: RequestInit) => new Response(null, { status: 204 }));

    await saveRemoteRoomSnapshot(state(), { fetcher });

    expect(fetcher).toHaveBeenCalledOnce();
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe("/api/rooms/room-1");
    expect(init).toBeDefined();
    if (!init) throw new Error("Expected snapshot save request init");
    expect(init).toMatchObject({
      method: "PUT",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
    });
    expect(JSON.parse(String(init.body))).toMatchObject({
      access: "edit",
      share: "edit_secret",
      state: state(),
    });
  });

  it("persists poll votes through a view-only capability", async () => {
    const fetcher = vi.fn(async (_input: string, _init?: RequestInit) => new Response(null, { status: 204 }));

    await saveRemotePollVote("room-1", {
      entityId: "feature-1",
      pollId: "poll-1",
      optionId: "option-2",
      viewerId: "viewer-1",
    }, {
      access: "view",
      share: "view_secret",
      fetcher,
    });

    expect(fetcher).toHaveBeenCalledWith("/api/rooms/room-1/votes", {
      body: JSON.stringify({
        access: "view",
        share: "view_secret",
        vote: {
          entityId: "feature-1",
          pollId: "poll-1",
          optionId: "option-2",
          viewerId: "viewer-1",
        },
      }),
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      method: "POST",
    });
  });

  it("wires remote room loading, debounced snapshot saves, and poll vote writes into the store", () => {
    const source = storeSource();

    expect(source).toContain("loadRemoteRoomSnapshot");
    expect(source).toContain("saveRemoteRoomSnapshot");
    expect(source).toContain("saveRemotePollVote");
    expect(source).toContain("REMOTE_SNAPSHOT_DELAY");
    expect(source).toContain("loadRemoteRoomSnapshot(room, remoteAccess)");
    expect(source).toContain("if (!this.readOnly) this.queueRemoteSnapshot();");
    expect(source).toContain("saveRemotePollVote(state.workspace.room");
  });
});
