import { describe, expect, it } from "vitest";
import { addSpecPoll } from "../src/data/mutations";
import {
  applyRoomRecordVote,
  roomRecordFromState,
  validateRoomRecordAccess,
} from "../src/domain/remote-room-record";
import type { SyncrelState } from "../src/domain/types";

const state = (share = { editKey: "edit_secret", viewKey: "view_secret" }): SyncrelState => ({
  version: 1,
  workspace: {
    id: "workspace-1",
    name: "Pricing strategy",
    room: "syncrel-W0G5UAsFD5cxyPgH55wgkg",
    activeFramework: "rice",
    selectedEntityId: "feature-1",
    selectedRelationId: null,
    updatedAt: 123,
    share,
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

describe("remote room JSON records", () => {
  it("stores compact room metadata and hashed access without raw share tokens", async () => {
    const record = await roomRecordFromState(state(), 1000);

    expect(record).toMatchObject({
      roomId: "syncrel-W0G5UAsFD5cxyPgH55wgkg",
      name: "Pricing strategy",
      createdAt: 1000,
      updatedAt: 1000,
      schemaVersion: 1,
    });
    expect(record.snapshot.workspace.share).toBeUndefined();
    expect(JSON.stringify(record)).not.toContain("edit_secret");
    expect(JSON.stringify(record)).not.toContain("view_secret");
    expect(record.access.editKeyHash).toHaveLength(64);
    expect(record.access.viewKeyHash).toHaveLength(64);
    await expect(validateRoomRecordAccess(record, "edit", "edit_secret")).resolves.toBe(true);
    await expect(validateRoomRecordAccess(record, "edit", "view_secret")).resolves.toBe(false);
    await expect(validateRoomRecordAccess(record, "view", "view_secret")).resolves.toBe(true);
  });

  it("keeps previous access hashes valid when a later editor rotates generated keys", async () => {
    const original = await roomRecordFromState(state(), 1000);
    const rotated = await roomRecordFromState(state({
      editKey: "edit_rotated",
      viewKey: "view_rotated",
    }), 2000, original);

    expect(rotated.createdAt).toBe(1000);
    expect(rotated.updatedAt).toBe(2000);
    await expect(validateRoomRecordAccess(rotated, "edit", "edit_secret")).resolves.toBe(true);
    await expect(validateRoomRecordAccess(rotated, "edit", "edit_rotated")).resolves.toBe(true);
    await expect(validateRoomRecordAccess(rotated, "view", "view_secret")).resolves.toBe(true);
    await expect(validateRoomRecordAccess(rotated, "view", "view_rotated")).resolves.toBe(true);
  });

  it("applies unique viewer poll votes to the durable snapshot", async () => {
    const withPoll = addSpecPoll(state(), "feature-1", 500);
    const poll = withPoll.entities[0].polls?.[0];
    const record = await roomRecordFromState(withPoll, 1000);
    const next = applyRoomRecordVote(record, {
      entityId: "feature-1",
      pollId: poll?.id ?? "",
      optionId: poll?.options[1]?.id ?? "",
      viewerId: "viewer-1",
    }, 1200);

    expect(next.updatedAt).toBe(1200);
    expect(next.snapshot.workspace.share).toBeUndefined();
    expect(next.snapshot.entities[0].polls?.[0].votes).toEqual([
      {
        viewerId: "viewer-1",
        optionId: poll?.options[1]?.id,
        votedAt: 1200,
      },
    ]);
  });
});
