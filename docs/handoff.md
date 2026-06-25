# LLM Handoff: Syncrel MVP

## Intent

Build on Syncrel as a local-first product strategy ecosystem inspired by Productboard/Fibery-style product management and Eraser-like sharp technical UI. The app should remain a usable product workspace, not a marketing site.

## Design Constraints

- Sharp rectangular UI, no rounded cards or glass.
- Dense but readable operational interface.
- True app first screen: map, grid, spec, framework controls, settings, and chat are available without a marketing shell.
- Spatial map is for database entities and semantic relations only. Do not turn it into a generic whiteboard.
- Keep the static/shared-hosting posture. Avoid server requirements unless explicitly requested.

## Current Status

Implemented:

- Vite + TypeScript app at repo root.
- Local-first store with Yjs, y-indexeddb, y-webrtc, and Dexie snapshotting.
- Seed product workspace.
- Three synchronized lenses:
  - Spatial Map
  - Structural Grid
  - Spec Document with inline reader polls
- Framework templates:
  - RICE
  - User Story Mapping
  - Revenue Assignment
- Linear-ready JSON exporter.
- Domain and mutation tests.

## Important Files

- `src/domain/types.ts`: canonical data model.
- `src/domain/framework-manager.ts`: template/schema injection.
- `src/domain/linear-exporter.ts`: Linear JSON export.
- `src/data/mutations.ts`: pure state mutations used by all lenses.
- `src/data/syncrel-store.ts`: browser store and persistence/sync boundary.
- `src/data/seed.ts`: initial product data.
- `src/ui/app.ts`: UI composition and event wiring.
- `src/styles.css`: visual system and responsive layout.
- `tests/*.test.ts`: behavior contracts.

## Known Engineering Tradeoffs

- The MVP stores one canonical `SyncrelState` object in a Yjs map. This is straightforward and works for the first build. For heavier simultaneous editing, split state into Y maps keyed by entity ID and Y text types for docs.
- WebRTC is disabled on localhost unless the URL includes `?p2p=1`; deployed hosts enable it by default. This avoids local QA failures when public signaling DNS is blocked.
- The spec editor is a textarea with inline poll blocks rather than Tiptap/Editor.js. This keeps bundle size low and preserves static hosting simplicity. A future editor can slot in behind `store.patchEntity(entityId, { doc })` and the poll mutations.
- The spatial map is custom DOM/SVG. This avoids importing a generic drawing engine and keeps the surface product-data-specific.
- The Linear exporter produces copyable JSON, not authenticated API calls. Add a backend or OAuth flow only when secrets can be stored safely.

## Next Best Steps

1. Add per-entity Y maps and Y.Text documents for better CRDT conflict resolution.
2. Add a real resizable pane layout if users need persistent custom workspaces.
3. Add CSV import/export for the structural grid.
4. Add a dedicated relation inspector for changing edge labels after creation.
5. Add richer poll analytics and shareable read-only doc links.
6. Add Playwright e2e tests for the map-grid-spec binding flow.

## Verification Commands

```bash
npm test
npm run build
```

Use `NODE_OPTIONS=--use-system-ca` if npm registry certificate verification fails on this machine.
