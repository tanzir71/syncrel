import { describe, expect, it } from "vitest";
import {
  accessModeFromUrl,
  createWorkspaceRoomId,
  ensureWorkspaceShareKeys,
  workspaceShareKeysFromUrl,
  workspaceShareLink,
  type WorkspaceShareKeys,
} from "../src/domain/share";
import type { SyncrelState } from "../src/domain/types";

const state = (share?: WorkspaceShareKeys): SyncrelState => ({
  version: 1,
  workspace: {
    id: "workspace-room-1",
    name: "Room 1",
    room: "room-1",
    activeFramework: "rice",
    selectedEntityId: null,
    selectedRelationId: null,
    updatedAt: 1,
    share,
  },
  entities: [],
  relations: [],
  schema: {
    fields: [],
    relationTypes: [],
  },
});

describe("workspace share capability links", () => {
  it("adds distinct edit and view capability strings to generated share links", () => {
    const keys = { editKey: "edit_secret", viewKey: "view_secret" };
    const href = "https://syncrel.test/app?room=old-room&p2p=1";

    expect(workspaceShareLink("room-1", "edit", href, keys))
      .toBe("https://syncrel.test/app?room=room-1&p2p=1&access=edit&share=edit_secret");
    expect(workspaceShareLink("room-1", "view", href, keys))
      .toBe("https://syncrel.test/app?room=room-1&p2p=1&access=view&share=view_secret");
  });

  it("requires the edit capability string when access is explicitly escalated", () => {
    const shareState = state({ editKey: "edit_secret", viewKey: "view_secret" });

    expect(accessModeFromUrl("https://syncrel.test/app?room=room-1&access=edit&share=edit_secret", shareState))
      .toBe("edit");
    expect(accessModeFromUrl("https://syncrel.test/app?room=room-1&access=edit&share=view_secret", shareState))
      .toBe("view");
    expect(accessModeFromUrl("https://syncrel.test/app?room=room-1&access=edit", shareState))
      .toBe("view");
    expect(accessModeFromUrl("https://syncrel.test/app?room=room-1&access=view&share=view_secret", shareState))
      .toBe("view");
  });

  it("generates long non-timestamp room ids and fills missing workspace keys", () => {
    const room = createWorkspaceRoomId("AbC123xyz789AbC123xyz7");
    const secured = ensureWorkspaceShareKeys(state(), {
      editKey: "edit_secret",
      viewKey: "view_secret",
    });

    expect(room).toBe("syncrel-AbC123xyz789AbC123xyz7");
    expect(room).toHaveLength(30);
    expect(secured.workspace.share).toEqual({
      editKey: "edit_secret",
      viewKey: "view_secret",
    });
  });

  it("preserves explicit URL capability strings when seeding a missing workspace", () => {
    expect(workspaceShareKeysFromUrl("https://syncrel.test/app?room=room-1&access=edit&share=edit_from_url", {
      editKey: "edit_fallback",
      viewKey: "view_fallback",
    })).toEqual({
      editKey: "edit_from_url",
      viewKey: "view_fallback",
    });

    expect(workspaceShareKeysFromUrl("https://syncrel.test/app?room=room-1&access=view&share=view_from_url", {
      editKey: "edit_fallback",
      viewKey: "view_fallback",
    })).toEqual({
      editKey: "edit_fallback",
      viewKey: "view_from_url",
    });
  });
});
