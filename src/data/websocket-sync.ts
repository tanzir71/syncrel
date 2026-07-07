import * as Y from "yjs";
import type { PresenceUser } from "../domain/presence";

export type WebsocketSyncStatus = "connecting" | "open" | "closed";
type WebsocketStatusListener = (status: WebsocketSyncStatus) => void;
type WebsocketPresenceListener = () => void;

const AWARENESS_MESSAGE_TYPE = "syncrel-awareness-v1";
const PRESENCE_STALE_MS = 30_000;
const PRESENCE_HEARTBEAT_MS = 10_000;

interface AwarenessMessage {
  type: typeof AWARENESS_MESSAGE_TYPE;
  clientId: string;
  state: PresenceUser | null;
}

/**
 * Minimal central-relay sync provider (Google-Docs-style transport).
 *
 * It connects a Y.Doc to any broadcast WebSocket relay: on connect it sends the
 * full Yjs state, then streams incremental document updates both ways. Remote
 * updates are applied with this provider as the transaction origin so they are
 * never echoed back, avoiding feedback loops.
 *
 * This is intentionally dependency-free (native WebSocket + yjs only) and is a
 * prototype of the transport. Pairing it with a granular CRDT data model — one
 * Y.Map per entity and a Y.Text per spec document — is what shrinks each update
 * to a character/field-level delta and unlocks true concurrent editing. See
 * PLAN.md ("Real-time sync architecture") for the upgrade path to the full
 * y-websocket protocol with awareness-based presence and cursors.
 */
export class WebsocketSyncProvider {
  private socket: WebSocket | null = null;
  private subscribed = false;
  private reconnectTimer: number | null = null;
  private presenceTimer: number | null = null;
  private disposed = false;
  private status: WebsocketSyncStatus = "connecting";
  private readonly statusListeners = new Set<WebsocketStatusListener>();
  private readonly presenceListeners = new Set<WebsocketPresenceListener>();
  private readonly peers = new Map<string, PresenceUser>();
  private localPresence: PresenceUser | null = null;

  private readonly onDocUpdate = (update: Uint8Array, origin: unknown): void => {
    if (origin === this) return; // don't send back what we just received
    const socket = this.socket;
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(update);
    }
  };

  constructor(
    private readonly url: string,
    private readonly room: string,
    private readonly doc: Y.Doc,
  ) {
    this.connect();
  }

  getStatus(): WebsocketSyncStatus {
    return this.status;
  }

  subscribeStatus(listener: WebsocketStatusListener): () => void {
    this.statusListeners.add(listener);
    listener(this.status);
    return () => this.statusListeners.delete(listener);
  }

  subscribePresence(listener: WebsocketPresenceListener): () => void {
    this.presenceListeners.add(listener);
    listener();
    return () => this.presenceListeners.delete(listener);
  }

  setLocalPresence(state: PresenceUser | null): void {
    this.localPresence = state ? { ...state, updatedAt: Date.now() } : null;
    this.sendPresence();
    this.emitPresence();
  }

  presenceUsers(): PresenceUser[] {
    this.pruneStalePresence();
    return [
      ...(this.localPresence && this.status === "open" ? [{ ...this.localPresence, local: true }] : []),
      ...Array.from(this.peers.values()).sort((a, b) => a.name.localeCompare(b.name)),
    ];
  }

  private connect(): void {
    if (this.disposed) return;
    this.setStatus("connecting");
    try {
      const separator = this.url.includes("?") ? "&" : "?";
      const socket = new WebSocket(`${this.url}${separator}room=${encodeURIComponent(this.room)}`);
      socket.binaryType = "arraybuffer";
      this.socket = socket;

      socket.onopen = () => {
        this.setStatus("open");
        socket.send(Y.encodeStateAsUpdate(this.doc));
        this.sendPresence();
        this.startPresenceHeartbeat();
        if (!this.subscribed) {
          this.doc.on("update", this.onDocUpdate);
          this.subscribed = true;
        }
      };

      socket.onmessage = (event: MessageEvent) => {
        if (typeof event.data === "string") {
          this.applyPresenceMessage(event.data);
          return;
        }
        if (!(event.data instanceof ArrayBuffer)) return;
        Y.applyUpdate(this.doc, new Uint8Array(event.data), this);
      };

      socket.onclose = () => {
        this.teardownSocket();
        this.setStatus("closed");
        this.scheduleReconnect();
      };

      socket.onerror = () => {
        socket.close();
      };
    } catch {
      this.socket = null;
      this.setStatus("closed");
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect(): void {
    if (this.disposed || this.reconnectTimer !== null) return;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, 2000);
  }

  private teardownSocket(): void {
    this.stopPresenceHeartbeat();
    if (this.peers.size > 0) {
      this.peers.clear();
      this.emitPresence();
    }
    if (this.subscribed) {
      this.doc.off("update", this.onDocUpdate);
      this.subscribed = false;
    }
  }

  private sendPresence(
    state: PresenceUser | null = this.localPresence,
    clientId = this.localPresence?.id ?? "",
  ): void {
    const socket = this.socket;
    if (!socket || socket.readyState !== WebSocket.OPEN) return;
    const message: AwarenessMessage = {
      type: AWARENESS_MESSAGE_TYPE,
      clientId,
      state,
    };
    socket.send(JSON.stringify(message));
  }

  private applyPresenceMessage(raw: string): void {
    let message: AwarenessMessage | null = null;
    try {
      const parsed = JSON.parse(raw) as Partial<AwarenessMessage>;
      if (parsed.type === AWARENESS_MESSAGE_TYPE && typeof parsed.clientId === "string") {
        message = parsed as AwarenessMessage;
      }
    } catch {
      return;
    }
    if (!message || !message.clientId || message.clientId === this.localPresence?.id) return;
    if (!isPresenceUser(message.state)) {
      this.peers.delete(message.clientId);
      this.emitPresence();
      return;
    }
    const isNewPeer = !this.peers.has(message.clientId);
    this.peers.set(message.clientId, {
      ...message.state,
      id: message.clientId,
      updatedAt: Date.now(),
      local: false,
    });
    if (isNewPeer) this.sendPresence();
    this.emitPresence();
  }

  private startPresenceHeartbeat(): void {
    if (this.presenceTimer !== null) return;
    this.presenceTimer = window.setInterval(() => {
      this.pruneStalePresence();
      this.sendPresence();
    }, PRESENCE_HEARTBEAT_MS);
  }

  private stopPresenceHeartbeat(): void {
    if (this.presenceTimer === null) return;
    window.clearInterval(this.presenceTimer);
    this.presenceTimer = null;
  }

  private pruneStalePresence(): void {
    const cutoff = Date.now() - PRESENCE_STALE_MS;
    let changed = false;
    for (const [clientId, state] of this.peers) {
      if (state.updatedAt < cutoff) {
        this.peers.delete(clientId);
        changed = true;
      }
    }
    if (changed) this.emitPresence();
  }

  private emitPresence(): void {
    for (const listener of this.presenceListeners) listener();
  }

  private setStatus(status: WebsocketSyncStatus): void {
    if (this.status === status) return;
    this.status = status;
    for (const listener of this.statusListeners) listener(status);
  }

  destroy(): void {
    this.disposed = true;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    const clientId = this.localPresence?.id ?? "";
    this.localPresence = null;
    this.sendPresence(null, clientId);
    this.teardownSocket();
    if (this.socket) {
      this.socket.onclose = null;
      this.socket.close();
      this.socket = null;
    }
    this.setStatus("closed");
    this.statusListeners.clear();
    this.presenceListeners.clear();
  }
}

const isPresenceUser = (value: unknown): value is PresenceUser => {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<PresenceUser>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.name === "string" &&
    typeof candidate.color === "string" &&
    /^#[0-9a-fA-F]{6}$/.test(candidate.color) &&
    (typeof candidate.selectedEntityId === "string" || candidate.selectedEntityId === null) &&
    typeof candidate.updatedAt === "number"
  );
};
