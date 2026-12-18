// The Progress lens's model (screen 11): phases with their done counts, the task under way,
// what is waiting on the person, what comes next, decisions and the session log. Also the
// next unblocked task, which `syncrel next` prints.

import type { LogEntry, Phase, Question, Task } from "../format/types";
import type { Card, PlanGraph } from "./types";

export type PhaseState = "done" | "doing" | "todo";

export interface PhaseProgress {
  phase: Phase;
  done: number;
  total: number;
  state: PhaseState;
  /** Phase numbers from `after:` that still have work left. */
  waitsOn: string[];
  /** The phase holds the task under way. */
  current: boolean;
}

/** A task with the phase it sits in. */
export interface PlacedTask {
  task: Task;
  phase: Phase;
  /** The card the phase builds, from its `card:` line. */
  card: Card | null;
}

/** One line of Up next: a task, and why it is next or what it waits for. */
export interface NextTask extends PlacedTask {
  /** Phase numbers or task ids it waits for; empty when it can start. */
  waitsOn: string[];
  waitsOnPhase: boolean;
}

export interface Progress {
  phases: PhaseProgress[];
  done: number;
  total: number;
  /** Whole percent of tasks done. */
  percent: number;
  /** The first task under way, `[~]`. */
  current: (PlacedTask & { session: LogEntry | null; started: boolean }) | null;
  /** Questions not answered yet, oldest first. */
  waiting: Question[];
  /** The best task that can start, then tasks that wait for others. */
  upNext: NextTask[];
}

const isDone = (task: Task): boolean => task.state === "done";

const phaseState = (phase: Phase): PhaseState => {
  if (phase.tasks.length > 0 && phase.tasks.every(isDone)) return "done";
  if (phase.tasks.some((task) => task.state === "doing" || isDone(task))) return "doing";
  return "todo";
};

/** Phases named in `after:` that still have open tasks. */
const openPhasesBefore = (graph: Pick<PlanGraph, "phases">, phase: Phase): string[] =>
  phase.after.filter((number) => graph.phases.find((other) => other.number === number)?.tasks.some((task) => !isDone(task)) ?? false);

const cardFor = (graph: Pick<PlanGraph, "cards">, phase: Phase): Card | null => (phase.card ? (graph.cards.find((card) => card.id === phase.card) ?? null) : null);

/** Words of a task title as they would appear in a log line: "invoice line items". */
const mentions = (text: string, title: string): boolean => text.toLowerCase().includes(title.toLowerCase());

/**
 * The tasks that could come next: in each phase, the first task not done and not under way.
 * Those that can start come first, best scored first (by the phase's card); then those that
 * wait for a phase or a task.
 */
export const nextTasks = (graph: Pick<PlanGraph, "phases" | "cards" | "scores">): NextTask[] => {
  const tasks = new Map(graph.phases.flatMap((phase) => phase.tasks.map((task) => [task.id, task] as const)));
  const candidates: NextTask[] = [];
  for (const phase of graph.phases) {
    const task = phase.tasks.find((entry) => entry.state === "todo" || entry.state === "blocked");
    if (!task) continue;
    const phases = openPhasesBefore(graph, phase);
    const blockers = task.blockedBy.filter((id) => id !== task.id && tasks.has(id) && !isDone(tasks.get(id) as Task));
    candidates.push({
      task,
      phase,
      card: cardFor(graph, phase),
      waitsOn: phases.length > 0 ? phases : blockers,
      waitsOnPhase: phases.length > 0,
    });
  }
  const score = (entry: NextTask) => (entry.card ? (graph.scores[entry.card.id]?.value ?? -1) : -1);
  const ready = candidates.filter((entry) => entry.waitsOn.length === 0 && entry.task.state !== "blocked").sort((a, b) => score(b) - score(a));
  const waiting = candidates.filter((entry) => !ready.includes(entry));
  return [...ready, ...waiting];
};

/** The next task that can start, or null when everything left waits on something. */
export const nextTask = (graph: Pick<PlanGraph, "phases" | "cards" | "scores">): NextTask | null =>
  nextTasks(graph).find((entry) => entry.waitsOn.length === 0 && entry.task.state !== "blocked") ?? null;

export const progressOf = (graph: PlanGraph): Progress => {
  const all = graph.phases.flatMap((phase) => phase.tasks);
  const done = all.filter(isDone).length;
  let current: Progress["current"] = null;
  for (const phase of graph.phases) {
    const task = phase.tasks.find((entry) => entry.state === "doing");
    if (!task) continue;
    // The newest session that names the task started it; otherwise the newest session.
    const sessions = [...graph.log].sort((a, b) => b.date.localeCompare(a.date));
    const naming = sessions.find((entry) => entry.items.some((item) => mentions(item.text, task.title)));
    current = { task, phase, card: cardFor(graph, phase), session: naming ?? sessions[0] ?? null, started: naming !== undefined };
    break;
  }
  const upNext = nextTasks(graph);
  const firstReady = upNext.findIndex((entry) => entry.waitsOn.length === 0 && entry.task.state !== "blocked");
  return {
    phases: graph.phases.map((phase) => ({
      phase,
      done: phase.tasks.filter(isDone).length,
      total: phase.tasks.length,
      state: phaseState(phase),
      waitsOn: openPhasesBefore(graph, phase),
      current: current?.phase === phase,
    })),
    done,
    total: all.length,
    percent: all.length === 0 ? 0 : Math.round((done / all.length) * 100),
    current,
    waiting: graph.questions.filter((question) => !question.answered),
    // The best task that can start, then those that wait.
    upNext: [...(firstReady === -1 ? [] : [upNext[firstReady]]), ...upNext.filter((entry) => entry.waitsOn.length > 0 || entry.task.state === "blocked")].slice(0, 3),
  };
};
