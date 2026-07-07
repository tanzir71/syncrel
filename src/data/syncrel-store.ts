import * as Y from "yjs";
import { IndexeddbPersistence } from "y-indexeddb";
import { WebrtcProvider, type Awareness } from "y-webrtc";
import { FrameworkManager } from "../domain/framework-manager";
import { exportLinearIssues } from "../domain/linear-exporter";
import { exportGridCsv, importGridCsv } from "../domain/csv";
import type {
  FrameworkId,
  RelationPatch,
  RelationType,
  SchemaField,
  SyncrelChatMessage,
  SyncrelEntity,
  SyncrelRelation,
  SyncrelState,
} from "../domain/types";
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
import { migrateStoredState, SYNCREL_GRANULAR_STORAGE_VERSION } from "../domain/state-migrations";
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

const LEGACY_ROOT_KEY = "state";
const STORAGE_VERSION_KEY = "storageVersion";
const WORKSPACE_MAP_KEY = "syncrel:workspace";
const ENTITIES_MAP_KEY = "syncrel:entities";
const ENTITY_ORDER_ARRAY_KEY = "syncrel:entity-order";
const RELATIONS_ARRAY_KEY = "syncrel:relations";
const SCHEMA_MAP_KEY = "syncrel:schema";
const CHAT_ARRAY_KEY = "syncrel:chat";
const REMOTE_SNAPSHOT_DELAY = 8000;
const asWebrtcEventSource = (provider: WebrtcProvider | null): WebrtcEventSource | null =>
  provider as unknown as WebrtcEventSource | null;

export class SyncrelStore {
  private readonly doc: Y.Doc;
  private readonly root: Y.Map<unknown>;
  private readonly workspaceMap: Y.Map<unknown>;
  private readonly entitiesMap: Y.Map<Y.Map<unknown>>;
  private readonly entityOrderArray: Y.Array<string>;
  private readonly relationsArray: Y.Array<unknown>;
  private readonly schemaMap: Y.Map<unknown>;
  private readonly chatArray: Y.Array<unknown>;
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

  private readonly onDocChange = (): void => {
    this.updateLocalPresence();
    this.emit();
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
    this.workspaceMap = this.doc.getMap(WORKSPACE_MAP_KEY);
    this.entitiesMap = this.doc.getMap(ENTITIES_MAP_KEY) as Y.Map<Y.Map<unknown>>;
    this.entityOrderArray = this.doc.getArray(ENTITY_ORDER_ARRAY_KEY);
    this.relationsArray = this.doc.getArray(RELATIONS_ARRAY_KEY);
    this.schemaMap = this.doc.getMap(SCHEMA_MAP_KEY);
    this.chatArray = this.doc.getArray(CHAT_ARRAY_KEY);
    this.persistence = persistence;
    this.webrtc = webrtc;
    this.awareness = webrtc?.awareness ?? null;
    this.websocket = websocket;
    this.readOnly = options.readOnly === true;
    const eventedWebrtc = asWebrtcEventSource(webrtc);
    this.webrtcConnected = eventedWebrtc?.connected ?? false;
    this.websocketStatus = websocket?.getStatus() ?? "closed";
    this.undoManager = new Y.UndoManager([
      this.workspaceMap,
      this.entitiesMap,
      this.entityOrderArray,
      this.relationsArray,
      this.schemaMap,
      this.chatArray,
    ], { captureTimeout: 0 });
    this.migrateLegacyStorageIfNeeded();
    this.doc.on("update", this.onDocChange);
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
    store.migrateLegacyStorageIfNeeded();

    const shareKeys = workspaceShareKeysFromUrl();
    const remoteAccess = remoteAccessFromUrl();
    const remoteSnapshot = await loadRemoteRoomSnapshot(room, remoteAccess);
    if (!store.hasPersistedState()) {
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
    const granular = this.readGranularState();
    if (granular) return migrateStoredState(granular);
    const legacy = this.readLegacyState();
    if (legacy) return migrateStoredState(legacy);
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
    this.doc.transact(() => {
      this.writeGranularState(migrateStoredState(state));
    });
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
    this.doc.off("update", this.onDocChange);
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
    const selectedEntityId = this.getState().workspace.selectedEntityId ?? null;
    const presence: PresenceUser = {
      ...this.localPresence,
      selectedEntityId,
      updatedAt: Date.now(),
    };
    this.awareness?.setLocalStateField("syncrel", presence);
    this.websocket?.setLocalPresence(presence);
  }

  private hasPersistedState(): boolean {
    return this.root.get(STORAGE_VERSION_KEY) === SYNCREL_GRANULAR_STORAGE_VERSION || this.readLegacyState() !== null;
  }

  private migrateLegacyStorageIfNeeded(): void {
    const legacy = this.readLegacyState();
    if (!legacy) return;
    if (this.root.get(STORAGE_VERSION_KEY) === SYNCREL_GRANULAR_STORAGE_VERSION) {
      this.root.delete(LEGACY_ROOT_KEY);
      return;
    }
    this.doc.transact(() => {
      this.writeGranularState(migrateStoredState(legacy));
    });
  }

  private readLegacyState(): SyncrelState | null {
    const value = this.root.get(LEGACY_ROOT_KEY);
    return value && typeof value === "object" ? value as SyncrelState : null;
  }

  private readGranularState(): SyncrelState | null {
    if (this.root.get(STORAGE_VERSION_KEY) !== SYNCREL_GRANULAR_STORAGE_VERSION) return null;
    const workspace = mapRecord(this.workspaceMap) as SyncrelState["workspace"];
    if (typeof workspace.room !== "string") return null;
    const orderedIds = this.entityOrderArray.toArray();
    const orderedEntities = orderedIds
      .map((id) => {
        const entityMap = this.entitiesMap.get(id);
        return entityMap instanceof Y.Map ? entityFromYMap(id, entityMap) : null;
      })
      .filter((entity): entity is SyncrelEntity => entity !== null);
    const orderedIdSet = new Set(orderedIds);
    const unorderedEntities = Array.from(this.entitiesMap.entries())
      .filter(([id, entityMap]) => !orderedIdSet.has(id) && entityMap instanceof Y.Map)
      .map(([id, entityMap]) => entityFromYMap(id, entityMap));
    const chat = arrayRecords<SyncrelChatMessage>(this.chatArray);
    return {
      version: 1,
      workspace,
      entities: [...orderedEntities, ...unorderedEntities],
      relations: arrayRecords<SyncrelRelation>(this.relationsArray),
      ...(chat.length > 0 ? { chat } : {}),
      schema: schemaFromYMap(this.schemaMap),
    };
  }

  private writeGranularState(state: SyncrelState): void {
    this.root.set(STORAGE_VERSION_KEY, SYNCREL_GRANULAR_STORAGE_VERSION);
    this.root.delete(LEGACY_ROOT_KEY);
    syncPlainMap(this.workspaceMap, state.workspace as unknown as Record<string, unknown>);
    syncEntityOrder(this.entityOrderArray, state.entities.map((entity) => entity.id));
    syncEntities(this.entitiesMap, state.entities);
    syncArray(this.relationsArray, state.relations);
    syncSchema(this.schemaMap, state.schema);
    syncArray(this.chatArray, state.chat ?? []);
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

const syncPlainMap = (target: Y.Map<unknown>, source: Record<string, unknown>): void => {
  for (const key of Array.from(target.keys())) {
    if (!(key in source) || source[key] === undefined) target.delete(key);
  }
  for (const [key, value] of Object.entries(source)) {
    if (value === undefined) {
      target.delete(key);
    } else {
      setMapValue(target, key, cloneJson(value));
    }
  }
};

const mapRecord = (map: Y.Map<unknown>): Record<string, unknown> => {
  const record: Record<string, unknown> = {};
  for (const [key, value] of map.entries()) record[key] = cloneJson(value);
  return record;
};

const syncArray = <T>(target: Y.Array<unknown>, values: T[]): void => {
  if (target.length > 0) target.delete(0, target.length);
  if (values.length > 0) target.insert(0, values.map(cloneJson));
};

const arrayRecords = <T>(array: Y.Array<unknown>): T[] => array.toArray().map((value) => cloneJson(value) as T);

const syncEntityOrder = (target: Y.Array<string>, ids: string[]): void => {
  if (target.length > 0) target.delete(0, target.length);
  if (ids.length > 0) target.insert(0, ids);
};

const syncEntities = (target: Y.Map<Y.Map<unknown>>, entities: SyncrelEntity[]): void => {
  const nextIds = new Set(entities.map((entity) => entity.id));
  for (const id of Array.from(target.keys())) {
    if (!nextIds.has(id)) target.delete(id);
  }
  for (const entity of entities) {
    let entityMap = target.get(entity.id);
    if (!(entityMap instanceof Y.Map)) {
      entityMap = createEntityMap();
      target.set(entity.id, entityMap);
    }
    syncEntity(entityMap, entity);
  }
};

const createEntityMap = (): Y.Map<unknown> => {
  const entityMap = new Y.Map<unknown>();
  entityMap.set("fields", new Y.Map<unknown>());
  entityMap.set("position", new Y.Map<unknown>());
  entityMap.set("doc", new Y.Text());
  entityMap.set("polls", new Y.Array<unknown>());
  return entityMap;
};

const syncEntity = (target: Y.Map<unknown>, entity: SyncrelEntity): void => {
  const scalars: Record<string, unknown> = {
    id: entity.id,
    type: entity.type,
    name: entity.name,
    status: entity.status,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  };
  for (const [key, value] of Object.entries(scalars)) setMapValue(target, key, value);
  syncPlainMap(childMap(target, "fields"), entity.fields);
  syncPlainMap(childMap(target, "position"), entity.position as unknown as Record<string, unknown>);
  syncText(childText(target, "doc"), entity.doc);
  syncArray(childArray(target, "polls"), entity.polls ?? []);
};

const entityFromYMap = (fallbackId: string, map: Y.Map<unknown>): SyncrelEntity => {
  const position = mapRecord(childMap(map, "position"));
  const polls = arrayRecords<NonNullable<SyncrelEntity["polls"]>[number]>(childArray(map, "polls"));
  return {
    id: stringValue(map.get("id"), fallbackId),
    type: stringValue(map.get("type"), "feature") as SyncrelEntity["type"],
    name: stringValue(map.get("name"), "Untitled"),
    status: stringValue(map.get("status"), "planned") as SyncrelEntity["status"],
    fields: mapRecord(childMap(map, "fields")),
    doc: childText(map, "doc").toString(),
    ...(polls.length > 0 ? { polls } : {}),
    position: {
      x: numberValue(position.x, 0),
      y: numberValue(position.y, 0),
    },
    createdAt: numberValue(map.get("createdAt"), Date.now()),
    updatedAt: numberValue(map.get("updatedAt"), Date.now()),
  };
};

const syncSchema = (target: Y.Map<unknown>, schema: SyncrelState["schema"]): void => {
  syncArray(childArray(target, "fields"), schema.fields);
  syncArray(childArray(target, "relationTypes"), schema.relationTypes);
};

const schemaFromYMap = (map: Y.Map<unknown>): SyncrelState["schema"] => ({
  fields: arrayRecords<SchemaField>(childArray(map, "fields")),
  relationTypes: arrayRecords<RelationType>(childArray(map, "relationTypes")),
});

const childMap = (parent: Y.Map<unknown>, key: string): Y.Map<unknown> => {
  const value = parent.get(key);
  if (value instanceof Y.Map) return value;
  const map = new Y.Map<unknown>();
  parent.set(key, map);
  return map;
};

const childArray = (parent: Y.Map<unknown>, key: string): Y.Array<unknown> => {
  const value = parent.get(key);
  if (value instanceof Y.Array) return value;
  const array = new Y.Array<unknown>();
  parent.set(key, array);
  return array;
};

const childText = (parent: Y.Map<unknown>, key: string): Y.Text => {
  const value = parent.get(key);
  if (value instanceof Y.Text) return value;
  const text = new Y.Text();
  parent.set(key, text);
  return text;
};

const syncText = (target: Y.Text, text: string): void => {
  if (target.toString() === text) return;
  if (target.length > 0) target.delete(0, target.length);
  if (text.length > 0) target.insert(0, text);
};

const stringValue = (value: unknown, fallback: string): string => (
  typeof value === "string" ? value : fallback
);

const numberValue = (value: unknown, fallback: number): number => (
  typeof value === "number" && Number.isFinite(value) ? value : fallback
);

const setMapValue = (target: Y.Map<unknown>, key: string, value: unknown): void => {
  if (jsonEqual(target.get(key), value)) return;
  target.set(key, value);
};

const jsonEqual = (first: unknown, second: unknown): boolean => (
  JSON.stringify(first) === JSON.stringify(second)
);

const cloneJson = <T>(value: T): T => (
  value === undefined ? value : JSON.parse(JSON.stringify(value)) as T
);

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
