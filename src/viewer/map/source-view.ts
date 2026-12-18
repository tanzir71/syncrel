// The source split (screen 08, Figma 30:1964): the Map block's Mermaid beside the canvas.
// A textarea lies over a highlighted copy of the same text, so typing works like any field
// while shape names take their type colour and arrows their relation's. What is typed saves
// to plan.md a moment after the last key; changes from the map or the agent come back in
// whenever nothing typed is waiting. Problems the parser finds show on their line.

import { fenceLineIn, relationOf, stripMermaidFences } from "../../format/mermaid";
import type { IssueSeverity } from "../../format/types";
import { SHAPE_TYPES } from "../../format/vocab";
import { type PlanEdit, setMapText } from "../../model/edits";
import type { PlanGraph } from "../../model/types";
import type { AppState } from "../../store/app-state";
import { isEditable } from "../shell/banner";
import { cx, esc } from "../ui/html";
import { icon } from "../ui/icons";

// ---------- Highlighting ----------

const LEAD_KEYWORD = /^(\s*)(flowchart|graph|classDef|class|style|linkStyle|subgraph|end|click|direction)\b(.*)$/;
const TOKEN = /("[^"]*"?)|(\bshape\s*:\s*)([A-Za-z][\w-]*)|(-\.+->|-{2,}>|-{2,}x|={2,}>)(\|[^|]*\|)?/g;

/** One line of the Map block as HTML: comments and keywords quiet, shapes in their type colour. */
export const highlightLine = (text: string): string => {
  if (text.trim().startsWith("%%")) return `<span class="src-comment">${esc(text)}</span>`;
  const keyword = LEAD_KEYWORD.exec(text);
  if (keyword) return `${esc(keyword[1])}<span class="src-keyword">${esc(keyword[2])}</span>${esc(keyword[3])}`;
  let html = "";
  let at = 0;
  for (const match of text.matchAll(TOKEN)) {
    const index = match.index ?? 0;
    html += esc(text.slice(at, index));
    if (match[1] !== undefined) html += `<span class="src-label">${esc(match[1])}</span>`;
    else if (match[3] !== undefined) {
      const type = SHAPE_TYPES[match[3]];
      html += esc(match[2]) + (type ? `<span class="src-shape tone-${type}">${esc(match[3])}</span>` : esc(match[3]));
    } else {
      html += `<span class="src-arrow is-${relationOf(match[4])}">${esc(match[4] + (match[5] ?? ""))}</span>`;
    }
    at = index + match[0].length;
  }
  return html + esc(text.slice(at));
};

// ---------- Problems and counts ----------

export interface LineIssue {
  /** The line of the block, from 1. */
  line: number;
  message: string;
  severity: IssueSeverity;
}

const lineCount = (text: string): number => (text === "" ? 0 : text.split("\n").length);

/** The plan.md problems inside the Map block (fences included), by line of the block. */
export const blockIssues = (graph: Pick<PlanGraph, "issues" | "mapText">): LineIssue[] => {
  const map = graph.mapText;
  if (!map) return [];
  const count = lineCount(map.text);
  return graph.issues
    .filter((found) => found.file === "plan.md" && found.line >= map.first - 1 && found.line <= map.first + count)
    .map((found) => ({
      line: Math.min(Math.max(found.line - map.first + 1, 1), Math.max(count, 1)),
      message: found.message,
      severity: found.severity,
    }));
};

const FENCE_MESSAGE = "This ``` line would end the map block early, so the text is not saved. Remove it to save.";

/** Problems in what is typed now: the plan's, plus a ``` line that can't be saved. */
const issuesFor = (graph: PlanGraph, text: string): LineIssue[] => {
  const fence = fenceLineIn(text);
  const issues = blockIssues(graph);
  return fence === null ? issues : [{ line: fence, message: FENCE_MESSAGE, severity: "error" }, ...issues];
};

const plural = (count: number, word: string): string => `${count} ${word}${count === 1 ? "" : "s"}`;

/** "12 cards · 11 links · 0 errors": what the map has, and what it couldn't read. */
export const sourceCounts = (graph: Pick<PlanGraph, "cards" | "links">, errors: number): string =>
  [plural(graph.cards.filter((card) => card.line !== null).length, "card"), plural(graph.links.length, "link"), plural(errors, "error")].join(" · ");

// ---------- The panel ----------

/** How long after the last key the text saves. */
export const SAVE_AFTER_MS = 400;

const HINT_EDITABLE = "Valid Mermaid. It renders anywhere Mermaid does, and editing either side updates the other. Scores and status live in the Cards table.";
const HINT_READ_ONLY = "Valid Mermaid. It renders anywhere Mermaid does. This plan is read-only here, so copy the text to use it elsewhere.";

const PANEL_HTML = `
  <div class="source-header">
    <h2 class="source-title" id="source-title">Source</h2>
    <span class="source-format">Mermaid</span>
    <span class="source-spacer"></span>
    <button type="button" class="btn btn-ghost btn-text source-copy" data-source="copy">Copy</button>
    <button type="button" class="btn btn-secondary btn-text source-paste" data-source="paste" data-edit>Paste Mermaid</button>
  </div>
  <p class="source-hint" id="source-hint"></p>
  <div class="source-code">
    <div class="source-text">
      <div class="source-lines" aria-hidden="true"></div>
      <textarea class="source-input" spellcheck="false" autocomplete="off" autocapitalize="off" wrap="soft" aria-labelledby="source-title" aria-describedby="source-hint source-problems"></textarea>
    </div>
  </div>
  <div class="source-problems" id="source-problems" hidden></div>
  <div class="source-status">
    <span class="source-sync" role="status"></span>
    <span class="source-counts"></span>
  </div>`;

export interface SourcePanelActions {
  /** Writes an edit to plan.md; resolves true once the plan has it. */
  edit(edit: PlanEdit): Promise<boolean>;
}

export interface SourcePanel {
  element: HTMLElement;
  update(state: AppState): void;
  destroy(): void;
}

export const createSourcePanel = (actions: SourcePanelActions): SourcePanel => {
  const element = document.createElement("div");
  element.className = "source";
  element.innerHTML = PANEL_HTML;
  const find = <T extends HTMLElement>(selector: string) => element.querySelector<T>(selector) as T;
  const input = find<HTMLTextAreaElement>(".source-input");
  const lines = find<HTMLElement>(".source-lines");
  const hint = find<HTMLElement>(".source-hint");
  const problems = find<HTMLElement>(".source-problems");
  const sync = find<HTMLElement>(".source-sync");
  const counts = find<HTMLElement>(".source-counts");
  const copyButton = find<HTMLButtonElement>(".source-copy");

  let state: AppState | null = null;
  /** The block's text as plan.md has it. */
  let saved = "";
  let editable = false;
  let saving = false;
  let failed = false;
  let timer = 0;
  let copiedTimer = 0;
  let painted = "";

  const graph = () => state?.graph ?? null;

  const paint = (): void => {
    const current = graph();
    if (!current) return;
    const text = input.value;
    const issues = issuesFor(current, text);
    const byLine = new Map<number, IssueSeverity>();
    for (const found of issues) if (byLine.get(found.line) !== "error") byLine.set(found.line, found.severity);
    const map = current.mapText;
    const selected = current.cards.find((card) => card.id === state?.selected);
    const currentLine = map && selected?.line ? selected.line - map.first + 1 : null;
    const rows = text
      .split("\n")
      .map((line, index) => {
        const number = index + 1;
        const severity = byLine.get(number);
        return `<div class="${cx("source-row", number === currentLine && "is-current", severity && `has-${severity}`)}"><span class="source-num">${number}</span><span class="source-line">${highlightLine(line)}</span></div>`;
      })
      .join("");
    if (rows !== painted) {
      lines.innerHTML = rows;
      painted = rows;
    }
    problems.hidden = issues.length === 0;
    problems.innerHTML = issues.length
      ? `<ul class="source-problem-list" aria-label="Problems in the map text">${issues
          .map(
            (found) =>
              `<li><button type="button" class="${cx("source-problem", `is-${found.severity}`)}" data-line="${found.line}">${icon("alert", {
                size: 14,
              })}<span class="source-problem-line">Line ${found.line}</span> <span class="source-problem-text">${esc(found.message)}</span></button></li>`,
          )
          .join("")}</ul>`
      : "";
    const fence = fenceLineIn(text) !== null;
    const status =
      !editable || (!fence && !failed && !saving && text === saved)
        ? { tone: "ok", words: "In sync with the map" }
        : fence || failed
          ? { tone: "error", words: "Not saved" }
          : { tone: "saving", words: "Saving…" };
    const statusHtml = `<span class="source-sync-mark is-${status.tone}" aria-hidden="true">${
      status.tone === "ok" ? icon("check", { size: 10 }) : status.tone === "error" ? icon("alert", { size: 14 }) : ""
    }</span><span>${status.words}</span>`;
    if (sync.innerHTML !== statusHtml) sync.innerHTML = statusHtml;
    counts.textContent = sourceCounts(current, issues.length);
  };

  const save = async (): Promise<void> => {
    window.clearTimeout(timer);
    const text = input.value;
    if (!editable || saving || text === saved || fenceLineIn(text) !== null) {
      paint();
      return;
    }
    saving = true;
    paint();
    const ok = await actions.edit(setMapText(text));
    saving = false;
    failed = !ok;
    // More was typed while it saved: save that too.
    if (ok && input.value !== saved) schedule();
    paint();
  };

  const schedule = (): void => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => void save(), SAVE_AFTER_MS);
  };

  /** Replaces the whole text the way typing would, so the field's own undo can take it back. */
  const replaceAll = (text: string): void => {
    input.focus();
    input.select();
    if (!document.execCommand?.("insertText", false, text)) {
      input.value = text;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
  };

  input.addEventListener("input", () => {
    failed = false;
    paint();
    schedule();
  });
  input.addEventListener("blur", () => {
    if (input.value !== saved) void save();
  });
  // Mermaid pasted with its fences: keep what is inside them.
  input.addEventListener("paste", (event) => {
    const text = event.clipboardData?.getData("text/plain") ?? "";
    if (fenceLineIn(text) === null) return;
    event.preventDefault();
    const stripped = stripMermaidFences(text);
    if (!document.execCommand?.("insertText", false, stripped)) {
      input.setRangeText(stripped, input.selectionStart, input.selectionEnd, "end");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
  });

  const showCopied = (words: string): void => {
    copyButton.textContent = words;
    window.clearTimeout(copiedTimer);
    copiedTimer = window.setTimeout(() => (copyButton.textContent = "Copy"), 1600);
  };

  element.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    const problem = target.closest<HTMLElement>("[data-line]");
    if (problem) {
      const line = Number(problem.dataset.line);
      const start = input.value.split("\n").slice(0, line - 1).reduce((sum, text) => sum + text.length + 1, 0);
      input.focus();
      input.setSelectionRange(start, start);
      return;
    }
    const action = target.closest<HTMLElement>("[data-source]")?.dataset.source;
    if (action === "copy") {
      void navigator.clipboard
        ?.writeText(input.value)
        .then(() => showCopied("Copied"))
        .catch(() => {
          input.focus();
          input.select();
          showCopied("Press Ctrl+C");
        });
    } else if (action === "paste" && editable) {
      const fallback = () => {
        input.focus();
        input.select();
        sync.textContent = "Press Ctrl+V to paste over the text";
      };
      if (!navigator.clipboard?.readText) fallback();
      else
        void navigator.clipboard
          .readText()
          .then((text) => replaceAll(stripMermaidFences(text)))
          .catch(fallback);
    }
  });

  return {
    element,
    update(next) {
      state = next;
      const current = next.graph;
      if (!current) return;
      editable = isEditable(next) && (current.mapText?.closed ?? false);
      input.readOnly = !editable;
      hint.textContent = editable ? HINT_EDITABLE : HINT_READ_ONLY;
      const text = current.mapText?.text ?? "";
      // Nothing typed is waiting, so the plan's text (perhaps changed on the map) shows.
      if (input.value === saved && text !== input.value) {
        const focused = document.activeElement === input;
        const { selectionStart, selectionEnd } = input;
        input.value = text;
        if (focused) input.setSelectionRange(Math.min(selectionStart, text.length), Math.min(selectionEnd, text.length));
      }
      saved = text;
      paint();
    },
    destroy() {
      window.clearTimeout(timer);
      window.clearTimeout(copiedTimer);
      if (editable && input.value !== saved && fenceLineIn(input.value) === null) void actions.edit(setMapText(input.value));
    },
  };
};
