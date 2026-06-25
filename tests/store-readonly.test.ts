import { afterEach, beforeEach, describe, expect, it } from "vitest";
import * as Y from "yjs";
import { SyncrelStore } from "../src/data/syncrel-store";
import { addSpecPoll } from "../src/data/mutations";
import type { SyncrelState } from "../src/domain/types";

const ROOT_KEY = "state";

const baseState = (): SyncrelState => ({
  version: 1,
  workspace: {
    id: "workspace-1",
    name: "Acme Product Strategy",
    room: "acme-strategy",
    activeFramework: "rice",
    selectedEntityId: "feature-1",
    selectedRelationId: null,
    updatedAt: 1,
  },
  entities: [
    {
      id: "feature-1",
      type: "feature",
      name: "Usage-based billing",
      status: "active",
      fields: { frameworkCanvas: "rice" },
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

const createReadOnlyStore = (state: SyncrelState): SyncrelStore => {
  const doc = new Y.Doc();
  doc.getMap("syncrel").set(ROOT_KEY, state);
  const persistence = { destroy: () => undefined };

  return new (SyncrelStore as unknown as {
    new (
      doc: Y.Doc,
      persistence: { destroy(): void },
      webrtc: null,
      websocket: null,
      options: { readOnly: boolean },
    ): SyncrelStore;
  })(doc, persistence, null, null, { readOnly: true });
};

describe("SyncrelStore read-only access", () => {
  let originalWindow: Window & typeof globalThis;

  beforeEach(() => {
    originalWindow = globalThis.window;
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: {
        ...globalThis.window,
        clearTimeout: () => undefined,
        setTimeout: () => 1,
      },
    });
  });

  afterEach(() => {
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: originalWindow,
    });
  });

  it("allows view-only users to vote in polls without enabling edits", () => {
    const withPoll = addSpecPoll(baseState(), "feature-1", 200);
    const poll = withPoll.entities[0].polls?.[0];
    const pollId = poll?.id ?? "";
    const firstOptionId = poll?.options[0]?.id ?? "";
    const secondOptionId = poll?.options[1]?.id ?? "";
    const store = createReadOnlyStore(withPoll);

    store.patchEntity("feature-1", { name: "Edited from view mode" });
    expect(store.getState().entities[0].name).toBe("Usage-based billing");

    store.voteSpecPoll("feature-1", pollId, firstOptionId, "viewer-a");
    store.voteSpecPoll("feature-1", pollId, secondOptionId, "viewer-a");

    const votes = store.getState().entities[0].polls?.[0].votes ?? [];
    expect(votes).toHaveLength(1);
    expect(votes[0]).toMatchObject({
      viewerId: "viewer-a",
      optionId: secondOptionId,
    });

    store.destroy();
  });

  it("allows view-only users to navigate cards without enabling content edits", () => {
    const readOnlyState = baseState();
    readOnlyState.entities.push({
      ...readOnlyState.entities[0],
      id: "feature-inline-polls",
      name: "Inline spec polls",
      position: { x: 420, y: 360 },
    });
    const store = createReadOnlyStore(readOnlyState);

    store.select("feature-inline-polls");
    store.patchEntity("feature-inline-polls", { name: "Edited from view mode" });

    expect(store.getState().workspace.selectedEntityId).toBe("feature-inline-polls");
    expect(store.getState().entities.find((entity) => entity.id === "feature-inline-polls")?.name)
      .toBe("Inline spec polls");

    store.destroy();
  });
});
