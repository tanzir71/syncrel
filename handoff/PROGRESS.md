# Progress

Claude Code adds one entry here when each milestone closes, newest first. Screenshots go in `handoff/progress/M<n>/`.

Live site: https://tanzir71.github.io/syncrel/app/ (the viewer) and https://tanzir71.github.io/syncrel/gallery/ (the components). Published with `npm run deploy` after each task.

## Questions for the owner

None open.

Answered:

- **1. GitHub Pages while the repo was private** (asked and answered 2026-12-05). You made the repo public and asked for a deploy without GitHub Actions. `npm run deploy` now builds the site on this machine and publishes it to the `gh-pages` branch, which Pages serves. The Actions workflow is gone.

## Entries

### M4. Map lens and inspector · 2026-12-06
- Live: https://tanzir71.github.io/syncrel/app/?example=q3-product-strategy&card=F1 (examples can be edited; the changes stay in the tab). To edit a real plan, open your repo folder in Chrome or Edge from https://tanzir71.github.io/syncrel/app/.
- What works now:
  - The map: the dot-grid workspace with pan (drag, Space and drag, the wheel, the arrow keys) and zoom (the control, Ctrl and the wheel, + and −, 0, Shift+1 to fit), and three zoom levels of card detail. Edges are drawn at right angles in their relation styles, and hovering one shows its sentence. Selecting an edge raises both ends and dims the rest.
  - The outline: the tree, goal first, with "Not linked yet", a type filter, find a card, full keyboard control, and Getting started.
  - The inspector shows the type, ID, title, status, timing, owner and the source line (`plan.md:19 · by Claude Code, 4h ago`). It has four tabs: Overview, Score (as DESIGN.md §6, with Show the math and the evidence), Spec and Links.
  - Editing works in a folder opened in Chrome or Edge, and in the examples:
    - change the type, the status or the timing;
    - rename a card, or remove it (Syncrel asks first);
    - change answers on the Score tab;
    - remove links, or link to another card;
    - Add linked card, from the inspector or from the + handle on the map.

    Every edit goes through one writer. It reads `plan.md` again and changes as few lines as it can: a status is one cell, a link is one line. If your agent removed the card in the meantime, you see "plan.md changed while you were editing. Your change was not saved.", with Retry.
  - The dock has select, hand and connect, Add by type, and undo and redo. Undo restores the file only while `plan.md` is exactly as your edit left it. Otherwise it tells you nothing was changed, so it never overwrites your agent's work.
  - Shortcuts:
    - N adds a card of the type you used last;
    - L links the selected card;
    - S opens its spec;
    - 1 to 5 switch lenses;
    - Esc leaves a tool or clears the selection;
    - Ctrl+K searches for cards and commands;
    - Ctrl+Z and Ctrl+Shift+Z undo and redo.
  - Tests: 407 unit tests and 26 Playwright tests. They include edits to a stand-in folder checked line by line, a conflict followed by Retry, undo back to the original file, and the dock and shortcuts.
- Choices made where the design was not explicit:
  - "Not linked yet" lists every card outside the goal tree, including feedback that only has a signal line. The design shows R1 there.
  - Getting started uses the five first-run steps. "Score" is done when every feature has its inputs.
  - The owner shows as initials only, because the example writes only "TZ".
  - Figma has no content for the Overview, Spec and Links tabs, so I designed them in the Score tab's style.
  - The + handle follows Interaction details: an ink circle on the right edge. Screen 01 instead shows an outlined circle on the left edge.
  - A note added with the + handle is not linked, because the map has no "annotates" line. It shows in "Not linked yet". The menu still says "annotates", as the design does.
  - New cards start as Planned, with their name in the cards table.
  - The connect tool draws "signal" from feedback and "hands off to" from a feature to a deliverable. Every other pair gets "drives". Blocks is chosen in the Links tab.
  - No screen shows search (Ctrl+K), the "not saved" notice or the remove confirmation, so I designed them in the menu style.
  - The map follows ARCHITECTURE.md's layout, which puts feedback beside its card. That makes it wider than screen 01, which puts R1 one row lower and leaves F3 out.
- Not checked by hand: editing a real repo folder in Chrome. The tests use a stand-in folder. Please try one edit and look at `git diff`.
- Screenshots: progress/M4/map-F1.png
- Commits: 69e6884..dec8f23 (the M0 close landed in between).
- Blocked or deferred: none. T (trace a path) comes in M5.

### M3. Viewer shell and opening plans · 2026-12-05
- Live: https://tanzir71.github.io/syncrel/app/, https://tanzir71.github.io/syncrel/app/?example=q3-product-strategy, https://tanzir71.github.io/syncrel/app/?example=q3-product-strategy&lens=roadmap&card=F1, and `/app/?src=gh:<owner>/<repo>` for any public repo with a `.syncrel/` folder. Locally: `npm run build && npm run preview`, then the same paths.
- What works now:
  - The shell: top bar (plan menu, lens tabs with their counts, sync pill, Share, search), the framework bar ("Planning with RICE ranks features by value for the effort · How it works", Layout, and the type legend that doubles as the filter), and outline 232px | workspace | inspector 328px. The lenses are still placeholders; the map arrives in M4.
  - Open a plan (`10-open-a-plan.png`): choose your repo folder (Chrome and Edge), load a public GitHub repo, copy `npx syncrel init`, open an example, reopen a recent folder, or drop a `.syncrel` folder, a `PLAN.md` or a `.mmd` file anywhere on the page.
  - Watching: a local folder updates within a second or two of the agent writing (FileSystemObserver where the browser has it, polling otherwise); GitHub is checked every 30 seconds while the tab is visible. The sync pill reads "Watching .syncrel/ · updated 4s ago", "Your agent is writing…", "Read-only" or "Can't reach the folder".
  - Read-only mode: GitHub plans, dropped files and folders read in browsers without File System Access show a banner saying why, with "Open a folder to edit" (or "Open in Chrome or Edge to edit."), and editing controls hide.
  - The URL keeps `?lens=` and `?card=`; back and forward step through lenses and selections, and a reload or a shared link opens on the same view.
  - 346 unit tests and 12 Playwright tests, including the example route, the GitHub route (with raw files served by the test), drops, and a fake folder the test writes to while the viewer watches.
- Choices made where the design was not explicit:
  - Examples can be edited, and the changes stay in the tab: the pill reads "Example plan · changes stay in this tab" and there is no read-only banner, so the example looks like the design's map screen.
  - The read-only banner (a quiet strip under the framework bar) is my design; no screen shows one.
  - The Fields tab counts features (4 in the Q3 example), the Roadmap tab counts cards with a horizon, and Progress shows the share of tasks done.
  - "File format" in the Open a plan footer links to ARCHITECTURE.md §4 on this branch until the landing page has a page for it (M11).
- Not checked by hand: editing `plan.md` in another program while a real folder is open in Chrome. The Playwright test does the same with a stand-in folder; please try it once with a real repo.
- Screenshots: progress/M3/app.png, progress/M3/app-example.png
- Commits: 27c8a3a..3093faa
- Blocked or deferred: none in M3. M0.3 and M0.4 still wait for question 1.

### M2. The .syncrel file format · 2026-12-05
- Live: nothing new to look at; M2 has no screens. The example plans are now served at `/examples/q3-product-strategy/.syncrel/plan.md` (and `trailmark`, `empty`), ready for `?example=` in M3.
- What works now:
  - `src/format/` reads and writes every `.syncrel` file: frontmatter, the Mermaid map subset, the cards table, phases, decisions, questions, specs, `log.md`, `review.md` and `rules.md`. Files are kept as lines, so an unchanged file writes back byte for byte (LF or CRLF), unknown lines and sections pass through, and errors name the line ("plan.md line 14: …").
  - Edits change one line: a cell, a card's label or type, an arrow, a pin, a task or criterion box, a question box, a rule. New cards, links, rows, log entries and review notes add one line each.
  - `src/model/` builds the plan graph: map nodes merged with their table rows, links, and scores from the framework catalog. The example scores match the README (800, 731, 367 and "Score it"; 2057, 720, 417), and each score carries its plain sentence, input questions, answer words, rank line and math.
  - Layout (rows by type, cards centred over their children, feedback beside its card, pins win), trace (goal down to what ships, plus the "why this card exists" sentence) and diff (cards and links, field by field).
  - 141 format and model tests, 306 in total.
- Two choices made where the design was not explicit:
  - The score meter fills by rank, not by value: the Fields screen shows 800, 731 and 367 with five, four and three bars, which only rank explains. The top fifth of ranks gets five bars.
  - The Pages workflow now sets `include-hidden-files: true`, because `upload-pages-artifact@v5` skips dot-folders and the examples live in `.syncrel/`.
- Screenshots: none (no UI in M2).
- Commits: ec6d856..a1c5728
- Blocked or deferred: none in M2. M0.3 and M0.4 still wait for question 1.

### M1. Design system and gallery · 2026-12-05
- Live: https://tanzir71.github.io/syncrel/gallery/. Locally: `npm run build && npm run preview`, then `/gallery/`.
- What works now:
  - Inter and Geist Mono are self-hosted (Latin only). `tokens.css` is copied as is; `base.css` adds square corners, no italics anywhere, a 2px ink focus ring, quiet scrollbars and reduced motion.
  - The icons come straight from the Figma components (40 icons plus help). Note: Figma draws them with a 1.8 stroke, not the 1.25 in DESIGN.md; the code follows Figma and the exported screens, and the width is one constant (`ICON_STROKE`) if you want it lighter.
  - Glyph, status, score meter and chip, the entity card (seven types, Default and Selected, three zoom tiers), button, edge label, lens tab, type filter, avatar, agent avatar and kbd, each built from the exact Figma values.
  - `/gallery/` shows the foundations (swatches read from `tokens.css`, type, space, elevation, motion) and every component and state. It contains no italic text.
  - 33 new unit tests render each component and check its structure, labels and ARIA (165 tests in total).
- Screenshots: progress/M1/gallery.png
- Commits: bb16f31..1b7fd5b
- Blocked or deferred: none in M1. M0.3 and M0.4 still wait for question 1.

### M0. Live pipeline · 2026-12-05
- Live: https://tanzir71.github.io/syncrel/app/ and https://tanzir71.github.io/syncrel/gallery/ (since 2026-12-05, after M4.3). Locally: `npm run build && npm run preview`, then `/app/` and `/gallery/`.
- What works now:
  - `npm run deploy` builds the site on this machine with the build stamp, runs the bundle check and publishes `dist/` as one new commit on the `gh-pages` branch, which GitHub Pages serves. No GitHub Actions: the first plan used a Pages workflow, which was removed once you chose branch publishing.
  - The build has three pages with a relative base: the old app at `/`, a placeholder viewer at `/app/` and a placeholder gallery at `/gallery/`. Both placeholders show the build stamp (`M4 · a1b2c3d` on CI, `local` on your machine).
  - `npm run check:bundle` budgets each entry from the Vite manifest: the old app and the viewer at 350 kB each, the landing at 150 kB once it exists.
  - `npm run shots` (or `npm run shots -- M3`) saves 1440 × 900 screenshots of a milestone's routes to `handoff/progress/<milestone>/`.
  - Draft pull request: https://github.com/tanzir71/syncrel/pull/2
- Screenshots: progress/M0/app.png, progress/M0/gallery.png
- Commits: 35cd684..fc04438, then d3bebc2..7848c53 for the deploy
- Blocked or deferred: none. M0.3 and M0.4 waited for question 1 until M4.3, then closed with the branch deploy.

<!-- Template for each entry:

### M<n>. <name> · <date>
- Live: <links to try, for example /app/?example=q3-product-strategy&card=F1>
- What works now: <two to five plain lines>
- Screenshots: progress/M<n>/<file>.png
- Commits: <first hash>..<last hash>
- Blocked or deferred: <tasks marked [!] and why, or "none">

-->
