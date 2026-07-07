import { describe, expect, it } from "vitest";
import {
  accessModeFromUrl,
  clearPollVoteReturnParams,
  createWorkspaceRoomId,
  decodePollVotePacket,
  ensureWorkspaceShareKeys,
  pollVoteLink,
  pollVotePacketFromUrl,
  pollVoteReturnFromUrl,
  pollVoteReturnLink,
  workspaceShareKeysFromUrl,
  workspaceShareLink,
  type WorkspaceShareKeys,
} from "../src/domain/share";
import type { SyncrelState } from "../src/domain/types";
import { renderVoteLandingPage } from "../src/ui/vote-landing";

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

const pollState = (share?: WorkspaceShareKeys): SyncrelState => ({
  ...state(share),
  workspace: {
    ...state(share).workspace,
    selectedEntityId: "feature-1",
  },
  entities: [
    {
      id: "feature-1",
      type: "feature",
      name: "Usage billing",
      status: "planned",
      fields: {},
      doc: "# Usage billing\n\nLaunch metered billing after finance validates invoice preview.",
      position: { x: 0, y: 0 },
      createdAt: 1,
      updatedAt: 1,
      polls: [
        {
          id: "poll-1",
          question: "Which billing launch shape is clearer?",
          options: [
            { id: "option-1", label: "Meter events first" },
            { id: "option-2", label: "Invoice preview first" },
          ],
          votes: [],
          createdAt: 1,
          updatedAt: 1,
        },
      ],
    },
  ],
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

  it("encodes no-login poll vote packets and renders the vote landing flow", () => {
    const href = "https://syncrel.test/app?room=room-1&p2p=0";
    const link = pollVoteLink(pollState({ editKey: "edit_secret", viewKey: "view_secret" }), "feature-1", "poll-1", href);
    const packet = pollVotePacketFromUrl(link);

    expect(link).toContain("?vote=");
    expect(link).not.toContain("room=room-1");
    expect(packet).not.toBeNull();
    expect(packet?.room).toBe("room-1");
    expect(packet?.title).toBe("Usage billing");
    expect(packet?.excerpt).toContain("Launch metered billing");
    expect(packet?.question).toBe("Which billing launch shape is clearer?");
    expect(packet?.options.map((option) => option.id)).toEqual(["option-1", "option-2"]);
    expect(packet?.backHref).toBe("https://syncrel.test/app?room=room-1&p2p=0&access=view&share=view_secret");
    expect(decodePollVotePacket("not-a-packet")).toBeNull();

    const landing = renderVoteLandingPage(link);
    expect(landing).toContain('data-vote-landing');
    expect(landing).toContain('data-vote-state="open"');
    expect(landing).toContain("Which billing launch shape is clearer?");
    expect(landing).toContain("Meter events first");
    expect(landing).toContain('data-vote-option="option-2"');

    const selected = packet ? renderVoteLandingPage(`${link}&choice=option-2`) : "";
    expect(selected).toContain('data-vote-state="thanks"');
    expect(selected).toContain("Thanks for voting.");
    expect(selected).toContain('data-vote-choice="option-2"');
    expect(selected).toContain("Back to workspace");
  });

  it("builds return links that can record the standalone vote in the workspace", () => {
    const link = pollVoteLink(pollState(), "feature-1", "poll-1", "https://syncrel.test/app?room=room-1");
    const packet = pollVotePacketFromUrl(link);
    if (!packet) throw new Error("Expected vote packet");

    const back = pollVoteReturnLink(packet, "option-2");
    expect(back).toBe("https://syncrel.test/app?room=room-1&access=view&voteEntity=feature-1&votePoll=poll-1&voteOption=option-2");
    expect(pollVoteReturnFromUrl(back)).toEqual({
      entityId: "feature-1",
      pollId: "poll-1",
      optionId: "option-2",
    });
    expect(clearPollVoteReturnParams(back)).toBe("https://syncrel.test/app?room=room-1&access=view");
  });
});
