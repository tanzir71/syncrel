// The viewer's state: which plan is open, where it came from, and what the person is looking at.
// One small store with plain objects; the shell re-renders the parts a change touches.

import type { EntityType } from "../domain/types";
import type { Commit, Snapshot, VersionDiff } from "../model/history";
import type { ReviewItem, SeenPlan } from "../model/review";
import type { PlanGraph } from "../model/types";

export type LensId = "map" | "fields" | "roadmap" | "spec" | "progress";

export const LENS_IDS: readonly LensId[] = ["map", "fields", "roadmap", "spec", "progress"];

export const isLensId = (value: unknown): value is LensId => LENS_IDS.includes(value as LensId);

/** How the map arranges cards. */
export type MapLayout = "free" | "matrix";

export type SourceKind = "folder" | "github" | "example" | "drop";

/** Where the open plan came from. */
export interface SourceInfo {
  kind: SourceKind;
  /** The repository or folder name, shown after the plan name in mono. */
  repo?: string;
  /** The branch, when known (from `.git/HEAD` or the GitHub ref). */
  branch?: string;
  readOnly: boolean;
  /** Why the plan can't be edited, for the read-only banner. */
  readOnlyReason?: string;
}

/**
 * "idle": no plan is open. "example": an example plan, whose changes stay in this tab.
 */
export type SyncStatus = "idle" | "loading" | "watching" | "writing" | "read-only" | "offline" | "example";

export interface SyncState {
  status: SyncStatus;
  /** When the files last changed (ms since epoch), for "updated 4s ago". */
  updatedAt: number | null;
  /** Who made the last change, when Syncrel knows: "You" after its own write. */
  author?: string;
}

/** The dock's tools: select cards, move around with the hand, or connect two cards. */
export type MapTool = { kind: "select" } | { kind: "hand" } | { kind: "connect"; from: string | null };

export const SELECT_TOOL: MapTool = { kind: "select" };

/** Trace a path: the card traced and whether playback is running. The step is the selected card's place on the path. */
export interface TraceState {
  cardId: string;
  playing: boolean;
}

/** An edit that did not save, in plain words, with a way to try it again. */
export interface Notice {
  message: string;
  retry: boolean;
}

/** What changed since the person last looked: the snapshot and the changes from it. */
export interface ReviewState {
  seen: SeenPlan;
  items: ReviewItem[];
}

/** One file the agent changed while the plan was open: "19:58 plan.md · added a link". */
/** The plan's saved versions and its commits, newest first, for the history panel. */
export interface VersionsState {
  snapshots: readonly Snapshot[];
  commits: readonly Commit[];
}

/** Two versions compared on the map (screen 12). */
export interface CompareState {
  /** The version on the map: null for the plan as it is now. */
  viewing: number | null;
  /** The version it is compared with. */
  base: number;
  diff: VersionDiff;
  /** The two versions as the banner names them, such as "19:59" and "19:41". */
  viewingLabel: string;
  baseLabel: string;
  /** Something brought in, shown on the map until it is saved (base and viewing are unused). */
  /** An import under review; `phases` counts the phases it adds, which the map doesn't show. */
  importing?: { name: string; mode: "add" | "replace"; phases?: number };
}

export interface AgentWrite {
  at: number;
  path: string;
  words: string;
}

export interface AppState {
  graph: PlanGraph | null;
  source: SourceInfo | null;
  lens: LensId;
  /** The selected card's id. */
  selected: string | null;
  /** Card types switched off in the legend. */
  hidden: readonly EntityType[];
  layout: MapLayout;
  sync: SyncState;
  /** Why the plan could not be opened, in plain words. */
  error: string | null;
  /** An edit that did not save. */
  notice: Notice | null;
  /** The map's tool, from the dock or a shortcut. */
  tool: MapTool;
  /** The card type added last, for N. */
  lastType: EntityType;
  /** How many of the person's edits can be undone and redone. */
  history: { undo: number; redo: number };
  /** The person chose Start blank on an empty plan, so the first-run picker stays away. */
  startBlank: boolean;
  /** The map is split with its Mermaid source. */
  sourceOpen: boolean;
  /** Tracing a card's path on the map, or null. */
  trace: TraceState | null;
  /** Changes since the person last looked; null until the snapshot loads. */
  review: ReviewState | null;
  /** The agent panel shows in place of the inspector. */
  agentOpen: boolean;
  /** What the agent wrote while the plan was open, oldest first. */
  agentWrites: readonly AgentWrite[];
  /** The history panel shows in place of the inspector. */
  historyOpen: boolean;
  /** Saved versions and commits; null until the history panel first opens. */
  versions: VersionsState | null;
  /** Two versions compared on the map, or null. */
  compare: CompareState | null;
  /** What the Share menu just copied, said on its button for a moment. */
  copied: "link" | "mermaid" | null;
}

export const initialState = (patch: Partial<AppState> = {}): AppState => ({
  graph: null,
  source: null,
  lens: "map",
  selected: null,
  hidden: [],
  layout: "free",
  sync: { status: "loading", updatedAt: null },
  error: null,
  notice: null,
  tool: SELECT_TOOL,
  lastType: "feature",
  history: { undo: 0, redo: 0 },
  startBlank: false,
  sourceOpen: false,
  trace: null,
  review: null,
  agentOpen: false,
  agentWrites: [],
  historyOpen: false,
  versions: null,
  compare: null,
  copied: null,
  ...patch,
});

export type Listener = (state: AppState, previous: AppState) => void;

export interface Store {
  get(): AppState;
  set(patch: Partial<AppState>): void;
  subscribe(listener: Listener): () => void;
}

export const createStore = (initial: AppState = initialState()): Store => {
  let state = initial;
  const listeners = new Set<Listener>();
  return {
    get: () => state,
    set(patch) {
      const previous = state;
      state = { ...state, ...patch };
      for (const listener of listeners) listener(state, previous);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
};
