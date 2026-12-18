// The history panel (screen 12, Figma 43:3265): every saved version and commit, newest first and
// grouped by day. Choosing a version compares the map with it; View puts a version on the map.
// It takes the inspector's place, opened from the sync pill. A lazy chunk: it loads on first open.

import { type Commit, type Snapshot, clockLabel, countsText, dayLabel, versionLabel } from "../../model/history";
import type { AppState } from "../../store/app-state";
import { isEditable } from "../shell/banner";
import { avatar } from "../ui/controls";
import { attrs, cx, esc } from "../ui/html";
import { icon } from "../ui/icons";

export interface HistoryActions {
  /** Compares the version on the map with this one. */
  compareWith(id: number): void;
  /** Puts this version on the map. */
  view(id: number): void;
  /** Writes a version back as a new change; resolves whether it was saved. */
  restore(id: number): Promise<boolean>;
  close(): void;
}

export interface HistoryPanelOptions {
  now?: () => number;
}

export interface HistoryPanel {
  element: HTMLElement;
  update(state: AppState): void;
}

type Entry = { kind: "snapshot"; ts: number; snapshot: Snapshot } | { kind: "commit"; ts: number; commit: Commit };

const avatarFor = (author: string): string =>
  author.toLowerCase() === "you"
    ? avatar({ name: "You", initials: "Y", className: "history-avatar" })
    : /\b(code|codex|agent|claude|gpt|copilot|cursor|gemini|aider)\b/i.test(author)
      ? `<span class="agent-avatar history-avatar" aria-hidden="true">${icon("sparkle", { size: 12 })}</span>`
      : avatar({ name: author, className: "history-avatar" });

const snapshotRow = (snapshot: Snapshot, state: AppState, newest: number | null, now: number): string => {
  const compare = state.compare;
  const viewing = compare ? (compare.viewing ?? newest) === snapshot.id : snapshot.id === newest;
  const base = compare?.base === snapshot.id;
  const label = versionLabel(snapshot.ts, now);
  const counts = countsText(snapshot.counts);
  const mark = viewing ? "Viewing" : base ? "Compared with" : "";
  const name = `${label}, ${snapshot.author}: ${snapshot.words}`;
  return `<li class="${cx("history-row", viewing && "is-viewing", base && "is-base")}" data-version="${snapshot.id}">
      ${avatarFor(snapshot.author)}
      <div class="history-text">
        <div class="history-line">
          <time class="history-time" datetime="${new Date(snapshot.ts).toISOString()}">${clockLabel(snapshot.ts)}</time>
          <span class="history-author">${esc(snapshot.author)}</span>
          ${mark ? `<span class="history-mark">${mark}</span>` : ""}
          ${
            viewing
              ? ""
              : `<button${attrs({ type: "button", class: "history-view", "data-view-version": snapshot.id, "aria-label": `View ${name}` })}>View</button>`
          }
        </div>
        ${
          viewing
            ? `<p class="history-words">${esc(snapshot.words)}</p>`
            : `<button${attrs({
                type: "button",
                class: "history-words history-compare",
                "data-compare-version": snapshot.id,
                "aria-pressed": String(base),
                "aria-label": `Compare with ${name}`,
              })}>${esc(snapshot.words)}</button>`
        }
        <p class="history-meta"><span class="history-kind">snapshot</span>${counts ? ` <span class="history-counts">${esc(counts)}</span>` : ""}</p>
      </div>
    </li>`;
};

const commitRow = (commit: Commit): string => {
  const short = commit.hash.slice(0, 7);
  const id = commit.url
    ? `<a class="history-kind history-link" href="${esc(commit.url)}" target="_blank" rel="noopener noreferrer" aria-label="Commit ${short} on GitHub">commit ${short}</a>`
    : `<span class="history-kind">commit ${short}</span>`;
  return `<li class="history-row is-commit">
      ${avatarFor(commit.author)}
      <div class="history-text">
        <div class="history-line">
          <time class="history-time" datetime="${new Date(commit.ts).toISOString()}">${clockLabel(commit.ts)}</time>
          <span class="history-author">${esc(commit.author)}</span>
        </div>
        <p class="history-words">${esc(commit.message)}</p>
        <p class="history-meta">${id}</p>
      </div>
    </li>`;
};

/** The panel's body: the versions and commits grouped by day, newest first. */
export const historyListHtml = (state: AppState, now: number): string => {
  const versions = state.versions;
  if (!versions) return `<p class="history-empty">Loading history…</p>`;
  const entries: Entry[] = [
    ...versions.snapshots.map((snapshot): Entry => ({ kind: "snapshot", ts: snapshot.ts, snapshot })),
    ...versions.commits.map((commit): Entry => ({ kind: "commit", ts: commit.ts, commit })),
  ].sort((a, b) => b.ts - a.ts);
  if (entries.length === 0) return `<p class="history-empty">Versions show up here as the plan changes. Syncrel saves one each time a file in .syncrel/ changes.</p>`;
  const newest = versions.snapshots[0]?.id ?? null;
  const groups: string[] = [];
  let day = "";
  let rows: string[] = [];
  const close = () => {
    if (rows.length) groups.push(`<h3 class="history-day">${esc(day)}</h3><ul class="history-list" aria-label="${esc(day)}">${rows.join("")}</ul>`);
    rows = [];
  };
  for (const entry of entries) {
    const label = dayLabel(entry.ts, now);
    if (label !== day) {
      close();
      day = label;
    }
    rows.push(entry.kind === "snapshot" ? snapshotRow(entry.snapshot, state, newest, now) : commitRow(entry.commit));
  }
  close();
  return groups.join("");
};

const focusKey = (element: Element | null): string | null => {
  if (!(element instanceof HTMLElement)) return null;
  for (const name of ["data-compare-version", "data-view-version", "data-history-action"]) {
    const value = element.getAttribute(name);
    if (value) return `[${name}="${CSS.escape(value)}"]`;
  }
  return null;
};

export const createHistoryPanel = (actions: HistoryActions, options: HistoryPanelOptions = {}): HistoryPanel => {
  const now = options.now ?? Date.now;
  const element = document.createElement("section");
  element.className = "history-panel";
  element.setAttribute("aria-labelledby", "history-title");
  element.innerHTML = `<header class="history-head">
      <h2 class="history-title" id="history-title">History</h2>
      <p class="history-sub">git commits and agent writes</p>
    </header>
    <ul class="history-legend" aria-label="Marks on the map">
      <li><span class="history-key is-added" aria-hidden="true"></span>added</li>
      <li><span class="history-key is-changed" aria-hidden="true"></span>changed</li>
      <li><span class="history-key is-removed" aria-hidden="true"></span>removed</li>
    </ul>
    <div class="history-body" data-history-body></div>
    <footer class="history-foot"><p class="history-status" role="status"></p><p class="history-note"></p></footer>`;
  const body = element.querySelector<HTMLElement>("[data-history-body]") as HTMLElement;
  const note = element.querySelector<HTMLElement>(".history-note") as HTMLElement;
  const status = element.querySelector<HTMLElement>(".history-status") as HTMLElement;
  let state: AppState | null = null;
  let source: AppState["source"] = null;

  element.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    const compare = target.closest<HTMLElement>("[data-compare-version]")?.dataset.compareVersion;
    if (compare) {
      actions.compareWith(Number(compare));
      return;
    }
    const view = target.closest<HTMLElement>("[data-view-version]")?.dataset.viewVersion;
    if (view) actions.view(Number(view));
  });

  element.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !event.defaultPrevented) {
      event.preventDefault();
      actions.close();
    }
  });

  return {
    element,
    update(next) {
      if (next.source !== source) {
        source = next.source;
        status.textContent = "";
      }
      // A restore ends the comparison with a new version: say so.
      if (state?.compare && !next.compare && next.versions?.snapshots[0]?.words.startsWith("Restored ")) {
        status.textContent = `${next.versions.snapshots[0].words}. It is now the newest version.`;
      }
      state = next;
      const html = historyListHtml(next, now());
      if (body.dataset.html !== html) {
        const active = document.activeElement;
        const keep = active && body.contains(active) ? focusKey(active) : null;
        body.dataset.html = html;
        body.innerHTML = html;
        if (keep) (body.querySelector<HTMLElement>(keep) ?? body.querySelector<HTMLElement>("[data-compare-version]"))?.focus();
      }
      note.textContent = !isEditable(next)
        ? "This plan is read-only here, so versions can be compared but not restored."
        : next.source?.kind === "example"
          ? "Restoring puts the old version back as a new change. Changes to an example stay in this tab."
          : "Restoring writes the old version back to .syncrel/ as a new change. Git keeps both, so nothing is lost.";
    },
  };
};
