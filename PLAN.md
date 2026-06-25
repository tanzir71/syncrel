# Syncrel — Competitive Analysis & Refinement Plan

_Prepared June 2026. Scope: competitive positioning, performance, real‑time sync, and a feature roadmap for Syncrel (the local‑first product‑strategy workspace) with cross‑cutting notes for the React/shadcn `tutorapp.quest` prototype._

---

## 1. Executive summary

Syncrel occupies a genuinely differentiated niche: a **local‑first, single relational graph** that unifies a spatial map, an editable grid, a spec document, and customer feedback — deployable as static files with no server. The closest commercial analogue is **Fibery** (entity graph + whiteboards + PRDs); the dominant incumbent is **Productboard** (feedback → roadmap). Neither is local‑first, and one strong feedback‑centric competitor — **Cycle** — was acquired by Atlassian and is being sunset, displacing customers and opening a window.

The blocker today is not features, it is **feel**. Syncrel is meant primarily as an **internal team tool**, so fast multi-user sync and dead-simple sharing — room links you can send a teammate, like the tutor app — are first-class priorities. Both Syncrel and the tutorapp prototype lag because of architecture, not hardware. The single biggest cause in Syncrel was rebuilding the entire DOM on every keystroke and drag. This plan documents the competitive picture, the concrete lag sources, a prioritized performance program, a Google‑Docs‑style sync architecture, and a Now/Next/Later feature roadmap. It also proposes a multi-surface, file-oriented workspace (boards, sheets, docs) so ideation stays fluid (§7).

**Shipped in this pass** (committed, type‑checked, tested, built):

1. **Density & UI** — a single sizing scale; compact controls and checkboxes; denser map cards and grid; the interface now suits narrow, dense panels.
2. **Canvas** — robust drag (pointer capture, click/drag threshold, clamping) and **draw‑to‑connect** (drag a card's handle onto another card; live preview; directional arrowheads).
3. **Performance (P0)** — replaced the full‑`innerHTML` re‑render with a static shell plus **per‑region, dirty‑checked repaints** and **event delegation**; text‑focused regions are never clobbered.
4. **Sync prototype** — an optional, dependency‑free **WebSocket relay provider** for Yjs (`?wss=wss://host`), the transport half of Google‑Docs‑style sync.

---

## 2. Competitive landscape

| Tool | Core job | Strengths | Gaps / watch‑outs | Entry price |
|---|---|---|---|---|
| **Productboard** | Feedback → prioritization → roadmap | Aggregates feedback across channels and maps it to features; formula prioritization (RICE, WSJF, ROI, custom), now down to sub‑features; AI insight extraction; embeds Figma/FigJam/Miro/Loom | Heavyweight; cloud‑only; less flexible data model | ~$25/user/mo |
| **Fibery** | Connected product workspace | Flexible **entity graph** ("product knowledge graph"), collaborative **whiteboards** (insert views into boards), PRD editor, AI; share spaces without sharing data | Power = complexity; setup curve; cloud‑only | ~$10–12/user/mo |
| **Aha!** | Strategic roadmapping | Enterprise portfolio visibility, goals/initiatives, dependency & capacity planning, AI | Expensive; heavy process | ~$59/user/mo |
| **Airfocus** | Modular prioritization & roadmaps | Highly customizable scoring frameworks; modular, not rigid | Narrower than full suites | ~$19/user/mo |
| **Dovetail** | Research / insights repository | Tag findings → themes; evidence for stakeholders; strong for research‑heavy teams | Not a roadmapping tool | ~$29/user/mo |
| **Cycle** | Feedback hub on autopilot | AI feedback capture/processing, Slack/Intercom/HubSpot/calls, deep Linear & GitHub loop | **Acquired by Atlassian; product sunsetting (≈Oct 2025)** — folding into Jira; customers migrating | — |
| **Eraser / Miro / tldraw / React Flow** | Canvas & diagrams | Eraser = sharp technical diagrams; Miro = collaborative whiteboard; tldraw = high‑perf infinite‑canvas SDK with multiplayer; React Flow = node‑graph with built‑in pan/zoom/drag and **virtualization** | Generic canvases aren't product‑data‑aware — Syncrel's constraint to keep the map entity/relation‑specific is correct | — |

**Reading of the market.** Productboard owns "customer‑centric roadmapping"; Aha! owns enterprise strategy; Dovetail owns research; Fibery owns "flexible connected workspace." Prioritization frameworks (RICE et al.) are now table stakes (Syncrel's exhaustive framework library: §8). AI feedback summarization is becoming standard. The Cycle exit removes a beloved, design‑forward, Linear‑integrated feedback tool from the independent market.

---

## 3. Where Syncrel can win (positioning)

Differentiators that none of the incumbents combine:

- **Local‑first & own‑your‑data.** Instant local reads/writes, offline capability, static/cheap hosting, no vendor lock‑in. This is both a performance story (zero‑latency interactions) and a trust story.
- **One relational graph across four lenses.** Map, grid, spec, and feedback all render from the same entities/relations — no copies, no re‑syncing between modules. Fibery is the only close analogue and it is far heavier.
- **Sharp, dense, operational UI.** Eraser‑like technical aesthetic rather than a generic SaaS whiteboard — now actually dense after this pass.
- **Fluid, multi-surface canvas (planned).** Boards, sheets, and docs alongside the structured lenses, with one-action promotion into the graph — see §7.
- **No‑login survey packets + Linear handoff.** Compressed, serverless voting links and engineering‑ready JSON fit a static deployment with no OAuth.
- **Enterprise wedge.** The Revenue framework's account-expansion framing is a concrete beachhead most generic tools ignore.

**Immediate opportunity:** position against the **Cycle sunset** — "local‑first feedback‑to‑spec for teams who want to own their data," with the Linear handoff Cycle users already expect.

---

## 4. Why it feels laggy (diagnosis)

Performance target to anchor against: **interaction latency under ~100 ms** from input to first visual feedback; local‑first apps should feel "faster than the network" because reads/writes are local. The lag is architectural.

**Syncrel (code‑grounded):**

1. **Full DOM rebuild on every state change (primary cause — now fixed).** `mountApp` ran `root.innerHTML = renderApp(state)` on _every_ mutation: every drag commit, every debounced keystroke, every field edit destroyed and recreated the rail, command bar, SVG map + all cards, the entire grid, spec, utility dock, and feedback list. This also wiped focus/caret (separately patched) and re‑bound all listeners each time.
2. **Whole‑state deep clone per mutation.** `cloneState` copies every entity, relation, feedback, vote, and schema field on each edit — O(total state) per keystroke.
3. **Single‑blob CRDT.** The entire `SyncrelState` is stored at one Yjs map key (`state`). Every change re‑serializes and syncs the _whole document_, so network deltas are document‑sized rather than field‑sized — the opposite of granular collaborative sync. (The architecture doc already flags this.)
4. **P2P signaling cost.** `y-webrtc` depends on public signaling servers, which add latency/jitter and can fail — not the reliable, low‑latency channel collaborative editing needs.

**tutorapp.quest (React + shadcn/Radix + Vite):** different stack, familiar causes — unmemoized components re‑rendering on unrelated state, a large Radix/shadcn dependency surface shipped in one bundle, no route‑level code‑splitting, and likely un‑virtualized long lists. React's own guidance: memoize (or adopt the React 19 compiler), split bundles, and virtualize lists beyond ~50–100 items.

---

## 5. Performance plan (prioritized)

**P0 — shipped this pass.** Static shell + per‑region dirty‑checked repaints + event delegation. A keystroke in the spec doc now touches only the spec region (and is skipped entirely while that field has focus); editing a field repaints only the grid and the affected map cards; unrelated regions and the shell are untouched. Listeners are bound once at the root and survive repaints.

**P1 — granular updates (next).**
- **Per‑entity DOM identity.** Give each card/row a stable key and reconcile by key so only changed nodes update. Options: a tiny keyed‑diff helper (hand‑rolled, ~100 LOC) or a small library (`morphdom`, ~3 kB, or `lit-html`). Keep the no‑framework posture for Syncrel; reserve libraries for the React app.
- **Drag on `requestAnimationFrame`.** Coalesce pointer‑move writes to one per frame; commit once on drop (already commit‑on‑drop).
- **Stop deep‑cloning whole state.** Use structural sharing (copy only the touched entity/array) or an immutable helper (Immer). This removes O(n) work per keystroke.

**P2 — scale & payload.**
- **Virtualize the grid** when rows exceed ~100 (render only visible rows + buffer).
- **Code‑split** heavy/optional modules (framework engine, survey/Linear exporters, the vote page — already a separate entry) so the first paint ships less JS. Current app chunk ≈ 325 kB / ~102 kB gzipped.
- **Granular CRDT** (see §6) so sync deltas shrink from document‑sized to field/character‑sized.

**tutorapp.quest.** Profile with React DevTools; wrap pure components in `React.memo` or enable the React 19 compiler (typically 30–60% fewer re‑renders); split routes with `React.lazy`; import Radix primitives individually and audit bundle with `rollup-plugin-visualizer`; virtualize long lists.

**Measurement (make it a habit).** Track INP / interaction latency against the 100 ms budget, run Lighthouse on the built site, and watch the frame budget (16 ms) during drag. Add a perf check to CI so regressions are caught.

---

## 6. Real‑time sync architecture (Google‑Docs‑style)

**Principle.** Google Docs feels instant because edits apply to a local model immediately and synchronize in the background. Yjs is the right foundation: it is a CRDT (conflict‑free), peer‑aware, transport‑swappable, and pairs a network provider with local persistence (`y-indexeddb`). The work is to (a) use a reliable transport and (b) make the data model granular.

**Phase 1 — reliable transport (shipped prototype).** `src/data/websocket-sync.ts` adds a dependency‑free `WebsocketSyncProvider`: on connect it sends full Yjs state, then streams incremental updates both ways over a central WebSocket relay, applying remote updates with the provider as transaction origin to prevent echo loops, with auto‑reconnect. Enable with `?wss=wss://your-host`; default **off** so the static/local‑first posture is preserved. A central relay is more reliable and lower‑latency than public WebRTC signaling.

**Phase 2 — granular CRDT model (the real unlock).** Replace the single `state` blob with shared types:
- Entities: a `Y.Map` keyed by entity id, each value its own `Y.Map` of fields → only the edited field syncs.
- Relations: a `Y.Map`/`Y.Array` of edges.
- Spec documents: a **`Y.Text`** per entity → character‑level merge, i.e. true concurrent editing like Google Docs.
Observe deeply and update only the affected DOM node (ties directly into P1). This shrinks each update to a tiny delta and eliminates whole‑state last‑writer‑wins.

**Phase 3 — presence & hosting.** Add the **Awareness** protocol for live cursors, selection highlights, and who‑is‑online. For production, run a managed sync server — `y-websocket`/**Hocuspocus**, or hosted **Liveblocks / PartyKit / y‑sweet** — with auth and server‑side persistence. Keep `y-webrtc` as the optional serverless path; keep `y-indexeddb` for offline. Conflicts resolve automatically via the CRDT; the server is for relay + durability, not for merge logic.

**Net:** Phase 1 is in place; Phases 2–3 convert Syncrel from "syncs the whole doc occasionally" to "streams keystrokes with cursors," which is the Google‑Docs experience.

---

## 7. Multi-surface workspace (fluid, file-oriented work)

Today Syncrel is one fixed layout — map + grid + spec + feedback — over a single entity graph. To make work feel **fluid rather than rigid** (the FigJam / Sheets / Docs feeling of opening different files), a workspace should hold **many surfaces of different types**, created and arranged freely, while still sharing the same underlying relational graph.

**Two classes of surface.**

- **Structured lenses** (today's strength): Map, Grid, and Spec — typed views bound to entities and relations. The handoff constraint that the map stays entity/relation-specific (not a generic whiteboard) is *preserved* by keeping these distinct from freeform boards.
- **Freeform surfaces** (the new fluidity):
  - **Board** — a FigJam-style canvas for sticky notes, frames, arrows, and quick sketches, where nothing has to be a tracked entity yet.
  - **Sheet** — a lightweight spreadsheet for ad-hoc tables, models, and lists that aren't (yet) part of the schema.
  - **Doc** — a free rich-text page for notes, briefs, and meeting records, separate from any one entity's spec.

**The key move: fluid promotion.** Ideation starts loose on a Board, Sheet, or Doc; any element can then be **promoted** into the structured graph — a sticky note becomes a tracked Feature, a sheet row becomes an entity with fields, a doc heading becomes a Spec. This is the bridge between fluid and rigid: users never have to start structured, and structure is always one action away. (Fibery's "insert views into whiteboards" and Productboard's embeds are partial versions; promotion in *both* directions is the differentiator.)

**Workspace model.**

- Add a `surfaces` collection: `{ id, type: 'map' | 'grid' | 'spec' | 'board' | 'sheet' | 'doc', name, icon, parentId?, content }`. Structured surfaces reference the shared graph; freeform surfaces own their content and can link to entities.
- **Navigation:** a left **file tree / surface switcher** in the rail, plus **tabs** for open surfaces and a `Cmd-K` palette to jump to or create one. Folders give Notion-style organization.
- **Many of a kind:** several Boards, several Sheets, multiple map views (e.g. one map per initiative) — not a single fixed canvas.
- **Cross-surface flow:** drag an entity from the Grid onto a Board to drop a live card; embed a saved Grid view inside a Board; backlink a Doc to an entity. Content stays connected as it moves between surfaces.

**Performance & sync (ties to §6).** Model each surface as a **Yjs subdocument** (`Y.Doc` per surface), loaded lazily and synced independently, so a 500-element board never slows the grid and only the open surface streams updates. The file tree lives in the root doc; surface bodies load on open. This keeps large multi-file workspaces snappy and makes per-surface presence/cursors natural.

**Phasing.**

- **Foundation:** `surfaces` collection + switcher/tabs; make today's Map/Grid/Spec the first surface instances.
- **Freeform:** Board (sticky notes/frames) and Doc (rich text via `Y.Text` / Tiptap), then Sheet.
- **Fluidity:** promotion (note to entity, row to entity), cross-surface drag, embedded views, backlinks.

---

## 8. Framework library (exhaustive)

Syncrel's `FrameworkManager` does three things per template: **inject schema fields**, **compute derived fields**, and **lay out the map** (axes / positions). Productboard and Airfocus compete largely on "supports every framework," so the catalogue below is the exhaustive target set Syncrel can ship as templates. **Implemented today:** RICE, User Story Mapping, Revenue Assignment. Two structural advantages: Syncrel's entity types (`goal · actor · impact · feature · deliverable`) **are literally Impact Mapping**, and a single **data-driven weighted-score engine** (fields + formula + layout axes) collapses most scoring frameworks into one mechanism — so most rows below are cheap once the engine is config-driven.

**A. Prioritization & scoring** (weighted-formula family — one shared engine)

- **RICE** — Reach × Impact × Confidence ÷ Effort. _Implemented._
- **ICE** — Impact × Confidence × Ease (lightweight RICE).
- **Value vs. Effort** — 2×2 map by value and effort (quick wins / big bets / fill-ins / time-sinks).
- **Weighted Scoring** — configurable weighted criteria → composite score (the generic engine the others reduce to; Airfocus's core).
- **WSJF** — Weighted Shortest Job First = Cost of Delay ÷ Job Size (SAFe).
- **Cost of Delay / CD3** — economic urgency; CD3 = CoD ÷ duration.
- **MoSCoW** — Must / Should / Could / Won't (categorical buckets).
- **Kano** — Basic / Performance / Excitement from functional‑vs‑delight survey pairs (ties to the no‑login survey).
- **Opportunity Scoring (ODI)** — importance vs. satisfaction gap (Ulwick / outcome‑driven innovation).
- **Eisenhower** — Urgent × Important 2×2.
- **Impact vs. Effort** — classic effort matrix.
- **Buy‑a‑Feature / Priority Poker** — collaborative budget/voting prioritization (reuses survey packets).
- **Stack / forced ranking** — single ordered list.
- **PIE / PXL** — experiment (CRO) prioritization: Potential, Importance, Ease.

**B. Discovery & outcome**

- **Impact Mapping** — goal → actor → impact → deliverable. _Native to the data model — effectively already the schema; ship as a first‑class layout._
- **User Story Mapping** — persona → backbone steps → release slices. _Implemented._
- **Opportunity Solution Tree** — outcome → opportunities → solutions → experiments (Teresa Torres, continuous discovery).
- **Jobs To Be Done (JTBD)** — job statements + desired outcomes.
- **North Star Framework** — North Star Metric + input metrics, with work mapped to inputs.
- **OKRs** — Objectives → Key Results; link features/deliverables as bets toward KRs.
- **GIST** — Goals, Ideas, Step‑projects, Tasks.
- **HEART** — Happiness, Engagement, Adoption, Retention, Task success (Google UX metrics).
- **AARRR ("Pirate")** — Acquisition → Activation → Retention → Referral → Revenue.

**C. Strategy & business model**

- **Revenue Assignment** — contract value, urgency, at‑risk account, weighted pipeline (regional/enterprise framing). _Implemented._
- **Now / Next / Later** — horizon roadmap framing.
- **Three Horizons** — H1 / H2 / H3 portfolio balance.
- **Lean Canvas / Business Model Canvas** — one‑surface strategy canvas (fits a multi‑surface Board, §7).
- **Value Proposition Canvas** — jobs / pains / gains ↔ products.
- **SWOT** and **Porter's Five Forces** — situational / strategic canvases.

**Implementation note.** Make a framework a **data record, not code**: `{ fields[], formula, layout: { xAxis, yAxis | swimlanes }, defaults }`. RICE / ICE / WSJF / weighted then differ only by formula and axes; MoSCoW / Eisenhower / Kano are categorical layouts; Impact Mapping and Story Mapping are relation/lane layouts. This turns "support every framework" from a backlog into configuration — a concrete edge over heavier competitors — and lets teams clone and customize their own.

---

## 9. Feature roadmap (Now / Next / Later)

Context: Syncrel is built **primarily for internal team use**, so this roadmap is reordered by **ease of build** (you'll start the _Now_ items soon) and **sharing/collaboration is pulled forward**. Effort tags: **S** = small (hours–day), **M** = medium (days), **L** = larger (week+).

### Sharing & collaboration (the internal-team priority)

Most of the sharing primitive already exists — workspaces are scoped by `?room=<id>` — so team sharing is mostly surfacing and hosting, not new architecture:

- **(S) Shareable workspace links** — a **Share** button that names the room and copies its URL; a teammate opens the link and lands in the same workspace. _Highest leverage, lowest effort — it leads the Now list._
- **(S–M) Live multiplayer** — the `?wss=` relay added this pass already streams a room in real time; run a small relay (or hosted y‑websocket / PartyKit) so a shared link becomes a shared **live** session, then layer presence/cursors (Next).
- **(S) Deploy like the tutor app** — `npm run build` emits a static `dist/` you host anywhere and send a URL, exactly as you shared the tutor app; add an optional snapshot export (or a tiny `save.php`‑style endpoint) for environments without the relay.

### Now — ordered easiest-first

- **(S) Shareable workspace links** — see above; do this first.
- **(S) Empty & onboarding states** that teach the map↔grid↔spec binding (pure UI/copy).
- **(S) CSV export** of the grid; **(M) CSV import** to create entities (handoff item).
- **(S–M) Create / delete entities on the canvas** — double‑click empty space to add; delete affordance on a selected card; one `addEntity` / `removeEntity` mutation.
- **(M) Relation inspector** — click an edge to relabel / retype / delete (needs SVG hit‑areas + `removeRelation`).
- **(M) Undo / redo** — wire Yjs `UndoManager` to the root doc + `Cmd‑Z` / `Cmd‑Shift‑Z`.
- **(L) Command palette & keyboard nav** — `Cmd‑K` to jump / create / run a framework; largest Now item, do last.

### Next (1–2 months)

- **Presence & cursors** — who's online, live selection and cursors via the Awareness protocol; completes real team collaboration and pairs with Sharing above.
- **Multi-surface workspace** — Board, Sheet, and Doc files for fluid ideation, with promotion into the graph (see §7).
- **Saved views & filters** on the grid (by framework, status, score).
- **AI insight extraction** from feedback (theme/impact tagging) — Productboard parity.
- **Feedback intake integrations** (Slack, Intercom, email) — step into the Cycle gap.
- **Embeds** (Figma/FigJam/Loom) in the spec document.

### Later (quarter+)

- **Granular sharing & permissions** — member roles and "share a space without sharing data" (Fibery‑style); shared room links are the internal default until then.
- **Objectives / portfolio roadmap** view — Aha! parity for outcomes.
- **Public roadmap & voting portal** (extends the no‑login survey) — lower priority for an internal tool.
- **Mobile / responsive companion**; **AI PRD drafting** from linked feedback + scores.

---

## 10. What shipped & how to use it

- **Density/UI, canvas drag + draw‑to‑connect, incremental rendering, sync prototype** — all committed to git (baseline → improvements → perf/sync) and verified: `npm run build` (tsc + vite) and `npm test` (11/11) pass.
- **Flags:** `?wss=wss://host` enables central‑relay sync; `?p2p=1|0` forces/disables WebRTC; `?room=<id>` selects a workspace.
- **Draw a relation:** hover a card → drag the `+` handle onto a target card (type comes from the Spatial Map's relation‑type select). The dropdown form remains as a fallback.

---

## 11. Engineering next steps

1. Land P1 (keyed reconcile + structural sharing) — removes the remaining whole‑region/whole‑state work.
2. Migrate to the granular CRDT model (§6 Phase 2); wire deep observers to keyed DOM updates.
3. Add **Playwright** e2e for the map‑grid‑spec binding and draw‑to‑connect (Playwright is already a dev dependency; the handoff requests it).
4. Stand up a `y-websocket`/Hocuspocus server and add Awareness presence.
5. Add an INP/Lighthouse budget check to CI.

---

## Sources

- [Productboard release notes](https://support.productboard.com/hc/en-us/articles/360060759874-Productboard-Release-Notes) · [Productboard 2026 review (Featurebase)](https://www.featurebase.app/blog/what-is-productboard) · [Prioritization frameworks](https://www.productboard.com/glossary/product-prioritization-frameworks/)
- [Fibery — Whiteboards](https://fibery.com/features/whiteboards) · [Fibery — Product management](https://fibery.com/product-management) · [Fibery vs Productboard](https://fibery.io/blog/fibery-vs-x/fibery-vs-productboard/)
- [Best product management tools 2026 (airfocus)](https://airfocus.com/blog/best-product-management-tools-compared/) · [Aha! vs Productboard (monday.com)](https://monday.com/blog/rnd/aha-vs-productboard/) · [Productboard alternatives (UserJot)](https://userjot.com/blog/top-9-productboard-alternatives)
- [Cycle joining Atlassian](https://www.atlassian.com/blog/announcements/cycle-joining-atlassian) · [Cycle alternatives after acquisition](https://blog.buildbetter.ai/cycle-app-acquired-by-atlassian-top-alternatives-for-product-teams/)
- [tldraw SDK](https://tldraw.dev/) · [React Flow — performance](https://reactflow.dev/learn/advanced-use/performance)
- [Yjs](https://github.com/yjs/yjs) · [Yjs docs](https://docs.yjs.dev/) · [CRDT libraries 2026 (Yjs/Automerge/Loro)](https://www.pkgpulse.com/guides/yjs-vs-automerge-vs-loro-crdt-libraries-2026)
- [Optimistic UI patterns](https://simonhearne.com/2021/optimistic-ui-patterns/) · [Local‑first / snappy UI (RxDB)](https://rxdb.info/articles/local-first-future.html)
- [React performance best practices 2025](https://dev.to/alex_bobes/react-performance-optimization-15-best-practices-for-2025-17l9) · [Avoiding unnecessary re‑renders](https://react.wiki/performance/avoid-unnecessary-rerenders/)
