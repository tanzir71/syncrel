# Syncrel

A free, static viewer for the plans a coding agent keeps.

Your agent writes the plan as plain files in your repo, under a `.syncrel/` folder: markdown, a Mermaid map and tables. Syncrel opens that folder in your browser and shows it as a map you can read in seconds. There are no accounts and no servers, and nothing is uploaded.

**Try it:** [open the example plan](https://tanzir71.github.io/syncrel/app/?example=q3-product-strategy)

> Syncrel is being rebuilt in the open from a new design, one milestone at a time, on the `redesign` branch. Follow along in the [draft pull request](https://github.com/tanzir71/syncrel/pull/2) and in [handoff/PROGRESS.md](handoff/PROGRESS.md). The plan is in [handoff/MILESTONES.md](handoff/MILESTONES.md).

## What works now

- **Open a plan.** Choose your repo folder (Chrome and Edge), load a public GitHub repo by link (`/app/?src=gh:<owner>/<repo>`), drop a `.syncrel` folder or a `PLAN.md` on the page, or open an example.
- **Watch it change.** When your agent writes to a local folder, the view updates within a second or two. GitHub plans are checked every 30 seconds.
- **Read the map.** Cards sit under the card that drives them, joined by labelled lines: drives, blocks, signal and hands off to. Select a card to see and edit its details, trace its path, or split the map with its Mermaid source.
- **Five views.** Map, Fields (scores side by side), Roadmap (now, next and later), Spec and Progress (phases, the task under way and the session log), with a guide to the planning frameworks.
- **Review your agent's work.** Changes since you last looked are marked. Approve them, or send them back with a note that lands in `review.md` for the agent's next session. Saved versions let you compare and restore.
- **Bring plans in and out.** Import Mermaid, CSV, JSON or Markdown and review it on the map before saving. Export a zip, CSV, JSON, Mermaid or an image of the view. Share a link to the view.
- **Plan checks.** Rules in `rules.md` check that features trace back to goals, specs exist, nothing blocks itself and more.
- **A command line and MCP server for your agent.** `npx github:tanzir71/syncrel init` sets a repo up; `next`, `check`, `done`, `log` and `review` keep the plan; `mcp` gives the same steps as tools. See [docs/agents.md](docs/agents.md).
- **Read-only where needed.** Plans from GitHub, dropped files, and folders in browsers that can't write files open read-only, with a note that says why.

Still to come: the landing page, and retiring the previous app.

## For your agent

Run `npx github:tanzir71/syncrel init` at the top of your repo, then ask your agent to plan. [docs/agents.md](docs/agents.md) explains the files, the steps an agent follows each session, and the setup for Claude Code, Codex and Cursor.

## Links

| What | Where |
|---|---|
| The landing page | https://tanzir71.github.io/syncrel/ |
| The viewer | https://tanzir71.github.io/syncrel/app/ |
| An example plan | https://tanzir71.github.io/syncrel/app/?example=q3-product-strategy |
| Every component and colour | https://tanzir71.github.io/syncrel/gallery/ |
| The previous app (until the rebuild is done) | https://tanzir71.github.io/syncrel/legacy/ |

Each page shows a small stamp with the milestone and the commit it was built from.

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
npm run check:bundle   # the viewer stays at or under 350 kB
npm run test:e2e       # browser tests with Playwright
npm run shots          # screenshots for a milestone, saved to handoff/progress/
```

## Publish to GitHub Pages

The site is static files, published without GitHub Actions:

```bash
npm run deploy
```

This builds the site on your machine, runs the bundle check and adds the build to the `gh-pages` branch as one new commit. It never force-pushes. GitHub Pages serves that branch, so the live site updates a minute or two later.

- It stops if tracked files have uncommitted changes, so the stamp always matches a commit. Pass `--allow-dirty` to publish anyway.
- `npm run deploy -- --dry` builds the commit without pushing it.
- In the repo settings, Pages is set to **Deploy from a branch**, with `gh-pages` and `/ (root)`.

## Built with

Vite and TypeScript, with no UI framework. Pages are plain functions that return HTML. The only runtime libraries the viewer uses are Dexie, for the list of recent folders, and the self-hosted Inter and Geist Mono fonts.

## The previous app

Until the rebuild is finished, the site's root URL still serves the previous Syncrel: a local-first product strategy workspace with rooms, live collaboration and optional server copies. Its notes follow. They will be removed when the rebuild retires that code.

[![Deploy to Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/tanzir71/syncrel)
[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/tanzir71/syncrel)

Syncrel is a lightweight, local-first product strategy workspace for product teams. It connects ideation, prioritization, inline reader polls, roadmap planning, and PRD/spec handoff through one relational entity graph.

The root URL is a lightweight landing page. Any URL with a `room` query opens the usable app:

- **Spatial Map** for semantic product strategy cards and relations.
- **Structural Grid** for framework fields, scoring, and metadata edits.
- **Spec Document** for the selected entity's PRD/spec text and inline polls.
- **Roadmap Lens** for Now / Next / Later grouping.
- **Settings utilities** for export, CSV round trips, and engineering handoff JSON.

### Architecture

Syncrel is **static-first with optional layers**: the core app is a bundle of static files that works entirely from browser storage; P2P sync and server persistence are add-ons, not requirements.

```
                Browser (the whole app)
┌────────────────────────────────────────────────────┐
│  Vite + TypeScript app (no frontend framework)      │
│  Spatial Map · Structural Grid · Spec Doc · Roadmap │
│            │                                        │
│  One relational entity graph (cards, relations,     │
│  scores, specs, polls) stored as a Yjs CRDT         │
│            │                                        │
│  y-indexeddb ── local persistence (works offline)   │
│  Dexie ──────── local snapshots                     │
└──────┬─────────────────────┬───────────────────────┘
       │ optional            │ optional
       ▼                     ▼
  y-webrtc P2P          server persistence (pick one):
  room sync             • Vercel + Upstash Redis (api/rooms/*)
  (?p2p=1 / ?p2p=0)     • Netlify Blobs (netlify/functions)
  or ?wss= relay        • PHP shared hosting (save.php → rooms/*.json)
```

All three server targets share the same handler logic (`server/room-api.ts` for Vercel/Netlify), and every layer degrades gracefully: missing Upstash env vars return `503` and the browser simply stays local-first.

### Tech Stack

- Vite + TypeScript, no frontend framework.
- Yjs for collaborative state.
- `y-indexeddb` for local CRDT persistence.
- `y-webrtc` for optional serverless peer-to-peer room sync.
- Optional WebSocket relay support through `?wss=`.
- Optional server persistence on Vercel, Netlify, or PHP shared hosting.
- Dexie for local snapshots.
- Vitest for domain and state mutation tests.

The app is static-first: it works from `dist/` with browser storage even when every server persistence layer is absent. The current main app chunk is reported by `npm run build` at roughly 491 kB before gzip.

### Local sync

On `localhost` and `127.0.0.1`, WebRTC signaling is disabled by default to keep local development quiet when public signaling servers are unreachable. Add `?p2p=1` to force the `y-webrtc` provider locally. On non-localhost deployments, P2P sync is enabled by default unless `?p2p=0` is present.

### Deploy the previous app

Vercel is the primary hosted path. Netlify and shared-hosting PHP are kept as supported fallbacks.

| Target | Command / Config | Persistence Layer | Notes |
|---|---|---|---|
| Vercel | `vercel` or `vercel --prod`; see `DEPLOY_VERCEL.md` | Optional Upstash Redis through `api/rooms/[roomId].ts` and `api/rooms/[roomId]/votes.ts` | `vercel.json` runs `npm run build`, serves `dist`, and rewrites non-API paths to `index.html`. Missing Upstash env vars return `503` and the browser stays local-first. |
| Netlify | `netlify.toml` | Netlify Blobs through `netlify/functions/rooms.ts` | Uses the same shared `server/room-api.ts` handler as Vercel. |
| Shared Hosting | `npm run build`, then upload `dist/` | PHP file storage through `save.php` | Vite copies `public/save.php` into `dist`. PHP hosts need write access beside `save.php` so `rooms/*.json` can be created. |

Quick Vercel path:

```bash
npm i -g vercel
vercel
vercel --prod
```

Optional Vercel persistence requires:

```bash
vercel env add UPSTASH_REDIS_REST_URL production preview development
vercel env add UPSTASH_REDIS_REST_TOKEN production preview development
```

### Sync Modes

| Mode | Enablement | Data Location | Collaboration / Sharing |
|---|---|---|---|
| Local-only | Use localhost defaults, or add `?p2p=0` on any host and skip server persistence. | Browser IndexedDB plus local snapshots. | Works offline in one browser profile. Share links open the room name but not another browser's local data. |
| P2P | Default on deployed hosts; use `?p2p=1` on localhost. | Browser IndexedDB, synchronized by Yjs over `y-webrtc` when peers connect. | Good for lightweight live collaboration, but public signaling can be unreliable. The sync chip reports status honestly. |
| Relay | Add `?wss=wss://your-relay-host` when a compatible WebSocket relay is running. | Browser IndexedDB plus relay-assisted Yjs updates. | Adds online presence chips and card-level editing outlines when the relay is configured. |
| Server persistence | Use Vercel Upstash, Netlify Blobs, or PHP `save.php`. | Durable room snapshot and poll votes on the host. | Optional enhancement for share links and no-login poll voting. The client silently falls back to local-first behavior when unavailable. |

### Main Files

- `src/data/syncrel-store.ts` initializes Yjs, IndexedDB persistence, sync providers, Dexie snapshots, remote snapshot saves, and app actions.
- `src/data/remote-persistence.ts` handles optional `/api/rooms/*` and `/save.php` persistence calls.
- `server/room-api.ts` is the shared transport-agnostic room persistence handler.
- `server/upstash-room-store.ts` adapts Upstash Redis for Vercel.
- `netlify/functions/rooms.ts` adapts Netlify Blobs to the shared room handler.
- `src/domain/framework-manager.ts` implements RICE, Story Mapping, and Revenue framework injection.
- `src/domain/linear-exporter.ts` emits Linear-ready JSON.
- `src/ui/app.ts` wires UI interactions to the store.
- `src/ui/spatial-map.ts`, `src/ui/structural-grid.ts`, `src/ui/spec-editor.ts`, and `src/ui/roadmap-lens.ts` render the synchronized lenses.
