import { afterEach, beforeEach, describe, expect, it } from "vitest";
import * as Y from "yjs";
import { SyncrelStore } from "../src/data/syncrel-store";
import { SYNCREL_GRANULAR_STORAGE_VERSION } from "../src/domain/state-migrations";
import type { SyncrelState } from "../src/domain/types";

const LEGACY_ROOT_KEY = "state";
const STORAGE_VERSION_KEY = "storageVersion";

const legacyState = (): SyncrelState => ({
  version: 1,
  workspace: {
    id: "workspace-1",
    name: "Legacy Room",
    room: "legacy-room",
    activeFramework: "rice",
    selectedEntityId: "feature-1",
    selectedRelationId: null,
    updatedAt: 10,
  },
  entities: [
    {
      id: "feature-1",
      type: "feature",
      name: "Usage-based billing",
      status: "planned",
      fields: { frameworkCanvas: "rice", reach: 1200 },
      doc: "# Usage billing\n\nKeep this spec as Y.Text.",
      position: { x: 100, y: 120 },
      createdAt: 1,
      updatedAt: 10,
    },
  ],
  relations: [
    {
      id: "rel-1",
      fromId: "feature-1",
      toId: "feature-1",
      type: "drives",
      label: "self",
      createdAt: 2,
    },
  ],
  schema: {
    fields: [{ key: "reach", label: "Reach", type: "number" }],
    relationTypes: [{ key: "drives", label: "drives", inverseLabel: "driven by" }],
  },
});

const createStoreFromDoc = (doc: Y.Doc): SyncrelStore => new (SyncrelStore as unknown as {
  new (
    doc: Y.Doc,
    persistence: { destroy(): void },
    webrtc: null,
    websocket: null,
    options?: { readOnly?: boolean },
  ): SyncrelStore;
})(doc, { destroy: () => undefined }, null, null);

describe("granular SyncrelStore storage", () => {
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

  it("migrates old single-blob rooms into Y.Map/Y.Array/Y.Text storage", () => {
    const doc = new Y.Doc();
    doc.getMap("syncrel").set(LEGACY_ROOT_KEY, legacyState());
    const store = createStoreFromDoc(doc);
    const root = doc.getMap("syncrel");
    const entities = doc.getMap<Y.Map<unknown>>("syncrel:entities");
    const entityMap = entities.get("feature-1");

    expect(root.get(STORAGE_VERSION_KEY)).toBe(SYNCREL_GRANULAR_STORAGE_VERSION);
    expect(root.has(LEGACY_ROOT_KEY)).toBe(false);
    expect(entityMap).toBeInstanceOf(Y.Map);
    expect(entityMap?.get("fields")).toBeInstanceOf(Y.Map);
    expect(entityMap?.get("doc")).toBeInstanceOf(Y.Text);
    expect(doc.getArray("syncrel:relations").toArray()).toHaveLength(1);
    expect(store.getState().entities[0].doc).toContain("Keep this spec");

    store.destroy();
  });

  it("writes spec document changes into the entity Y.Text", () => {
    const doc = new Y.Doc();
    const store = createStoreFromDoc(doc);
    store.setState(legacyState());
    store.patchEntity("feature-1", { doc: "# Updated\n\nCharacter-level document." });
    const entityMap = doc.getMap<Y.Map<unknown>>("syncrel:entities").get("feature-1");
    const docText = entityMap?.get("doc");

    expect(doc.getMap("syncrel").has(LEGACY_ROOT_KEY)).toBe(false);
    expect(docText).toBeInstanceOf(Y.Text);
    expect((docText as Y.Text).toString()).toContain("Character-level document");
    expect(store.getState().entities[0].doc).toContain("Character-level document");

    store.destroy();
  });
});
