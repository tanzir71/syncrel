# CODEX_HANDOFF.md — Syncrel Refinement Loop

_Prepared 2026-07-07. This file is the execution contract for an autonomous coding agent (Codex) running in a loop. It supersedes `PLAN.md` for execution order; `PLAN.md` remains useful background reading (performance diagnosis §4–6, framework library §8)._

---

## 0. How to run this loop (read every iteration)

**Protocol — one task per iteration:**

1. Read the `STATUS` block below and the task checklists.
2. Pick the **first unchecked `[ ]` task in the lowest-numbered incomplete phase**. Do not skip ahead; phases are ordered by user-visible impact.
3. Implement only that task. Keep the diff small and focused.
4. Verify with the task's acceptance criteria **and** the global gate:
   ```bash
   npm test && npm run build
   ```
   (`npm run build` runs `tsc` first, so this covers type checking.)
5. Mark the task `[x]`, append the commit hash after it, and update the `STATUS` block.
6. Commit with message `refine: <task id> <short description>`.
7. If a task fails verification **twice**, mark it `[!]` with a one-line reason, commit the note, and move to the next task. Never leave the tree broken.

**STATUS**

```
Last completed task: V.3 Screenshot baseline (ce48ee3)
Current phase: Complete
Blocked tasks: (none)
Final summary: Phases 1-5 and V.1-V.3 are complete; global gate is green; Vercel build and local preview smoke were verified during Phase 5.
```

---

## 1. Ground rules (never violate)

- **Minimal stack is the identity.** Vite + TypeScript, no frontend framework, no React/Vue/Svelte, no Tailwind, no CSS-in-JS. The whole app must remain understandable by a beginner reading `src/`.
- **Allowed new runtime dependencies (only if a task calls for it):** none by default. Anything else requires a `[!]` note instead of installing it. Dev-dependencies for testing (e.g. `@playwright/test`) are fine.
- **Static-first posture.** The app must always work as pure static files with IndexedDB persistence. Server persistence (Netlify Blobs, PHP, Vercel) stays an optional enhancement layer.
- **Design language:** sharp rectangular UI, `border-radius: 0`, dense-but-readable, Eraser/Linear-like technical aesthetic. Light theme is canonical. No glassmorphism, no gradients-as-decoration, no rounded cards.
- **The spatial map is entity/relation-specific.** Do not turn it into a generic whiteboard.
- **Never regress:** all existing tests in `tests/` keep passing; production app chunk stays **≤ 350 kB pre-gzip** (currently ~320 kB — check `npm run build` output).
- **No secrets in the repo.** Server config only via environment variables.
- **Do not rewrite working systems** (store, mutations, region-repaint renderer) unless a task explicitly says so.

---

## 2. Context — what Syncrel is

Local-first product strategy workspace: a spatial map (entities + typed relations), a structural grid (framework fields), a spec document with inline reader polls, and export/handoff utilities — all rendered from one `SyncrelState` graph synced via Yjs (`y-indexeddb` local, `y-webrtc` optional P2P, optional WebSocket relay).

**Routing:** `/` (no query) = landing page. `/?room=<id>` = the app. `&access=view` = read-only.

**Key files**

| File | Role |
|---|---|
| `src/main.ts` | Entry; landing vs app routing, boot screen |
| `src/ui/landing.ts` | Landing page HTML (template string) |
| `src/ui/app.ts` (2540 lines) | App shell, command bar, event delegation, drag, panels |
| `src/ui/spatial-map.ts` / `structural-grid.ts` / `spec-editor.ts` | The three lenses |
| `src/styles.css` (4235 lines) | Entire visual system; density tokens in `:root` |
| `src/data/syncrel-store.ts` | Yjs store, persistence/sync boundary |
| `src/data/mutations.ts` | Pure state mutations (tested) |
| `src/domain/framework-manager.ts` | RICE / Story Map / Revenue + framework catalog |
| `netlify/functions/rooms.ts` + `_shared/room-api.ts` | Optional room persistence API (transport-agnostic core) |
| `public/save.php` | Shared-hosting persistence fallback |
| `tests/*.test.ts` | Vitest contracts — the safety net for this loop |

**Renderer:** static shell rendered once; per-region dirty-checked `innerHTML` repaints keyed by an HTML signature; events delegated from the root. Text-editing focus blocks that region's repaint so the caret survives.

---

## 3. Competitor analysis — what "confidence" looks like

The user's diagnosis: *the landing page and app state don't inspire confidence that this is a working app.* Benchmarks:

| Competitor | What they nail | What Syncrel should copy |
|---|---|---|
| **tldraw / Excalidraw** | Zero-friction trust: root URL **is** the product, no signup, share a link to collaborate. tldraw's tagline is five words ("very good free whiteboard"). | Instant "Try it now" that drops the visitor into a live seeded workspace in one click. Confidence comes from *using* it in 5 seconds, not from marketing copy. |
| **Eraser** | Sharp technical aesthetic; landing shows the *real* product, not illustrations. | Replace the fake CSS "preview" mock with a real screenshot or a live embedded canvas. |
| **Linear** | Credibility through polish: crisp OG image, consistent spacing, keyboard-first, changelog. | OG image, favicon consistency, keyboard shortcuts surfaced, visible "what's new". |
| **Productboard** | Prioritization UI is pleasant; hierarchical scoring is table stakes. | Framework scoring must feel first-class in grid + map (sortable score columns, score badges on cards). |
| **Fibery** | Entity graph + whiteboards + PRDs in one tool; flexible but heavy. | Syncrel's one-graph/three-lenses story is the differentiator — the landing must *show* the same entity in map, grid, and spec. |
| **Airfocus / ProdPad** | Modular, pick-what-you-need positioning. | Frameworks as opt-in modules (already true) — market it that way. |

**Market note (from `PLAN.md` §2, still valid):** Cycle's Atlassian sunset displaced feedback-tool users; prioritization frameworks are table stakes; nobody incumbent is local-first. Positioning line to use on the landing page: *"Own your data. Runs in your browser. Nothing to install, no account, free."*

**The confidence gap, concretely (from code audit):**

1. Landing "product preview" (`landing.ts` lines 96–149) is a hand-built CSS mock with fake numbers ("57 votes", "RICE 367.5") — reads as vaporware.
2. No `og:image` despite `twitter:card summary_large_image` — link shares render broken.
3. "Open view-only" CTA points at a shared public room (`syncrel-start`) that any visitor can have polluted — first impression is other people's junk.
4. Boot screen is unstyled text ("initializing workspace"); boot errors dump raw exception messages.
5. Silent sync: if WebRTC signaling fails, users get no indication whether collaboration works — the app *feels* broken even when local-first is working perfectly.
6. No empty states: a fresh room with no entities gives no guidance.
7. Spec editor is a bare `textarea`; no visual affordance that polls/markdown exist.
8. No mobile handling on the app route (`body { overflow: hidden }`, fixed rails) — visitors checking on a phone see a broken layout instead of a graceful message.

Every Phase 1–2 task below traces back to one of these.

---

## 4. Phase 1 — Landing page credibility

Goal: a visitor decides "this is a real, working tool" within 10 seconds.

- [x] **1.1 Real product preview.** Remove the fake CSS mock (`landing-preview-*` markup in `landing.ts` and its CSS). Replace with a real screenshot: run the app with the seed room, capture at 2× (Playwright: `page.screenshot()` of `/?room=demo-preview` after seeding), save as `public/screenshots/workspace.png` (light, < 300 kB, WebP preferred with PNG fallback). Frame it in a plain 1px-border container with an "actual product" caption. _Accept: landing shows a genuine screenshot; no fake metric strings remain in `landing.ts`._ — 91bdba6
- [x] **1.2 Live demo CTA.** Change the primary CTA to "Try it now — no signup" linking to a **fresh random room** pre-seeded with the starter workspace (already the behavior of `createWorkspaceRoomId()` + seed). Change the secondary CTA from the shared `syncrel-start` view-only room to a **read-only snapshot demo room** whose content is seeded deterministically on load and never syncs P2P (append `&p2p=0`). _Accept: secondary CTA always shows clean seeded content regardless of what strangers did._ — 2f741cd
- [x] **1.3 OG/social image.** Create `public/og-image.png` (1200×630) from the 1.1 screenshot with title overlay; add `og:image`, `og:url`, `twitter:image` meta to `index.html`. _Accept: all `og:*`/`twitter:*` tags present and pointing at real files._ — d4c6aff
- [x] **1.4 Hero rewrite.** H1 becomes a value statement, not the brand name (brand is already in the header). Suggested: "Product strategy that stays connected." Lede ≤ 20 words. Add the trust line: "Local-first · No account · Free · Your data stays in your browser." _Accept: no marketing claim on the page that the product can't demonstrate._ — ec47a97
- [x] **1.5 Landing responsiveness.** Audit `landing-*` CSS at 360px, 768px, 1024px: nav collapses to a single CTA on mobile, preview stacks, framework chips wrap, no horizontal scroll. _Accept: no horizontal overflow at 360px (verify via Playwright viewport test)._ — 12a2ea0
- [x] **1.6 "How it works" honesty pass.** The workflow/system/compare sections are long text walls. Cut total landing copy by ~40%; each compare row max 2 sentences; delete the "SYS 01/02" labels if they read as filler. Keep the "What Syncrel is not" section (it builds trust). _Accept: landing renders under 2 screens of scroll at 1440×900 above the footer._ — 6ab1b66
- [x] **1.7 Footer + meta trust signals.** Add version stamp (read from `package.json` at build via Vite `define`), link to GitHub repo (if public) or changelog anchor, keep tanziro.com + coffee links. _Accept: version visible in footer and matches `package.json`._ — 5b49b46

---

## 5. Phase 2 — App shell: first-run confidence

Goal: opening a room never looks broken, empty, or silent.

- [x] **2.1 Styled boot screen.** Replace both boot templates in `main.ts` with a branded, centered card (logo mark, room name, subtle progress shimmer). Error state: human message ("Couldn't open this workspace"), the technical detail in a `<details>`, and two actions — "Retry" and "Start a fresh workspace". _Accept: throwing inside `SyncrelStore.create` renders the friendly error with working actions._ — 2d4ab95
- [x] **2.2 Sync status indicator.** Add a small status chip to the command bar: `Local only` / `Connecting…` / `Live · N online` / `Offline copy`. Derive from provider events in `syncrel-store.ts` (webrtc `peers`/`status`, websocket open/close, plus `navigator.onLine`). Clicking it opens a plain-language popover explaining where data lives. _Accept: chip visibly changes state when `?p2p=0` vs `?p2p=1`; unit test for the state-derivation function._ — 1fc9c59
- [x] **2.3 Empty states.** Fresh room with zero entities: the map region shows an inline guide (3 actions: "Add a card", "Pick a framework", "Import CSV") instead of a blank grid. Grid and spec panels get one-line empty hints. _Accept: `visibleFrameworkEntities` empty ⇒ guide renders; adding one entity removes it._ — d32348d
- [x] **2.4 Mobile/small-viewport gate.** Below 768px on the app route, show a full-screen notice: "Syncrel is built for desktop browsers" with a copy-link button and the landing link. (A responsive app is out of scope — a graceful gate beats a broken layout.) _Accept: 375px viewport shows the gate, not overlapping panels._ — c127a2b
- [x] **2.5 Toast/feedback consistency.** Every action that currently succeeds silently (copy link, export, import, snapshot save, CSV import, framework added, entity deleted) fires the existing share-toast pattern. Centralize into one `showToast(message, tone)` helper. _Accept: grep shows no user action path without feedback; helper unit-tested._ — a06ab7b
- [x] **2.6 Destructive-action guards.** Entity delete, room delete, and "create new workspace over import" get a confirm step (inline confirm button swap, not `window.confirm`). _Accept: single click never destroys data._ — 1e6b716
- [x] **2.7 Keyboard + focus polish.** Visible `:focus-visible` outlines everywhere (2px solid `--blue`, offset 1px); `Esc` closes topmost panel/modal consistently; `?` opens a shortcuts overlay listing existing bindings (Cmd-K palette, Esc, arrows if any). _Accept: tab-through of command bar shows outlines; shortcuts overlay lists ≥ 5 real shortcuts._ — 10f5105
- [x] **2.8 View-only mode clarity.** In `access=view`, show a persistent "Viewing" badge in the command bar with a "Request edit link" hint, and visually disable (not hide) editing affordances so the app still looks fully featured. _Accept: view mode is visually distinct and read-only paths throw no console errors._ — 249e2d1

---

## 6. Phase 3 — Core surface refinements

Goal: the three lenses feel precise and fast, not prototype-y.

- [x] **3.1 Canvas feel.** Drag already uses pointer capture + threshold. Add: `requestAnimationFrame`-coalesced pointer-move (one write per frame), cursor changes per tool (`grab/grabbing`, crosshair for connector), and zoom-toward-cursor on wheel (anchor the zoom at pointer position, not center). _Accept: dragging at 60Hz commits ≤ 1 state write per frame (assert via a counter in a vitest of the drag helper if extracted, else manual note)._ — e4c11d4
- [x] **3.2 Card visual hierarchy.** Map cards: entity-type accent (existing colors), framework score badge (e.g. RICE score chip) when the active framework computes one, and a subtle selected state (2px `--ink` outline). Max title 2 lines with ellipsis. _Accept: seeded RICE room shows score chips; long titles never overflow the card._ — b3627d0
- [x] **3.3 Relation inspector.** Selecting an edge opens a small inspector (in the existing tool-panel stack) to change its type/label or delete it. Uses existing mutations; add one if missing (`updateRelation`). _Accept: mutation covered in `tests/state-mutations.test.ts`; edge label editable end-to-end._ — 3a0ee93
- [x] **3.4 Grid upgrade.** Column sort indicators (asc/desc arrows), sticky header row, row hover, and a computed-score column pinned when a framework is active. Virtualize only if row count > 200 (cheap: render window of 250 rows max with a "showing N of M" notice — no library). _Accept: sorting stable; 500-row synthetic state renders without jank (manual check + notice visible)._ — 136c4ea
- [x] **3.5 Spec editor affordances.** Keep the `textarea` (bundle-size rule) but add: a slim toolbar (Insert poll, H1/H2 prefix, bullet prefix — text manipulation on the textarea), live word count, and a rendered read view toggle (existing markdown-ish renderer or a minimal one, escape-safe). View-only visitors see the rendered view by default. _Accept: XSS test — entity doc containing `<script>` renders inert (unit test)._ — 871043d
- [x] **3.6 Poll display.** Poll blocks inside the spec get result bars (CSS width %, vote counts, total voters) and a "voted" state for the current viewer id. _Accept: vote once ⇒ bar updates, second vote in same browser blocked (existing behavior) and visibly communicated._ — 78586a9
- [x] **3.7 styles.css structure pass.** Do not split files (keep single-file simplicity) but reorganize into clearly commented sections (tokens / base / landing / shell / map / grid / spec / panels / modals / utilities), delete dead selectors (verify by grepping class usage across `src/`), and ensure every hardcoded color is a token. _Accept: `npm run build` output CSS size same or smaller; no visual diffs on the seeded room (screenshot compare)._ — c1c7e05

---

## 7. Phase 4 — Features (minimal-stack, table-stakes from competitor analysis)

Order matters; stop when the loop budget runs out — earlier items carry more value.

- [x] **4.1 Now/Next/Later roadmap lens.** A fourth lightweight view (tab or panel) grouping entities by a `horizon` field (`now|next|later`, added to schema defaults) with drag between columns. Reuses existing entities/mutations — no new deps. This is the single most-expected PM artifact (Productboard/Airfocus table stakes). _Accept: mutation tests for horizon changes; view renders from same state as other lenses._ — 3ab342a
- [x] **4.2 Framework score sorting everywhere.** Active framework's computed score sortable in grid and selectable as map layout axis (some frameworks already lay out by score — make it explicit in a small "layout by" dropdown). _Accept: switching layout mode repositions cards deterministically (unit test on layout function)._ — 41cb369
- [x] **4.3 CSV round-trip completeness.** Verify import handles quoted commas/newlines (tests exist in `tests/csv.test.ts` — extend), add export of the *current grid view* (respecting sort/framework fields), and surface both in Settings with copy explaining round-trip. _Accept: export → import → deep-equal entity fields._ — ede8986
- [x] **4.4 Workspace templates.** "New workspace from template" on the landing and command palette: 3 templates (Feature prioritization / Story map / Revenue-expansion review) built from existing framework seeds. Pure data, no deps. _Accept: each template opens with correct framework active and ≥ 5 seeded entities._ — 6bc884b
- [x] **4.5 Presence cursors (only if WebSocket relay configured).** Using Yjs awareness on the existing `WebsocketSyncProvider`, show colored name chips of online users in the command bar and card-level "someone is editing" outlines. Skip live cursors on canvas (scope control). _Accept: two browser tabs on `?wss=` show each other; degrades to nothing without relay._ — a591543
- [x] **4.6 Poll share packet polish.** The compressed no-login vote links: add a vote landing view that shows the spec excerpt + poll, thanks the voter, and links back. _Accept: vote flow works with JS-only static hosting; test in `tests/share.test.ts` extended._ — c5bad9b
- [x] **4.7 Granular CRDT (stretch — only attempt if all above are `[x]`).** Split the single `state` blob: `Y.Map` of entities keyed by id, `Y.Array` for relations, `Y.Text` per spec doc. Migrate via `state-migrations.ts` versioning. This is the largest task in this file; read `PLAN.md` §6 first. _Accept: all tests pass + a new migration test proving old rooms load._ — 9b5f7f2

---

## 8. Phase 5 — Vercel deployment artifact

Goal: anyone (including a beginner) deploys Syncrel to Vercel free tier in < 10 minutes. Netlify and PHP fallbacks stay untouched.

- [x] **5.1 `vercel.json` + static deploy.** Add at repo root:
  ```json
  {
    "buildCommand": "npm run build",
    "outputDirectory": "dist",
    "rewrites": [{ "source": "/((?!api/).*)", "destination": "/index.html" }]
  }
  ```
  The app is a single `index.html` with query-param routing, so the rewrite is a safety net, not a requirement. _Accept: `npx vercel build` (or Vercel preview deploy) serves the landing and `/?room=x`._ — 2436788
- [x] **5.2 Port the rooms API to `api/`.** Vercel auto-deploys functions from `api/`. Create `api/rooms/[roomId].ts` and `api/rooms/[roomId]/votes.ts` that call the **existing transport-agnostic** `handleRoomRequest(request, recordStore)` from `netlify/functions/_shared/room-api.ts` (move the shared module to `server/room-api.ts` and re-export from the Netlify path so both import it). Implement `RoomRecordStore` against **Upstash Redis via the Vercel Marketplace** (`@upstash/redis`, REST-based, works in serverless; free tier 500K commands/month) using env vars `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`. If env vars are absent, the API returns `503 { ok:false, error:"persistence not configured" }` and the client silently stays local-first (verify `remote-persistence.ts` already tolerates failures — it should; fix if not). _Accept: `tests/remote-room-api.test.ts` runs against the store interface with an in-memory fake; no behavior change for Netlify._ — 0c1e692
- [x] **5.3 `DEPLOY_VERCEL.md`.** Beginner-oriented, numbered steps: fork/clone → `npm i -g vercel` → `vercel` → connect Upstash from Vercel Marketplace (optional step, clearly marked "skip for local-only mode") → set env vars → `vercel --prod`. Include a troubleshooting table (build fails on `tsc`, blank page = wrong output dir, API 503 = env vars). _Accept: doc exists, every command copy-pasteable, no secrets._ — 329309e
- [x] **5.4 README refresh.** Update README: deploy badges/sections for Vercel (primary), Netlify, and shared hosting (PHP); the sync-modes matrix (local-only / P2P / relay / server persistence) in one table. _Accept: README accurately reflects the three deploy paths and current scripts._ — 6aef250

---

## 9. Verification harness (build once, use every iteration)

- [x] **V.1 Playwright smoke suite.** Add `@playwright/test` (dev dep) + `tests/e2e/smoke.spec.ts`: (a) landing renders, primary CTA navigates to a room; (b) app boots seeded room, add a card via UI, card appears in grid; (c) 360px landing has no horizontal scroll; (d) 375px app route shows the mobile gate. Script: `"test:e2e": "playwright test"`. Run in the loop **only when a task touches UI** (it's slower than vitest). _Accept: suite green locally against `npm run preview`._ — 6ad95e6
- [x] **V.2 Bundle budget check.** Add `scripts/check-bundle.mjs` (plain Node, no deps) that fails if `dist/assets/app-*.js` exceeds 350 kB; wire as `npm run check:bundle` and call it after build in the loop gate. _Accept: script fails when threshold lowered artificially, passes at current size._ — e31f19a
- [x] **V.3 Screenshot baseline.** Playwright captures `landing.png` + `workspace.png` into `tests/e2e/__screenshots__/` for manual eyeballing after visual tasks (no pixel-diff assertion — too flaky for a loop; the artifact is for the human). _Accept: screenshots regenerate with `npm run test:e2e`._ — ce48ee3

**Global gate for every iteration:** `npm test && npm run build && npm run check:bundle` (+ `npm run test:e2e` when UI files changed).

---

## 10. Definition of done (loop exit)

Stop the loop and hand back to the user when ALL of:

1. Phases 1, 2, and 5 fully `[x]`; Phase 3 ≥ 80%; V.1–V.3 done.
2. Global gate green; bundle ≤ 350 kB.
3. Fresh-eyes test: landing screenshot shows a real product; opening the primary CTA lands in a working seeded workspace with visible sync status and no console errors.
4. `DEPLOY_VERCEL.md` verified by an actual preview deploy (or `vercel build` if no account is linked).
5. `STATUS` block updated with a final summary and any `[!]` tasks listed for the human.

Anything in Phase 4 left unchecked is roadmap, not debt — list it in the final summary.

---

## Appendix A — Copy bank (use, don't invent)

- Trust line: "Local-first · No account · Free · Your data stays in your browser."
- Positioning: "The missing middle between whiteboards, docs, and databases — one graph, four lenses."
- vs incumbents (one-liners): Miro/FigJam = canvas without structure; Notion/Fibery = structure that takes weeks to set up; Productboard = heavyweight and cloud-only; Syncrel = open a link and start.
- Mobile gate: "Syncrel is built for desktop browsers. Email yourself the link and open it on a bigger screen."

## Appendix B — Known trade-offs the agent must respect

- Spec editor stays a `textarea` (no Tiptap/ProseMirror) until 4.7 lands.
- `y-webrtc` public signaling is unreliable; never make collaboration claims on the landing page stronger than "share a link, work together" — the sync chip (2.2) is the honesty mechanism.
- The single-blob CRDT means concurrent edits are last-writer-wins per document. Fine for the target user (small teams); 4.7 is the fix, not a prerequisite.
- Windows dev note: if npm fails with `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, use `NODE_OPTIONS=--use-system-ca`.
