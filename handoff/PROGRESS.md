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

<!-- Template for each entry:

### M<n>. <name> · <date>
- Live: <links to try, for example /app/?example=q3-product-strategy&card=F1>
- What works now: <two to five plain lines>
- Screenshots: progress/M<n>/<file>.png
- Commits: <first hash>..<last hash>
- Blocked or deferred: <tasks marked [!] and why, or "none">

-->
