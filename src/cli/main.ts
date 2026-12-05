// `syncrel <command>`: the entry bin/syncrel.mjs runs, built into dist-cli/cli.js by
// vite.cli.config.ts. Node 20 or newer, no dependencies beyond Node itself.

import { parseArgs } from "node:util";
import { type Flags, type Io, check, done, init, log, next, review } from "./commands";
import { serve } from "./mcp";

export type { Io } from "./commands";

export const USAGE = `Syncrel keeps a plan in .syncrel/ next to your code, for you and your agent.

Usage: syncrel <command> [options]

Commands:
  init [--name <name>] [--ci]  Start .syncrel/ and the AGENTS.md section that tells your agent
                              how to keep the plan; --ci adds a GitHub workflow for the checks
  next [--json]               The task to work on: its phase, card, spec and done-when list
  check [--json]              Run the plan's rules; exits with 1 when one fails
  done <task-id>              Tick a task in plan.md, for example: syncrel done 2.4
  log --did <text> [--next <text>] [--asked <text>] [--by <name>]
                              Add a session to the top of log.md
  review [--all] [--json]     The open notes in review.md; --all lists the done ones too
  mcp                         Let an agent keep the plan with MCP tools, over stdin and stdout

Run it anywhere inside a repo that has a .syncrel/ folder.
`;

type Option = { type: "string" | "boolean" };

const OPTIONS: Record<string, Record<string, Option>> = {
  init: { name: { type: "string" }, ci: { type: "boolean" } },
  next: { json: { type: "boolean" } },
  check: { json: { type: "boolean" } },
  done: {},
  log: { did: { type: "string" }, next: { type: "string" }, asked: { type: "string" }, by: { type: "string" } },
  // --open is the default; it is accepted so `syncrel review --open` reads as it says.
  review: { all: { type: "boolean" }, open: { type: "boolean" }, json: { type: "boolean" } },
  mcp: {},
};

/** Runs one command; resolves the exit code. */
export const run = async (argv: readonly string[], io: Io): Promise<number> => {
  const [command, ...rest] = argv;
  if (!command || command === "help" || command === "--help" || command === "-h") {
    io.out(USAGE);
    return command ? 0 : 1;
  }
  const options = OPTIONS[command];
  if (!options) {
    io.err(`syncrel has no command called ${command}.\n\n${USAGE}`);
    return 1;
  }
  let flags: Flags;
  let positionals: string[];
  try {
    const parsed = parseArgs({ args: [...rest], options, allowPositionals: true, strict: true });
    flags = parsed.values as Flags;
    positionals = parsed.positionals;
  } catch (error) {
    io.err(`${error instanceof Error ? error.message : String(error)}\n\n${USAGE}`);
    return 1;
  }
  try {
    if (command === "init") return await init(io, flags);
    if (command === "next") return await next(io, flags);
    if (command === "check") return await check(io, flags);
    if (command === "done") return await done(io, flags, positionals[0]);
    if (command === "log") return await log(io, flags);
    if (command === "mcp") return await serve(io.input ?? process.stdin, io);
    return await review(io, flags);
  } catch (error) {
    io.err(`syncrel ${command} stopped: ${error instanceof Error ? error.message : String(error)}\n`);
    return 1;
  }
};
