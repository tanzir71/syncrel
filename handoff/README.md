# Syncrel redesign handoff

This folder is everything Claude Code needs to rebuild Syncrel from the Figma redesign. The rebuild happens in small milestones, and each task goes live on GitHub Pages through `npm run deploy`.

## What Syncrel becomes

A free, static viewer for the plans a coding agent keeps.

- **The agent writes the plan.** It is plain files in the user's repo, under a `.syncrel/` folder: markdown, a Mermaid map and tables.
- **The person watches and judges.** Syncrel opens that folder in the browser and shows it as a map, fields, a roadmap, specs and progress. It marks what changed since the person last looked. They approve, or send it back with a note that lands in `review.md`, and the agent reads that note before its next step.
- **It replaces long markdown files** (PLAN.md, TODO.md, the STATUS block in handoff files) with views a newcomer can read in seconds.
- **It is completely free.** Static files on GitHub Pages: no accounts, no servers, nothing uploaded. Opening a local folder works in Chrome and Edge through the File System Access API. Other browsers get a read-only view, or load a public repo by link.
- **It is a free alternative to Eraser for plans.** Diagrams are Mermaid text, an open format. Version history, imports, exports, plan checks and tracing a card's path are all included.

## How to start

Open Claude Code in the repo root (`D:\claude-upgrade-26\syncrel`) and paste:

```
Read CLAUDE.md, then handoff/MILESTONES.md. Start with M0 and work through the milestones in order, following the loop in CLAUDE.md. Push after every task so the live site updates. Stop only for the cases CLAUDE.md lists.
```

To continue later, paste the same prompt. The STATUS block in `handoff/MILESTONES.md` says where to pick up.

## How to watch progress

- **Live site:** `https://tanzir71.github.io/syncrel/`, published from the `gh-pages` branch by `npm run deploy` after each task. The landing page is at `/`, the app at `/app/`, the component gallery at `/gallery/` and the previous app at `/legacy/` until M12 retires it. Every page shows a small build stamp with the commit and milestone.
- **Draft pull request:** `redesign` into `master`, with a milestone checklist that is updated as milestones close.
- **Commits:** one per task, named `M<n>.<task>: …`, on the `redesign` branch.
- **`handoff/PROGRESS.md`:** one entry per finished milestone, with links to try and screenshots in `handoff/progress/`.

## Map of this folder

| Path | What it is |
|---|---|
| `MILESTONES.md` | The ordered plan, M0 to M12, with tasks, acceptance checks and a STATUS block |
| `ARCHITECTURE.md` | Target architecture, the `.syncrel` file format, the Mermaid subset, writing and watching files, history, checks, the CLI and MCP |
| `DESIGN.md` | Design rules, components, encoding grammar, layout metrics and the screen index with Figma node IDs |
| `MOTION.md` | The six animated landing sections, as timelines |
| `PROGRESS.md` | The progress ledger Claude Code fills in |
| `PR_BODY.md` | The body of the draft pull request, with the milestone checklist |
| `design/tokens.css` | Colour, space, type, shadow and motion tokens generated from Figma (frozen contract) |
| `design/screens/` | The 17 app screens exported from Figma (1440 × 900) |
| `design/landing/` | The landing page, section by section, plus the full page |
| `design/system/` | Foundations, encoding grammar, interaction details, entity cards, icons |
| `design/motion/` | MP4 recordings of the six landing animations |
| `examples/` | Two complete `.syncrel` example plans, plus an empty one for first run, used as fixtures and demos |
| `ci/pages.yml` | The first GitHub Pages workflow. Not used: the owner can't run Actions, so `npm run deploy` publishes to the `gh-pages` branch instead |

## Screens that changed direction

Two screens were designed before the move to plain files. Do not build these parts.

- **07 Share dialog.** It describes rooms, live sessions and server copies. Sharing is now a link that loads a public repo read-only (`/app/?src=gh:owner/repo`), plus exports. That image is not in `design/screens/`.
- **Reader polls in 04 Spec.** Voting needs a server, so there is no voting. If a spec contains a poll block, render the results the agent wrote, read-only.
