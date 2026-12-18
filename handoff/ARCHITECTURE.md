# Architecture

## 1. Shape of the product

```
user's repo                              GitHub Pages (static)
└── .syncrel/                            ├── /          landing page
    ├── plan.md      goals, map, cards,  ├── /app/      the viewer
    │                phases, decisions   └── /gallery/  component gallery
    ├── specs/*.md   one file per spec
    ├── log.md       agent session log           browser
    ├── review.md    notes from the person       ├── reads and writes .syncrel/ through
    └── rules.md     plan checks                 │   the File System Access API
                                                 ├── or fetches a public repo, read-only
coding agent ── edits files directly, or         └── keeps version snapshots in IndexedDB
                uses `npx syncrel …` / MCP
```

There is no server. The viewer is static files. All plan data lives in the user's repo; the browser keeps only local conveniences: recent folders, "last seen" snapshots and version history.

## 2. Routes and entries (Vite multi-page, `base: './'`)

| Route | Entry | Purpose |
|---|---|---|
| `/` | `index.html` → `src/landing/main.ts` | Landing page (from M11; the old app keeps this route until then) |
| `/app/` | `app/index.html` → `src/viewer/main.ts` | The viewer |
| `/gallery/` | `gallery/index.html` → `src/gallery/main.ts` | Component gallery, deployed so progress is visible |

Viewer URL state:

- `?example=<name>` loads `public/examples/<name>/.syncrel/`.
- `?src=gh:<owner>/<repo>[@<ref>][:<path>]` loads a public repo read-only. `path` defaults to `.syncrel`.
- `?lens=map|fields|roadmap|spec|progress` picks the lens.
- `?card=<id>` selects a card.

A folder opened from disk has no URL; it reopens from the recent list.

## 3. Source layout

```
src/
  format/      pure TypeScript, no DOM: parse and serialize every .syncrel file. Shared with the CLI.
  model/       builds the plan graph from parsed files; scores, layout, diff, trace
  checks/      plan rules and their runner. Shared with the CLI.
  sources/     FolderSource (File System Access), GitHubSource, ExampleSource, DropSource
  store/       app state, the file writer, watching, history snapshots (Dexie), last-seen state
  viewer/      shell, lenses, inspector, dialogs, styles
  landing/     landing page and its motion
  gallery/     component gallery
  cli/         syncrel CLI and MCP server (Node, no DOM)
```

### Reuse, keep or retire

- **Reuse:**
  - `src/domain/framework-manager.ts` and `framework-fields.ts` for the 31 frameworks, their fields and scoring;
  - `src/domain/csv.ts` for CSV import and export;
  - `src/domain/roadmap.ts`;
  - the `EntityType` values in `src/domain/types.ts`.

  Move or wrap these behind `src/model/`. Don't copy them.
- **Keep until M12, then delete:**
  - the old app: `src/ui/*`, `src/main.ts`, `src/styles.css`, `src/data/*`;
  - the server layer: `api/`, `netlify/`, `server/`, `vercel.json`, `netlify.toml`, `public/save.php`, `public/rooms/`, `DEPLOY_VERCEL.md`;
  - Yjs and the sync code;
  - their tests.

## 4. The `.syncrel` file format

Everything is plain text that reads well on GitHub. Syncrel must round-trip every file byte for byte. When it changes one value, it changes one line and keeps unknown lines and their order. That keeps git diffs clean for both the agent and the person.

### 4.1 `plan.md`

~~~markdown
---
plan: Q3 product strategy
repo: acme-app
framework: rice
updated: 2026-12-05T19:41:00+06:00
---

# Q3 product strategy

## Map

```mermaid
flowchart TD
  G1@{ shape: circle, label: "Expand enterprise revenue" }
  F1@{ shape: rect, label: "Usage-based billing" }
  G1 --> F1
  %% @pos F1 412 380
```

## Cards

| id | status | horizon | reach | impact | confidence | effort | spec |
|----|--------|---------|-------|--------|------------|--------|------|
| F1 | active | now | 12000 | 2 | 80% | 24 | specs/SR-14-usage-billing.md |

## Phases

### 2 Usage-based billing
card: F1
- [x] 2.1 Event schema
- [~] 2.4 Invoice line items
  - done when:
    - [x] One invoice line per meter per workspace
    - [ ] Tiers prorate when a plan changes mid-cycle
- [ ] 2.5 Admin usage preview

## Decisions
- 2026-12-05 19:52 · Meter API calls first, from the reader poll (58%).

## Questions
- [ ] 2026-12-05 19:58 · 2.4 · Round partial units up or down? · options: Round up | Round down
  The pricing doc does not say. I will hold 2.4 until you answer.
~~~

Rules:

- **Frontmatter:** a YAML subset (`key: value` lines only). Required: `plan`, and `framework` (one of the `FrameworkId` values, or `none` before the person has picked a method). Optional: `repo`, `updated`. Keep unknown keys.
- **`## Map`:** one fenced `mermaid` block. It holds the cards (nodes: id, type, label) and the links (edges). See 4.2.
- **`## Cards`:** a pipe table keyed by `id`, holding each card's fields.
  - Known columns: `status` (`planned|active|done|archived`), `horizon` (`now|next|later`), `owner`, `metric`, `source` and `weight` (feedback cards), and `spec` (path relative to `.syncrel/`).
  - Framework inputs use the field keys from `framework-fields.ts`, for example `reach`, `impact`, `confidence`, `effort` for RICE.
  - An optional `card` column repeats the label for readability on GitHub. Keep it in sync with the map label; the map label wins.
  - Unknown columns are custom fields. Keep them.
  - An empty cell means unanswered.
- **`## Phases`:**
  - Each `### <n> <name>` is a phase.
  - Optional `card: <id>` and `after: <phase n>` lines follow the heading.
  - Tasks are list items `- [state] <id> <title>`. States: `[ ]` to do, `[~]` in progress, `[x]` done, `[!]` blocked.
  - A nested `- done when:` list holds the acceptance criteria as checkboxes.
  - A nested `- blocked by: <task ids>` line names blockers. Combined with `after:`, it drives "Up next" and the blockers-come-first check.
- **`## Decisions`:** list items `- <date time> · <text>`.
- **`## Questions`:**
  - Items have the form `- [ ] <date time> · <task id> · <question> · options: A | B`. Indented lines below an item are its context.
  - The person answers through `review.md`. The agent marks the question `[x]`.
- **Other sections:** any other `##` section is kept untouched and shown in the Spec lens as plan notes.

### 4.2 Mermaid subset (the Map block)

Parse this subset yourself. Don't load Mermaid for the map; Mermaid is only for diagrams inside specs.

- **Header:** `flowchart TD`, `flowchart LR` or `graph TD|LR`.
- **Node, new syntax:** `ID@{ shape: <shape>, label: "<text>" }`.
- **Node, classic syntax:**

  | Syntax | Type |
  |---|---|
  | `ID(("text"))` | goal |
  | `ID(["text"])` | actor |
  | `ID{{"text"}}` | deliverable |
  | `ID>"text"]` | feedback |
  | `ID["text"]` | feature |

- **Shape to type** (the new syntax):

  | Shape | Type |
  |---|---|
  | `circle` | goal |
  | `stadium` | actor |
  | `tri` | impact |
  | `rect` | feature |
  | `hex` | deliverable |
  | `flag` | feedback |
  | `doc` | note |

  Unknown shapes become `note`, with a check warning.
- **Edges:** `A --> B` drives, `A --x B` blocks, `A -.-> B` signal (feedback to the card it informs), `A ==> B` hands off to. Edges point from cause to effect: goal to actor to impact to feature, feature `==>` deliverable, feature `--x` the feature it blocks.
- **Chains and fan-out:** `A --> B --> C & D`.
- **Optional edge text:** `A -->|text| B`, kept as an edge note.
- **Comments:** `%%` lines.
  - `%% @pos <id> <x> <y>` pins a card that the person dragged.
  - Any other comment is kept.
- **Anything else:** an unrecognised line is kept verbatim, reported by checks, and never deleted.
- **Errors:** carry the line number within `plan.md`, so the viewer can say "plan.md line 14: …".

Standalone `.mmd` imports and exports may carry card fields in comments: `%% F1 status=active reach=12000 impact=2`. Inside `plan.md` the Cards table is the only home for fields.

### 4.3 `specs/<ID>-<slug>.md`

~~~markdown
---
id: SR-14
card: F1
status: active
---
# Usage-based billing
## Problem
…
```mermaid
sequenceDiagram
  App->>Events API: Sends each billable event
```
## Done when
- [ ] Admins see projected usage before the invoice closes
~~~

The body is markdown. Render it with a small markdown subset of your own: headings, paragraphs, lists, checkboxes, tables, code, links, bold. Fenced `mermaid` blocks render through the lazily loaded Mermaid package.

### 4.4 `log.md`

One entry per agent session, newest first.

```markdown
# Session log
## 2026-12-05 19:41 · Claude Code
- Did: Finished the aggregation job. Started invoice line items.
- Next: Prorated tiers.
- Asked: Round partial units up or down?
```

### 4.5 `review.md`

Notes from the person to the agent, newest first. Syncrel only appends notes; the agent ticks them.

```markdown
# Review notes
Read these before your next step. When you have dealt with a note, change [ ] to [x] and say what you did after "done:".

- [ ] 2026-12-05 19:58 · F2 Shareable trip plans · Send back: Where does 280 come from? Link the survey first.
- [ ] 2026-12-05 20:02 · Question 2.4 · Answer: Round up.
- [x] 2026-12-05 18:30 · Plan · Approved. done: started phase 2.
```

### 4.6 `rules.md`

```markdown
# Plan rules
- [x] every-feature-has-goal · Every feature traces back to a goal
- [x] no-self-block · Nothing blocks itself
- [x] active-tasks-have-done-when · Active tasks say when they are done
- [x] specs-exist · Specs named in plan.md exist
- [x] map-and-table-agree · The map and the cards table agree
- [x] blockers-come-first · Blocked tasks come after their blockers
- [x] features-have-scores · Every feature has a score
- [ ] musts-fit-capacity · Musts fit in about 60% of the time you have
```

`[x]` turns a rule on. Rule IDs map to functions in `src/checks/`. If the file is missing, the defaults above apply. Custom rule code is out of scope.

## 5. Model

- **The graph:**
  - Cards: id, type, label, fields, status, horizon, spec path, source line in `plan.md`.
  - Links: from, to, relation, line.
  - Phases and tasks; decisions; questions; log entries; review notes; rules.
- **Score:** computed with the existing framework manager. "Rank n of m" covers scored cards of the same type. Every score has a plain-language explanation built from its inputs (see DESIGN.md, Score tab).
- **Layout:**
  - Deterministic. Rows by type: goal, actor, impact, feature, deliverable.
  - Feedback and notes sit beside the card they link to.
  - Siblings are centred under their parent.
  - `@pos` pins win.
  - The score matrix layout places cards by value (score inputs other than effort) against effort.
- **Trace:** the path from a card up to its goal and down to what ships. It is used by Trace a path and by the "why this exists" chain.
- **Diff:** compares two graphs: cards added, removed or changed (field by field); links added or removed. It is used by "changed since you looked" and by version compare.

## 6. Reading, watching and writing

- **FolderSource:**
  - `showDirectoryPicker({ mode: 'readwrite' })`. If the chosen folder contains `.syncrel/`, use that; if it is `.syncrel/`, use it as is.
  - Store the handle in IndexedDB for the recent list, and ask permission again on reopen.
  - Also read `.git/logs/HEAD` and `.git/config` from the repo root when available, for the commit list and the GitHub remote.
- **Watching:**
  - Use `FileSystemObserver` when the browser has it. Otherwise poll `getFile().lastModified` for every plan file once a second while the tab is visible, and every 10 seconds when it is hidden.
  - Reparse only the files that changed.
  - If several writes land within 3 seconds, show "Your agent is writing…" until they settle.
- **Writer:** every edit goes through one function, `writeFile(path, edit)`.
  1. Re-read the file.
  2. If it changed since the version the edit was based on, try the edit again on the new text (edits are expressed as "set cell X of row F1" or "append line", not as whole files).
  3. If that is impossible, show "plan.md changed while you were editing. Your change was not saved." with a Retry.
  4. After a write, record a history snapshot.
- **GitHubSource:**
  - Fetch from `https://raw.githubusercontent.com/<owner>/<repo>/<ref>/<path>/…`. The ref defaults to `HEAD`.
  - Read `plan.md`, then the spec paths from the Cards table, then `log.md`, `review.md` and `rules.md`.
  - Do not call the GitHub API, which has rate limits.
  - Re-fetch every 30 seconds while visible.
  - Always read-only.
- **Read-only mode** (GitHub source, dropped files, or browsers without File System Access): every editing control is hidden or disabled, and a quiet banner explains why. The banner shows "Open in Chrome or Edge to edit" when relevant.

## 7. The review loop and history

- **Last seen:**
  - For each plan, IndexedDB stores the graph the person last acknowledged.
  - Cards that differ from it are marked: a "Changed" or "New from your agent" tag, plus a list in the agent panel.
  - Looks good updates the snapshot for that card.
  - Send back asks for a note, appends it to `review.md`, then updates the snapshot.
  - Approve all does both for every change.
- **Answering a question:** appends `Answer: …` to `review.md`.
- **History:**
  - Every time the watcher sees new file content, or Syncrel writes, store a snapshot `{ ts, files: { path: text }, author }`. The author comes from the newest `log.md` entry when the change came from outside, and is "You" when Syncrel wrote it.
  - Keep the last 300 snapshots per plan.
  - Commits come from `.git/logs/HEAD` (hash, author, time, message) when the repo root is open. They link to GitHub when the remote is known.
  - Compare any two snapshots with the model diff.
  - Restore writes the old file contents back through the writer as a new change.

## 8. Checks

`src/checks/` exports `runChecks(graph, rules) → { passed[], warnings[], failures[] }`. Each finding has: rule id, plain sentence, the card or task it is about, the source line, and a suggested fix.

The same runner is used:

- by the viewer, live on every change;
- by `npx syncrel check`, which exits with code 1 on failures;
- by the GitHub Action template that `npx syncrel init --ci` writes into a user's repo.

"Ask the agent" appends to `review.md`.

## 9. Import and export (all in the browser)

- **Import:** Mermaid (`.mmd`, or pasted text), markdown plans (PLAN.md, TODO.md, handoff files), CSV (one row per card), JSON (a Syncrel export) and a public GitHub repo.
  - Markdown plans: headings become phases, checklists become tasks, tables become card fields.
  - Every import arrives as a set of changes to review before saving, and becomes a history snapshot, so it can be undone.
- **Export:** the `.syncrel` files (zip without a dependency: write a stored, uncompressed zip in plain TypeScript, or save files one by one through the directory picker), Mermaid only, CSV, `graph.json` (stable IDs, typed links, scores), SVG and PNG of the current lens, and a PDF of specs and the roadmap through a print stylesheet and `window.print()`. Do not add a PDF library.

## 10. CLI and MCP (`src/cli/`, Node 20+, no runtime dependencies)

The package exposes `bin/syncrel.mjs`. A `vite.cli.config.ts` in library mode builds `src/format`, `src/model` (non-DOM parts), `src/checks` and `src/cli` into `dist-cli/`. A `prepare` script builds it, so `npx github:tanzir71/syncrel <command>` works without publishing to npm. Publishing to npm is the owner's call.

| Command | Does |
|---|---|
| `init [--ci]` | Creates `.syncrel/` from templates; appends a "Keeping the plan" section to `AGENTS.md` (creates it if missing; idempotent); `--ci` also writes `.github/workflows/syncrel-check.yml` |
| `next [--json]` | Prints the next unblocked task: its phase, card, spec path and done-when list |
| `check [--json]` | Runs the rules; exit code 1 on failures |
| `done <task-id>` | Ticks the task in `plan.md` |
| `log --did … --next … [--asked …]` | Adds a session entry to the top of `log.md` |
| `review [--open]` | Prints review notes, by default only the open ones |
| `mcp` | Starts an MCP server over stdio with the tools below |

MCP tools:

- `plan_read`
- `plan_next`
- `plan_check`
- `task_done`
- `log_add`
- `review_list`
- `review_resolve`
- `card_upsert` (fields and links)

Implement JSON-RPC over stdio by hand: `initialize`, `tools/list`, `tools/call`. Keep it small and tested with recorded requests.

WebMCP is optional. When `navigator.modelContext` exists, the viewer registers read-only tools (`plan_read`, `changes_list`) and review tools (`change_approve`, `change_send_back`). Otherwise it does nothing.

The text appended to `AGENTS.md` tells any agent:

- read `.syncrel/review.md` first;
- keep `plan.md` in the format above;
- write one `log.md` entry per session;
- run `npx syncrel check` before ending.

## 11. Build stamp

`vite.config.ts` defines `__BUILD__ = { sha, ref, milestone, time }` from the environment variables `SYNCREL_BUILD_SHA`, `SYNCREL_BUILD_REF` and `SYNCREL_MILESTONE`. Locally it falls back to `local`. The Pages workflow sets the milestone from the latest commit subject prefix (`M4.2:` gives `M4`). Every page shows the stamp in its footer, in small mono text: `M4 · a1b2c3d`.
