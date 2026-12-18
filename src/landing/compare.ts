// A free alternative to Eraser, built for plans (landing image 08): the comparison table, the
// plain-text tools agents already use, and the dated footnote. The Eraser facts come from
// eraser.io/pricing as the design states them; nothing is added beyond what the design shows.

import { esc } from "../viewer/ui/html";
import { sectionHead } from "./flows";

type Row = { label: string; syncrel: string; free: string; business: string };

const NOT_INCLUDED = "Not included";

const ROWS: Row[] = [
  { label: "Price", syncrel: "Free, no paid plans", free: "$0", business: "$45 per member a month, billed yearly; $60 monthly" },
  { label: "Files", syncrel: "Unlimited; they are files in your repo", free: "3", business: "Unlimited" },
  { label: "AI", syncrel: "Your own agent, no credits", free: "3 AI credits", business: "100 AI credits a month" },
  { label: "Version history", syncrel: "Full git history, plus a version each time the agent writes", free: "7 days", business: "Unlimited" },
  { label: "Export", syncrel: "Mermaid, Markdown, CSV, JSON, SVG, PNG, PDF", free: "PDF, PNG, SVG, Markdown", business: "PDF, PNG, SVG, Markdown" },
  { label: "GitHub", syncrel: "Lives in your repo; viewer hosted on GitHub Pages", free: NOT_INCLUDED, business: "Included" },
  { label: "Private files", syncrel: "Private by default; nothing is uploaded", free: NOT_INCLUDED, business: "Included" },
  {
    label: "Diagram text",
    syncrel: "Mermaid, an open format. Specs can hold flow, sequence, ER, state and timeline diagrams",
    free: "Eraser’s own syntax for flow, ERD, cloud, sequence and BPMN",
    business: "Same as Free",
  },
  {
    label: "Built for",
    syncrel: "Plans, scores, roadmaps, specs and progress",
    free: "Architecture diagrams and design docs",
    business: "Architecture models and docs kept in sync with cloud, code and docs",
  },
];

const TOOLS: { name: string; text: string }[] = [
  { name: "Plain markdown", text: "PLAN.md and TODO.md work until the plan has tables, links and scores. Syncrel keeps the plain-text habit and adds the views." },
  { name: "GitHub Spec Kit", text: "Keeps specs, plans and tasks as markdown in your repo and walks the agent through them. Syncrel can hold the goals and priorities those specs serve." },
  { name: "Backlog.md", text: "Tasks as markdown files, with a board in the terminal and a local web UI. Syncrel sits a level up: goals, scores, specs and progress." },
  { name: "Task Master", text: "Turns a PRD into tasks.json with dependencies for coding agents. Syncrel focuses on the plan a person reviews, with scores and diagrams." },
];

const cell = (text: string): string => `<td${text === NOT_INCLUDED ? ' class="lp-compare-none"' : ""}>${esc(text)}</td>`;

const table = (): string => `
  <div class="lp-scroll lp-compare-scroll" tabindex="0" role="region" aria-label="Syncrel compared with Eraser">
    <table class="lp-compare">
      <caption class="sr-only">Syncrel compared with the Eraser Free and Eraser Business plans</caption>
      <colgroup><col class="lp-compare-label-col" /><col class="lp-compare-col" /><col class="lp-compare-col" /><col /></colgroup>
      <thead>
        <tr><td></td><th scope="col" class="lp-compare-ours">Syncrel</th><th scope="col">Eraser Free</th><th scope="col">Eraser Business</th></tr>
      </thead>
      <tbody>
        ${ROWS.map((row) => `<tr><th scope="row">${esc(row.label)}</th><td class="lp-compare-ours">${esc(row.syncrel)}</td>${cell(row.free)}${cell(row.business)}</tr>`).join("")}
      </tbody>
    </table>
  </div>`;

export const compare = (): string => `
<section class="lp-section" id="compare" aria-labelledby="compare-title">
  <div class="lp-wrap lp-compare-wrap">
    ${sectionHead("compare", "A free alternative to Eraser, built for plans", "Eraser is excellent at architecture diagrams grounded in live systems. Syncrel does a narrower job: the plan your agent writes and works from. If that is the job you need done, it should not cost a seat.")}
    ${table()}
    <p class="lp-compare-note">Where Eraser is the better choice: cloud architecture diagrams with provider icons, models synced from live infrastructure, and enterprise review workflows. Syncrel does not try to do those.</p>
    <div class="lp-compare-tools-head">
      <h3>And the plain-text tools agents already use</h3>
      <p>These keep plans and tasks as files in the repo, like Syncrel. They are good company, not rivals: Syncrel adds the strategy above the tasks and the views a person needs to review them.</p>
    </div>
    <ul class="lp-tools">
      ${TOOLS.map((tool) => `<li class="lp-tool"><h4>${esc(tool.name)}</h4><p>${esc(tool.text)}</p></li>`).join("")}
    </ul>
    <p class="lp-compare-footnote">Eraser plans and limits are from eraser.io/pricing, checked December 2026. Other tools are described from their own docs. Plans change; check before you decide.</p>
  </div>
</section>`;
