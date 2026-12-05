// The CLI's commands (ARCHITECTURE.md §10). Each reads the plan the way the viewer does, says what
// it found or changed in plain words, and returns the exit code. Writes change only the lines
// they mean to, through the same format functions the viewer's edits use.

import { basename, join } from "node:path";
import { checkWords, countChecks, runChecks } from "../checks/checks";
import { addLogEntry, parseLog, writeNewLog } from "../format/log";
import { parsePlan, setTaskState, writeNewPlan } from "../format/plan";
import { noteDate, parseReview, writeNewReview } from "../format/review";
import { writeDefaultRules } from "../format/rules";
import { fromSource, toSource } from "../format/source";
import { graphFromFolder } from "../model/graph";
import { type PlacedTask, nextTask, progressOf } from "../model/progress";
import type { PlanGraph } from "../model/types";
import { PLAN_DIR, findPlanDir, isFile, readPlanFiles, shownPath, writePlanFile } from "./folder";

export interface Io {
  /** Where the command runs. */
  cwd: string;
  out(text: string): void;
  err(text: string): void;
  /** The clock, for the dates log.md and review.md write. */
  now?: () => Date;
}

export type Flags = Record<string, string | boolean | undefined>;

const NO_PLAN = `No ${PLAN_DIR}/plan.md here or in any folder above. Run syncrel init to start one.`;

interface Plan {
  dir: string;
  files: Record<string, string>;
  graph: PlanGraph;
}

/** The plan the command works on, or null after saying there is none. */
const openPlan = async (io: Io): Promise<Plan | null> => {
  const dir = await findPlanDir(io.cwd);
  if (!dir) {
    io.err(`${NO_PLAN}\n`);
    return null;
  }
  const files = await readPlanFiles(dir);
  return { dir, files, graph: graphFromFolder(files) };
};

const lines = (io: Io, rows: string[]): void => io.out(`${rows.join("\n")}\n`);
const json = (io: Io, value: unknown): void => io.out(`${JSON.stringify(value, null, 2)}\n`);

// ---------- init ----------

export const init = async (io: Io, flags: Flags): Promise<number> => {
  const dir = join(io.cwd, PLAN_DIR);
  if (await isFile(join(dir, "plan.md"))) {
    io.out(`${PLAN_DIR}/plan.md is already here. Nothing was changed.\n`);
    return 0;
  }
  const name = typeof flags.name === "string" && flags.name.trim() ? flags.name.trim() : basename(io.cwd);
  const files: Record<string, string> = {
    "plan.md": writeNewPlan(name),
    "log.md": writeNewLog(),
    "review.md": writeNewReview(),
    "rules.md": writeDefaultRules(),
  };
  for (const [path, text] of Object.entries(files)) if (!(await isFile(join(dir, path)))) await writePlanFile(dir, path, text);
  io.out(`Started ${PLAN_DIR}/ for ${name}: plan.md, log.md, review.md and rules.md.\n`);
  return 0;
};

// ---------- next ----------

const taskJson = (placed: PlacedTask, plan: Plan, cwd: string, underWay: boolean) => ({
  underWay,
  task: { id: placed.task.id, title: placed.task.title, state: placed.task.state },
  phase: { number: placed.phase.number, name: placed.phase.name },
  card: placed.card ? { id: placed.card.id, type: placed.card.type, label: placed.card.label } : null,
  spec: placed.card?.spec ? shownPath(cwd, join(plan.dir, ...placed.card.spec.split("/"))) : null,
  doneWhen: placed.task.doneWhen.map((item) => ({ done: item.done, text: item.text })),
});

export const next = async (io: Io, flags: Flags): Promise<number> => {
  const plan = await openPlan(io);
  if (!plan) return 1;
  const progress = progressOf(plan.graph);
  const ready = progress.current ?? nextTask(plan.graph);
  if (!ready) {
    const waiting = progress.upNext.filter((entry) => entry.waitsOn.length > 0);
    const why =
      progress.total === 0
        ? "plan.md has no tasks yet. Add phases and their tasks under ## Phases."
        : progress.done === progress.total
          ? "Every task is done."
          : `Nothing can start yet. ${waiting.map((entry) => `${entry.task.id} ${entry.task.title} waits on ${entry.waitsOnPhase ? "phase " : ""}${entry.waitsOn.join(", ")}.`).join(" ")}`.trim();
    if (flags.json) json(io, { task: null, reason: why });
    else io.out(`${why}\n`);
    return 0;
  }
  const value = taskJson(ready, plan, io.cwd, progress.current !== null);
  if (flags.json) {
    json(io, value);
    return 0;
  }
  lines(io, [
    `${value.underWay ? "Under way" : "Next"}: ${value.task.id} ${value.task.title}`,
    `Phase: ${value.phase.number} ${value.phase.name}`,
    ...(value.card ? [`Card: ${value.card.id} ${value.card.label}`] : []),
    ...(value.spec ? [`Spec: ${value.spec}`] : []),
    ...(value.doneWhen.length ? ["Done when:", ...value.doneWhen.map((item) => `  [${item.done ? "x" : " "}] ${item.text}`)] : []),
  ]);
  return 0;
};

// ---------- check ----------

const where = (file?: string, line?: number): string => (file ? ` (${PLAN_DIR}/${file}${line ? `, line ${line}` : ""})` : "");

export const check = async (io: Io, flags: Flags): Promise<number> => {
  const plan = await openPlan(io);
  if (!plan) return 1;
  const results = runChecks(plan.graph);
  const counts = countChecks(results);
  const code = counts.failing > 0 ? 1 : 0;
  if (flags.json) {
    json(io, { plan: plan.graph.meta.name, counts, results, issues: plan.graph.issues });
    return code;
  }
  const rows = [`${plan.graph.meta.name || "The plan"}: ${checkWords(counts)}`];
  for (const result of results.filter((entry) => entry.status !== "passed")) {
    rows.push("", `${result.status === "failing" ? "Failing" : "Warning"}: ${result.label}`);
    for (const finding of result.findings) rows.push(`  ${finding.message}${where(finding.file, finding.line)}`);
  }
  const passed = results.filter((entry) => entry.status === "passed");
  if (passed.length) rows.push("", "Passed:", ...passed.map((result) => `  ${result.label}`));
  if (plan.graph.issues.length) {
    rows.push("", "Problems reading the plan:", ...plan.graph.issues.map((issue) => `  ${issue.message}${where(issue.file, issue.line)}`));
  }
  if (results.length === 0) rows.push("", "rules.md turns no checks on.");
  lines(io, rows);
  return code;
};

// ---------- done ----------

export const done = async (io: Io, _flags: Flags, id: string | undefined): Promise<number> => {
  if (!id) {
    io.err("Say which task: syncrel done 2.4\n");
    return 1;
  }
  const plan = await openPlan(io);
  if (!plan) return 1;
  const text = plan.files["plan.md"];
  const parsed = parsePlan(text);
  const task = parsed.phases.flatMap((phase) => phase.tasks).find((entry) => entry.id === id);
  if (!task) {
    io.err(`plan.md has no task ${id}. Task ids look like 2.4: run syncrel next to see one.\n`);
    return 1;
  }
  if (task.state === "done") {
    io.out(`${task.id} ${task.title} was already done.\n`);
    return 0;
  }
  const after = fromSource(setTaskState(toSource(text), parsed, id, "done"));
  await writePlanFile(plan.dir, "plan.md", after);
  const rows = [`Ticked ${task.id} ${task.title} in plan.md.`];
  const open = task.doneWhen.filter((item) => !item.done);
  if (open.length) rows.push(`Its done-when list still has ${open.length} open: ${open.map((item) => item.text).join("; ")}.`);
  const following = nextTask(graphFromFolder({ ...plan.files, "plan.md": after }));
  rows.push(following ? `Next: ${following.task.id} ${following.task.title}.` : "Nothing else can start yet.");
  lines(io, rows);
  return 0;
};

// ---------- log ----------

export const log = async (io: Io, flags: Flags): Promise<number> => {
  const text = (name: string) => (typeof flags[name] === "string" ? (flags[name] as string).trim() : "");
  if (!text("did")) {
    io.err('Say what you did: syncrel log --did "Built the meter API" --next "Aggregation job"\n');
    return 1;
  }
  const plan = await openPlan(io);
  if (!plan) return 1;
  const items = (
    [
      ["Did", text("did")],
      ["Next", text("next")],
      ["Asked", text("asked")],
    ] as const
  )
    .filter(([, value]) => value)
    .map(([label, value]) => ({ label, text: value }));
  const author = text("by") || process.env.SYNCREL_AUTHOR?.trim() || "Agent";
  const current = plan.files["log.md"] ?? writeNewLog();
  const after = fromSource(addLogEntry(parseLog(current), { date: noteDate(io.now?.() ?? new Date()), author, items }));
  await writePlanFile(plan.dir, "log.md", after);
  io.out(`Added a session by ${author} to the top of log.md.\n`);
  return 0;
};

// ---------- review ----------

export const review = async (io: Io, flags: Flags): Promise<number> => {
  const plan = await openPlan(io);
  if (!plan) return 1;
  const notes = parseReview(plan.files["review.md"] ?? "").notes.filter((note) => flags.all || !note.done);
  if (flags.json) {
    json(io, notes.map(({ done: closed, date, subject, text, reply }) => ({ done: closed, date, subject, text, ...(reply ? { reply } : {}) })));
    return 0;
  }
  if (!notes.length) {
    io.out(flags.all ? "review.md has no notes yet.\n" : "No open review notes.\n");
    return 0;
  }
  lines(
    io,
    notes.map((note) => `- [${note.done ? "x" : " "}] ${note.date} · ${note.subject} · ${note.text}${note.reply ? ` done: ${note.reply}` : ""}`),
  );
  return 0;
};
