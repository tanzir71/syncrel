// The landing page's middle and end (images 04 to 10, without the comparison table, which is
// compare.ts): why not markdown, Mermaid, the five lenses, agents, the closing call and the footer.

import { agentAvatar } from "../viewer/ui/controls";
import { type EntityCardData, entityCard } from "../viewer/ui/entity-card";
import { glyph } from "../viewer/ui/glyph";
import { esc } from "../viewer/ui/html";
import { logoMark } from "../viewer/ui/logo";
import { statusBadge } from "../viewer/ui/status";
import type { EntityType } from "../domain/types";
import { arrowHead, demoCursor, revealEdge, stack } from "./demo";
import { sectionHead } from "./flows";
import { APP_URL, AUTHOR_URL, CHANGELOG_URL, DOCS_URL, FORMAT_URL, REPO_URL } from "./links";

const panelHead = (title: string, note: string): string =>
  `<div class="lp-panel-head"><span class="lp-panel-title">${esc(title)}</span><span class="lp-panel-note">${esc(note)}</span></div>`;

const codeBlock = (lines: string[], className = ""): string =>
  `<pre class="lp-code ${className}"><code>${lines.map((text) => `<span class="lp-code-line" data-code-line>${text || " "}</span>`).join("")}</code></pre>`;

// ---------- Why not just a markdown file? ----------

const PLAN_TODAY = [
  "## Status",
  "Last done: 4.2 offline tile cache (a91c2e)",
  "Current phase: 5   Blocked: none",
  "",
  "## Priorities",
  "| feature        | reach | impact | conf | eff | score |",
  "|----------------|-------|--------|------|-----|-------|",
  "| offline maps   | 9000  | 2      | 0.8  | 7   | 2057  |",
  "| trip sharing   | 4000  | 1      | 0.9  | 5   | 720   |",
  "| elevation tips | 2500  | 1      | 0.5  | 3   | 417   |",
  "",
  "## Tasks",
  "- [x] 4.1 tile download queue",
  "- [x] 4.2 offline tile cache",
  "- [ ] 4.3 cache eviction   (needs 4.2)",
  "- [ ] 5.1 share link format",
  "- [ ] 5.2 share preview card   (blocked?)",
];

const scoreRow = (title: string, status: "active" | "planned", value: string, share: number): string => `
  <li class="lp-score-row" data-md-part="row">
    ${glyph("feature")}<span class="lp-score-name">${esc(title)}</span>
    ${statusBadge(status)}
    <span class="lp-bar" aria-hidden="true"><span style="width:${share}%" data-md-part="bar"></span></span>
    <span class="lp-score-value t-mono-12">${esc(value)}</span>
  </li>`;

const syncrelView = (): string => `
  <div class="lp-panel lp-panel-strong" data-md-part="view">
    <div class="lp-panel-head"><span class="lp-panel-title">The same files in Syncrel</span>${stack(
      "lp-panel-note lp-stack-end",
      ["nothing extra to write", "Status block becomes progress", "Table becomes a ranked list", "Checklist shows what is blocked"].map((text, i) => ({ html: esc(text), attrs: `data-md-caption="${i}"` })),
    )}</div>
    <div class="lp-md-view">
      <div class="lp-phase-head" data-md-part="phase"><span>Phase 4 · Offline maps</span><span class="lp-muted">2 of 3 done</span></div>
      <div class="lp-segments" aria-hidden="true" data-md-part="phase"><span class="is-done" data-md-seg="1"></span><span class="is-done" data-md-seg="2"></span><span></span></div>
      <ul class="lp-score-rows" aria-label="Features by score">
        ${scoreRow("Offline trail maps", "active", "2,057", 100)}
        ${scoreRow("Shareable trip plans", "planned", "720", 35)}
        ${scoreRow("Elevation tips", "planned", "417", 20)}
      </ul>
      <ul class="lp-task-rows" aria-label="What is next">
        <li data-md-part="task">${glyph("deliverable")}<span>4.3 Cache eviction</span><span class="lp-state-good">waits on 4.2, now done</span></li>
        <li data-md-part="task">${glyph("deliverable")}<span>5.2 Share preview card</span><span class="lp-state-bad">blocked by 5.1</span></li>
      </ul>
    </div>
  </div>`;

// While M3 plays, a band moves through PLAN.md's three sections (y and height in the code block).
const MD_HIGHLIGHTS: readonly (readonly [string, number, number])[] = [
  ["status", 10, 66],
  ["priorities", 90, 126],
  ["tasks", 230, 126],
];

const benefit = (title: string, text: string): string => `<div class="lp-benefit"><h3>${esc(title)}</h3><p>${esc(text)}</p></div>`;

export const whyNotMarkdown = (): string => `
<section class="lp-section" id="why-not-markdown" aria-labelledby="why-not-markdown-title" data-clip="M3">
  <div class="lp-wrap">
    ${sectionHead("why-not-markdown", "Why not just a markdown file?", "Markdown is great for prose. Plans are not prose: they are tables to sort, links to follow, scores to compare and progress to see at a glance.")}
    <div class="lp-two">
      <div class="lp-panel" data-md-part="file">
        ${panelHead("PLAN.md today", "what the agent leaves you")}
        <div class="lp-md-file">
          ${MD_HIGHLIGHTS.map(([name, top, height]) => `<span class="lp-highlight lp-only-moving" style="top:${top}px;height:${height}px" data-md-hl="${name}" aria-hidden="true"></span>`).join("")}
          ${codeBlock(PLAN_TODAY.map(esc), "lp-code-roomy")}
        </div>
      </div>
      ${syncrelView()}
    </div>
    <div class="lp-benefits">
      ${benefit("Tables that sort and score", "Scores recompute from their inputs, and you can see why each one is what it is.")}
      ${benefit("Diagrams that draw themselves", "Relations become a map, not a list of arrows in a code block.")}
      ${benefit("Progress at a glance", "Phases, blockers and what is next, without reading the whole file.")}
      ${benefit("Still plain text", "Every view is backed by files that diff cleanly in git and read fine on GitHub.")}
    </div>
  </div>
</section>`;

// ---------- Diagrams written as plain text, with Mermaid ----------

const MERMAID_LINES = [
  `<span class="c-muted">flowchart</span> TD`,
  `  G1@{ shape: <span class="c-goal">circle</span>, label: "Grow weekly hikers" }`,
  `  F1@{ shape: <span class="c-feature">rect</span>, label: "Offline trail maps" }`,
  `  T1@{ shape: <span class="c-deliverable">hex</span>, label: "Tile cache" }`,
  `  R1@{ shape: <span class="c-feedback">flag</span>, label: "Map went blank" }`,
  "",
  `  G1 <span class="c-muted">--&gt;</span> F1`,
  `  F1 <span class="c-muted">==&gt;</span> T1`,
  `  R1 <span class="c-feedback">-.-&gt;</span> F1`,
];

const legendRow = (token: string, tone: string, to: string, type?: EntityType): string => `
  <li data-mermaid-part="legend"><span class="lp-highlight lp-key-hl lp-only-moving" aria-hidden="true"></span><code class="${tone}">${esc(token)}</code><span class="lp-legend-arrow" aria-hidden="true">→</span><span class="lp-legend-to">${type ? glyph(type) : ""}${esc(to)}</span></li>`;

const MERMAID_CARDS: { card: EntityCardData; x: number; y: number; part: string }[] = [
  { part: "goal", x: 12, y: 16, card: { id: "G1", type: "goal", title: "Grow weekly hikers", status: "active", metric: "Target 12k a week" } },
  {
    part: "feature",
    x: 12,
    y: 128,
    card: { id: "F1", type: "feature", title: "Offline trail maps", status: "active", metric: "7 person-weeks", score: { value: 2057, level: 5 } },
  },
  { part: "feedback", x: 256, y: 128, card: { id: "R1", type: "feedback", title: "Map went blank.", source: "App store review" } },
  { part: "deliverable", x: 12, y: 244, card: { id: "T1", type: "deliverable", title: "Tile cache", status: "done", metric: "Sprint 12" } },
];

// Each link in its own reveal box (stage coordinates), so M4 can draw it in.
const mermaidEdges = (): string =>
  [
    revealEdge([116, 98, 16, 36], 'data-mermaid-edge="drives"', `<path class="lp-line" d="M124 105V125"/>${arrowHead(124, 125, "down")}`),
    revealEdge([116, 216, 16, 34], 'data-mermaid-edge="handoff"', `<path class="lp-line lp-line-handoff" d="M124 217V240"/><circle class="lp-dot lp-dot-ink" cx="124" cy="241" r="3"/>`),
    revealEdge([228, 162, 42, 16], 'data-mermaid-edge="signal"', `<path class="lp-line lp-line-signal" d="M255 170H240"/><circle class="lp-dot" cx="238" cy="170" r="3"/>`),
  ].join("");

export const mermaid = (): string => `
<section class="lp-section" id="mermaid" aria-labelledby="mermaid-title" data-clip="M4">
  <div class="lp-wrap">
    ${sectionHead("mermaid", "Diagrams written as plain text, with Mermaid", "Mermaid is a free, open-source way to describe a diagram in text. GitHub, Notion and most AI models already read and write it, so your agent needs nothing new to draw your plan, and the file still renders on GitHub without Syncrel.")}
    <div class="lp-mermaid">
      <div class="lp-panel lp-panel-sunken" data-mermaid-part="text">
        ${panelHead("What the agent writes", "example")}
        ${codeBlock(MERMAID_LINES)}
      </div>
      <div class="lp-panel">
        ${panelHead("How text becomes cards", "")}
        <ul class="lp-legend">
          ${legendRow("circle", "c-goal", "Goal", "goal")}
          ${legendRow("rect", "c-feature", "Feature", "feature")}
          ${legendRow("hex", "c-deliverable", "Deliverable", "deliverable")}
          ${legendRow("flag", "c-feedback", "Feedback", "feedback")}
          ${legendRow("-->", "c-key", "drives")}
          ${legendRow("==>", "c-key", "hands off to")}
          ${legendRow("-.->", "c-key", "signal from")}
        </ul>
      </div>
      <figure class="lp-panel lp-panel-map" aria-label="The same graph as cards: the goal drives the feature, the feature hands off to the tile cache, and the feedback signals the feature">
        ${panelHead("What you see in Syncrel", "same graph")}
        <div class="lp-mermaid-map" tabindex="0" role="region" aria-label="The cards Syncrel draws">
          <div class="lp-mermaid-stage">
            ${mermaidEdges()}
            ${MERMAID_CARDS.map(({ card, x, y, part }) => `<div class="lp-place" style="left:${x}px;top:${y}px" data-mermaid-card="${part}">${entityCard(card)}</div>`).join("")}
          </div>
        </div>
      </figure>
    </div>
    <p class="lp-foot lp-foot-small lp-muted">Inside specs, the agent can also write sequence, state and Gantt diagrams. Syncrel loads the Mermaid renderer only when a spec uses one.</p>
  </div>
</section>`;

// ---------- Five ways to read the same plan ----------

// The lens thumbnails are drawn with plain boxes: a sketch of each view, not a screenshot.
const box = (className: string, style = ""): string => `<span class="${className}"${style ? ` style="${style}"` : ""}></span>`;
const miniCard = (type: EntityType): string => `<span class="lp-mini-card lp-mini-${type}">${box("lp-mini-glyph")}${box("lp-mini-line")}</span>`;
const segments = (done: number): string => `<span class="lp-thumb-segs">${[0, 1, 2, 3].map((i) => box(i < done ? "is-done" : "")).join("")}</span>`;
const textLine = (width: number, ink = false): string => box(ink ? "lp-line-w lp-line-ink" : "lp-line-w", `width:${width}px`);

const THUMBS: Record<string, string> = {
  map: `<div class="lp-thumb-map">${miniCard("goal")}${box("lp-mini-v")}${miniCard("impact")}${box("lp-mini-fork")}<div class="lp-thumb-row">${miniCard("feature")}${miniCard("feature")}</div></div>`,
  fields: `<div class="lp-thumb-fields">${[100, 70, 45, 25]
    .map((w) => `<span class="lp-thumb-field">${box("lp-mini-glyph lp-mini-feature")}${box("lp-mini-line")}<span class="lp-bar">${box("", `width:${w}%`)}</span></span>`)
    .join("")}</div>`,
  roadmap: `<div class="lp-thumb-roadmap">${[2, 1, 1].map((n) => `<span class="lp-thumb-col">${box("lp-thumb-col-head")}${miniCard("feature").repeat(n)}</span>`).join("")}</div>`,
  spec: `<div class="lp-thumb-spec">${textLine(150)}${textLine(186)}${textLine(170)}<span class="lp-thumb-diagram"><span class="lp-thumb-blocks">${box("")}${box("")}${box("")}</span>${box("lp-thumb-arrow", "margin-left:32px")}${box("lp-thumb-arrow", "margin-left:102px")}</span></div>`,
  progress: `<div class="lp-thumb-progress">${textLine(90, true)}${segments(4)}${textLine(90, true)}${segments(2)}${textLine(90, true)}${segments(0)}<span class="lp-thumb-stuck">${box("lp-stuck-dot")}${textLine(70)}</span></div>`,
};

const lens = (id: string, name: string, text: string): string => `
  <li class="lp-lens">
    <div class="lp-thumb" aria-hidden="true">${THUMBS[id]}</div>
    <h3>${esc(name)}</h3>
    <p>${esc(text)}</p>
  </li>`;

export const lenses = (): string => `
<section class="lp-section" id="lenses" aria-labelledby="lenses-title">
  <div class="lp-wrap">
    ${sectionHead("lenses", "Five ways to read the same plan", "Every lens reads the same files. When the agent changes a score, the map, the roadmap and the progress view change with it.")}
    <ul class="lp-lenses">
      ${lens("map", "Map", "Why each piece of work exists, from goal to what ships.")}
      ${lens("fields", "Fields", "Scores with the math shown, sortable like a sheet.")}
      ${lens("roadmap", "Roadmap", "Now, next and later, with blockers kept in order.")}
      ${lens("spec", "Spec", "The decision in writing, with diagrams and reader polls.")}
      ${lens("progress", "Progress", "What the agent did, what is next, and what is stuck.")}
    </ul>
  </div>
</section>`;

// ---------- Works with the agent you already use ----------

const way = (n: string, title: string, text: string, code: string): string => `
  <li class="lp-way">
    <h3><span class="lp-num">${n}</span>${esc(title)}</h3>
    <p>${esc(text)}</p>
    <code class="lp-code-box">${code}</code>
  </li>`;

// While M5 plays, each row's actions give way to how it was resolved.
const resolved = (outcome: "approved" | "sent-back"): string =>
  outcome === "approved"
    ? `<span class="lp-resolved lp-resolved-good"><span class="lp-state-dot"></span>Approved</span>`
    : `<span class="lp-resolved lp-resolved-back"><span class="lp-state-dot"></span>Sent back · in review.md</span>`;

const change = (type: EntityType, text: string, outcome: "approved" | "sent-back", extra = ""): string => `
  <li class="lp-change" data-review-part="row">
    ${glyph(type)}<span class="lp-change-text">${esc(text)}</span>
    <span class="lp-stack lp-stack-end lp-change-end"><span class="lp-change-actions" data-review-part="actions"><span class="lp-change-good">Looks good</span><span class="lp-change-back">Send back</span></span><span class="lp-only-moving" aria-hidden="true" data-review-part="resolved">${resolved(outcome)}</span></span>${extra}
  </li>`;

const NOTE = "Where does 280 come from? Link the survey first.";

/** The note the visitor "types" in M5, one span per character so it can appear letter by letter. */
const noteBubble = (): string => `
  <div class="lp-note-bubble lp-only-moving" data-review-part="bubble" aria-hidden="true">
    <p class="lp-note-label">Your note to the agent</p>
    <p class="lp-note-text">${[...NOTE].map((ch) => `<span data-review-char>${esc(ch)}</span>`).join("")}</p>
    <p class="lp-note-saved">Saved to <code>.syncrel/review.md</code></p>
  </div>`;

export const agents = (): string => `
<section class="lp-section" id="agents" aria-labelledby="agents-title" data-clip="M5">
  <div class="lp-wrap">
    ${sectionHead("agents", "Works with the agent you already use", "Claude Code, Codex, Cursor, Gemini CLI or anything else that can edit files. Syncrel adds no AI of its own and no bill: the thinking runs on the agent and subscription you already have.")}
    <ol class="lp-ways">
      ${way("01", "Plain files", "No setup. The plan is markdown with a Mermaid map and tables, so any agent that edits files can keep it.", ".syncrel/plan.md&nbsp;&nbsp;specs/&nbsp;&nbsp;log.md")}
      ${way("02", "A small CLI, if you want it", "Helpers the agent can call: set up the folder, pick the next task, check the plan, mark work done.", "npx syncrel init · next · check")}
      ${way("03", "MCP, for tool-first agents", "The same helpers exposed as MCP tools, for agents that work better with tools than with files.", "npx syncrel mcp")}
    </ol>
    <div class="lp-charge">
      <div class="lp-charge-text">
        <h3>You stay in charge</h3>
        <p>Syncrel marks everything that changed since you last looked. Approve it, or send it back with a note. Notes land in .syncrel/review.md, which the agent reads before its next step.</p>
        <p class="lp-muted">Every change is also kept as a version, so you can compare any two moments and restore one.</p>
      </div>
      <figure class="lp-panel lp-changes" aria-label="Example: three changes since you looked, each with Looks good and Send back">
        <div class="lp-changes-head">${agentAvatar("Your agent")}${stack(
          "lp-changes-count",
          [
            { html: "Changed since you looked · 3", attrs: 'data-review-head="3"' },
            { html: "Changed since you looked · 1", attrs: 'data-review-head="1"' },
            { html: "Changed since you looked · 2", attrs: 'data-review-head="2"' },
            { html: "All caught up", attrs: 'data-review-head="done"', className: "lp-caught-up" },
          ],
        )}<span class="lp-changes-all" data-review-part="all">Approve all</span></div>
        <ul>
          ${change("feature", "New feature: Shareable trip plans", "approved")}
          ${change("feature", "Score: Elevation tips 417 → 280", "sent-back", noteBubble())}
          ${change("deliverable", "Status: Offline tile cache → Done", "approved")}
        </ul>
        ${demoCursor("right:103px;top:64.7px", 'data-review-part="cursor"')}
      </figure>
    </div>
  </div>
</section>`;

// ---------- Closing call and footer ----------

export const closing = (): string => `
<section class="lp-cta" aria-labelledby="cta-title">
  <div class="lp-wrap lp-cta-inner">
    <div>
      <h2 class="lp-cta-title" id="cta-title">Give your agent a plan you can read.</h2>
      <p class="lp-cta-command"><code>npx syncrel init</code><span>adds .syncrel/ and a short note to AGENTS.md</span></p>
    </div>
    <div class="lp-cta-actions">
      <a class="btn lp-btn-lg lp-btn-light" href="${APP_URL}"><span>Open your repo folder</span></a>
      <a class="btn lp-btn-dark" href="${DOCS_URL}"><span>Read the docs</span></a>
    </div>
  </div>
</section>`;

export const footer = (stamp: string): string => `
<footer class="lp-footer">
  <div class="lp-wrap lp-footer-inner">
    <p class="lp-footer-brand">${logoMark(18)}<strong>Syncrel</strong><span>Free and open source</span></p>
    <nav class="lp-footer-links" aria-label="Elsewhere">
      <a href="${REPO_URL}">GitHub</a>
      <a href="${DOCS_URL}">Docs</a>
      <a href="${FORMAT_URL}">File format</a>
      <a href="${CHANGELOG_URL}">Changelog</a>
      <span class="lp-muted">Built by <a class="lp-footer-author" href="${AUTHOR_URL}">tanziro.com</a></span>
    </nav>
  </div>
  ${stamp}
</footer>`;
