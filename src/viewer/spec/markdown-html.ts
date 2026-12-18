// Renders the markdown subset (format/markdown.ts) as the spec document (screen 04). Every
// piece of text is escaped. Second-level headings get ids, so the outline can jump to them.
// ```poll blocks show the results the agent wrote, read-only (README: no voting without a server).

import { type Inline, type MarkdownBlock, type Poll, inlineText, parseInline, parsePoll, pollAgreement } from "../../format/markdown";
import { type DiagramKind, diagramKindOf } from "../../format/spec";
import { attrs, cx, esc } from "../ui/html";
import { icon } from "../ui/icons";

const SAFE_LINK = /^(https?:\/\/|mailto:)/i;

export const inlineHtml = (runs: Inline[]): string =>
  runs
    .map((run) => {
      if (run.kind === "text") return esc(run.text);
      if (run.kind === "code") return `<code class="spec-inline-code">${esc(run.text)}</code>`;
      if (run.kind === "strong") return `<strong>${inlineHtml(run.children)}</strong>`;
      // Only web and mail links open; anything else (a relative path, a script) reads as text.
      return SAFE_LINK.test(run.href)
        ? `<a${attrs({ class: "spec-link", href: run.href, target: "_blank", rel: "noopener noreferrer" })}>${inlineHtml(run.children)}</a>`
        : `<span class="spec-link-text">${inlineHtml(run.children)}</span>`;
    })
    .join("");

const inline = (text: string): string => inlineHtml(parseInline(text));

/** "Out of scope" → "spec-out-of-scope"; a repeat gets "-2". */
export const sectionId = (text: string, taken: Set<string>): string => {
  const base = `spec-${
    inlineText(text)
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "section"
  }`;
  let id = base;
  for (let count = 2; taken.has(id); count += 1) id = `${base}-${count}`;
  taken.add(id);
  return id;
};

/** One entry of "On this page": a section heading or a poll. */
export interface OutlineEntry {
  id: string;
  label: string;
  kind: "section" | "poll";
  /** Votes, for a poll. */
  count?: number;
}

/** The document's blocks with the ids the outline points to. */
export interface SpecDocument {
  html: string;
  outline: OutlineEntry[];
}

const listHtml = (block: Extract<MarkdownBlock, { kind: "list" }>): string => {
  const tag = block.ordered ? "ol" : "ul";
  const checklist = block.items.some((item) => item.checked !== null);
  const items = block.items
    .map((item) => {
      const depth = item.depth > 0 ? ` style="--depth: ${Math.min(item.depth, 4)}"` : "";
      if (item.checked === null) return `<li class="spec-li"${depth}>${inline(item.text)}</li>`;
      return `<li class="${cx("spec-li", "spec-check", item.checked && "is-done")}"${depth}><span class="spec-box" aria-hidden="true">${
        item.checked ? icon("check", { size: 12 }) : ""
      }</span><span class="sr-only">${item.checked ? "Done: " : "Not done: "}</span><span class="spec-check-text">${inline(item.text)}</span></li>`;
    })
    .join("");
  return `<${tag} class="${cx("spec-list", checklist && "is-checklist")}">${items}</${tag}>`;
};

const tableHtml = (block: Extract<MarkdownBlock, { kind: "table" }>): string => {
  const align = (column: number) => (block.align[column] ? ` style="text-align: ${block.align[column]}"` : "");
  return `<div class="spec-table-wrap"><table class="spec-table"><thead><tr>${block.header
    .map((cell, column) => `<th scope="col"${align(column)}>${inline(cell)}</th>`)
    .join("")}</tr></thead><tbody>${block.rows
    .map((row) => `<tr>${row.map((cell, column) => `<td${align(column)}>${inline(cell)}</td>`).join("")}</tr>`)
    .join("")}</tbody></table></div>`;
};

/** The leading option, when one option has more votes than every other. */
export const pollLeader = (poll: Poll): number | null => {
  if (poll.total === 0) return null;
  const top = Math.max(...poll.options.map((option) => option.votes));
  const leaders = poll.options.filter((option) => option.votes === top);
  return leaders.length === 1 ? poll.options.indexOf(leaders[0]) : null;
};

const percent = (votes: number, total: number): number => (total === 0 ? 0 : Math.round((votes / total) * 100));

const votesWord = (count: number): string => `${count} ${count === 1 ? "vote" : "votes"}`;

/** Reader poll (screen 04): the results the agent wrote, with the leading option marked. */
export const pollHtml = (poll: Poll, id: string): string => {
  const leader = pollLeader(poll);
  const agreement = pollAgreement(poll);
  const options = poll.options
    .map((option, index) => {
      const share = percent(option.votes, poll.total);
      const leading = index === leader;
      return `<li class="${cx("spec-poll-option", leading && "is-leading")}">
          <span class="spec-poll-line">
            <span class="spec-poll-mark" aria-hidden="true">${leading ? icon("check", { size: 10 }) : ""}</span>
            <span class="spec-poll-label">${inline(option.label)}<span class="sr-only">: ${share}%, ${votesWord(option.votes)}${leading ? ", leading" : ""}</span></span>
            <span class="spec-poll-count" aria-hidden="true">${share}%&nbsp;&nbsp;·&nbsp;&nbsp;${option.votes}</span>
          </span>
          <span class="spec-poll-bar" aria-hidden="true"><span class="spec-poll-fill" style="width: ${share}%"></span></span>
        </li>`;
    })
    .join("");
  const leaderLabel = leader === null ? null : poll.options[leader].label;
  const foot = [
    agreement ? `<span class="spec-poll-agreement">${agreement} agreement</span>` : "",
    `<span class="spec-poll-foot-note">${
      leaderLabel ? `${inline(leaderLabel)} leads · votes are counted outside Syncrel` : poll.total === 0 ? "No votes written yet" : "A tie · votes are counted outside Syncrel"
    }</span>`,
  ].join(" ");
  return `<section class="spec-poll" id="${esc(id)}" tabindex="-1" aria-labelledby="${esc(id)}-question">
      <div class="spec-poll-head">
        ${icon("poll", { size: 14 })}
        <span class="spec-poll-kind">Reader poll</span>
        <span class="spec-poll-note">· results written in the spec</span>
        <span class="spec-poll-total">${esc(votesWord(poll.total))}</span>
      </div>
      <h3 class="spec-poll-question" id="${esc(id)}-question">${inline(poll.question || "Untitled poll")}</h3>
      ${options ? `<ul class="spec-poll-options">${options}</ul>` : ""}
      <div class="spec-poll-foot">${foot}</div>
    </section>`;
};

/** The tag on a diagram's box (screen 17). */
export const DIAGRAM_LABELS: Record<DiagramKind, string> = {
  flow: "Flow",
  sequence: "Sequence",
  entity: "Data",
  state: "State",
  timeline: "Timeline",
};

/**
 * A Mermaid block as a box: its kind, its title (the heading above it, when there is one), a
 * Diagram and Mermaid switch, then the drawing or the text. The spec view draws it.
 */
export const diagramHtml = (block: Extract<MarkdownBlock, { kind: "code" }>, heading: { id: string; text: string } | null): string => {
  const kind = diagramKindOf(block.text);
  const label = kind ? DIAGRAM_LABELS[kind] : "Diagram";
  const title = heading ? inlineText(heading.text) : `${label} diagram`;
  const titleHtml = heading
    ? `<h2 class="spec-diagram-title" id="${esc(heading.id)}" tabindex="-1">${inline(heading.text)}</h2>`
    : `<span class="spec-diagram-title">${esc(title)}</span>`;
  const option = (view: "diagram" | "mermaid", words: string) =>
    `<button${attrs({ type: "button", class: "spec-toggle-option", "data-diagram-view": view, "aria-pressed": String(view === "diagram") })}>${words}</button>`;
  return `<figure class="spec-diagram" data-diagram="${block.line}" data-view="diagram">
      <div class="spec-diagram-head">
        <span class="spec-diagram-kind">${esc(label)}</span>
        ${titleHtml}
        <div class="spec-toggle" role="group" aria-label="${esc(`Show ${title} as`)}">${option("diagram", "Diagram")}${option("mermaid", "Mermaid")}</div>
      </div>
      <div class="spec-diagram-canvas" data-diagram-canvas role="img" aria-label="${esc(`${label} diagram: ${title}`)}"><p class="spec-diagram-wait">Drawing the diagram…</p></div>
      <pre class="spec-diagram-source" data-diagram-source hidden><code>${esc(block.text)}</code></pre>
      <p class="spec-diagram-foot" data-foot="diagram">Written as Mermaid in this spec, so it also renders on GitHub.</p>
      <p class="spec-diagram-foot" data-foot="mermaid" hidden>Your agent edits this text. Switch to Diagram to read it as boxes and lines.</p>
    </figure>`;
};

const codeHtml = (block: Extract<MarkdownBlock, { kind: "code" }>): string =>
  block.lang === "mermaid"
    ? diagramHtml(block, null)
    : `<pre class="spec-code"${block.lang ? ` data-lang="${esc(block.lang)}"` : ""}><code>${esc(block.text)}</code></pre>`;

const pollTitle = (poll: Poll): string => `Poll · ${poll.question || "untitled"}`;

/**
 * The document body and its outline. The first `#` heading is the spec's title, shown above
 * the body, so it is left out here.
 */
export const specDocument = (blocks: MarkdownBlock[]): SpecDocument => {
  const taken = new Set<string>();
  const outline: OutlineEntry[] = [];
  const titleIndex = blocks.findIndex((block) => block.kind === "heading" && block.level === 1);
  const folded = new Set<number>();
  const parts = blocks.map((block, index) => {
    if (folded.has(index)) return "";
    switch (block.kind) {
      case "heading": {
        if (index === titleIndex) return "";
        if (block.level <= 2) {
          const id = sectionId(block.text, taken);
          outline.push({ id, label: inlineText(block.text), kind: "section" });
          // A heading straight above a diagram becomes the diagram's title (screen 17).
          const next = blocks[index + 1];
          if (next?.kind === "code" && next.lang === "mermaid") {
            folded.add(index + 1);
            return diagramHtml(next, { id, text: block.text });
          }
          return `<h2 class="spec-h2" id="${id}" tabindex="-1">${inline(block.text)}</h2>`;
        }
        return `<h3 class="${cx("spec-h3", block.level > 3 && "is-small")}">${inline(block.text)}</h3>`;
      }
      case "paragraph":
        return `<p class="spec-p">${inline(block.text)}</p>`;
      case "list":
        return listHtml(block);
      case "table":
        return tableHtml(block);
      case "quote":
        return `<blockquote class="spec-quote">${inline(block.text)}</blockquote>`;
      case "rule":
        return `<hr class="spec-rule">`;
      case "code": {
        if (block.lang === "poll") {
          const poll = parsePoll(block.text);
          if (poll) {
            const id = sectionId(`poll ${poll.question}`, taken);
            outline.push({ id, label: pollTitle(poll), kind: "poll", count: poll.total });
            return pollHtml(poll, id);
          }
        }
        return codeHtml(block);
      }
    }
  });
  return { html: parts.filter(Boolean).join("\n"), outline };
};
