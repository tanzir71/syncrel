// The nav and the hero (landing images 01 and 02): the headline, and a live-looking example of
// plan.md beside the map it becomes. M1 animates it; this is its resting frame.

import { agentAvatar } from "../viewer/ui/controls";
import { type EntityCardData, entityCard } from "../viewer/ui/entity-card";
import { esc } from "../viewer/ui/html";
import { logoMark } from "../viewer/ui/logo";
import { arrowHead, demoCursor, revealEdge, stack } from "./demo";
import { APP_URL, DOCS_URL, EXAMPLE_URL, REPO_URL } from "./links";

export const nav = (): string => `
<header class="lp-nav">
  <div class="lp-wrap lp-nav-inner">
    <a class="lp-brand" href="./" aria-label="Syncrel home">${logoMark(24)}<span>Syncrel</span></a>
    <nav class="lp-nav-links" aria-label="On this page">
      <a href="#how-it-works">How it works</a>
      <a href="#why-not-markdown">Why not markdown</a>
      <a href="#lenses">Lenses</a>
      <a href="#compare">Compare</a>
      <a href="${DOCS_URL}">Docs</a>
    </nav>
    <div class="lp-nav-end">
      <a class="lp-nav-link" href="${REPO_URL}">GitHub</a>
      <a class="btn btn-primary btn-text" href="${APP_URL}"><span>Open a plan</span></a>
    </div>
  </div>
</header>`;

/** One line of plan.md, already marked up. `t` keeps its spaces. */
const line = (html: string): string => `<span class="lp-code-line" data-code-line>${html || " "}</span>`;
const m = (text: string): string => `<span class="c-muted">${esc(text)}</span>`;
const k = (text: string): string => `<span class="c-key">${esc(text)}</span>`;
const shape = (kind: "goal" | "impact" | "feature" | "deliverable" | "feedback", text: string): string => `<span class="c-${kind}">${esc(text)}</span>`;

const PLAN_LINES = [
  m("---"),
  `${k("plan:")} Trailmark v2`,
  `${k("framework:")} rice`,
  m("---"),
  "## Map",
  m("```mermaid"),
  "flowchart TD",
  `  G1@{ shape: ${shape("goal", "circle")}, label: "Grow weekly hikers" }`,
  `  I1@{ shape: ${shape("impact", "tri")}, label: "Plan a trip in 5 min" }`,
  `  F1@{ shape: ${shape("feature", "rect")}, label: "Offline trail maps" }`,
  `  F2@{ shape: ${shape("feature", "rect")}, label: "Shareable trip plans" }`,
  `  G1 ${m("-->")} I1 ${m("-->")} F1 &amp; F2`,
  m("```"),
  "## Cards",
  "| id | card               | reach | impact | effort |",
  "| F1 | Offline trail maps |  9000 |      2 |      7 |",
  "| F2 | Shareable trip ... |  4000 |      1 |      5 |",
];

const HERO_CARDS: { card: EntityCardData; x: number; y: number; part: string }[] = [
  { part: "goal", x: 273, y: 41, card: { id: "G1", type: "goal", title: "Grow weekly active hikers", status: "active", metric: "Target 12k a week" } },
  { part: "impact", x: 273, y: 161, card: { id: "I1", type: "impact", title: "Plan a trip in five minutes", status: "active", metric: "From 18 min today" } },
  { part: "feedback", x: 26, y: 158, card: { id: "R1", type: "feedback", title: "Lost signal halfway up, the map went blank.", source: "App store review" } },
  {
    part: "f1",
    x: 121,
    y: 297,
    card: { id: "F1", type: "feature", title: "Offline trail maps", status: "active", metric: "7 person-weeks", score: { value: 2057, level: 5 } },
  },
  {
    part: "f2",
    x: 425,
    y: 297,
    card: { id: "F2", type: "feature", title: "Shareable trip plans", status: "planned", metric: "5 person-weeks", score: { value: 720, level: 3 } },
  },
];

// Edges in the design's reveal boxes (stage coordinates), so M1 can draw them downward.
const heroEdges = (): string =>
  [
    revealEdge([376, 128, 16, 38], 'data-hero-edge="goal"', `<path class="lp-line" d="M385 128V159"/>${arrowHead(385, 159, "down")}`),
    revealEdge([224, 248, 168, 54], 'data-hero-edge="f1"', `<path class="lp-line" d="M385 249V275H232V295"/>${arrowHead(232, 295, "down")}`),
    revealEdge([376, 248, 168, 54], 'data-hero-edge="f2"', `<path class="lp-line" d="M385 249V275H536V295"/>${arrowHead(536, 295, "down")}`),
    revealEdge([128, 263, 16, 37], 'data-hero-edge="feedback"', `<path class="lp-line lp-line-signal" d="M136 268V289"/><circle class="lp-dot" cx="136" cy="292" r="3"/>`),
  ].join("");

const syncPill = (): string => `
  <p class="lp-sync-pill">
    <span class="lp-stack lp-sync-dots" aria-hidden="true"><span class="lp-sync-dot"></span><span class="lp-sync-dot lp-sync-dot-writing lp-only-moving" data-hero-part="writing"></span></span>
    ${stack("lp-sync-texts", [{ html: "Watching .syncrel/ · updated 4s ago", attrs: 'data-hero-part="watching"' }, { html: "Your agent is writing plan.md…", attrs: 'data-hero-part="writing"' }])}
  </p>`;

// Shown only while M1 plays: the review popover, the approval and the cursor that does it.
const approval = (): string => `
  <span class="lp-ring lp-ring-success lp-only-moving" style="left:421px;top:293px;width:230px;height:101px" data-hero-part="ring" aria-hidden="true"></span>
  <span class="lp-approved-tag lp-only-moving" style="left:566px;top:266px" data-hero-part="approved" aria-hidden="true"><span class="lp-state-dot"></span>Approved</span>
  <span class="lp-popover lp-only-moving" style="left:448px;top:218px" data-hero-part="popover" aria-hidden="true"><span class="btn btn-primary" data-hero-part="looks-good">Looks good</span><span class="btn btn-secondary">Send back</span></span>
  ${demoCursor("left:502px;top:240px", 'data-hero-part="cursor"')}`;

const heroMap = (): string => `
<div class="lp-hero-map" data-hero-map tabindex="0" role="region" aria-label="The map Syncrel draws">
  <div class="lp-hero-stage">
    ${heroEdges()}
    ${HERO_CARDS.map(({ card, x, y, part }) => `<div class="lp-place" style="left:${x}px;top:${y}px" data-hero-card="${part}">${entityCard(card)}</div>`).join("")}
    <span class="lp-new-tag" style="left:506px;top:266px" data-hero-part="new">${agentAvatar("Your agent")}<span>New from your agent</span></span>
    ${approval()}
  </div>
  ${syncPill()}
</div>`;

export const hero = (): string => `
<section class="lp-hero" aria-labelledby="hero-title" data-clip="M1">
  <div class="lp-wrap">
    <div class="lp-hero-top">
      <h1 class="lp-hero-title" id="hero-title">Your agent plans. <br />You watch <br />and steer.</h1>
      <div class="lp-hero-side">
        <p class="lp-lead">Syncrel is a free viewer for the plans your coding agent keeps. The agent writes goals, scores, specs and progress as plain files in your repo. You open them as a live map, tables and a roadmap instead of a wall of markdown, then approve or redirect.</p>
        <div class="lp-actions">
          <a class="btn btn-primary btn-text lp-btn-lg" href="${APP_URL}"><span>Open your repo folder</span></a>
          <a class="btn btn-secondary btn-text lp-btn-lg" href="${EXAMPLE_URL}"><span>See an example plan</span></a>
        </div>
        <ul class="lp-facts" aria-label="In short">
          <li>Free, no paid plans</li>
          <li>Runs on GitHub Pages</li>
          <li>Files stay in your repo</li>
          <li>Works with any coding agent</li>
        </ul>
      </div>
    </div>
    <figure class="lp-hero-demo" aria-label="Example: the plan.md file of the Trailmark plan beside the map Syncrel draws from it">
      <div class="lp-hero-code">
        <div class="lp-hero-code-head"><span class="t-mono-12">trailmark/.syncrel/plan.md</span><span class="lp-tag">Example</span></div>
        <pre class="lp-code" aria-hidden="true"><code>${PLAN_LINES.map(line).join("")}</code></pre>
      </div>
      ${heroMap()}
    </figure>
  </div>
</section>`;
