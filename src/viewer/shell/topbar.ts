// The top bar (screen 01): logo, the plan name menu, lens tabs with counts, the sync pill,
// Share and search. 48px high.

import type { AppState, SourceInfo, SyncState } from "../../store/app-state";
import { renderBuildStamp } from "../ui/build-stamp";
import { LENSES, avatar, button, kbd, lensTab } from "../ui/controls";
import { attrs, esc } from "../ui/html";
import { icon } from "../ui/icons";
import { isMac, searchKeys } from "./shortcuts";
import { lensCounts, planPeople, timeAgo } from "./summary";
import { agentName } from "../review/changes";

/** The Syncrel mark: an ink square with a white corner triangle, as in the favicon. */
export const logoMark = (size = 22): string =>
  `<svg class="logo-mark" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect width="64" height="64"/><path d="M8 9H56L8 57Z"/></svg>`;

/** "acme-app · main", shown in mono after the plan name. */
export const sourceLabel = (source: SourceInfo | null, repo?: string): string =>
  [source?.repo ?? repo, source?.branch].filter(Boolean).join(" · ");

const SOURCE_KIND_LABEL: Record<SourceInfo["kind"], string> = {
  folder: "A folder on this computer",
  github: "A public GitHub repository",
  example: "An example plan",
  drop: "Files you dropped here",
};

const planMenu = (state: AppState): string => {
  if (!state.graph) {
    return `<button type="button" class="plan-menu-button" data-action="open-plan"><span class="plan-name">Open a plan</span></button>`;
  }
  const name = state.graph?.meta.name || "Untitled plan";
  const where = sourceLabel(state.source, state.graph?.meta.repo);
  const kind = state.source ? SOURCE_KIND_LABEL[state.source.kind] : "";
  return `<div class="plan-menu" data-menu-root>
    <button${attrs({
      type: "button",
      class: "plan-menu-button",
      "data-action": "plan-menu",
      "aria-haspopup": "menu",
      "aria-expanded": "false",
      "aria-controls": "plan-menu",
    })}><span class="plan-name">${esc(name)}</span>${
      where ? `<span class="plan-source">${esc(where)}</span>` : ""
    }${icon("chevronDown", { size: 14 })}</button>
    <div class="menu" id="plan-menu" role="menu" aria-label="Plan" hidden>
      <div class="menu-header">
        <span class="menu-title">${esc(name)}</span>
        ${kind ? `<span class="menu-caption">${esc(kind)}</span>` : ""}
      </div>
      <button type="button" class="menu-item" role="menuitem" data-action="open-plan">${icon("outline", { size: 14 })}<span>Open another plan</span></button>
      <button type="button" class="menu-item" role="menuitem" data-action="transfer">${icon("download", { size: 14 })}<span>Import and export…</span></button>
      <div class="menu-footer">${renderBuildStamp()}</div>
    </div>
  </div>`;
};

const COPIED_WORDS = { link: "Link copied", mermaid: "Mermaid copied" } as const;

/** Share: a view link when the plan can be opened from a link, Mermaid, and the exports. */
const shareMenu = (state: AppState): string => {
  const linkable = state.source?.kind === "github" || state.source?.kind === "example";
  const item = (action: string, glyph: Parameters<typeof icon>[0], words: string) =>
    `<button type="button" class="menu-item" role="menuitem" data-action="${action}">${icon(glyph, { size: 14 })}<span>${words}</span></button>`;
  const copied = state.copied ? COPIED_WORDS[state.copied] : null;
  return `<div class="share-menu" data-menu-root>
    ${button({
      label: copied ?? "Share",
      kind: "primary",
      icon: copied ? "check" : "share",
      attrs: { "data-action": "share-menu", "aria-haspopup": "menu", "aria-expanded": "false", "aria-controls": "share-menu" },
    })}
    <span class="sr-only" role="status">${copied ? `${copied}.` : ""}</span>
    <div class="menu" id="share-menu" role="menu" aria-label="Share" hidden>
      ${
        linkable
          ? item("copy-view-link", "link", "Copy view link")
          : `<p class="menu-note">View links need the plan on GitHub: push .syncrel/ to a public repo and open it from there. Until then, send an export.</p>`
      }
      ${item("copy-mermaid", "code", "Copy Mermaid")}
      ${item("transfer", "download", "Export…")}
    </div>
  </div>`;
};

const SYNC_WORDS: Record<SyncState["status"], string> = {
  idle: "",
  loading: "Opening",
  watching: "Watching",
  writing: "Your agent is writing…",
  "read-only": "Read-only",
  offline: "Can't reach the folder",
  example: "Example plan",
};

/** The words after the status: "updated 4s ago". */
export const syncDetail = (sync: SyncState, now: number = Date.now()): string => {
  if (sync.status === "example") return "changes stay in this tab";
  return sync.updatedAt !== null && (sync.status === "watching" || sync.status === "read-only")
    ? `updated ${timeAgo(sync.updatedAt, now)}`
    : "";
};

/** The full sentence, for screen readers and the tooltip. */
export const syncSentence = (sync: SyncState, now: number = Date.now()): string => {
  const detail = syncDetail(sync, now);
  const words = sync.status === "watching" ? "Watching .syncrel/" : SYNC_WORDS[sync.status];
  return detail ? `${words} · ${detail}` : words;
};

/** The sync state; it opens the history panel (screen 12). */
export const syncPill = (sync: SyncState, historyOpen = false): string => {
  const mark =
    sync.status === "read-only"
      ? icon("lock", { size: 14 })
      : sync.status === "offline"
        ? icon("blocked", { size: 14 })
        : `<span class="sync-dot" aria-hidden="true"></span>`;
  const detail = syncDetail(sync);
  return `<button${attrs({
    type: "button",
    class: "sync-pill",
    "data-sync": sync.status,
    "data-action": "history",
    "aria-expanded": String(historyOpen),
    title: `${syncSentence(sync)}. Open the history.`,
  })}>
    ${mark}<span class="sr-only">History: </span><span class="sync-state" role="status">${esc(SYNC_WORDS[sync.status])}</span><span class="sync-time">${esc(detail)}</span>
  </button>`;
};

/** The agent beside the people (screen 09): opens the agent panel, with the count of changes to look at. */
export const agentButton = (state: AppState): string => {
  if (!state.graph) return "";
  const name = agentName(state.graph);
  const count = state.review?.items.length ?? 0;
  const label = count > 0 ? `${name}: ${count} ${count === 1 ? "change" : "changes"} since you looked` : `${name}: nothing new since you looked`;
  return `<button${attrs({
    type: "button",
    class: "agent-button",
    "data-action": "agent",
    "aria-pressed": String(state.agentOpen),
    "aria-label": label,
    title: label,
  })}><span class="agent-avatar" aria-hidden="true">${icon("sparkle", { size: 14 })}</span>${
    count > 0 ? `<span class="agent-badge" aria-hidden="true">${count}</span>` : ""
  }</button>`;
};

const searchButton = (): string =>
  `<button${attrs({
    type: "button",
    class: "search-button",
    "data-action": "search",
    "aria-keyshortcuts": isMac() ? "Meta+K" : "Control+K",
  })}>${icon("search", { size: 14 })}<span>Search</span>${kbd(searchKeys())}</button>`;

export const topBar = (state: AppState): string => {
  const counts = state.graph ? lensCounts(state.graph) : null;
  const people = state.graph ? planPeople(state.graph).slice(0, 3) : [];
  return `<div class="topbar-start">
      <a class="brand" href="../" aria-label="Syncrel home">${logoMark()}<span class="brand-name">Syncrel</span></a>
      <span class="bar-divider" aria-hidden="true"></span>
      ${planMenu(state)}
    </div>
    <div class="lens-tabs" role="tablist" aria-label="Views of the plan">${LENSES.map((lens) =>
      lensTab({
        lens: lens.id,
        active: state.lens === lens.id,
        count: counts?.[lens.id],
        attrs: { id: `lens-tab-${lens.id}`, "aria-controls": "workspace" },
      }),
    ).join("")}</div>
    <div class="topbar-end">
      ${people.length || state.graph ? `<span class="people">${people.map((name) => avatar({ name })).join("")}${agentButton(state)}</span>` : ""}
      ${state.sync.status === "idle" ? "" : syncPill(state.sync, state.historyOpen)}
      ${state.graph ? shareMenu(state) : ""}
      ${searchButton()}
    </div>`;
};
