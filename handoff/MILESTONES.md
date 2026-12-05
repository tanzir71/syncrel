# Milestones

Follow the loop in `CLAUDE.md`. Each task is one commit and one push. Each milestone ends with screenshots, a `PROGRESS.md` entry, an updated pull request body, and a green Pages deploy.

## STATUS

```
Current milestone: M4 (M0.3 and M0.4 wait for the owner)
Last completed task: M4.3
Live site: (set in M0.4)
Draft pull request: https://github.com/tanzir71/syncrel/pull/2
Blocked tasks: M0.3, M0.4 (Pages needs a public repo or GitHub Pro)
Questions for the owner: 1 (PROGRESS.md)
```

Task marks: `[ ]` to do · `[x]` done, followed by the short commit hash · `[!]` blocked, followed by one line saying why.

---

## M0. Live pipeline

**Goal:** every push to `redesign` is tested, built and deployed to GitHub Pages, so the owner can watch progress from the first commit.

- [x] **M0.1** Create the `redesign` branch from `master` (`git switch -c redesign`). `35cd684`
  - Copy `handoff/ci/pages.yml` to `.github/workflows/pages.yml`. The handoff could not write into `.github/` directly.
  - Commit only these handoff files: `CLAUDE.md`, `handoff/`, `.github/workflows/pages.yml`. Do not stage `vitest.config.ts`, `Claude outputs/` or `_probe_wt`.
  - Push with `git push -u origin redesign`.
- [x] **M0.2** Make the build multi-page with a relative base. `8819a53`
  - In `vite.config.ts`: `base: './'`, and `rollupOptions.input` with `index.html` (the current app, unchanged for now), `app/index.html` and `gallery/index.html`.
  - `app/index.html` is a placeholder viewer: "The new Syncrel viewer is being built here." It shows the build stamp.
  - `gallery/index.html` is a placeholder with the same stamp.
  - Add `__BUILD__` as described in ARCHITECTURE.md §11.
  - Update `scripts/check-bundle.mjs` so it checks each entry's main chunk: the old `app-*.js` and the new viewer chunk at 350 kB each, and the landing chunk at 150 kB once it exists.
- [!] **M0.3** Waiting for the owner: Pages is not available for a private repo on the free plan (PROGRESS.md, question 1). Turn on GitHub Pages with Actions as the source, and allow `redesign` to deploy:

  ```
  gh api -X POST repos/tanzir71/syncrel/pages -f build_type=workflow
  gh api -X POST repos/tanzir71/syncrel/environments/github-pages/deployment-branch-policies -f name=redesign -f type=branch
  ```

  - If Pages already exists, the first call fails. Use `-X PUT` instead.
  - If the second call fails because the environment has no custom branch policy, first run:

    ```
    gh api -X PUT repos/tanzir71/syncrel/environments/github-pages --input - <<< '{"deployment_branch_policy":{"protected_branches":false,"custom_branch_policies":true}}'
    ```

  - If `gh` lacks permission, write the exact clicks in PROGRESS.md under "Questions for the owner" and wait. The clicks are Settings → Pages → Source: GitHub Actions, then Settings → Environments → github-pages → Deployment branches: add `redesign`.
- [!] **M0.4** Waiting on M0.3. Push and watch the "Deploy to GitHub Pages" workflow until it is green.
  - If an action version does not resolve, bump it to the current major and push again.
  - Open `https://tanzir71.github.io/syncrel/app/` and `/gallery/`, and confirm the stamp shows the latest commit.
  - Record the live URL in STATUS.
- [x] **M0.5** Open the draft pull request: `gh pr create --draft --base master --head redesign --title "Redesign: an agent-first plan viewer on GitHub Pages" --body-file handoff/PR_BODY.md`. Record the link in STATUS. `824eaf0`
- [x] **M0.6** Add `npm run shots`. It is a Playwright script that serves the build (`vite preview`) and saves 1440 × 900 screenshots of the routes each milestone lists to `handoff/progress/<milestone>/`. Run it for M0. `fc04438`

**Done when:** the live `/app/` page shows a stamp that matches the newest commit; the pull request exists; PROGRESS.md has an M0 entry.

---

## M1. Design system and gallery

**Goal:** tokens, type, icons and every component from Figma are rendered on `/gallery/`, so they can be compared with `design/system/`.

- [x] **M1.1** Self-host the fonts with `@fontsource-variable/inter` and `@fontsource/geist-mono`: Latin subset, `font-display: swap`. `bb16f31`
- [x] **M1.2** Copy `handoff/design/tokens.css` to `src/viewer/styles/tokens.css`. Add `base.css`: `3d99929`
  - box-sizing;
  - square corners;
  - no italics;
  - a focus-visible ring (2px ink outline, 2px offset);
  - scrollbar styling;
  - `prefers-reduced-motion` handling.
- [x] **M1.3** Add `src/viewer/ui/icons.ts`: the 41 icons plus `help`, as inline SVG at 16px, stroke 1.25, `currentColor`.
  - Match `design/system/icons.png`. Export the SVGs from Figma node `4:2` if the Figma MCP server is connected; otherwise redraw them. `ff876a8`
- [x] **M1.4** Add the glyph, status, score meter and score chip, as described in DESIGN.md §3 and §4. `feed51b`
- [x] **M1.5** Add the entity card: seven types, Default and Selected, matching `design/system/entity-cards.png`. Include the semantic zoom tiers. `8e8c319`
- [x] **M1.6** Add the button, edge label, lens tab, type filter, avatar, agent avatar and kbd. `9d16b97`
- [x] **M1.7** Build `/gallery/` as sections like the Figma Components and Foundations pages: colour swatches with token names, type specimens, then every component and state. `ac61801`
- [x] **M1.8** Add unit tests that render each component to a string and check its structure, labels and ARIA. `1b03667`, `1b7fd5b`

**Screenshots:** `/gallery/`.

**Done when:** a side-by-side check against `design/system/foundations.png` and `entity-cards.png` shows the same colours, type and spacing, and the gallery contains no italic text.

---

## M2. The `.syncrel` file format

**Goal:** parse and write every plan file exactly, with tests. Pure TypeScript in `src/format/` and `src/model/`, no DOM.

- [x] **M2.1** Define the types for plan, card, link, phase, task, decision, question, spec, log entry, review note and rule, as described in ARCHITECTURE.md §4–5. `ec6d856`
- [x] **M2.2** Write the frontmatter parser and writer, keeping unknown keys and their order. `960adae`
- [x] **M2.3** Write the Mermaid subset parser and writer, as described in ARCHITECTURE.md §4.2.
  - Keep raw lines.
  - Errors carry line numbers.
  - Editing one card changes one line. `508068d`
- [x] **M2.4** Write the plan sections: the Cards table, Phases (task states and done-when), Decisions and Questions. Unknown sections pass through untouched. `a0be8b8`
- [x] **M2.5** Parse and write `specs/*.md`, `log.md`, `review.md` and `rules.md`. `79e8b39`
- [x] **M2.6** Build the graph: merge the map and the table into cards; compute scores and ranks with the existing framework manager; produce the plain-language score sentences and answer words (DESIGN.md §6). `596037c`
- [x] **M2.7** Add the layout (rows by type, siblings centred, `@pos` pins), trace (path to the goal and to what ships) and diff (two graphs to added, removed and changed, field by field). `7f72217`
- [x] **M2.8** Copy `handoff/examples/` to `public/examples/`. `a1c5728`
  - Round-trip tests: parsing and writing every example file gives identical bytes.
  - Editing a cell changes exactly one line.
  - At least 40 cases in total across format and model.

**Done when:** `npm test` is green, with the round-trip tests on both examples.

---

## M3. Viewer shell and opening plans

**Goal:** `/app/` opens a plan from a folder, from GitHub or from an example, and keeps up with changes as the agent writes.

- [x] **M3.1** Build the shell from `design/screens/01-map.png`. The lenses can be empty placeholders for now. `27c8a3a`
  - **Top bar:** logo, the plan name menu, lens tabs with counts, the sync pill, Share, and search.
  - **Framework bar:** "Planning with [RICE ▾] ranks features by value for the effort · How it works"; a Layout select; the type legend, which doubles as the filter.
  - **Body:** outline (232px) | workspace | inspector (328px).
- [x] **M3.2** Build the Open a plan screen from `10-open-a-plan.png`. `e261343`
  - Open your repo folder.
  - Load from GitHub (owner/repo).
  - Example plans.
  - Drop a folder, PLAN.md or `.mmd` anywhere.
  - Recent folders.
- [x] **M3.3** Add the sources: FolderSource, GitHubSource (`?src=gh:`), ExampleSource (`?example=`) and DropSource. See ARCHITECTURE.md §6. `b35184f`
- [x] **M3.4** Watch for changes: FileSystemObserver or polling. `edc292b`
  - Sync pill states: "Watching .syncrel/ · updated 4s ago", "Your agent is writing…", "Read-only", and "Can't reach the folder".
- [x] **M3.5** Add read-only mode and its banner for the GitHub source, dropped files, and browsers without File System Access. `210a9f0`
- [x] **M3.6** Put state in the URL: `?lens=` and `?card=`. The back button works. `3093faa`

**Screenshots:** `/app/`, `/app/?example=q3-product-strategy`.

**Done when:**

- The live `/app/?example=q3-product-strategy` loads.
- In Chrome, opening a local folder and editing `plan.md` in another program updates the view within 2 seconds.
- A Playwright test covers the example route.

---

## M4. Map lens and inspector

**Goal:** screen 01 works with real data.

- [x] **M4.1** Build the workspace canvas: the `--bg-workspace` surface with a `--line-dot` grid; pan (drag, space-drag, wheel) and zoom (control at bottom right, Ctrl+wheel, fit). `69e6884`
- [x] **M4.2** Place cards with the layout from M2.7. `76266b5`
  - Edges are orthogonal, with relation styles, end markers and labels (DESIGN.md §3).
  - Hovering an edge shows its sentence.
- [x] **M4.3** Add selection with the light outline and halo. Selection persists across lenses, and shows in the outline and the inspector.
- [ ] **M4.4** Build the outline panel: the tree by type, "Not linked yet", and the Getting started checklist.
- [ ] **M4.5** Build the inspector.
  - **Header:** type chip, ID, title, status, horizon, owner, and the source line `plan.md:8 · by Claude Code, 4s ago`.
  - **Tabs:** Overview, Score, Spec, Links.
  - **Score tab:** exactly as DESIGN.md §6.
- [ ] **M4.6** Add editing through the writer (ARCHITECTURE.md §6): rename, status, horizon, answers to framework questions, add a card (the dock, or the typed + handle), link cards, and remove. Show a conflict notice when the file changed underneath.
- [ ] **M4.7** Add the creation dock (select, hand, connect, add by type, undo, redo) and these keyboard shortcuts: N, L, S, 1 to 5, Esc, Ctrl+K search.

**Screenshots:** `/app/?example=q3-product-strategy&card=F1`.

**Done when:** a side-by-side check with `01-map.png` matches; editing in Chrome writes clean one-line diffs to `plan.md`; Playwright covers select, edit and undo.

---

## M5. Map extras: first run, guide, matrix, source and trace

- [ ] **M5.1** First run (`05-first-run.png`): an empty plan shows the intent picker with three starts and a ghost preview chain with labelled arrows. Choosing a start writes the `framework:` line and the ghost cards.
- [ ] **M5.2** Framework guide popover (`14-framework-guide.png`, `14b-guide-other-methods.png`).
  - Group the 31 frameworks by job.
  - Write one sentence per framework in `framework-copy.ts`.
  - Visual explainers for RICE, Impact mapping and MoSCoW. Other methods get the sentence and "where you will see it" only.
  - "Keep" and "Try" write the `framework:` line in plan.md.
- [ ] **M5.3** Score matrix layout (`06-score-matrix.png`):
  - a white plot with dark axes and centre lines;
  - plain quadrant names ("Quick wins" gets the only tint);
  - axes "More value" and "More work";
  - an unscored tray.
- [ ] **M5.4** Source split (`08-mermaid-source.png`): the Map block's text beside the canvas. Editing either side updates the other. Parse errors show inline with their line number.
- [ ] **M5.5** Trace a path (`15-trace-a-path.png`): press T or choose Trace.
  - Dim everything else.
  - Show numbered step badges and an ink path.
  - Add a playback bar (Back, Play or Pause, Next, Exit) and the "Why this card exists" sentence in type colours.

**Screenshots:** first run (`?example=empty`; add an empty example), the guide open, the matrix, the source split, trace.

---

## M6. Fields and Roadmap lenses

- [ ] **M6.1** Fields (`02-fields.png`):
  - the table as a white sheet on the workspace;
  - a Simple and All inputs toggle;
  - a "Why it ranks here" column;
  - group by impact, sort by best value, and a status filter;
  - the unscored count in the toolbar;
  - score hover "Why #2?" in plain words with "Show the math";
  - editable cells that write through the writer.
- [ ] **M6.2** Roadmap (`03-roadmap.png`):
  - Now, Next and Later with shape markers and capacity bars in person-weeks;
  - lanes from impacts;
  - drag between cells writes `horizon`;
  - blocking links drawn across lanes, with "Sequenced after its blocker" when the order is valid and a warning when it is not;
  - empty cells say what to do.

**Screenshots:** `?lens=fields`, `?lens=roadmap`.

---

## M7. Spec and Progress lenses

- [ ] **M7.1** Spec (`04-spec.png`):
  - the document as a 736px sheet with 48px margins, rendered from `specs/*.md` by the markdown subset renderer;
  - an outline on the left;
  - on the right, "Why this exists" (the trace chain), linked cards, and "This spec is a file in your repo" with its paths;
  - poll blocks shown read-only.
- [ ] **M7.2** Diagrams in specs (`17-spec-diagrams.png`):
  - lazy-load `mermaid` only when a spec has a mermaid block;
  - a Diagram and Mermaid toggle per block;
  - "Add a diagram" (Flow, Sequence, Entity relationship, State, Timeline) inserts a template block;
  - the Mermaid chunk stays out of the app budget.
- [ ] **M7.3** Progress (`11-progress.png`):
  - phases with done counts and segment bars;
  - "Working on now" with the done-when list;
  - "Waiting on you" from Questions, with quick answers that append to `review.md`;
  - Up next (the first unblocked task);
  - Decisions;
  - the session log from `log.md`;
  - the toolbar shows "9 of 15 tasks" and a Checks summary.

**Screenshots:** `?lens=spec&card=F1`, `?lens=progress`.

---

## M8. The agent loop: review and history

- [ ] **M8.1** Changed since you looked (`09-agent-review.png`):
  - a last-seen snapshot per plan;
  - "New from your agent" and "Changed" marks on cards;
  - the agent panel listing each change with Looks good and Send back;
  - Send back opens a note box and appends to `review.md`;
  - Approve all.
- [ ] **M8.2** History (`12-version-history.png`):
  - snapshots in IndexedDB (ARCHITECTURE.md §7) and commits from `.git/logs/HEAD`;
  - a history panel opened from the sync pill;
  - compare any two versions (green outline on added cards, old → new chips on changed values, unchanged cards dimmed);
  - Restore writes back as a new change.

**Screenshots:** review state, compare state. Make them reproducible with a scripted change to an example in a temporary folder.

---

## M9. Import, export, checks and sharing

- [ ] **M9.1** Import and export dialog (`13-import-export.png`), opened from the plan name menu and by dropping files. Every format in ARCHITECTURE.md §9. Imports arrive as reviewable changes and become a version.
- [ ] **M9.2** Plan checks (`16-plan-checks.png`): the `src/checks/` rules from `rules.md`, live in the viewer; summary counts; warnings expanded with "Ask the agent" (appends to `review.md`) and "Open card"; passed rules collapsed; "Where checks run".
- [ ] **M9.3** Share menu:
  - "Copy view link" (for a GitHub source, `/app/?src=gh:…`; for a local folder, explain that view links need the repo on GitHub, and offer exports);
  - "Copy Mermaid";
  - "Export…".

**Screenshots:** the dialog, checks.

---

## M10. CLI, MCP and WebMCP

- [ ] **M10.1** Add the `bin/syncrel.mjs` package entry, `vite.cli.config.ts`, and a `prepare` script that builds `dist-cli/`. Commands: `init`, `next`, `check`, `done`, `log`, `review` (ARCHITECTURE.md §10). Unit tests run against temporary copies of the examples.
- [ ] **M10.2** `init` writes `.syncrel/` from templates and the AGENTS.md section. `init --ci` writes `.github/workflows/syncrel-check.yml`.
- [ ] **M10.3** `mcp`: a JSON-RPC stdio server with the tools listed in ARCHITECTURE.md §10, tested with recorded requests.
- [ ] **M10.4** WebMCP registration in the viewer when `navigator.modelContext` exists; otherwise do nothing.
- [ ] **M10.5** Docs: `docs/agents.md`, explaining how an agent keeps a plan, with copy-paste snippets for Claude Code, Codex and Cursor.

**Done when:** `npx github:tanzir71/syncrel#redesign init` works in an empty temporary repo (note the exact command in PROGRESS.md for the owner to try).

---

## M11. Landing page with motion

- [ ] **M11.1** Build the new landing at `/` from `design/landing/*.png`, using real DOM and gallery components (DESIGN.md §8). The old landing and app move off `/`: keep the old app reachable at `/legacy/` until M12.
- [ ] **M11.2** Add the motion helper (Web Animations API), IntersectionObserver play and pause, and reduced motion, as the rules in MOTION.md say.
- [ ] **M11.3** Build the clips M1 to M6 to MOTION.md. Compare frame by frame with `design/motion/*.mp4`.
- [ ] **M11.4** Build the comparison section (Eraser table and plain-text tools), keeping the dated footnote.
- [ ] **M11.5** Make it responsive: 360px with no horizontal scroll; the swimlane and the sequence diagram scroll inside their own frames on small screens.
- [ ] **M11.6** Add meta tags, an Open Graph image (from `02-hero.png`) and a favicon.

**Screenshots:** `/` at 1440 and at 390. Also record a short video of the hero with Playwright and link it in PROGRESS.md.

---

## M12. Retire the old layer, polish and hand back

- [ ] **M12.1** Delete the old app and the server layer listed in ARCHITECTURE.md §3, with their tests and dependencies (`yjs`, `y-webrtc`, `y-indexeddb`, `@netlify/*`, `@upstash/redis`). Delete `/legacy/`. Do it in one commit, so it is easy to revert.
- [ ] **M12.2** Accessibility pass:
  - keyboard paths through every lens and dialog;
  - focus order;
  - labels;
  - contrast checks on `--bg-workspace` (text on the workspace must reach 4.5:1).
- [ ] **M12.3** Performance pass: budget, first load of the examples under 1.5s on a mid laptop, and 200 cards stay smooth at 60fps when panning.
- [ ] **M12.4** Update the e2e smoke suite for the new routes and the screenshot baselines.
- [ ] **M12.5** Rewrite `README.md` for the new product, with links to the live site and `docs/agents.md`.
- [ ] **M12.6** Final PROGRESS.md entry; mark the pull request ready for review (`gh pr ready`). Do not merge.

**Done when:** the gate is green; the live site matches the designs; the pull request is ready for the owner.
