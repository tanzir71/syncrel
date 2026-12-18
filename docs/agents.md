# How an agent keeps a plan

Syncrel shows a plan that your coding agent keeps as plain files in your repo, under `.syncrel/`. The agent writes the plan; you read it as a map in [the viewer](https://tanzir71.github.io/syncrel/app/), and you send notes back. Nothing leaves your machine or your repo.

This page is for setting that up. It covers the files, the steps an agent follows every session, and copy-paste setup for Claude Code, Codex and Cursor.

## Start

Run this once at the top of your repo:

```sh
npx github:tanzir71/syncrel init
```

It adds:

- `.syncrel/plan.md`, `log.md`, `review.md` and `rules.md`, from templates;
- a "Keeping the plan" section in `AGENTS.md` (it makes the file if there is none), which tells any agent the steps below.

It keeps anything that is already there, so running it again changes nothing. Add `--ci` to also write `.github/workflows/syncrel-check.yml`, which runs the plan checks on GitHub whenever `.syncrel/` changes. Add `--name "Q3 product strategy"` to name the plan; otherwise it takes the folder's name.

Then ask your agent to plan. For example: "Plan the usage-based billing work in .syncrel/plan.md: the goal, the features, the phases and their tasks."

Syncrel isn't on npm yet, so the commands name the GitHub repo. The first run downloads and builds it, which takes a minute. To make later runs quick, add it to a Node project once:

```sh
npm install --save-dev github:tanzir71/syncrel
```

After that, `npx syncrel <command>` runs your installed copy.

## The files

| File | Who writes it | What it holds |
|---|---|---|
| `.syncrel/plan.md` | The agent, and you through the viewer | The map, the cards table, phases and tasks, decisions and questions |
| `.syncrel/specs/<ID>-<slug>.md` | The agent | One feature in detail: the problem, the approach and a done-when list |
| `.syncrel/log.md` | The agent | One entry per session, newest first |
| `.syncrel/review.md` | You, through the viewer | Your notes to the agent; the agent ticks them when they are done |
| `.syncrel/rules.md` | You | Which plan checks are on |

Everything is Markdown that reads well on GitHub. The viewer changes one line when it changes one value, so diffs stay small for both of you.

## Every session

The section `init` adds to `AGENTS.md` asks the agent to do this:

1. **Read `.syncrel/review.md` first.** Deal with the open notes before anything else. When a note is done, change `[ ]` to `[x]` and say what was done after `done:`.
2. **Find the task.** `npx github:tanzir71/syncrel next` prints the task under way, or else the first one that can start, with its phase, card, spec and done-when list.
3. **Keep `plan.md` in its format** (below). Change only the lines you mean to. Put a feature's details in its spec.
4. **Tick tasks when they are done:** `npx github:tanzir71/syncrel done 2.4`.
5. **Log the session** at the top of `log.md`: `npx github:tanzir71/syncrel log --by "Claude Code" --did "What you did" --next "What comes next"`. Add `--asked "…"` for a question you need answered.
6. **Check before ending:** `npx github:tanzir71/syncrel check`. It exits with 1 when a check fails, with the file and line of each problem.

An agent can do the same through the MCP server instead of the shell. See [Connect your agent](#connect-your-agent).

## The format in short

`plan.md` starts with a little frontmatter and has these sections:

````markdown
---
plan: Q3 product strategy
framework: rice
---

# Q3 product strategy

## Map

```mermaid
flowchart TD
  G1@{ shape: circle, label: "Expand enterprise revenue" }
  F1@{ shape: rect, label: "Usage-based billing" }
  G1 --> F1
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
````

- **Cards** are the map's nodes. Their shape gives their type: `circle` goal, `stadium` actor, `tri` impact, `rect` feature, `hex` deliverable, `flag` feedback, `doc` note. IDs start with the type's letter and count up: G1, A1, I1, F1, D1, R1, N1.
- **Links** point from cause to effect: `A --> B` drives, `A --x B` blocks, `A -.-> B` signal, `A ==> B` hands off to.
- **The cards table** holds each card's fields: `status` (planned, active, done or archived), `horizon` (now, next or later), `owner`, the scoring inputs for the plan's framework, `spec`, and any column you add.
- **Tasks** are `- [ ]` to do, `- [~]` in progress, `- [x]` done and `- [!]` blocked. A phase can say `after: 2`, and a task can have a nested `- blocked by: 2.4` line.
- **Questions** wait for you. You answer in the viewer, which adds a note to `review.md`; the agent then ticks the question.

A log entry looks like this:

```markdown
## 2026-12-05 19:41 · Claude Code
- Did: Finished the aggregation job. Started invoice line items.
- Next: Prorated tiers.
- Asked: Round partial units up or down?
```

And a review note like this, once the agent has dealt with it:

```markdown
- [x] 2026-12-05 18:30 · Plan · Approved. done: started phase 2.
```

## Commands

| Command | Does |
|---|---|
| `init [--name <name>] [--ci]` | Starts `.syncrel/` and the `AGENTS.md` section; `--ci` adds the checks workflow |
| `next [--json]` | The task to work on, with its phase, card, spec and done-when list |
| `check [--json]` | Runs the checks `rules.md` turns on; exits with 1 when one fails |
| `done <task-id>` | Ticks a task in `plan.md` |
| `log --did <text> [--next <text>] [--asked <text>] [--by <name>]` | Adds a session to the top of `log.md` |
| `review [--all] [--json]` | The open notes in `review.md`; `--all` lists the done ones too |
| `mcp` | Starts the MCP server over stdin and stdout |

Each command works from anywhere inside the repo. It looks for `.syncrel/` in the folder it runs in and in the folders above.

## Connect your agent

`init` covers any agent that reads `AGENTS.md`. The MCP server gives the agent tools for the same steps:

| Tool | Does |
|---|---|
| `plan_read` | Reads `plan.md`, or another file in `.syncrel/` |
| `plan_next` | The task to work on |
| `plan_check` | Runs the checks |
| `task_done` | Ticks a task |
| `log_add` | Adds the session's log entry |
| `review_list` | The open review notes, each with a number |
| `review_resolve` | Marks a note done and says what was done |
| `card_upsert` | Adds a card or changes one: its name, type, fields and links |

### Claude Code

Claude Code reads `CLAUDE.md`. Point it at the section `init` wrote by adding this line to `CLAUDE.md`:

```markdown
@AGENTS.md
```

Add the MCP server for everyone who works in the repo. This writes `.mcp.json`, which you commit:

```sh
claude mcp add --scope project syncrel -- npx -y github:tanzir71/syncrel mcp
```

Or write `.mcp.json` yourself:

```json
{
  "mcpServers": {
    "syncrel": {
      "command": "npx",
      "args": ["-y", "github:tanzir71/syncrel", "mcp"]
    }
  }
}
```

### Codex

Codex reads `AGENTS.md` as it is. Add the MCP server to `~/.codex/config.toml`:

```toml
[mcp_servers.syncrel]
command = "npx"
args = ["-y", "github:tanzir71/syncrel", "mcp"]
```

### Cursor

Cursor reads `AGENTS.md` too. Add the MCP server to `.cursor/mcp.json` in the repo:

```json
{
  "mcpServers": {
    "syncrel": {
      "command": "npx",
      "args": ["-y", "github:tanzir71/syncrel", "mcp"]
    }
  }
}
```

### Other agents

Paste this into the agent's instructions if it doesn't read `AGENTS.md`:

```markdown
This repo keeps its plan in .syncrel/. Read .syncrel/review.md first and deal with the open notes.
Run `npx github:tanzir71/syncrel next` for the task to work on. Keep .syncrel/plan.md in its format.
Tick tasks with `npx github:tanzir71/syncrel done <id>`. Add one entry per session to .syncrel/log.md
with `npx github:tanzir71/syncrel log --did "…" --next "…"`. Run `npx github:tanzir71/syncrel check`
before you end, and fix anything that fails.
```

If you installed Syncrel as a dev dependency, write `npx syncrel` in place of `npx github:tanzir71/syncrel` (or `npx -y github:tanzir71/syncrel`) in any of these.

### In the browser

In a browser that offers WebMCP (`navigator.modelContext`), the viewer gives an agent working in the page four tools for the open plan:

- `plan_read`
- `changes_list`: what changed since you last looked
- `change_approve`
- `change_send_back`, which writes a note to `review.md` like the agent panel does

In other browsers the viewer adds nothing.

## Check on GitHub

`init --ci` writes this workflow. It runs the checks whenever a push or pull request changes `.syncrel/`:

```yaml
name: Plan checks

on:
  push:
    paths: [".syncrel/**"]
  pull_request:
    paths: [".syncrel/**"]

permissions:
  contents: read

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npx --yes github:tanzir71/syncrel check
```
