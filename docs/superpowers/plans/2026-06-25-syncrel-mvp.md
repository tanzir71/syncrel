# Syncrel MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a local-first product strategy workspace with synchronized spatial, grid, and spec lenses plus feedback, survey, framework, and Linear handoff flows.

**Architecture:** A Vite + vanilla TypeScript app owns a single normalized entity graph. Domain modules are pure and tested; the browser store wraps Yjs, y-indexeddb, y-webrtc, and Dexie; UI components render from the same state and write through one mutation API.

**Tech Stack:** Vite, TypeScript, Dexie, Yjs, y-indexeddb, y-webrtc, lz-string, native Web Components-style DOM modules, Vitest.

---

### Task 1: Domain Tests

**Files:**
- Create: `tests/framework-manager.test.ts`
- Create: `tests/survey-linear.test.ts`
- Create: `src/domain/types.ts`
- Create: `src/domain/framework-manager.ts`
- Create: `src/domain/survey.ts`
- Create: `src/domain/linear-exporter.ts`

- [x] **Step 1: Write failing tests first**

Tests assert RICE score calculation, user story mapping field injection, revenue weighting, compressed survey round-trip, survey response merge, and Linear JSON payload generation.

- [x] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL because domain modules do not exist yet.

- [ ] **Step 3: Implement minimal domain modules**

Create the domain types and pure functions/classes needed by the tests.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: PASS.

### Task 2: Local-First Store

**Files:**
- Create: `src/data/syncrel-store.ts`
- Create: `src/data/seed.ts`
- Create: `src/data/persistence.ts`

- [ ] **Step 1: Initialize Yjs and Dexie**

Expose a `SyncrelStore` that initializes a `Y.Doc`, Y maps/arrays for entities, relations, feedback, and settings, a `y-indexeddb` provider, a `y-webrtc` provider, and a Dexie snapshot database.

- [ ] **Step 2: Add mutation API**

Add typed actions for selecting an entity, patching fields, moving canvas cards, linking entities, editing docs, adding feedback, applying frameworks, merging votes, and exporting snapshots.

- [ ] **Step 3: Add seed state**

Provide a realistic B2B product workspace with goals, themes, features, feedback, relations, and documents.

### Task 3: App Shell And Lenses

**Files:**
- Create: `index.html`
- Create: `src/main.ts`
- Create: `src/ui/app.ts`
- Create: `src/ui/spatial-map.ts`
- Create: `src/ui/structural-grid.ts`
- Create: `src/ui/spec-editor.ts`
- Create: `src/ui/feedback-panel.ts`
- Create: `src/ui/dialogs.ts`
- Create: `src/styles.css`

- [ ] **Step 1: Build sharp app shell**

Render a black left navigation rail, black top command bar, no-rounded rectangular controls, workspace split panes, and responsive layout.

- [ ] **Step 2: Build synchronized lenses**

Spatial cards, grid rows, and spec editor all bind to the same selected entity. Editing name/fields/docs updates all lenses.

- [ ] **Step 3: Build product team workflows**

Add framework template selector, feedback logger, survey generator/importer, and Linear JSON exporter.

### Task 4: Handoff Docs And Verification

**Files:**
- Create: `README.md`
- Create: `docs/handoff.md`
- Create: `docs/architecture.md`

- [ ] **Step 1: Write handoff docs**

Document the product intent, architecture, data model, modules, workflows, and next implementation steps for future LLMs.

- [ ] **Step 2: Verify**

Run: `npm test`, `npm run build`, browser smoke test on desktop and mobile viewport.

