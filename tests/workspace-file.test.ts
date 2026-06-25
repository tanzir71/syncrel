import { describe, expect, it } from "vitest";
import {
  appendWorkspaceImport,
  exportWorkspaceFile,
  importedWorkspaceRoom,
  parseWorkspaceFile,
  prepareImportedWorkspaceState,
} from "../src/domain/workspace-file";
import type { SyncrelState } from "../src/domain/types";

const workspaceState = (room = "acme-strategy"): SyncrelState => ({
  version: 1,
  workspace: {
    id: `workspace-${room}`,
    name: "Acme Strategy",
    room,
    activeFramework: "rice",
    enabledFrameworks: ["rice"],
    selectedEntityId: "feature-1",
    selectedRelationId: null,
    updatedAt: 1,
  },
  entities: [
    {
      id: "feature-1",
      type: "feature",
      name: "Usage billing",
      status: "active",
      fields: { reach: 1200 },
      doc: "# Usage billing",
      position: { x: 100, y: 120 },
      createdAt: 1,
      updatedAt: 1,
    },
  ],
  relations: [],
  chat: [{ id: "message-1", author: "T", text: "Ship it", createdAt: 1 }],
  schema: {
    fields: [{ key: "reach", label: "Reach", type: "number" }],
    relationTypes: [{ key: "drives", label: "drives", inverseLabel: "driven by" }],
  },
});

describe("workspace file import/export", () => {
  it("exports and parses a whole workspace file with room metadata", () => {
    const exported = exportWorkspaceFile(workspaceState("room-a"), 123);
    const parsed = parseWorkspaceFile(exported);

    expect(parsed.kind).toBe("syncrel.workspace");
    expect(parsed.exportedAt).toBe(123);
    expect(parsed.sourceRoom).toBe("room-a");
    expect(parsed.state.workspace.room).toBe("room-a");
    expect(parsed.state.entities).toHaveLength(1);
    expect(parsed.state.schema.fields[0]?.key).toBe("reach");
  });

  it("appends an imported workspace without overwriting current room or entity ids", () => {
    const current = workspaceState("current-room");
    const incoming = workspaceState("import-room");
    incoming.workspace.activeFramework = "kano";
    incoming.workspace.enabledFrameworks = ["kano"];
    incoming.entities[0].name = "Imported billing idea";
    incoming.relations = [{
      id: "rel-feature-1-feature-1-drives",
      fromId: "feature-1",
      toId: "feature-1",
      type: "drives",
      label: "drives",
      createdAt: 1,
    }];

    const appended = appendWorkspaceImport(current, incoming, 200);

    expect(appended.workspace.room).toBe("current-room");
    expect(appended.workspace.name).toBe("Acme Strategy");
    expect(appended.workspace.activeFramework).toBe("rice");
    expect(appended.workspace.enabledFrameworks).toEqual(["rice", "kano"]);
    expect(appended.entities.map((entity) => entity.id)).toEqual(["feature-1", "feature-1-import-5k"]);
    expect(appended.entities[0].name).toBe("Usage billing");
    expect(appended.entities[1].name).toBe("Imported billing idea");
    expect(appended.relations[0]).toMatchObject({
      fromId: "feature-1-import-5k",
      toId: "feature-1-import-5k",
      type: "drives",
    });
    expect(appended.chat?.map((message) => message.id)).toEqual(["message-1", "message-1-import-5k"]);
  });

  it("creates a unique imported workspace room instead of reusing existing rooms", () => {
    const imported = workspaceState("current-room");
    const room = importedWorkspaceRoom(imported, ["current-room", "current-room-import-5k"], 200);
    const prepared = prepareImportedWorkspaceState(imported, room, 201);

    expect(room).toBe("current-room-import-5k-2");
    expect(prepared.workspace.room).toBe("current-room-import-5k-2");
    expect(prepared.workspace.id).toBe("workspace-current-room-import-5k-2");
    expect(prepared.workspace.name).toBe("Acme Strategy");
    expect(prepared.entities[0].id).toBe("feature-1");
  });
});
