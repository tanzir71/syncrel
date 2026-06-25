# Syncrel Architecture

## Product Model

Syncrel uses a single normalized `SyncrelState` object:

- `workspace`: room, selected entity, active framework, update timestamp.
- `entities`: goals, impacts, features, notes, deliverables, and inline spec polls.
- `relations`: typed edges such as `drives`, `blocked-by`, and `signal-origin`.
- `schema`: active framework fields and relation type definitions.

The spatial map, grid, and spec editor all render from that same state. They never own separate copies of an entity.

## Persistence And Sync

`src/data/syncrel-store.ts` is the browser-facing data boundary.

It initializes:

- `Y.Doc`
- a root Yjs map named `syncrel`
- `IndexeddbPersistence` with room-scoped key `syncrel:<room>`
- `WebrtcProvider` with room-scoped key `syncrel:<room>`
- Dexie snapshots through `src/data/persistence.ts`

The current implementation stores the canonical state object at Yjs map key `state`. That keeps the MVP compact and easy for other agents to understand. A later multi-user hardening pass can split entities, polls, and relations into separate Y maps/arrays for finer-grained conflict behavior.

On local hosts (`localhost`, `127.0.0.1`, `::1`), `WebrtcProvider` is disabled unless `?p2p=1` is present. This avoids noisy console errors when public signaling servers are blocked during local QA. On deployed hosts, WebRTC is enabled by default and can be disabled with `?p2p=0`.

## Mutation Flow

Pure mutations live in `src/data/mutations.ts` and are tested in `tests/state-mutations.test.ts`.

UI components call store actions:

1. UI event calls a `SyncrelStore` method.
2. Store reads current `SyncrelState`.
3. Store applies a pure mutation or framework helper.
4. Store writes the new state into Yjs.
5. Subscribers re-render all lenses.
6. Dexie snapshot is queued.

## Framework Engine

`FrameworkManager` injects schema fields and calculates derived fields.

- RICE adds `reach`, `impact`, `confidence`, `effort`, `valueScore`, and `riceScore`, then plots cards by value and effort.
- Story Mapping adds persona, backbone step, release slice, and rank fields, then lays cards by journey step and release slice.
- Revenue adds contract value, urgency, enterprise account, at-risk account, and weighted pipeline value fields, then sorts by weighted value.

## Reader Polls And Handoff

Inline spec polls live on the selected entity under `entity.polls`. The browser keeps a local `syncrel:spec-viewer` id so each unique viewer can cast one vote per poll while still preserving the app's static-hosting posture.

Linear export is intentionally API-ready JSON, not a live API call. This keeps the MVP self-hostable without OAuth or server secrets.
