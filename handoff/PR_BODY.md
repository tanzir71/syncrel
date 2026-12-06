Rebuilds Syncrel as a free, static viewer for the plans a coding agent keeps: plain files in `.syncrel/`, shown as a map, fields, a roadmap, specs and progress. The person reviews what changed and sends notes back through `review.md`.

The design is in the Figma file "Syncrel". The full handoff is in `handoff/`.

Live preview: https://tanzir71.github.io/syncrel/ (the landing), https://tanzir71.github.io/syncrel/app/ (the viewer) and https://tanzir71.github.io/syncrel/gallery/ (the components). It updates after every task: `npm run deploy` builds the site locally and publishes it to the `gh-pages` branch, which GitHub Pages serves. No GitHub Actions.

## Milestones

- [x] M0 Live pipeline
- [x] M1 Design system and gallery
- [x] M2 The .syncrel file format
- [x] M3 Viewer shell and opening plans
- [x] M4 Map lens and inspector
- [x] M5 Map extras: first run, guide, matrix, source and trace
- [x] M6 Fields and Roadmap lenses
- [x] M7 Spec and Progress lenses
- [x] M8 The agent loop: review and history
- [x] M9 Import, export, checks and sharing
- [x] M10 CLI, MCP and WebMCP
- [x] M11 Landing page with motion
- [ ] M12 Retire the old layer, polish and hand back

Progress notes and screenshots for each milestone: `handoff/PROGRESS.md`.

Two questions are open for you in `handoff/PROGRESS.md`:

- whether to publish `syncrel` to npm, so that `npx syncrel init` works as the design shows;
- whether to add an MIT `LICENSE` file, since the landing says "Open source, MIT licensed." as the design does.

This pull request stays a draft until M12. Please do not merge before then.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
