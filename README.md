# Syncrel

**Your agent plans. You watch and steer.**

Syncrel is a free viewer for the plans your coding agent keeps. The agent writes goals, scores, specs and progress as plain files in your repo, under a `.syncrel/` folder. You open that folder in your browser and see a live map, tables and a roadmap instead of a wall of markdown. Then you approve the agent's changes or send them back with a note.

There are no accounts and no servers. The site is static files, and nothing you open is uploaded.

- **Live site:** https://tanzir71.github.io/syncrel/
- **Try it:** [open the example plan](https://tanzir71.github.io/syncrel/app/?example=q3-product-strategy) or [the plan from the landing page](https://tanzir71.github.io/syncrel/app/?example=trailmark)
- **Set up your agent:** [docs/agents.md](docs/agents.md)

## How it works

1. Run `npx github:tanzir71/syncrel init` at the top of your repo. It adds `.syncrel/` and a short section to `AGENTS.md` that tells any agent how to keep the plan.
2. Ask your agent to plan. It writes `plan.md` (a Mermaid map, a cards table, phases and tasks), one spec per feature and a log of each session.
3. Open your repo folder in [the viewer](https://tanzir71.github.io/syncrel/app/). It updates within a second or two of each write. Your approvals and notes go to `.syncrel/review.md`, where the agent reads them at the start of its next session.

The plan stays in your repo as Markdown that reads well on GitHub, and one changed value changes one line, so diffs stay small.

## What you can do

- **Open a plan your way.** Choose your repo folder (Chrome and Edge), load a public GitHub repo by link (`/app/?src=gh:<owner>/<repo>`), drop a `.syncrel` folder, a `PLAN.md` or a Mermaid file on the page, or start from an example.
- **Read it in five lenses.** Map, Fields (scores side by side), Roadmap (now, next and later), Spec and Progress (phases, the task under way and the session log). The same plan sits behind all five.
- **Follow the map.** Each card sits under the card that drives it, joined by labelled lines: drives, blocks, signal from and hands off to. Select a card to edit it, trace its path to the goal, or show its Mermaid source beside the map.
- **Score with a method you know.** RICE, ICE, value and effort, WSJF, MoSCoW and more, each with a short guide to how it ranks the work.
- **Review the agent's work.** Changes since you last looked are marked. Approve them, or send them back with a note. Saved versions let you compare and restore.
- **Check the plan.** Rules in `rules.md` check that features trace back to a goal, specs exist, nothing blocks itself, and more.
- **Bring plans in and out.** Import Mermaid, CSV, JSON or Markdown and review it on the map before saving. Export a zip, CSV, JSON, Mermaid or an image of the view, or share a link to it.
- **Read-only where it has to be.** Plans from GitHub, dropped files and folders in browsers that can't write files open read-only, with a note that says why.

## For your agent

The `syncrel` command line keeps the plan from the shell, and its MCP server gives an agent the same steps as tools:

| Command | Does |
|---|---|
| `init` | Starts `.syncrel/` and the `AGENTS.md` section |
| `next` | The task to work on, with its phase, card, spec and done-when list |
| `check` | Runs the plan checks; exits with 1 when one fails |
| `done <task-id>` | Ticks a task in `plan.md` |
| `log --did <text>` | Adds the session to the top of `log.md` |
| `review` | The open notes in `review.md` |
| `mcp` | Starts the MCP server |

Syncrel isn't on npm yet, so each command is run as `npx github:tanzir71/syncrel <command>`. [docs/agents.md](docs/agents.md) explains the files, the steps an agent follows each session, and the setup for Claude Code, Codex and Cursor.

## Links

| What | Where |
|---|---|
| The landing page | https://tanzir71.github.io/syncrel/ |
| The viewer | https://tanzir71.github.io/syncrel/app/ |
| The example plan from the app screens | https://tanzir71.github.io/syncrel/app/?example=q3-product-strategy |
| The example plan from the landing page | https://tanzir71.github.io/syncrel/app/?example=trailmark |
| Every component and colour | https://tanzir71.github.io/syncrel/gallery/ |
| How an agent keeps a plan | [docs/agents.md](docs/agents.md) |

Each page shows a small stamp with the commit it was built from.

The viewer also reads two things from its address: `?lens=map|fields|roadmap|spec|progress` picks the lens, and `?card=<id>` selects a card.

## Run it locally

```bash
npm install
npm run dev
```

Then open http://127.0.0.1:5173/app/.

On Windows, if npm fails with `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, use Node's system certificate store:

```powershell
$env:NODE_OPTIONS='--use-system-ca'; npm install
```

## Check a change

```bash
npm test               # unit tests
npm run build          # type check and build to dist/
npm run check:bundle   # the viewer stays at or under 350 kB, the landing at or under 150 kB
npm run test:e2e       # browser tests with Playwright, including accessibility and screenshots
npm run perf           # first load of the examples, and panning a plan of 200 cards
```

The browser tests compare the main screens with the baselines in `tests/e2e/__screenshots__/`. When a screen changes on purpose, check the difference Playwright reports, then run `npx playwright test smoke --update-snapshots`. Baselines are kept per platform, so on a new kind of machine the first run writes them and fails once.

`npm run shots` saves 1440 × 900 screenshots for a milestone to `handoff/progress/`.

## Publish to GitHub Pages

The site is published without GitHub Actions:

```bash
npm run deploy
```

This builds the site on your machine, runs the bundle check and adds the build to the `gh-pages` branch as one new commit. It never force-pushes. GitHub Pages serves that branch, so the live site updates a minute or two later.

- It stops if tracked files have uncommitted changes, so the stamp always matches a commit. Pass `--allow-dirty` to publish anyway.
- `npm run deploy -- --dry` builds the commit without pushing it.
- In the repo settings, Pages is set to **Deploy from a branch**, with `gh-pages` and `/ (root)`.

## How it's built

Vite and TypeScript, with no UI framework: pages are plain functions that return HTML. The runtime libraries are Dexie (recent folders and saved versions), Mermaid (loaded only when a spec has a diagram) and the self-hosted Inter and Geist Mono fonts.

| Folder | Holds |
|---|---|
| `src/format/` | Reads and writes every `.syncrel` file. No DOM; shared with the command line |
| `src/model/` | The plan graph, scores, layout, diffs and tracing |
| `src/domain/` | Planning methods, their fields, and CSV |
| `src/checks/` | The plan rules and their runner |
| `src/sources/` | Opening a folder, a GitHub repo, an example or dropped files |
| `src/store/` | App state, writing files, watching for changes and saved versions |
| `src/viewer/` | The viewer: shell, lenses, inspector, dialogs and styles |
| `src/landing/` | The landing page and its motion |
| `src/gallery/` | The component gallery |
| `src/cli/` | The command line and MCP server |

[handoff/ARCHITECTURE.md](handoff/ARCHITECTURE.md) has the full design of the code, and [handoff/DESIGN.md](handoff/DESIGN.md) the visual rules.

## History

This version was rebuilt from a new design, one milestone at a time. [handoff/PROGRESS.md](handoff/PROGRESS.md) has what each milestone added, with screenshots, and the [pull request](https://github.com/tanzir71/syncrel/pull/2) has the checklist.

The previous Syncrel was a strategy workspace with rooms, live collaboration and server copies. Its code is gone. `CODEX_HANDOFF.md`, `PLAN.md`, `docs/architecture.md` and `docs/handoff.md` describe it and are kept as history only.
