// The agent panel (screen 09, Figma 31:2291): who wrote to .syncrel/, what the person asked for,
// what each file write did, and every change since the person last looked, each with Looks good
// and Send back. It takes the inspector's place while it is open. Rows the person answered stay
// in the list for the session with what became of them, until the plan changes source.

import type { ReviewItem } from "../../model/review";
import type { PlanGraph } from "../../model/types";
import type { AgentWrite, AppState } from "../../store/app-state";
import { isEditable } from "../shell/banner";
import { timeAgo } from "../shell/summary";
import { agentAvatar, button } from "../ui/controls";
import { glyph } from "../ui/glyph";
import { attrs, cx, esc } from "../ui/html";
import { icon } from "../ui/icons";
import { type ChangeWords, agentName, changeWords, clockOf, requestOf, seenScores } from "./changes";

export interface AgentPanelActions {
  /** Looks good: these changes (or all of them) count as seen. */
  approve(keys: ReadonlySet<string> | "all"): void;
  /** Adds the note to review.md, then counts the changes as seen. Resolves whether it was saved. */
  sendBack(keys: ReadonlySet<string> | "all", note: string): Promise<boolean>;
  /** Shows a card on the map, keeping the panel open. */
  show(id: string): void;
  /** Opens the Open a plan dialog, to watch another folder. */
  changeFolder(): void;
}

export interface AgentPanelOptions {
  now?: () => number;
}

export interface AgentPanel {
  element: HTMLElement;
  update(state: AppState): void;
  /** Keeps "4s ago" current. */
  tick(): void;
}

type Outcome = "approved" | "sent-back";

interface Row {
  key: string;
  item: ReviewItem;
  outcome?: Outcome;
  /** The words as they were when the row was answered: once seen, "731 → 487" has no "before". */
  words?: ChangeWords;
}

/** How long after a write the agent still counts as writing. */
const WRITING_FOR = 60_000;

const twoDigits = (value: number): string => String(value).padStart(2, "0");
const clock = (at: number): string => {
  const date = new Date(at);
  return `${twoDigits(date.getHours())}:${twoDigits(date.getMinutes())}`;
};

/** "writing to .syncrel/ · 4s ago", "wrote to .syncrel/ · 3m ago" or the newest session. */
export const agentStatus = (state: Pick<AppState, "agentWrites" | "sync" | "graph">, now: number): string => {
  const last = state.agentWrites.at(-1);
  if (last) {
    const verb = state.sync.status === "writing" || now - last.at < WRITING_FOR ? "writing to" : "wrote to";
    return `${verb} .syncrel/ · ${timeAgo(last.at, now)}`;
  }
  const session = state.graph?.log.find((entry) => entry.author.toLowerCase() !== "you");
  return session ? `Last session ${session.date}` : "No sessions in log.md yet";
};

/** "Watching acme-app/.syncrel", "Reading gh:acme/app", "Showing the example". */
const watching = (state: AppState): { label: string; path: string } => {
  const source = state.source;
  const repo = source?.repo ?? state.graph?.meta.repo ?? "";
  if (source?.kind === "github") return { label: "Reading", path: repo || "GitHub" };
  if (source?.kind === "example") return { label: "Showing", path: `example ${repo || state.graph?.meta.name || ""}`.trim() };
  if (source?.kind === "drop") return { label: "Showing", path: "dropped files" };
  return { label: "Watching", path: repo ? `${repo}/.syncrel` : ".syncrel" };
};

const markOf = (item: ReviewItem): string => {
  if (item.kind === "card-added" || item.kind === "card-changed") return glyph(item.card.type, { size: 12 });
  if (item.kind === "card-removed") return glyph(item.before.type, { size: 12 });
  return icon("link", { size: 12 });
};

const cardOf = (item: ReviewItem): string | null => (item.kind === "card-added" || item.kind === "card-changed" ? item.card.id : null);

const noteForm = (key: string, draft: string, scope: string): string => `<form class="agent-note" data-note-for="${esc(key)}">
    <label class="agent-note-label" for="agent-note-input">Your note to the agent</label>
    <textarea class="agent-note-input" id="agent-note-input" rows="3" placeholder="What should change? It goes to review.md." aria-describedby="agent-note-scope">${esc(draft)}</textarea>
    <p class="agent-note-scope" id="agent-note-scope">${esc(scope)}</p>
    <div class="agent-note-buttons">
      <button type="submit" class="btn btn-primary btn-text"><span>Send back</span></button>
      <button type="button" class="btn btn-secondary btn-text" data-agent-action="cancel-note"><span>Cancel</span></button>
    </div>
  </form>`;

const OUTCOME_WORDS: Record<Outcome, string> = { approved: "Approved", "sent-back": "Sent back · in review.md" };

const rowHtml = (row: Row, words: ChangeWords, options: { editable: boolean; note: string | null; draft: string; graph: PlanGraph }): string => {
  const card = cardOf(row.item);
  const shown = card !== null && options.graph.cards.some((entry) => entry.id === card);
  const title = shown
    ? `<button${attrs({ type: "button", class: "agent-change-title", "data-change-show": card })}>${esc(words.title)}</button>`
    : `<span class="agent-change-title">${esc(words.title)}</span>`;
  const actions = row.outcome
    ? `<p class="agent-outcome is-${row.outcome}"><span class="agent-outcome-dot" aria-hidden="true"></span>${esc(OUTCOME_WORDS[row.outcome])}</p>`
    : `<div class="agent-change-actions">
        <button${attrs({ type: "button", class: "agent-change-button", "data-change-action": "approve", "aria-label": `Looks good: ${words.title}`, title: "Looks good" })}>${icon("check", { size: 14 })}</button>${
          options.editable
            ? `<button${attrs({
                type: "button",
                class: "agent-change-button",
                "data-change-action": "send-back",
                "aria-label": `Send back: ${words.title}`,
                title: "Send back with a note",
                "aria-expanded": String(options.note === row.key),
              })}>${icon("undo", { size: 14 })}</button>`
            : ""
        }
      </div>`;
  return `<li class="${cx("agent-change", row.outcome && "is-done")}" data-change-key="${esc(row.key)}">
      <span class="agent-change-mark">${markOf(row.item)}</span>
      <div class="agent-change-text">${title}<p class="agent-change-detail">${esc(words.detail)}</p>${row.outcome ? actions : ""}</div>
      ${row.outcome ? "" : actions}
      ${options.note === row.key ? noteForm(row.key, options.draft, `About: ${words.title}`) : ""}
    </li>`;
};

const writesHtml = (writes: readonly AgentWrite[]): string =>
  writes.length
    ? `<section class="agent-section" aria-labelledby="agent-wrote-label">
        <h3 class="agent-label" id="agent-wrote-label">What it wrote</h3>
        <ul class="agent-writes">${writes
          .map((write) => `<li><time class="agent-write-time" datetime="${new Date(write.at).toISOString()}">${clock(write.at)}</time> <span>${esc(write.path)} · ${esc(write.words)}</span></li>`)
          .join("")}</ul>
      </section>`
    : "";

/** Looks for the control with this key in a re-render, to keep focus on it. */
const focusKey = (element: Element | null): string | null => {
  if (!(element instanceof HTMLElement)) return null;
  const row = element.closest<HTMLElement>("[data-change-key]")?.dataset.changeKey;
  for (const name of ["data-change-action", "data-change-show", "data-agent-action"]) {
    const value = element.getAttribute(name);
    if (value) return row ? `[data-change-key="${CSS.escape(row)}"] [${name}="${CSS.escape(value)}"]` : `[${name}="${CSS.escape(value)}"]`;
  }
  if (element.classList.contains("agent-note-input")) return ".agent-note-input";
  return element.id ? `#${CSS.escape(element.id)}` : null;
};

export const createAgentPanel = (actions: AgentPanelActions, options: AgentPanelOptions = {}): AgentPanel => {
  const now = options.now ?? Date.now;
  const element = document.createElement("section");
  element.className = "agent-panel";
  element.setAttribute("aria-labelledby", "agent-panel-name");

  let state: AppState | null = null;
  let rows: Row[] = [];
  let source: AppState["source"] = null;
  /** The row whose note box is open, "all" for the footer's, or null. */
  let note: string | null = null;
  let draft = "";
  let sending = false;
  /** Rows sent back whose note is still being written: they keep their outcome meanwhile. */
  const pending = new Set<string>();
  /** Said to screen readers after an answer: "Approved: New deliverable…". */
  let said = "";

  /** Keeps answered rows in place, adds new changes, and drops ones that went away by themselves. */
  const merge = (items: readonly ReviewItem[]): void => {
    const fresh = new Map(items.map((item) => [item.key, item]));
    const next: Row[] = [];
    for (const row of rows) {
      const item = fresh.get(row.key);
      if (item) {
        next.push(pending.has(row.key) ? { ...row, item } : { key: row.key, item });
        fresh.delete(row.key);
      } else if (row.outcome) {
        next.push(row);
      }
    }
    for (const item of fresh.values()) next.push({ key: item.key, item });
    rows = next;
    if (note !== null && note !== "all" && !rows.some((row) => row.key === note && !row.outcome)) note = null;
  };

  const render = (): void => {
    if (!state?.graph) {
      element.innerHTML = "";
      return;
    }
    const graph = state.graph;
    const editable = isEditable(state);
    const before = state.review ? seenScores(state.review.seen, graph) : {};
    const open = rows.filter((row) => !row.outcome);
    if (note === "all" && open.length === 0) note = null;
    const name = agentName(graph);
    const where = watching(state);
    const request = requestOf(graph);
    const heading =
      open.length > 0
        ? `<h3 class="agent-label" id="agent-changes-label" tabindex="-1">Changed since you looked <span class="agent-count">${open.length}</span></h3>`
        : `<h3 class="agent-label is-caught-up" id="agent-changes-label" tabindex="-1">${icon("check", { size: 12 })}<span>All caught up</span></h3>`;
    const list = rows.length
      ? `<ul class="agent-changes">${rows.map((row) => rowHtml(row, row.words ?? changeWords(row.item, graph, before), { editable, note, draft, graph })).join("")}</ul>`
      : `<p class="agent-empty">Nothing has changed since you last looked. New cards, links and scores from your agent show up here.</p>`;
    const footer =
      open.length > 0
        ? `<div class="agent-foot">
            ${note === "all" ? noteForm("all", draft, `About all ${open.length} changes`) : ""}
            <div class="agent-foot-buttons">
              ${button({ label: `Approve all ${open.length}`, kind: "primary", icon: "check", attrs: { "data-agent-action": "approve-all" } })}
              ${
                editable
                  ? button({ label: "Send back with a note", kind: "secondary", attrs: { "data-agent-action": "send-back-all", "aria-expanded": String(note === "all") } })
                  : ""
              }
            </div>
            <p class="agent-foot-note">${
              editable
                ? "Notes go to .syncrel/review.md. The agent reads it before its next step."
                : "This plan is read-only, so notes can't be written. Looks good marks a change as seen on this computer."
            }</p>
          </div>`
        : "";
    const active = document.activeElement;
    const keep = active && element.contains(active) ? focusKey(active) : null;
    const caret = active instanceof HTMLTextAreaElement && element.contains(active) ? [active.selectionStart, active.selectionEnd] : null;
    element.innerHTML = `<header class="agent-head">
        ${agentAvatar(name, "agent-avatar-panel")}
        <div class="agent-who">
          <h2 class="agent-name" id="agent-panel-name">${esc(name)}</h2>
          <p class="agent-status">${esc(agentStatus(state, now()))}</p>
        </div>
      </header>
      <div class="agent-watch">
        <span class="agent-watch-label">${esc(where.label)}</span>
        <span class="agent-path">${esc(where.path)}</span>
        <button type="button" class="agent-watch-change" data-agent-action="change-folder">Change</button>
      </div>
      <div class="agent-body">
        ${
          request
            ? `<div class="agent-request"><p class="agent-request-meta">You asked · ${esc(clockOf(request.date))}</p> <p class="agent-request-text">${esc(request.text)}</p></div>`
            : ""
        }
        ${writesHtml(state.agentWrites)}
        <section class="agent-section" aria-labelledby="agent-changes-label">${heading}${list}</section>
      </div>
      ${footer}
      <p class="sr-only" role="status">${esc(said)}</p>`;
    if (keep) {
      const target = element.querySelector<HTMLElement>(keep);
      target?.focus();
      if (caret && target instanceof HTMLTextAreaElement) target.setSelectionRange(caret[0], caret[1]);
    }
  };

  /** After a row is answered: the next open row's Looks good, or the heading when none is left. */
  const focusAfter = (key: string): void => {
    const index = rows.findIndex((row) => row.key === key);
    const next = rows.slice(index + 1).find((row) => !row.outcome) ?? rows.slice(0, index).find((row) => !row.outcome);
    const target = next
      ? element.querySelector<HTMLElement>(`[data-change-key="${CSS.escape(next.key)}"] [data-change-action="approve"]`)
      : element.querySelector<HTMLElement>("#agent-changes-label");
    target?.focus();
  };

  const wordsOf = (row: Row): ChangeWords | undefined =>
    row.words ?? (state?.graph ? changeWords(row.item, state.graph, state.review ? seenScores(state.review.seen, state.graph) : {}) : undefined);

  const settle = (keys: readonly string[], outcome: Outcome): void => {
    for (const row of rows) {
      if (!keys.includes(row.key)) continue;
      row.words = wordsOf(row);
      row.outcome = outcome;
    }
  };

  const titleOf = (key: string): string => {
    const row = rows.find((entry) => entry.key === key);
    return (row && wordsOf(row)?.title) ?? "";
  };

  const openNote = (key: string): void => {
    note = note === key ? null : key;
    draft = "";
    render();
    if (note) element.querySelector<HTMLTextAreaElement>(".agent-note-input")?.focus();
    else element.querySelector<HTMLElement>(key === "all" ? '[data-agent-action="send-back-all"]' : `[data-change-key="${CSS.escape(key)}"] [data-change-action="send-back"]`)?.focus();
  };

  const submitNote = async (): Promise<void> => {
    const key = note;
    const text = draft.trim();
    if (!key || sending) return;
    if (!text) {
      element.querySelector<HTMLTextAreaElement>(".agent-note-input")?.focus();
      return;
    }
    const keys = key === "all" ? rows.filter((row) => !row.outcome).map((row) => row.key) : [key];
    const title = key === "all" ? `${keys.length} changes` : titleOf(key);
    sending = true;
    // Marked first, so the rows keep their place once the snapshot takes them.
    settle(keys, "sent-back");
    for (const entry of keys) pending.add(entry);
    const saved = await actions.sendBack(key === "all" ? "all" : new Set(keys), text).finally(() => {
      sending = false;
      pending.clear();
    });
    if (!saved) {
      for (const row of rows) {
        if (!keys.includes(row.key) || row.outcome !== "sent-back") continue;
        delete row.outcome;
        delete row.words;
      }
      render();
      return;
    }
    note = null;
    draft = "";
    said = `Sent back: ${title}. The note is in review.md.`;
    render();
    focusAfter(keys[keys.length - 1]);
  };

  element.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    const show = target.closest<HTMLElement>("[data-change-show]");
    if (show?.dataset.changeShow) {
      actions.show(show.dataset.changeShow);
      return;
    }
    const change = target.closest<HTMLElement>("[data-change-action]");
    const key = change?.closest<HTMLElement>("[data-change-key]")?.dataset.changeKey;
    if (change && key) {
      if (change.dataset.changeAction === "approve") {
        said = `Approved: ${titleOf(key)}.`;
        settle([key], "approved");
        if (note === key) note = null;
        actions.approve(new Set([key]));
        render();
        focusAfter(key);
      } else {
        openNote(key);
      }
      return;
    }
    const action = target.closest<HTMLElement>("[data-agent-action]")?.dataset.agentAction;
    if (action === "approve-all") {
      const keys = rows.filter((row) => !row.outcome).map((row) => row.key);
      said = `Approved all ${keys.length} changes.`;
      settle(keys, "approved");
      note = null;
      actions.approve("all");
      render();
      element.querySelector<HTMLElement>("#agent-changes-label")?.focus();
    } else if (action === "send-back-all") openNote("all");
    else if (action === "cancel-note" && note) openNote(note);
    else if (action === "change-folder") actions.changeFolder();
  });

  element.addEventListener("input", (event) => {
    if ((event.target as HTMLElement).classList.contains("agent-note-input")) draft = (event.target as HTMLTextAreaElement).value;
  });

  element.addEventListener("submit", (event) => {
    event.preventDefault();
    void submitNote();
  });

  element.addEventListener("keydown", (event) => {
    if (!(event.target as HTMLElement).classList.contains("agent-note-input")) return;
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      void submitNote();
    } else if (event.key === "Escape" && note) {
      event.preventDefault();
      event.stopPropagation();
      openNote(note);
    }
  });

  return {
    element,
    update(next) {
      if (next.source !== source) {
        source = next.source;
        rows = [];
        note = null;
        draft = "";
        said = "";
      }
      state = next;
      merge(next.review?.items ?? []);
      render();
    },
    tick() {
      if (!state) return;
      const status = element.querySelector(".agent-status");
      const text = agentStatus(state, now());
      if (status && status.textContent !== text) status.textContent = text;
    },
  };
};
