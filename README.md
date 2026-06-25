# Syncrel

Syncrel is a lightweight, local-first product strategy workspace for product teams. It connects ideation, prioritization, customer feedback, and PRD/spec handoff through one relational entity graph.

The first screen is the usable app, not a landing page:

- **Spatial Map** for semantic product strategy cards and relations.
- **Structural Grid** for framework fields, scoring, and metadata edits.
- **Spec Document** for the selected entity's PRD/spec text.
- **Feedback drawer** for linked customer notes and impact weighting.
- **Survey and Linear utilities** for no-login voting packets and engineering handoff JSON.

## Tech Stack

- Vite + TypeScript, no frontend framework.
- Yjs for collaborative state.
- `y-indexeddb` for local CRDT persistence.
- `y-webrtc` for serverless peer-to-peer room sync.
- Dexie for local snapshots.
- `lz-string` for compact survey links.
- Vitest for domain and state mutation tests.

The app is designed to deploy as static files on cheap shared hosting. The production main app chunk currently builds at roughly 320 kB before gzip.

## Run Locally

```bash
npm install
npm run dev
```

On `localhost` and `127.0.0.1`, WebRTC signaling is disabled by default to keep local development quiet when public signaling servers are unreachable. Add `?p2p=1` to the URL to force the `y-webrtc` provider locally. On non-localhost deployments, P2P sync is enabled by default unless `?p2p=0` is present.

If npm fails with `UNABLE_TO_VERIFY_LEAF_SIGNATURE` on this Windows environment, run commands with Node's system certificate store:

```powershell
$env:NODE_OPTIONS='--use-system-ca'; npm install
```

## Verify

```bash
npm test
npm run build
```

## Main Files

- `src/data/syncrel-store.ts` initializes Yjs, IndexedDB persistence, WebRTC sync, Dexie snapshots, and app actions.
- `src/domain/framework-manager.ts` implements RICE, Story Mapping, and Revenue framework injection.
- `src/domain/survey.ts` creates and imports compressed no-login voting payloads.
- `src/domain/linear-exporter.ts` emits Linear-ready JSON.
- `src/ui/app.ts` wires UI interactions to the store.
- `src/ui/spatial-map.ts`, `src/ui/structural-grid.ts`, and `src/ui/spec-editor.ts` render the three synchronized lenses.
- `vote.html` and `src/vote.ts` render the external client voting page.
