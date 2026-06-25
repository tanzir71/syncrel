import * as Y from "yjs";
import { IndexeddbPersistence } from "y-indexeddb";
import { WebrtcProvider } from "y-webrtc";
import { FrameworkManager } from "../domain/framework-manager";
import { exportLinearIssues } from "../domain/linear-exporter";
import { createSurveyToken, mergeSurveyResponse, type SurveyResponseInput } from "../domain/survey";
import type { FrameworkId, SyncrelState } from "../domain/types";
import { addFeedback, linkEntities, moveEntity, patchEntity, selectEntity, type EntityPatch, type FeedbackInput, type RelationInput } from "./mutations";
import { createSeedState } from "./seed";
import { loadLatestSnapshot, saveSnapshot } from "./persistence";
import { WebsocketSyncProvider } from "./websocket-sync";

type Listener = (state: SyncrelState) => void;

const ROOT_KEY = "state";

export class SyncrelStore {
  private readonly doc: Y.Doc;
  private readonly root: Y.Map<unknown>;
  private readonly persistence: IndexeddbPersistence;
  private readonly webrtc: WebrtcProvider | null;
  private readonly websocket: WebsocketSyncProvider | null;
  private readonly listeners = new Set<Listener>();
  private readonly frameworkManager = new FrameworkManager();
  private snapshotTimer: number | null = null;

  private constructor(
    doc: Y.Doc,
    persistence: IndexeddbPersistence,
    webrtc: WebrtcProvider | null,
    websocket: WebsocketSyncProvider | null,
  ) {
    this.doc = doc;
    this.root = this.doc.getMap("syncrel");
    this.persistence = persistence;
    this.webrtc = webrtc;
    this.websocket = websocket;
    this.root.observe(() => this.emit());
  }

  static async create(room = roomFromUrl()): Promise<SyncrelStore> {
    const doc = new Y.Doc();
    const persistence = new IndexeddbPersistence(`syncrel:${room}`, doc);
    const webrtc = createWebrtcProvider(room, doc);
    const websocket = createWebsocketProvider(room, doc);
    const store = new SyncrelStore(doc, persistence, webrtc, websocket);

    await new Promise<void>((resolve) => {
      let resolved = false;
      const done = () => {
        if (resolved) return;
        resolved = true;
        resolve();
      };
      persistence.on("synced", done);
      window.setTimeout(done, 650);
    });

    if (!store.root.has(ROOT_KEY)) {
      const snapshot = await loadLatestSnapshot(room);
      const seed = createSeedState();
      store.setState(snapshot ?? { ...seed, workspace: { ...seed.workspace, room } });
    }

    return store;
  }

  getState(): SyncrelState {
    const value = this.root.get(ROOT_KEY);
    if (value && typeof value === "object") return value as SyncrelState;
    return createSeedState();
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => this.listeners.delete(listener);
  }

  setState(state: SyncrelState): void {
    this.root.set(ROOT_KEY, state);
    this.queueSnapshot();
  }

  select(entityId: string | null): void {
    this.setState(selectEntity(this.getState(), entityId));
  }

  patchEntity(entityId: string, patch: EntityPatch): void {
    this.setState(patchEntity(this.getState(), entityId, patch));
  }

  moveEntity(entityId: string, position: { x: number; y: number }): void {
    this.setState(moveEntity(this.getState(), entityId, position));
  }

  linkEntities(input: RelationInput): void {
    this.setState(linkEntities(this.getState(), input));
  }

  addFeedback(input: FeedbackInput): void {
    this.setState(addFeedback(this.getState(), input));
  }

  applyFramework(templateId: FrameworkId): void {
    this.setState(this.frameworkManager.applyTemplate(this.getState(), templateId));
  }

  createSurvey(entityIds: string[], audience: string): string {
    return createSurveyToken(this.getState(), entityIds, { audience, expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 14 });
  }

  importSurveyResponse(response: SurveyResponseInput): void {
    this.setState(mergeSurveyResponse(this.getState(), response));
  }

  exportLinear(entityIds: string[]): string {
    return JSON.stringify(exportLinearIssues(this.getState(), entityIds), null, 2);
  }

  destroy(): void {
    if (this.snapshotTimer) window.clearTimeout(this.snapshotTimer);
    this.persistence.destroy();
    this.webrtc?.destroy();
    this.websocket?.destroy();
    this.doc.destroy();
    this.listeners.clear();
  }

  private emit(): void {
    const state = this.getState();
    for (const listener of this.listeners) listener(state);
  }

  private queueSnapshot(): void {
    if (this.snapshotTimer) window.clearTimeout(this.snapshotTimer);
    this.snapshotTimer = window.setTimeout(() => {
      const state = this.getState();
      void saveSnapshot(state.workspace.room, state);
    }, 400);
  }
}

const createWebrtcProvider = (room: string, doc: Y.Doc): WebrtcProvider | null => {
  if (!shouldEnableWebrtc()) return null;
  try {
    return new WebrtcProvider(`syncrel:${room}`, doc, {
      signaling: ["wss://signaling.yjs.dev", "wss://y-webrtc-signaling-eu.herokuapp.com"],
    });
  } catch {
    return null;
  }
};

const shouldEnableWebrtc = (): boolean => {
  const url = new URL(window.location.href);
  const p2p = url.searchParams.get("p2p");
  if (p2p === "1") return true;
  if (p2p === "0") return false;
  return !["127.0.0.1", "localhost", "::1"].includes(window.location.hostname);
};

// Opt-in central-relay sync (Google-Docs-style) via ?wss=wss://host. Off by
// default, so the static/local-first posture is preserved unless requested.
const createWebsocketProvider = (room: string, doc: Y.Doc): WebsocketSyncProvider | null => {
  try {
    const url = new URL(window.location.href).searchParams.get("wss");
    if (!url || !/^wss?:\/\//.test(url)) return null;
    return new WebsocketSyncProvider(url, `syncrel:${room}`, doc);
  } catch {
    return null;
  }
};

const roomFromUrl = (): string => {
  const url = new URL(window.location.href);
  const param = url.searchParams.get("room");
  if (param && /^[a-zA-Z0-9_-]{1,64}$/.test(param)) return param;
  const room = "syncrel-demo";
  url.searchParams.set("room", room);
  window.history.replaceState(null, "", url.toString());
  return room;
};
