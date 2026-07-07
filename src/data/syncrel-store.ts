import * as Y from "yjs";
import { IndexeddbPersistence } from "y-indexeddb";
import { WebrtcProvider, type Awareness } from "y-webrtc";
import { FrameworkManager } from "../domain/framework-manager";
import { exportLinearIssues } from "../domain/linear-exporter";
import { exportGridCsv, importGridCsv } from "../domain/csv";
import type { FrameworkId, RelationPatch, SyncrelState } from "../domain/types";
import {
  addEntity,
  addSpecPoll,
  addSpecPollOption,
  linkEntities,
  markFrameworkWelcomeSeen,
  moveEntity,
  patchEntity,
  patchRelation,
  patchSpecPollOption,
  patchSpecPollQuestion,
  renameWorkspace,
  removeEntity,
  removeRelation,
  removeSpecPoll,
  removeSpecPollOption,
  selectEntity,
  selectRelation,
  setEntityHorizon,
  addSchemaField,
  addChatMessage,
  voteSpecPoll,
  type ChatMessageInput,
  type EntityInput,
  type EntityPatch,
  type RelationInput,
  type SchemaFieldInput,
} from "./mutations";
import { createSeedState } from "./seed";
import { loadLatestSnapshot, saveSnapshot } from "./persistence";
import { WebsocketSyncProvider, type WebsocketSyncStatus } from "./websocket-sync";
import { migrateLegacyFieldReferences } from "../domain/state-migrations";
import type { PresenceUser } from "../domain/presence";
import {
  createWorkspaceTemplateState,
  workspaceTemplateIdFromUrl,
} from "../domain/workspace-templates";
import { ensureWorkspaceShareKeys, workspaceShareKeysFromUrl } from "../domain/share";
import { deriveSyncStatus, type SyncStatusView } from "../domain/sync-status";
import {
  loadRemoteRoomSnapshot,
  remoteAccessFromUrl,
  saveRemotePollVote,
  saveRemoteRoomSnapshot,
} from "./remote-persistence";

type Listener = (state: SyncrelState) => void;
type PresenceListener = (activeUserCount: number) => void;
type PresenceUsersListener = (users: PresenceUser[]) => void;
type SyncStatusListener = (status: SyncStatusView) => void;
type WebrtcStatusEvent = { connected: boolean };
interface WebrtcEventSource {
  connected: boolean;
  on(event: "status", listener: (event: WebrtcStatusEvent) => void): void;
  on(event: "peers", listener: () => void): void;
  off(event: "status", listener: (event: WebrtcStatusEvent) => void): void;
  off(event: "peers", listener: () => void): void;
}
interface SyncrelStoreOptions {
  readOnly?: boolean;
}

interface SetStateOptions {
  allowReadOnlyWrite?: boolean;
}

const ROOT_KEY = "state";
const REMOTE_SNAPSHOT_DELAY = 8000;
const asWebrtcEventSource = (provider: WebrtcProvider | null): WebrtcEventSource | null =>
  provider as unknown as WebrtcEventSource | null;

export class SyncrelStore {
  private readonly doc: Y.Doc;
  private readonly root: Y.Map<unknown>;
  private readonly persistence: IndexeddbPersistence;
  private readonly webrtc: WebrtcProvider | null;
  private readonly awareness: Awareness | null;
  private readonly websocket: WebsocketSyncProvider | null;
  private readonly undoManager: Y.UndoManager;
  private readOnly: boolean;
  private readonly listeners = new Set<Listener>();
  private readonly presenceListeners = new Set<PresenceListener>();
  private readonly presenceUserListeners = new Set<PresenceUsersListener>();
  private readonly syncStatusListeners = new Set<SyncStatusListener>();
  private readonly frameworkManager = new FrameworkManager();
  private readonly localPresence = createLocalPresence();
  private snapshotTimer: number | null = null;
  private remoteSnapshotTimer: number | null = null;
  private browserOnline = typeof navigator === "undefined" ? true : navigator.onLine;
  private webrtcConnected = false;
  private websocketStatus: WebsocketSyncStatus = "closed";
  private unsubscribeWebsocketStatus: (() => void) | null = null;
  private unsubscribeWebsocketPresence: (() => void) | null = null;

  private readonly onPresenceChange = (): void => {
    this.emitPresence();
    this.emitPresenceUsers();
    this.emitSyncStatus();
  };

  private readonly onWebrtcStatus = (event: WebrtcStatusEvent): void => {
    this.webrtcConnected = event.connected;
    this.emitSyncStatus();
  };

  private readonly onWebrtcPeers = (): void => this.emitSyncStatus();

  private readonly onOnlineChange = (): void => {
    this.browserOnline = typeof navigator === "undefined" ? true : navigator.onLine;
    this.emitSyncStatus();
  };

  private constructor(
    doc: Y.Doc,
    persistence: IndexeddbPersistence,
    webrtc: WebrtcProvider | null,
    websocket: WebsocketSyncProvider | null,
    options: SyncrelStoreOptions = {},
  ) {
    this.doc = doc;
    this.root = this.doc.getMap("syncrel");
    this.persistence = persistence;
    this.webrtc = webrtc;
    this.awareness = webrtc?.awareness ?? null;
    this.websocket = websocket;
    this.readOnly = options.readOnly === true;
    const eventedWebrtc = asWebrtcEventSource(webrtc);
    this.webrtcConnected = eventedWebrtc?.connected ?? false;
    this.websocketStatus = websocket?.getStatus() ?? "closed";
    this.undoManager = new Y.UndoManager(this.root, { captureTimeout: 0 });
    this.root.observe(() => {
      this.updateLocalPresence();
      this.emit();
    });
    this.updateLocalPresence();
    this.awareness?.on("change", this.onPresenceChange);
    eventedWebrtc?.on("status", this.onWebrtcStatus);
    eventedWebrtc?.on("peers", this.onWebrtcPeers);
    this.unsubscribeWebsocketStatus = this.websocket?.subscribeStatus((status) => {
      this.websocketStatus = status;
      this.emitSyncStatus();
    }) ?? null;
    this.unsubscribeWebsocketPresence = this.websocket?.subscribePresence(() => {
      this.emitPresence();
      this.emitPresenceUsers();
      this.emitSyncStatus();
    }) ?? null;
    if (typeof window.addEventListener === "function") {
      window.addEventListener("online", this.onOnlineChange);
      window.addEventListener("offline", this.onOnlineChange);
    }
  }

  static async create(room = roomFromUrl(), options: SyncrelStoreOptions = {}): Promise<SyncrelStore> {
    const doc = new Y.Doc();
    const persistence = new IndexeddbPersistence(`syncrel:${room}`, doc);
    const webrtc = createWebrtcProvider(room, doc);
    const websocket = createWebsocketProvider(room, doc);
    const store = new SyncrelStore(doc, persistence, webrtc, websocket, options);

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

    const shareKeys = workspaceShareKeysFromUrl();
    const remoteAccess = remoteAccessFromUrl();
    const remoteSnapshot = await loadRemoteRoomSnapshot(room, remoteAccess);
    if (!store.root.has(ROOT_KEY)) {
      const localSnapshot = await loadLatestSnapshot(room);
      const snapshot = newestSnapshot(remoteSnapshot, localSnapshot);
      const templateId = workspaceTemplateIdFromUrl();
      const seed = templateId ? createWorkspaceTemplateState(templateId, room) : createSeedState();
      store.commitState(ensureWorkspaceShareKeys(snapshot ?? { ...seed, workspace: { ...seed.workspace, room } }, shareKeys));
    } else {
      const state = store.getState();
      const secured = ensureWorkspaceShareKeys(newestSnapshot(remoteSnapshot, state) ?? state, shareKeys);
      if (secured !== state) store.commitState(secured);
    }
    store.undoManager.clear();

    return store;
  }

  getState(): SyncrelState {
    const value = this.root.get(ROOT_KEY);
    if (value && typeof value === "object") return migrateLegacyFieldReferences(value as SyncrelState);
    return createSeedState();
  }

  setReadOnly(readOnly: boolean): void {
    this.readOnly = readOnly;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => this.listeners.delete(listener);
  }

  activeUserCount(): number {
    if (this.websocket) return Math.max(1, this.websocket.presenceUsers().length);
    return Math.max(1, this.awareness?.getStates().size ?? 1);
  }

  presenceUsers(): PresenceUser[] {
    return this.websocket?.presenceUsers() ?? [];
  }

  subscribePresence(listener: PresenceListener): () => void {
    this.presenceListeners.add(listener);
    listener(this.activeUserCount());
    return () => this.presenceListeners.delete(listener);
  }

  subscribePresenceUsers(listener: PresenceUsersListener): () => void {
    this.presenceUserListeners.add(listener);
    listener(this.presenceUsers());
    return () => this.presenceUserListeners.delete(listener);
  }

  syncStatus(): SyncStatusView {
    const transportEnabled = this.webrtc !== null || this.websocket !== null;
    const connected = this.webrtcConnected || this.websocketStatus === "open";
    const connecting = transportEnabled && !connected && (
      this.webrtc !== null || this.websocketStatus === "connecting"
    );
    return deriveSyncStatus({
      transportEnabled,
      online: this.browserOnline,
      connected,
      connecting,
      activeUserCount: this.activeUserCount(),
    });
  }

  subscribeSyncStatus(listener: SyncStatusListener): () => void {
    this.syncStatusListeners.add(listener);
    listener(this.syncStatus());
    return () => this.syncStatusListeners.delete(listener);
  }

  setState(state: SyncrelState, options: SetStateOptions = {}): void {
    if (this.readOnly && !options.allowReadOnlyWrite) return;
    this.commitState(state);
  }

  private commitState(state: SyncrelState): void {
    this.root.set(ROOT_KEY, state);
    this.queueSnapshot();
  }

  select(entityId: string | null): void {
    this.setState(selectEntity(this.getState(), entityId), {
      allowReadOnlyWrite: true,
    });
  }

  patchEntity(entityId: string, patch: EntityPatch): void {
    this.setState(patchEntity(this.getState(), entityId, patch));
  }

  renameWorkspace(name: string): void {
    this.setState(renameWorkspace(this.getState(), name));
  }

  moveEntity(entityId: string, position: { x: number; y: number }): void {
    this.setState(moveEntity(this.getState(), entityId, position));
  }

  setEntityHorizon(entityId: string, horizon: string): void {
    this.setState(setEntityHorizon(this.getState(), entityId, horizon));
  }

  addEntity(input: EntityInput = {}): void {
    this.setState(addEntity(this.getState(), input));
  }

  removeEntity(entityId: string): void {
    this.setState(removeEntity(this.getState(), entityId));
  }

  linkEntities(input: RelationInput): void {
    this.setState(linkEntities(this.getState(), input));
  }

  selectRelation(relationId: string | null): void {
    this.setState(selectRelation(this.getState(), relationId));
  }

  patchRelation(relationId: string, patch: RelationPatch): void {
    this.setState(patchRelation(this.getState(), relationId, patch));
  }

  removeRelation(relationId: string): void {
    this.setState(removeRelation(this.getState(), relationId));
  }

  addSpecPoll(entityId: string): void {
    this.setState(addSpecPoll(this.getState(), entityId));
  }

  patchSpecPollQuestion(entityId: string, pollId: string, question: string): void {
    this.setState(patchSpecPollQuestion(this.getState(), entityId, pollId, question));
  }

  patchSpecPollOption(entityId: string, pollId: string, optionId: string, label: string): void {
    this.setState(patchSpecPollOption(this.getState(), entityId, pollId, optionId, label));
  }

  addSpecPollOption(entityId: string, pollId: string): void {
    this.setState(addSpecPollOption(this.getState(), entityId, pollId));
  }

  removeSpecPollOption(entityId: string, pollId: string, optionId: string): void {
    this.setState(removeSpecPollOption(this.getState(), entityId, pollId, optionId));
  }

  removeSpecPoll(entityId: string, pollId: string): void {
    this.setState(removeSpecPoll(this.getState(), entityId, pollId));
  }

  voteSpecPoll(entityId: string, pollId: string, optionId: string, viewerId: string): void {
    this.setState(voteSpecPoll(this.getState(), entityId, pollId, optionId, viewerId), {
      allowReadOnlyWrite: true,
    });
    const state = this.getState();
    void saveRemotePollVote(state.workspace.room, { entityId, pollId, optionId, viewerId }, remoteAccessFromUrl());
  }

  addChatMessage(input: ChatMessageInput): void {
    this.setState(addChatMessage(this.getState(), input));
  }

  addSchemaField(input: SchemaFieldInput): void {
    this.setState(addSchemaField(this.getState(), input));
  }

  applyFramework(templateId: FrameworkId): void {
    this.setState(this.frameworkManager.applyTemplate(this.getState(), templateId));
  }

  enableFramework(templateId: FrameworkId): void {
    this.setState(this.frameworkManager.enableTemplate(this.getState(), templateId));
  }

  removeFramework(templateId: FrameworkId): void {
    this.setState(this.frameworkManager.removeTemplate(this.getState(), templateId));
  }

  markFrameworkWelcomeSeen(templateId: FrameworkId): void {
    this.setState(markFrameworkWelcomeSeen(this.getState(), templateId));
  }

  exportLinear(entityIds: string[]): string {
    return JSON.stringify(exportLinearIssues(this.getState(), entityIds), null, 2);
  }

  exportCsv(entityIds: string[]): string {
    return exportGridCsv(this.getState(), entityIds);
  }

  importCsv(csv: string): void {
    this.setState(importGridCsv(this.getState(), csv));
  }

  undo(): void {
    if (this.readOnly) return;
    this.undoManager.undo();
    this.queueSnapshot();
  }

  redo(): void {
    if (this.readOnly) return;
    this.undoManager.redo();
    this.queueSnapshot();
  }

  destroy(): void {
    if (this.snapshotTimer) window.clearTimeout(this.snapshotTimer);
    if (this.remoteSnapshotTimer) window.clearTimeout(this.remoteSnapshotTimer);
    this.undoManager.destroy();
    this.awareness?.off("change", this.onPresenceChange);
    const eventedWebrtc = asWebrtcEventSource(this.webrtc);
    eventedWebrtc?.off("status", this.onWebrtcStatus);
    eventedWebrtc?.off("peers", this.onWebrtcPeers);
    this.unsubscribeWebsocketStatus?.();
    this.unsubscribeWebsocketPresence?.();
    if (typeof window.removeEventListener === "function") {
      window.removeEventListener("online", this.onOnlineChange);
      window.removeEventListener("offline", this.onOnlineChange);
    }
    this.persistence.destroy();
    this.webrtc?.destroy();
    this.websocket?.destroy();
    this.doc.destroy();
    this.listeners.clear();
    this.presenceListeners.clear();
    this.presenceUserListeners.clear();
    this.syncStatusListeners.clear();
  }

  private emit(): void {
    const state = this.getState();
    for (const listener of this.listeners) listener(state);
  }

  private emitPresence(): void {
    const count = this.activeUserCount();
    for (const listener of this.presenceListeners) listener(count);
  }

  private emitPresenceUsers(): void {
    const users = this.presenceUsers();
    for (const listener of this.presenceUserListeners) listener(users);
  }

  private emitSyncStatus(): void {
    const status = this.syncStatus();
    for (const listener of this.syncStatusListeners) listener(status);
  }

  private updateLocalPresence(): void {
    const raw = this.root.get(ROOT_KEY) as SyncrelState | undefined;
    const selectedEntityId = raw?.workspace?.selectedEntityId ?? null;
    const presence: PresenceUser = {
      ...this.localPresence,
      selectedEntityId,
      updatedAt: Date.now(),
    };
    this.awareness?.setLocalStateField("syncrel", presence);
    this.websocket?.setLocalPresence(presence);
  }

  private queueSnapshot(): void {
    if (this.snapshotTimer) window.clearTimeout(this.snapshotTimer);
    this.snapshotTimer = window.setTimeout(() => {
      const state = this.getState();
      void saveSnapshot(state.workspace.room, state);
    }, 400);
    if (!this.readOnly) this.queueRemoteSnapshot();
  }

  private queueRemoteSnapshot(): void {
    if (this.remoteSnapshotTimer) window.clearTimeout(this.remoteSnapshotTimer);
    this.remoteSnapshotTimer = window.setTimeout(() => {
      const state = this.getState();
      void saveRemoteRoomSnapshot(state);
    }, REMOTE_SNAPSHOT_DELAY);
  }
}

const newestSnapshot = (
  first: SyncrelState | null | undefined,
  second: SyncrelState | null | undefined,
): SyncrelState | null => {
  if (!first) return second ?? null;
  if (!second) return first;
  return first.workspace.updatedAt >= second.workspace.updatedAt ? first : second;
};

interface PresenceProfile {
  id: string;
  name: string;
  color: string;
}

const PRESENCE_PROFILE_KEY = "syncrel:presence-profile";
const PRESENCE_COLORS = ["#2563eb", "#059669", "#d97706", "#dc2626", "#7c3aed", "#0891b2"];

const createLocalPresence = (): PresenceUser => {
  const stored = readPresenceProfile();
  const profileId = stored?.id ?? createPresenceId();
  const profile: PresenceProfile = {
    id: profileId,
    name: stored?.name ?? `Guest ${profileId.slice(-4).toUpperCase()}`,
    color: stored?.color ?? presenceColor(profileId),
  };
  writePresenceProfile(profile);
  return {
    ...profile,
    id: createPresenceId(),
    selectedEntityId: null,
    updatedAt: Date.now(),
    local: true,
  };
};

const readPresenceProfile = (): PresenceProfile | null => {
  try {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(PRESENCE_PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PresenceProfile>;
    if (
      typeof parsed.id === "string" &&
      typeof parsed.name === "string" &&
      typeof parsed.color === "string" &&
      isPresenceColor(parsed.color)
    ) {
      return { id: parsed.id, name: parsed.name, color: parsed.color };
    }
  } catch {
    return null;
  }
  return null;
};

const writePresenceProfile = (profile: PresenceProfile): void => {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(PRESENCE_PROFILE_KEY, JSON.stringify(profile));
    }
  } catch {
    // Presence identity is cosmetic; storage failures should never block a room.
  }
};

const createPresenceId = (): string => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `p-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
};

const presenceColor = (id: string): string => {
  const hash = Array.from(id).reduce((total, char) => total + char.charCodeAt(0), 0);
  return PRESENCE_COLORS[hash % PRESENCE_COLORS.length];
};

const isPresenceColor = (color: string): boolean => /^#[0-9a-fA-F]{6}$/.test(color);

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
  const room = "syncrel-start";
  url.searchParams.set("room", room);
  window.history.replaceState(null, "", url.toString());
  return room;
};
