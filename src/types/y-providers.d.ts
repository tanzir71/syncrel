declare module "y-indexeddb" {
  import type * as Y from "yjs";

  export class IndexeddbPersistence {
    constructor(name: string, doc: Y.Doc);
    destroy(): void;
    on(eventName: "synced", callback: () => void): void;
  }
}

declare module "y-webrtc" {
  import type * as Y from "yjs";

  export class WebrtcProvider {
    constructor(roomName: string, doc: Y.Doc, options?: Record<string, unknown>);
    destroy(): void;
    awareness: unknown;
  }
}
