# Progress

Claude Code adds one entry here when each milestone closes, newest first. Screenshots go in `handoff/progress/M<n>/`.

Live site: https://tanzir71.github.io/syncrel/ (available once M0 is done)

## Questions for the owner

### 1. GitHub Pages is not available while the repo is private (2026-12-05, blocks M0.3 and M0.4)

`gh api -X POST repos/tanzir71/syncrel/pages -f build_type=workflow` answered: "Your current plan does not support GitHub Pages for this repository." The repo is private and the account is on the free plan, which only serves Pages from public repos. Changing visibility or the plan is a repository setting beyond the M0 Pages steps, so it is your call.

Pick one:

- **Make the repo public (free).** Settings → General → Danger Zone → Change repository visibility → Public. This also lets `npx github:tanzir71/syncrel#redesign init` work for other people later (M10).
- **Keep it private and upgrade to GitHub Pro.** Pages then works for this private repo, but the site itself is still public.

Then either tell Claude Code to carry on with M0.3 (it runs the two `gh api` calls), or click it yourself: Settings → Pages → Source: GitHub Actions, then Settings → Environments → github-pages → Deployment branches → add `redesign`.

Until then every push still runs the tests, the build and the bundle check in the "Deploy to GitHub Pages" workflow; only the `configure-pages` step fails, so the runs show red.

## Entries

### M3. Viewer shell and opening plans · 2026-12-05
- Live (once Pages is on, question 1): `/app/`, `/app/?example=q3-product-strategy`, `/app/?example=q3-product-strategy&lens=roadmap&card=F1`, `/app/?src=gh:<owner>/<repo>` for any public repo with a `.syncrel/` folder. Locally: `npm run build && npm run preview`, then the same paths.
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
- Live: nothing new to look at; M2 has no screens. The example plans are now served at `/examples/q3-product-strategy/.syncrel/plan.md` (and `trailmark`, `empty`) once Pages is on, ready for `?example=` in M3.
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
- Live: `/gallery/` once Pages is on (question 1). Locally: `npm run build && npm run preview`, then `/gallery/`.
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
- Live: not yet. GitHub Pages cannot be turned on while the repo is private on the free plan (question 1 above). Locally: `npm run build && npm run preview`, then `/app/` and `/gallery/`.
- What works now:
  - The `redesign` branch carries the handoff and the "Deploy to GitHub Pages" workflow. Every push runs the tests, the build and the bundle check in CI; only the Pages steps fail until Pages is on.
  - The build has three pages with a relative base: the old app at `/`, a placeholder viewer at `/app/` and a placeholder gallery at `/gallery/`. Both placeholders show the build stamp (`M4 · a1b2c3d` on CI, `local` on your machine).
  - `npm run check:bundle` budgets each entry from the Vite manifest: the old app and the viewer at 350 kB each, the landing at 150 kB once it exists.
  - `npm run shots` (or `npm run shots -- M3`) saves 1440 × 900 screenshots of a milestone's routes to `handoff/progress/<milestone>/`.
  - Draft pull request: https://github.com/tanzir71/syncrel/pull/2
- Screenshots: progress/M0/app.png, progress/M0/gallery.png
- Commits: 35cd684..fc04438
- Blocked or deferred: M0.3 and M0.4 (turn on Pages, watch the first deploy) wait for your answer to question 1. Claude Code carries on with M1 meanwhile and comes back to them once Pages is available.

<!-- Template for each entry:

### M<n>. <name> · <date>
- Live: <links to try, for example /app/?example=q3-product-strategy&card=F1>
- What works now: <two to five plain lines>
- Screenshots: progress/M<n>/<file>.png
- Commits: <first hash>..<last hash>
- Blocked or deferred: <tasks marked [!] and why, or "none">

-->
