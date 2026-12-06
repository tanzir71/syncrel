// How it works (landing image 03) and Free, and it stays free (image 09): the two diagrams. Both
// are DOM boxes on a fixed 1248px stage with an SVG of their links, so they stay sharp. On small
// screens they scroll inside their own frame. M2 and M6 animate them.

import { agentAvatar, avatar } from "../viewer/ui/controls";
import { esc } from "../viewer/ui/html";
import { revealEdge, stack } from "./demo";

export const sectionHead = (id: string, title: string, lead: string): string => `
  <div class="lp-head">
    <h2 class="lp-title" id="${id}-title">${esc(title)}</h2>
    <p class="lp-lead">${esc(lead)}</p>
  </div>`;

const step = (n: string, title: string, text: string, chip: string, x: number, y: number): string => `
  <div class="lp-step" style="left:${x}px;top:${y}px" data-flow-part="step-${n}">
    <p class="lp-step-title"><span class="lp-num">${n}</span>${esc(title)}</p>
    <p class="lp-step-text">${esc(text)}</p>
    <code class="lp-chip">${esc(chip)}</code>
  </div>`;

const arrow = (x: number, y: number, towards: "down" | "up" | "right"): string => {
  if (towards === "down") return `<path class="lp-arrow" d="M${x - 4} ${y - 5}L${x} ${y}L${x + 4} ${y - 5}"/>`;
  if (towards === "up") return `<path class="lp-arrow" d="M${x - 4} ${y + 5}L${x} ${y}L${x + 4} ${y + 5}"/>`;
  return `<path class="lp-arrow" d="M${x - 5} ${y - 4}L${x} ${y}L${x - 5} ${y + 4}"/>`;
};

// Stage coordinates: the frame is 1248 × 420; the lane labels take the first 128px.
const loopEdges = (): string => `
<svg class="lp-edges" viewBox="0 0 1248 420" width="1248" height="420" aria-hidden="true" focusable="false">
  <g data-flow-edge="to-review"><path class="lp-line" d="M347 107H509V262"/>${arrow(509, 263, "down")}</g>
  <g data-flow-edge="to-decision"><path class="lp-line" d="M607 309L684 308"/>${arrow(685, 308, "right")}</g>
  <g data-flow-edge="looks-good"><path class="lp-line" d="M706 287V107H788"/>${arrow(789, 107, "right")}</g>
  <g data-flow-edge="to-log"><path class="lp-line" d="M985 107H1028"/>${arrow(1029, 107, "right")}</g>
  <g data-flow-edge="next-session"><path class="lp-line" d="M1127 62V25H250V60"/>${arrow(250, 61, "down")}</g>
  <g data-flow-edge="send-back"><path class="lp-line lp-line-dashed" d="M706 330V392H250V154"/>${arrow(250, 153, "up")}</g>
</svg>`;

// While M2 plays: the ring that marks the active step (stage coordinates) and the caption under
// the diagram that says what is happening.
const LOOP_RINGS: readonly (readonly [string, number, number])[] = [
  ["01", 149, 59],
  ["02", 409, 261],
  ["04", 787, 59],
  ["05", 1027, 59],
];
export const LOOP_CAPTIONS = [
  "Your agent drafts the plan as plain files in your repo.",
  "You open Syncrel and see only what changed since you last looked.",
  "Not right yet? Send it back with a note. It lands in review.md.",
  "The agent reads your note and revises. You check again.",
  "Looks good. Approving is one click.",
  "The agent builds the next unblocked task from its spec.",
  "Progress, decisions and what is next are written back to log.md.",
  "The next session starts where this one stopped.",
];

export const howItWorks = (): string => `
<section class="lp-section" id="how-it-works" aria-labelledby="how-it-works-title" data-clip="M2">
  <div class="lp-wrap">
    ${sectionHead("how-it-works", "The agent does the planning. You do the judging.", "Two lanes, one loop. The agent works in files; you step in only to judge what changed.")}
    <div class="lp-scroll" tabindex="0" role="region" aria-label="The loop between your agent and you">
      <figure class="lp-lanes" aria-label="Your agent drafts the plan in plan.md. You review what changed. If it looks right, the agent builds the next task and writes progress to log.md, and the next session starts again. If not, you send it back with a note in review.md.">
        <div class="lp-lane-names" aria-hidden="true">
          <div class="lp-lane-name"><p class="lp-lane-who">${agentAvatar("Your agent")}<strong>Your agent</strong></p><p class="lp-lane-sub">Claude Code, Codex, Cursor or any other</p></div>
          <div class="lp-lane-name"><p class="lp-lane-who">${avatar({ name: "You", initials: "TZ" })}<strong>You</strong></p><p class="lp-lane-sub">In Syncrel, in your browser</p></div>
        </div>
        <div class="lp-stage" aria-hidden="true">
          ${loopEdges()}
          ${step("01", "Drafts the plan", "Goals, features, scores, specs", "plan.md", 152, 62)}
          ${step("02", "Reviews what changed", "Changed cards are marked", "changed since you looked", 412, 264)}
          <div class="lp-decision" style="left:685px;top:287px" data-flow-part="decision"><span class="lp-diamond"></span><span class="lp-diamond lp-diamond-active lp-only-moving" data-flow-part="decision-active"></span><p><strong><span class="lp-num lp-num-ink">03</span>Looks right?</strong><span>Your call</span></p></div>
          ${step("04", "Builds the next task", "Top unblocked task first", "npx syncrel next", 790, 62)}
          ${step("05", "Writes progress back", "Status, decisions, what is next", "log.md", 1030, 62)}
          <span class="lp-edge-label" style="left:634px;top:25px" data-flow-part="label-next">Next session starts here</span>
          <span class="lp-edge-label lp-edge-label-plain" style="left:752px;top:198px" data-flow-part="label-good">Looks good</span>
          <span class="lp-edge-label" style="left:529px;top:392px" data-flow-part="label-back">Send back with a note <code class="lp-chip" data-flow-part="review-chip">review.md</code></span>
          ${LOOP_RINGS.map(([step, x, y]) => `<span class="lp-ring lp-only-moving" style="left:${x}px;top:${y}px;width:202px;height:96px" data-flow-ring="${step}"></span>`).join("")}
          <span class="lp-token lp-only-moving" style="left:343px;top:102px" data-flow-part="token"></span>
        </div>
      </figure>
    </div>
    <p class="lp-foot">${stack(
      "lp-captions",
      ["The agent plans and builds. You judge what changed, in one place.", ...LOOP_CAPTIONS].map((html, i) => ({ html: esc(html), attrs: `data-flow-caption="${i}"` })),
    )}</p>
  </div>
</section>`;

// ---------- Free, and it stays free: one change, as a sequence diagram ----------

const ACTORS = [
  { x: 76, name: "Your agent", sub: "Claude Code, Codex…" },
  { x: 348, name: ".syncrel/ in your repo", sub: "plain files" },
  { x: 625, name: "Syncrel", sub: "in your browser" },
  { x: 862, name: "You", sub: "reviewing" },
  { x: 1077, name: "GitHub Pages", sub: "serves the viewer", outside: true },
];
const LIFELINE = [150, 420, 680, 900, 1138];

const MESSAGES: { n: number; text: string; from: number; to: number; y: number; dashed?: boolean }[] = [
  { n: 1, text: "Sends the viewer once. Static files, no data.", from: 4, to: 2, y: 134, dashed: true },
  { n: 2, text: "Writes plan.md", from: 0, to: 1, y: 168 },
  { n: 3, text: "Change noticed by the folder watch", from: 1, to: 2, y: 202 },
  { n: 4, text: "Marks what changed", from: 2, to: 3, y: 236 },
  { n: 5, text: "Send back: “Link the survey”", from: 3, to: 2, y: 270 },
  { n: 6, text: "Writes your note to review.md", from: 2, to: 1, y: 304 },
  { n: 7, text: "Reads review.md before its next step", from: 1, to: 0, y: 338 },
  { n: 8, text: "Updates plan.md and log.md", from: 0, to: 1, y: 372 },
  { n: 9, text: "Shows the revision. You approve it.", from: 1, to: 2, y: 406 },
];

/** One message arrow in its own reveal box, 8px around the line, so M6 can draw it in. */
const message = (msg: (typeof MESSAGES)[number]): string => {
  const a = LIFELINE[msg.from];
  const b = LIFELINE[msg.to];
  const right = b > a;
  const tip = right ? `M${b - 6} ${msg.y - 4}L${b} ${msg.y}L${b - 6} ${msg.y + 4}` : `M${b + 6} ${msg.y - 4}L${b} ${msg.y}L${b + 6} ${msg.y + 4}`;
  return revealEdge(
    [Math.min(a, b) - 8, msg.y - 8, Math.abs(b - a) + 16, 16],
    `data-seq-step="${msg.n}" data-seq-towards="${right ? "right" : "left"}"`,
    `<path class="lp-line${msg.dashed ? " lp-line-dashed" : ""}" d="M${a} ${msg.y}H${b}"/><path class="lp-arrow" d="${tip}"/>`,
  );
};

const messageLabel = (msg: (typeof MESSAGES)[number]): string => {
  const centre = (LIFELINE[msg.from] + LIFELINE[msg.to]) / 2;
  return `<span class="lp-seq-label" style="left:${centre}px;top:${msg.y - 13}px" data-seq-label="${msg.n}"><span class="lp-num">${msg.n}</span>${esc(msg.text)}</span>`;
};

export const free = (): string => `
<section class="lp-section" id="free" aria-labelledby="free-title" data-clip="M6">
  <div class="lp-wrap">
    ${sectionHead("free", "Free, and it stays free", "There are no paid plans because there is nothing to charge for. Syncrel is static files on GitHub Pages, your plan lives in your repo, and the thinking is done by the agent you already use.")}
    <div class="lp-scroll" tabindex="0" role="region" aria-label="How one change travels">
      <figure class="lp-seq" aria-label="How one change travels. GitHub Pages sends the viewer once, with no data. On your computer, your agent writes plan.md, Syncrel notices the change and marks it, you send it back with a note, Syncrel writes the note to review.md, the agent reads it, updates plan.md and log.md, and Syncrel shows the revision for you to approve. Nothing is uploaded.">
        <div class="lp-seq-stage" aria-hidden="true">
          <div class="lp-seq-local"><p><strong>On your computer</strong><span>Nothing is uploaded. Your files never leave it.</span></p></div>
          <svg class="lp-edges" viewBox="0 0 1248 452" width="1248" height="452" focusable="false">
            ${LIFELINE.map((x) => `<path class="lp-lifeline" d="M${x} 110V430"/>`).join("")}
          </svg>
          ${MESSAGES.map(message).join("")}
          ${ACTORS.map((actor) => `<div class="lp-actor${actor.outside ? " is-outside" : ""}" style="left:${actor.x}px"><strong>${esc(actor.name)}</strong><span>${esc(actor.sub)}</span></div>`).join("")}
          ${MESSAGES.map(messageLabel).join("")}
        </div>
      </figure>
    </div>
    <p class="lp-foot lp-foot-small"><strong>Open source, MIT licensed.</strong> <span>Read every line, fork it, keep it.</span></p>
  </div>
</section>`;
