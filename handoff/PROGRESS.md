# Progress

Claude Code adds one entry here when each milestone closes, newest first. Screenshots go in `handoff/progress/M<n>/`.

Live site: https://tanzir71.github.io/syncrel/ (the landing), https://tanzir71.github.io/syncrel/app/ (the viewer) and https://tanzir71.github.io/syncrel/gallery/ (the components). Published with `npm run deploy` after each task.

## Questions for the owner

- **2. `npx syncrel` needs syncrel on npm** (asked 2026-12-06, M10.2). The design and ARCHITECTURE.md §10 say `npx syncrel init` and `npx syncrel check`, but there is no `syncrel` package on npm yet, so those commands fail today. If someone else later published a package with that name, they would run that instead. For now, everything the command line writes into a repo (the AGENTS.md section and the `--ci` workflow) says `npx github:tanzir71/syncrel …`, which works once `redesign` is merged into `master`. It is one line to change (`SYNCREL` in `src/cli/agents.ts`). The viewer's "Start a plan in a repo" box still shows the design's `npx syncrel init`. Would you like to publish `syncrel` to npm (I won't do that without you), or should the viewer show `npx github:tanzir71/syncrel init` instead?

- **3. There is no licence file** (asked 2026-12-06, M11.1). The landing page says "Free and open source" in the footer and "Open source, MIT licensed." under the Free section, as the design does. The repo has no `LICENSE` file and `package.json` has no `license` field, so legally it is not open source yet. Should I add an MIT `LICENSE` with your name and set `"license": "MIT"` in `package.json`? Until you say, the page keeps the design's words.

Answered:

- **1. GitHub Pages while the repo was private** (asked and answered 2026-12-05). You made the repo public and asked for a deploy without GitHub Actions. `npm run deploy` now builds the site on this machine and publishes it to the `gh-pages` branch, which Pages serves. The Actions workflow is gone.

## Entries

### M11. Landing page with motion · 2026-12-06
- Live links to try:
  - https://tanzir71.github.io/syncrel/: the new landing. Scroll slowly: each diagram plays its clip once it is half in view and pauses when it leaves.
  - The same page with your system set to reduce motion: nothing moves, and every section shows its resting frame.
  - The same page on a phone, or a window 360px wide: no sideways scroll. The diagrams and the comparison table scroll inside their own frames.
  - https://tanzir71.github.io/syncrel/legacy/: the old app, kept until M12.
- Screenshots: `progress/M11/landing-1440.png` and `progress/M11/landing-390.png` (the resting frame), and [`progress/M11/hero.webm`](progress/M11/hero.webm), one loop of the hero clip recorded with Playwright.
- What works now:
  - **The landing at `/` (M11.1).** Ten sections built from the design images with the viewer's own cards, badges and buttons, as real DOM and inline SVG. The nav jumps to each section, and a skip link goes straight to the content. `/app/` is the viewer, and the old app moved to `/legacy/`.
  - **The motion helper (M11.2).** Web Animations, no library. A clip plays from the start whenever its section comes at least half into view and pauses when it leaves. Each property runs on its own track, as in Figma. Under reduced motion nothing is built at all.
  - **Six clips (M11.3),** timed from the Figma clips and compared frame by frame with `design/motion/*.mp4`:
    - M1, the hero: plan.md types in, the map builds from it, the agent's new card gets a review popover, the cursor approves it, and the pill goes from writing to watching.
    - M2, how it works: a token travels the two lanes, the active step gets a ring, and a caption under the diagram says what is happening.
    - M3, why not markdown: a band moves through PLAN.md's sections while the matching view builds on the right.
    - M4, Mermaid: each line appears, its row in the key lights up, and the card or link appears on the map.
    - M5, you stay in charge: three changes arrive. The cursor approves one, sends one back with a note typed letter by letter, and approves the last. The header counts down to "All caught up".
    - M6, free: one change travels the sequence diagram, one message every 0.75s.

    Parts that only show while moving are hidden at rest and from screen readers.
  - **The comparison (M11.4).** The Eraser Free and Business rows as the design gives them, in a real table, with when Eraser is the better choice. Below them sit the four plain-text tools and the footnote dating the Eraser facts to eraser.io/pricing, December 2026.
  - **Small screens (M11.5).** Works from 360px with no sideways scroll.
    - The hero stacks the plan.md example over its map.
    - Grids drop columns at 1200, 900 and 600px.
    - The nav links get a row of their own.
    - The maps, the loop, the sequence diagram and the table scroll inside focusable frames.
  - **Meta tags (M11.6).** Description, canonical URL, Open Graph and Twitter tags, a 1200 × 630 preview image cut from `02-hero.png`, and an Apple touch icon.
  - Tests: 651 unit tests and 73 Playwright tests. The Playwright tests check that clips run in view, pause out of view and stay off under reduced motion, and that 360px has no sideways scroll. The landing is 58.9 kB of its 150 kB budget, and the viewer is 343.5 kB of 350 kB.
- Choices made where the plan was not explicit:
  - The Figma video shows the "writing" dot in the sync pill as black and the review note appearing all at once. MOTION.md asks for an amber dot and a note typed in from 4.2 to 5.2s, so I followed MOTION.md.
  - On screens under 600px the review rows wrap, so the drawn cursor in M5 is hidden there. The rows still resolve and the note still appears.
  - Diagrams keep their size and scroll on small screens rather than shrinking, because shrinking a 768px map to 360px makes its text unreadable.
  - The favicon file is unchanged. Two old-app tests check it byte for byte, so its colours move to the tokens in M12, when those tests go.
- Blocked: none.

### M10. CLI, MCP and WebMCP · 2026-12-06
- Try it (the "Done when" for M10). In an empty folder:

  ```powershell
  git init
  npx --yes github:tanzir71/syncrel#redesign init
  ```

  The first run downloads and builds the command line, which took 81 seconds here. Later runs take about 13 seconds. Then try `npx github:tanzir71/syncrel#redesign next`, `check`, `done 1.1` and `log --did "…"`. Once `redesign` is merged into `master`, drop `#redesign`.
- Live links to try:
  - [docs/agents.md](../docs/agents.md) on the `redesign` branch: the files, the steps an agent follows each session, and setup for Claude Code, Codex and Cursor.
  - https://tanzir71.github.io/syncrel/app/. Nothing new to see in the viewer: WebMCP shows up only in a browser that offers `navigator.modelContext`.
- Screenshots: `progress/M10/start-a-plan.png` (where the viewer points at `init`), and `progress/M10/cli-session.txt`, a real terminal session in a copy of the Q3 example.
- What works now:
  - **The command line (M10.1).** `bin/syncrel.mjs`, built into `dist-cli/` by `vite.cli.config.ts` and the `prepare` script, so `npx github:tanzir71/syncrel <command>` works without npm. Node 20 or newer; no dependencies beyond Node.
    - `next` prints the task under way, or else the first that can start, with its phase, card, spec and done-when list.
    - `check` runs the rules and prints each problem with its file and line. It exits with 1 when a check fails.
    - `done 2.4` ticks a task, says what's still open on its done-when list, and names what comes next.
    - `log --did … --next … --asked … --by …` adds a session to the top of `log.md`.
    - `review` lists the open notes; `--all` lists the done ones too.
    - `next`, `check` and `review` take `--json`. Every command looks for `.syncrel/` in the folder it runs in and in the folders above.
    - It reads and writes through the viewer's own format code, so a change touches only its lines.
  - **`init` (M10.2).** At the top of the git repo, it writes `.syncrel/` from the templates and a "Keeping the plan" section in `AGENTS.md`. The section asks the agent to:
    - read `review.md` first;
    - keep the `plan.md` format;
    - write one log entry per session;
    - run `check` before ending.

    `--ci` also writes `.github/workflows/syncrel-check.yml`, which runs the checks when `.syncrel/` changes. Anything already there is kept, so running it again changes nothing.
  - **`syncrel mcp` (M10.3).** An MCP server over stdio, written by hand: initialize, ping, tools/list and tools/call. Its tools:
    - `plan_read`, `plan_next` and `plan_check`;
    - `task_done` and `log_add`;
    - `review_list` and `review_resolve`, which ticks a note and writes what was done after "done:";
    - `card_upsert`, which adds or changes a card: name, type, fields and links.

    The tests play a recorded session against a copy of the Q3 example and check every answer and every line written.
  - **WebMCP (M10.4).** In a browser with `navigator.modelContext`, the viewer registers four tools:
    - `plan_read` and `changes_list`;
    - `change_approve` and `change_send_back`, which do what the agent panel's Looks good and Send back do.

    They load as their own 4 kB chunk. Without `navigator.modelContext`, nothing loads.
  - **Docs (M10.5).** `docs/agents.md`, and the README now lists what works and points agents at it.
  - Tests: 619 unit tests and 64 Playwright tests. The viewer chunk is 343.3 kB of the 350 kB budget.
- Choices made where the plan was not explicit:
  - `init` sets up at the top of the git repo, found by looking for `.git` above where it runs, or in the folder itself outside a repo.
  - Everything `init` writes says `npx github:tanzir71/syncrel`, not `npx syncrel`, because syncrel is not on npm. See question 2 above.
  - `review --open` is accepted, but open notes are already the default.
  - `card_upsert` takes `id` to change a card, or `type` and `label` to add one. Its `links` take `to` or `from` and a relation (drives by default). A link to a card that doesn't exist is refused, and nothing is written.
  - The MCP server answers in the protocol version the client asks for, from 2024-11-05 to 2025-11-25.

### M9. Import, export, checks and sharing · 2026-12-06
- Live links to try:
  - https://tanzir71.github.io/syncrel/app/?example=q3-product-strategy. Open the plan name menu and choose Import and export…. Paste some Mermaid under Mermaid, then Bring in: the cards show on the map to review, with Save to plan and Cancel.
  - In the same dialog, take the plan out as a zip of `.syncrel/`, Mermaid, CSV, `graph.json`, an SVG or PNG of the lens on screen, or a printed sheet of specs and roadmap.
  - https://tanzir71.github.io/syncrel/app/?example=q3-product-strategy&lens=progress. Click "Checks: 6 passed, 1 warning" next to the progress bar.
  - The Share button in the top bar: Copy view link, Copy Mermaid and Export….
- What works now:
  - **Bring in (M9.1).** From the dialog, or by dropping one file on a plan you can edit.
    - Formats: Mermaid (pasted or `.mmd`), a markdown plan (PLAN.md, TODO.md, a handoff file), a spreadsheet (`.csv`), another plan (a Syncrel `graph.json` export or backup) and a public GitHub repo.
    - Markdown: headings become phases, checklists become tasks, indented checklists become done-when items, and tables become cards with their columns as fields. A Syncrel `plan.md` comes in as it is.
    - What's brought in is added to the plan. A card with the same type and name as one the plan has is the same card, so its fields are updated. A phase with the same name is the same phase. New cards get the next free IDs.
    - A Syncrel export that carries its files, or a repo, replaces the plan instead. The banner then says "Replacing this plan with …".
    - The change shows on the map like a comparison: "Bringing in X · n changes, not saved yet". The view fits the plan when new cards land off-screen. Save to plan writes it as one version in History and one step for Undo. Cancel or Esc drops it.
    - A file Syncrel can't read says why in the dialog, for example "notes.md has no checklists or tables, so there was nothing to bring in."
  - **Take out (M9.1).**
    - The `.syncrel/` files as a zip, written in plain TypeScript with no library.
    - Mermaid on the clipboard, with each card's fields as `%%` comments, so it comes back in whole.
    - CSV (id, type, card, status, horizon, the fields, score).
    - `graph.json` with stable IDs, typed links, scores and ranks, and the files.
    - An SVG or PNG of the lens on screen: the map in plan space, or any other lens whole, scrolled parts included. The SVG carries its fonts.
    - A print sheet of the roadmap (Now, Next, Later) and every spec, through the browser's print dialog, where Save as PDF lives.
  - **Plan checks (M9.2).** The Checks button in Progress opens the rules from `rules.md` in the session log's place.
    - It shows when the checks last ran and which file's change ran them, then the counts.
    - Each warning or failure is open, with Ask the agent and Open card. Ask the agent adds a note to `review.md`, and the check then says it was asked.
    - The passed rules are listed, the first six shown, then Show more. "Where checks run" closes the panel.
    - Esc or the button goes back to the session log.
  - **Share (M9.3).** Share is a menu.
    - A plan opened from GitHub or an example offers Copy view link, which names the plan, lens and card.
    - A local folder or dropped files explain that view links need the plan on GitHub, and offer the exports.
    - Copy Mermaid and Export… are always there. The button says "Link copied" or "Mermaid copied" for a moment.
  - Tests: 590 unit tests and 61 Playwright tests. The viewer chunk is 343.1 kB of the 350 kB budget. The dialog, the image maker, the checks panel and the framework guide load on first use.
- Choices made where the design was not explicit:
  - **Import and export (M9.1):**
    - "Image of this lens" has two actions, SVG and PNG, where the design shows one Download.
    - "Specs and roadmap" says Print, not Download. It opens the browser's print dialog, so you can print or save a PDF. ARCHITECTURE §9 asks for `window.print()` and no PDF library.
    - A card's place in an import isn't kept. Cards are placed by the map's layout, like any new card.
  - **Plan checks (M9.2):**
    - Each problem has a small warning or failure icon before its rule, which the design doesn't show. The icon keeps colour from being the only way to tell a warning from a failure.
    - With several cards in one problem, each finding gets its own Open card link.
    - Ask the agent writes `- [ ] <date> · F3 SSO for enterprise admins · Check: Every feature has a score. <what's wrong>` to `review.md`.
    - "Last run" is the time the plan was last read. After the first read it names the files that changed: plan.md, log.md, review.md, rules.md or a spec.
  - **Share (M9.3):** no design screen covers the menu. It reuses the plan menu's style, under the Share button.
- Fixed while closing: the icons in the comparison banners (History and imports) had shrunk to nothing. A review test that raced with a rename now waits for the rename to be saved.
- Not checked by hand: printing to paper, and dropping a file from the desktop in a real browser. The tests stand in for the drop with the same events.
- Screenshots: progress/M9/import-export.png, progress/M9/import-review.png, progress/M9/plan-checks.png
- Commits: b0acc3a..3275acb
- Blocked or deferred: none.

### M8. The agent loop: review and history · 2026-12-06
- Live links to try (in Chrome or Edge, with a repo that has a `.syncrel/` folder):
  - Open a folder at https://tanzir71.github.io/syncrel/app/, then let your agent change `plan.md`. The agent button in the top bar counts what changed since you looked, and the agent panel opens beside the map.
  - Click the sync pill ("Watching · updated 4s ago") to open History. Choose an earlier version to compare it with now, then Restore it or go Back to now.
  - Without a folder: https://tanzir71.github.io/syncrel/app/?example=q3-product-strategy. Make an edit, open History from the sync pill, and compare. An example keeps its history in the tab.
- What works now:
  - **Changed since you looked.** Syncrel keeps, per plan, the plan as you last acknowledged it.
    - Cards the agent added are tagged New, changed cards show their score as old → new (or say Changed), and new links are dashed. Screen readers hear "new from your agent" in the card's name.
    - The agent panel lists each change in plain words ("Score: Linear-ready engineering export, impact 3 → 2", "RICE 731 → 488."), with Looks good and Send back on each, and Approve all.
    - Send back opens a note box. The note goes to `review.md` for the agent's next step, then the change counts as seen.
    - Your own edits are never listed: only someone else's writes are.
  - **History.** Each change to a file in `.syncrel/` is saved as a version, in this browser.
    - Versions say who wrote them (the newest author in `log.md`, or "You") and what they changed, grouped by day, with cards added, changed and removed counted.
    - Commits from the repo's `.git/logs/HEAD` are listed among them, and link to GitHub when the origin is on GitHub.
    - Choosing a version compares the map with it: a banner names both versions and counts the changes. Added cards are outlined in green, removed ones are drawn from the older version in red, changed values show old → new, and the rest is dimmed.
    - View puts an older version on the map, read-only. Restore writes it back as a new change.
  - Tests: 564 unit tests and 53 Playwright tests. The viewer chunk is 344.1 kB of the 350 kB budget; history loads in its own chunks on first use.
- Choices made where the design was not explicit:
  - **Changed since you looked (M8.1):**
    - The last-seen plan is kept in IndexedDB per folder. A plan seen for the first time has no changes. An example keeps it in the tab only: its edits are yours, so a reload starts fresh.
    - The panel opens by itself when the first change arrives, unless a card is selected or the lens is Spec, Roadmap or Progress. Choosing a card closes it, the agent button brings it back, and Esc closes it.
    - "You asked" comes from a `- Request:` line in the agent's newest `log.md` session. ARCHITECTURE §4.4 lists Did, Next and Asked, so Request is an addition; without it the box is hidden. The design's "in the terminal" is dropped, because Syncrel can't know where the request was made.
    - "Watching acme-app/.syncrel" names the folder, not the full path: browsers don't give pages the full path.
    - Send back writes `- [ ] <date> · F4 Linear-ready engineering export · Send back: <note>.` to `review.md`. Several changes at once get the subject "Plan".
    - A read-only plan offers Looks good only, and the footer says why.
  - **History (M8.2):**
    - Versions are saved when the watcher sees an outside change and when Syncrel writes one. The last 300 per plan are kept.
    - Commits are listed but can't be compared. Reading git's packed objects in the browser would need a pack reader, so only versions Syncrel saved can be compared. The design shows "Compared with" on a commit.
    - The sync pill is a button that opens History in the inspector's place. Esc closes the panel, and a second Esc leaves the comparison.
    - View appears on a version when it's hovered or focused. The first version has nothing before it, so View shows it on its own.
    - Restore writes back `plan.md` and the specs. `log.md` and `review.md` are left as they are, so the session log and your notes to the agent aren't lost.
    - While an older version is on the map, the plan can't be edited. The outline still lists the plan as it is now.
- Not checked by hand: a real agent writing to a real repo folder in Chrome. The tests use a stand-in folder that changes the way an agent would.
- Screenshots: progress/M8/agent-review.png, progress/M8/compare.png
- Commits: 29e3ebe..7d4e926
- Blocked or deferred: none. The viewer is close to its budget, so M9 starts by loading the lenses on demand.

### M7. Spec and Progress lenses · 2026-12-06
- Live links to try:
  - Spec: https://tanzir71.github.io/syncrel/app/?example=q3-product-strategy&lens=spec&card=F1. Jump around with the outline, switch a diagram to its Mermaid text, or add a diagram at the end.
  - Progress: https://tanzir71.github.io/syncrel/app/?example=q3-product-strategy&lens=progress. Open a phase, follow "Spec SR-14", or answer the question (the example keeps your answer in this tab).
- What works now:
  - **Spec.** A card's spec reads as a document, with its outline on the left.
    - Headings, lists, tables, code, links, bold and checkboxes render from the spec's markdown. Polls render read-only, with their agreement.
    - On the right: "Why this exists" (the path up to the goal), the cards it's linked to, and "This spec is a file in your repo" with Copy path and Export.
    - Other specs list every feature and say which have no spec yet. S opens the selected card's spec from the map.
  - **Diagrams.** Mermaid blocks in a spec are drawn as diagrams, each with a Diagram and Mermaid switch.
    - Mermaid loads only when a spec has a diagram, in its own chunk, so the map never pays for it.
    - Add a diagram puts a Flow, Sequence, Entity relationship, State or Timeline example at the end of the spec.
  - **Progress.** The phases on the left, with done counts and a bar per task. The phase under way opens to its tasks, and the task under way is marked "now".
    - Working on now shows the task, the card it builds, a link to its spec, and its done-when list.
    - Waiting on you lists open questions with their answers as buttons, or "Answer in your own words". The answer is added to `review.md` for the agent's next step. Syncrel makes the file when it's missing and leaves `plan.md` alone.
    - Up next puts the best task that can start first, then the ones that wait on a phase or a task. Decisions and the session log come from `plan.md` and `log.md`.
    - The toolbar counts the tasks done and runs the plan checks `rules.md` turns on. The checks live in `src/checks/` so the CLI can run them in M10.
  - Tests: 524 unit tests and 49 Playwright tests. The viewer chunk is 315.1 kB of the 350 kB budget; Mermaid's own chunk is 683 kB and loads only with a diagram.
- Choices made where the design was not explicit:
  - **Spec (M7.1):**
    - Polls are a fenced `poll` block: the question on the first line, then `- option: votes`. The example spec now has the poll the design shows.
    - Polls are read-only. The footer says "API calls leads · votes are counted outside Syncrel" where the design says "You voted API calls · change vote". Agreement is Strong from 70%, Medium from 50%, Low below.
    - The dashed "Suggested acceptance criteria" draft isn't built. Nothing in the files marks a suggestion yet, and accepting one would mean writing the spec.
    - The byline "written by your agent, reviewed by you" is left out, because the files don't say who reviewed. The meta line names the last log author instead: "Claude Code edited 6h ago".
    - Other specs say Draft, Active, Done, Archived, Missing (named in `plan.md` but not in the folder) or Empty (no spec).
    - The Spec lens shows its own context panel where the inspector sits. Checkboxes show their state but aren't ticked here; the agent ticks them.
  - **Diagrams (M7.2):**
    - A heading straight above a Mermaid block becomes the box's title, as in screen 17. The tag names the kind: Flow, Sequence, Data, State or Timeline.
    - Mermaid takes its colours and type from `tokens.css`. Boxes are square and nothing casts a shadow. Actor boxes are a little taller than in the picture, and the steps aren't numbered.
    - A diagram Mermaid can't read says so in red, with Mermaid's message, and points to the text.
    - Added diagrams go at the end of the spec under their own heading (Steps and decisions, Who talks to whom, What is stored, The states it moves through, Work over the weeks). Add a diagram isn't part of Undo, which follows `plan.md`.
    - Found while closing the milestone: with reduced motion on, entity diagrams came out ten times too wide. The motion reset no longer reaches the element Mermaid lays drawings out in, and a test now checks it.
  - **Progress (M7.3):**
    - The toolbar reads "7 of 15 tasks" and 47%, which is what the example's phases add up to. The design says 9 of 15 and 60%.
    - Checks read "6 passed, 1 warning": `rules.md` turns on 7 rules, and SSO for enterprise admins has no score. The design says 14 passed.
    - Times read against today: "19:41", "Yesterday 22:10", then "4 Dec". The design pictures the evening of 5 December, so on other days the words differ.
    - A `log.md` heading may say when a session ended: `## 2026-12-05 15:10 to 16:02 · Claude Code`. The example log now does, as the design shows. The newest session reads "to now" when it's from today and a task is under way.
    - The spec link reads "Spec SR-14" without "section 3", because `plan.md` doesn't say which section a task belongs to.
    - Answers are written as `- [ ] 2026-12-06 09:05 · Question 2.4 · Answer: Round up.`, the `review.md` format. Until the agent deals with it, the question says "You answered …". Send also works with Ctrl+Enter, and Esc cancels.
    - While a plan is read-only, the answer buttons give way to a line saying how to answer.
    - "You" in the session log shows "Y": Syncrel doesn't know the person's initials. The design shows "TZ".
- Not checked by hand: answering a question in a real repo folder in Chrome. The tests use a stand-in folder.
- Screenshots: progress/M7/spec-F1.png, progress/M7/spec-diagrams.png, progress/M7/progress.png
- Commits: 7522d09..48a4b19
- Blocked or deferred: none.

### M6. Fields and Roadmap lenses · 2026-12-06
- Live links to try:
  - Fields: https://tanzir71.github.io/syncrel/app/?example=q3-product-strategy&lens=fields. Hover a score to see why it ranks there, or switch to All inputs.
  - Roadmap: https://tanzir71.github.io/syncrel/app/?example=q3-product-strategy&lens=roadmap. Drag a card to another horizon in its lane, or focus it and press Alt with an arrow key.
- What works now:
  - **Fields.** Every feature is a row in a sheet, grouped by impact and sorted best value first.
    - Each row says in one sentence why it ranks where it does, for example "Reaches many people and helps a lot, for 24 weeks of work".
    - Hovering or focusing a score opens "Why #2?" with Show the math.
    - Group, Sort and Status menus change the view. All inputs shows the framework's questions as columns in plain words, and you can edit them in place.
    - Add field adds a column of your own to the Cards table. Features with no score say "Score it", which asks the first question in the inspector.
  - **Roadmap.** Now, Next and Later run across. Each impact is a lane, and each card shows its value and its work in person-weeks.
    - Each horizon shows its load against capacity, for example "24 / 40 pw", and turns red with a note when it is over.
    - Capacity is one line in the frontmatter. You can change it in the toolbar.
    - Dragging a card to another horizon in its lane writes its `horizon`. Alt and the left or right arrow do the same from the keyboard.
    - Blocking links are drawn as dashed red "Blocks" arrows. A check under the blocked card says whether it is sequenced after its blocker.
    - Cards with no horizon wait in a tray under the board. Share view link copies the address of the view.
  - Tests: 477 unit tests and 43 Playwright tests. The viewer chunk is 268.1 kB of the 350 kB budget.
- Choices made where the design was not explicit:
  - **Fields (M6.1):**
    - No row checkboxes. Nothing in the design acts on several rows at once, so a checkbox would do nothing. Clicking a row selects its card.
    - "Why it ranks here" uses the Score tab's plain words. So impact 1 reads "a fair amount"; the picture says "helps a little" for Inline spec polls.
    - Reach reads "many people" from two thirds of the widest reach and "some people" from one third. Below that, the sentence leads with how much it helps.
    - All inputs headers are People reached, Helps each, How sure and Work. Answers show in words (A lot, Fairly sure, 24 weeks). Editing a cell shows what `plan.md` holds (2, 80%, 24).
    - Add field adds an empty column to the Cards table and switches to All inputs. The plan's own fields come after the framework's.
    - Rename a card with a double-click or F2. Enter saves and Esc puts the old name back.
    - The score tip opens on hover or keyboard focus. A click keeps it open, and Esc closes it.
    - The framework bar's Layout menu shows only on the map, as in screens 02 and 03.
  - **Roadmap (M6.2):**
    - Capacity is a `capacity:` line in the frontmatter, in person-weeks per horizon. Plans without one use 40 pw, the design's number. The line is written only when you change it.
    - Load counts each card's work. Features with no work answer read "not estimated" and are named in the horizon's hover text.
    - A card drags only within its own lane, because the lane comes from its impact link and a drop writes only `horizon`. The inspector's "When" menu still works too.
    - The checks read "Sequenced after its blocker" (green, with a tick), "Same horizon as its blocker" and "Planned before its blocker" (red, with a warning sign). A blocker that is done no longer counts.
    - The inspector stays closed on the roadmap until a card is chosen, as in screen 03. Esc closes it again.
    - Cards with no horizon wait in "Not on the roadmap yet" under the board.
    - Share view link shows for examples and GitHub plans only. A plan opened from a folder has no address others can open, so M9's share menu will explain that case.
    - The toolbar counts the 5 cards actually placed. The design says 6, which its own board doesn't add up to.
- Not checked by hand: dragging on the roadmap with a real repo folder in Chrome. The tests use a stand-in folder.
- Screenshots: progress/M6/fields.png, progress/M6/fields-why.png, progress/M6/fields-all-inputs.png, progress/M6/roadmap.png
- Commits: 31c5614..d159fb7
- Blocked or deferred: none.

### M5. Map extras: first run, guide, matrix, source and trace · 2026-12-06
- Live links to try:
  - First run: https://tanzir71.github.io/syncrel/app/?example=empty
  - The example plan, with F1 selected: https://tanzir71.github.io/syncrel/app/?example=q3-product-strategy&card=F1. From there:
    - choose RICE in the bar to open the framework guide;
    - set Layout to Score matrix;
    - choose Source to open the split;
    - press T to trace F1's path.
- What works now:
  - **First run.** An empty plan asks "What are you deciding?" and offers three starts. Hovering one previews its ghost chain on the canvas, with labelled arrows. Choosing it writes the `framework:` line and the ghost cards to `plan.md`. Click a ghost to fill it in.
  - **Framework guide.** It opens from the "Planning with" button. Methods are grouped by the job they do. Each one has a sentence on what it asks and a worked RICE-style example. Keep or Try switches the framework, and your cards stay.
  - **Score matrix.** Scored features are plotted by value against work, in four plainly named quadrants. Only "Quick wins" is tinted. Features that still need scores wait in a tray with "Score it".
  - **Source split.** The Map block's Mermaid sits beside the canvas, coloured by type and relation. Typing updates the map a moment after you stop, and map edits show up in the text. The selected card's line is marked. Lines the map can't read are listed with their line number, and choosing one puts the caret there. A ``` line is refused, because it would end the block. Copy and Paste Mermaid are there too.
  - **Trace a path.** Press T, or choose "Trace its path" in the inspector's ⋯ menu. The map walks from the goal down to what ships:
    - everything off the path dims;
    - the path's links turn ink;
    - round badges number the steps;
    - "Why this card exists" says it in one sentence, with each card in its type colour;
    - a playback bar (Back, Play or Pause, Next, Exit) takes the dock's place.

    The outline and inspector follow each step. Esc, Exit or choosing a card off the path ends the trace.
  - Tests: 451 unit tests and 38 Playwright tests. The viewer chunk is 232.6 kB of the 350 kB budget.
- Choices made where the design was not explicit:
  - **First run (M5.1):**
    - The key sheet says "1 to 5 / five lenses". The design says four, but its own top bar has five tabs.
    - "Open an example room" reads "Open an example", because there are no rooms any more.
    - With no framework chosen, the bar's sentence wraps to two lines instead of pushing the legend off screen. "How it works" stays hidden until a framework is chosen.
    - Cards still named with their first-run question are drawn as dashed ghosts until you name them, and they don't count in Getting started.
  - **Framework guide (M5.2):**
    - Method names are in sentence case ("Story map", "Value vs effort"), and the bar uses the same names.
    - While the method in use is shown, "Try" offers a lighter method for the same job. That is my reading of "Try Value vs effort" beside "Keep RICE".
    - With no framework yet, the footer reads "Not now" and "Try <method>". A read-only plan shows Close.
    - The RICE tiles are 94 px wide (100 in Figma) so the result box fits. In Figma it overflows.
    - The copy says "behavior", as the first run does. The guide picture says "behaviour".
  - **Score matrix (M5.3):**
    - The centre lines sit at the middle of each axis, and the axis ends are rounded up to four even steps (32 pw, 24k). So in the example, Linear-ready lands in Fill-ins, not in Quick wins as the picture shows. The design puts the value line at 8k without saying why.
    - A name near the right edge sits to the left of its dot. The design puts it below.
    - Frameworks with no work question (ICE, MoSCoW and others) show a sentence saying why the matrix is empty.
  - **Source split (M5.4):**
    - "Mermaid" is a plain label with no menu, since the Map block has one format.
    - The hint says scores and status live in the Cards table, because they no longer ride in `%%` comments.
    - The code is in Geist Mono. The mock used IBM Plex Mono.
    - Wrapped lines sit 20 px apart, not 16 px, so the typing layer lines up with the coloured text.
    - Problems are listed under the code as "Line N …", and their rows get a wavy underline.
    - The map opens at 90% around the selected card.
  - **Trace (M5.5):**
    - Tracing plays from step 1, the goal, and moves on every 2.4 s.
    - Back and Next pause playback. Play on the last step starts again from the goal.
    - The zoom control hides while tracing, like the dock, so the bar has the bottom edge to itself.
  - **Bar text size:** the framework bar text is now 12 px, as in Figma screens 01 and 08. It was 13 px.
  - **Card positions:** cards sit where our layout puts them, so their positions differ from the Figma frames in the source split and the trace. The panels, badges, path and bar match.
- Not checked by hand: Source editing and first run against a real repo folder in Chrome. The tests use a stand-in folder.
- Screenshots: progress/M5/first-run.png, progress/M5/framework-guide.png, progress/M5/score-matrix.png, progress/M5/source-split.png, progress/M5/trace.png
- Commits: fc6fb6a..cadedb2
- Blocked or deferred: none.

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
