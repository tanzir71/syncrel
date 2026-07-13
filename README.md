# Syncrel

[![Deploy to Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/tanzir71/syncrel)
[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/tanzir71/syncrel)

Syncrel is a lightweight, local-first product strategy workspace for product teams. It connects ideation, prioritization, inline reader polls, roadmap planning, and PRD/spec handoff through one relational entity graph.

The root URL is a lightweight landing page. Any URL with a `room` query opens the usable app:

- **Spatial Map** for semantic product strategy cards and relations.
- **Structural Grid** for framework fields, scoring, and metadata edits.
- **Spec Document** for the selected entity's PRD/spec text and inline polls.
- **Roadmap Lens** for Now / Next / Later grouping.
- **Settings utilities** for export, CSV round trips, and engineering handoff JSON.

## Architecture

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

## Tech Stack

- Vite + TypeScript, no frontend framework.
- Yjs for collaborative state.
- `y-indexeddb` for local CRDT persistence.
- `y-webrtc` for optional serverless peer-to-peer room sync.
- Optional WebSocket relay support through `?wss=`.
- Optional server persistence on Vercel, Netlify, or PHP shared hosting.
- Dexie for local snapshots.
- Vitest for domain and state mutation tests.

The app is static-first: it works from `dist/` with browser storage even when every server persistence layer is absent. The current main app chunk is reported by `npm run build` at roughly 491 kB before gzip.

## Run Locally

```bash
npm install
npm run dev
```

On `localhost` and `127.0.0.1`, WebRTC signaling is disabled by default to keep local development quiet when public signaling servers are unreachable. Add `?p2p=1` to force the `y-webrtc` provider locally. On non-localhost deployments, P2P sync is enabled by default unless `?p2p=0` is present.

If npm fails with `UNABLE_TO_VERIFY_LEAF_SIGNATURE` on this Windows environment, run commands with Node's system certificate store:

```powershell
$env:NODE_OPTIONS='--use-system-ca'; npm install
```

## Verify

```bash
npm test
npm run build
```

## Deploy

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

## Sync Modes

| Mode | Enablement | Data Location | Collaboration / Sharing |
|---|---|---|---|
| Local-only | Use localhost defaults, or add `?p2p=0` on any host and skip server persistence. | Browser IndexedDB plus local snapshots. | Works offline in one browser profile. Share links open the room name but not another browser's local data. |
| P2P | Default on deployed hosts; use `?p2p=1` on localhost. | Browser IndexedDB, synchronized by Yjs over `y-webrtc` when peers connect. | Good for lightweight live collaboration, but public signaling can be unreliable. The sync chip reports status honestly. |
| Relay | Add `?wss=wss://your-relay-host` when a compatible WebSocket relay is running. | Browser IndexedDB plus relay-assisted Yjs updates. | Adds online presence chips and card-level editing outlines when the relay is configured. |
| Server persistence | Use Vercel Upstash, Netlify Blobs, or PHP `save.php`. | Durable room snapshot and poll votes on the host. | Optional enhancement for share links and no-login poll voting. The client silently falls back to local-first behavior when unavailable. |

## Main Files

- `src/data/syncrel-store.ts` initializes Yjs, IndexedDB persistence, sync providers, Dexie snapshots, remote snapshot saves, and app actions.
- `src/data/remote-persistence.ts` handles optional `/api/rooms/*` and `/save.php` persistence calls.
- `server/room-api.ts` is the shared transport-agnostic room persistence handler.
- `server/upstash-room-store.ts` adapts Upstash Redis for Vercel.
- `netlify/functions/rooms.ts` adapts Netlify Blobs to the shared room handler.
- `src/domain/framework-manager.ts` implements RICE, Story Mapping, and Revenue framework injection.
- `src/domain/linear-exporter.ts` emits Linear-ready JSON.
- `src/ui/app.ts` wires UI interactions to the store.
- `src/ui/spatial-map.ts`, `src/ui/structural-grid.ts`, `src/ui/spec-editor.ts`, and `src/ui/roadmap-lens.ts` render the synchronized lenses.
