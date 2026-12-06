# Syncrel: instructions for Claude Code

You are rebuilding Syncrel from the Figma redesign, milestone by milestone, and pushing every step to GitHub so the owner can watch it live.

Start every session by reading, in this order:

1. `handoff/MILESTONES.md`: the STATUS block, then the current milestone.
2. `handoff/README.md`, once per session, for the why and the map of the handoff.
3. Only the parts of `handoff/ARCHITECTURE.md`, `handoff/DESIGN.md` and `handoff/MOTION.md` that the current task points to.

`CODEX_HANDOFF.md` and `PLAN.md` describe the previous product (rooms, live collaboration, server copies). They are history. Where they disagree with `handoff/`, `handoff/` wins.

## The loop

Work one task at a time, in order. Never skip ahead.

1. Pick the first unchecked `[ ]` task in the current milestone.
2. Implement only that task. Keep the diff focused.
3. Run the gate: `npm test && npm run build && npm run check:bundle`. When the task touched UI, also run `npm run test:e2e`.
4. Look at what you built. Open it with Playwright, take a screenshot, and compare it with the design image the task names under `handoff/design/`. Fix visible differences before moving on.
5. Tick the task `[x]` in `handoff/MILESTONES.md`, add the short commit hash after it, and update STATUS.
6. Commit as `M<n>.<task>: <what changed>`, for example `M4.2: draw orthogonal edges with relation styles`.
7. Push right away with `git push`, then publish the site with `npm run deploy`. The deploy builds on this machine and adds one commit to the `gh-pages` branch, which GitHub Pages serves. That is how the owner follows along. There is no GitHub Actions deploy.
8. When a task fails the gate twice, mark it `[!]` with one line saying why, commit, push and move on. Never leave the branch broken.

When the last task of a milestone is done, close the milestone:

- Run `npm run shots` to save screenshots to `handoff/progress/M<n>/`.
- Add an entry to `handoff/PROGRESS.md`: date, what works now, the live links to try, the screenshots, and anything `[!]`.
- Update the milestone checklist in the draft pull request body (`gh pr edit --body-file handoff/PR_BODY.md` after editing that file).
- Commit as `M<n>: milestone done`, push and run `npm run deploy`. Then check that Pages built it: `gh api repos/tanzir71/syncrel/pages/builds/latest --jq .status` says `built`, and the stamp on `/app/` shows the new commit.

## Git rules

- Work on the `redesign` branch only. Never commit to or push to `master`, never force-push, never rewrite pushed history, and never merge the pull request. The owner merges.
- `npm run deploy` is the one push outside `redesign`: it adds a commit on top of `gh-pages` and never force-pushes. Do not commit to `gh-pages` any other way.
- Stage files by name. Do not commit `vitest.config.ts` (a line-ending-only local change), `Claude outputs/` or `_probe_wt` unless a task says so.
- Never commit secrets, tokens or `.env` files.

## Ground rules

- **Stack:** Vite + TypeScript, no UI framework (no React, Vue, Svelte, Tailwind or CSS-in-JS). Render with plain functions that return HTML strings or DOM nodes, as the current code does.
- **Runtime dependencies:** keep `dexie`. You may add only these:
  - `mermaid`, loaded lazily and only when a spec contains a diagram (M7);
  - `@fontsource-variable/inter` and `@fontsource/geist-mono` for self-hosted fonts (M1).

  Anything else needs a `[!]` note asking the owner. Dev dependencies for tests and builds are fine.
- **Static only:** the product is a set of static files on GitHub Pages. No servers, no accounts, nothing uploaded. Plans live as plain files in the user's repo.
- **Budget:** the viewer's app chunk stays at or under 350 kB before gzip. The lazy Mermaid chunk does not count.
- **Design:** follow `handoff/DESIGN.md` and the images in `handoff/design/`.
  - Colours come only from `tokens.css` variables.
  - Corners are 0, except round avatars and step badges.
  - Never use italics anywhere, including `<em>`, quotes and placeholders.
  - Geist Mono only for scores, IDs, file paths, code and keyboard keys.
- **Copy:** use plain words a newcomer understands. Write in sentence case. Do not add jargon the design does not use. When the design gives the copy, use it.
- **Accessibility:**
  - Every control works by keyboard, with a visible focus ring.
  - Colour is never the only cue.
  - Animations respect `prefers-reduced-motion`.
- **Tests:** keep every existing test passing until the milestone that retires its code (M12). New logic in `src/format/`, `src/checks/` and `src/cli/` needs unit tests.

## When to stop and ask the owner

Ask before any of these: publishing to npm; changing repository settings beyond the Pages steps in M0; deleting branches; anything you cannot undo with a normal commit. Also ask when a design decision is unclear and the screenshots do not answer it. Write the question in `handoff/PROGRESS.md` under "Questions for the owner" and carry on with the next task that does not depend on it.

## Windows notes

- The owner runs on Windows. If npm fails with `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, set `NODE_OPTIONS=--use-system-ca`.
- Use forward slashes in scripts and Node APIs for paths.
- If `gh` is missing, ask the owner to install GitHub CLI (`winget install GitHub.cli`) and run `gh auth login`.

## Design source

Figma file key `VD8qAnOteHehzRfqJ1YceU` ("Syncrel").

If the Figma MCP server is connected, you may use `get_design_context`, `get_screenshot` and `get_motion_context` on the node IDs listed in `handoff/DESIGN.md` and `handoff/MOTION.md` for exact values.

If it is not connected, the exported images and `tokens.css` in `handoff/design/` are enough.
