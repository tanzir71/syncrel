// Plan checks: the rules `rules.md` turns on (ARCHITECTURE.md §4.6), each a function of the
// plan graph. No DOM: the viewer shows the results (M7 counts them, M9 lists them) and the CLI
// runs the same functions. A rule passes, warns or fails; each problem names the card or task.

import { effortOf } from "../model/board";
import { listWords } from "../model/framework-copy";
import type { Card, PlanGraph } from "../model/types";

export type CheckStatus = "passed" | "warning" | "failing";

/** One problem a check found. */
export interface CheckFinding {
  message: string;
  cardId?: string;
  taskId?: string;
  /** Where to look, for example plan.md line 14. */
  file?: string;
  line?: number;
}

export interface CheckResult {
  id: string;
  /** The rule as rules.md words it: "Every feature has a score". */
  label: string;
  status: CheckStatus;
  findings: CheckFinding[];
}

export interface CheckCounts {
  passed: number;
  warnings: number;
  failing: number;
}

interface Check {
  /** What a broken rule counts as: a warning, or a failure that should stop a session. */
  severity: Exclude<CheckStatus, "passed">;
  run(graph: PlanGraph): CheckFinding[];
}

const PLAN = "plan.md";

const cardLine = (card: Card): Pick<CheckFinding, "file" | "line"> => {
  const line = card.line ?? card.rowLine;
  return line === null ? {} : { file: PLAN, line };
};

/** Cards that lead to this one through drives and hands-off-to links. */
const parentsOf = (graph: PlanGraph, id: string): string[] =>
  graph.links.filter((link) => link.to === id && (link.relation === "drives" || link.relation === "handoff")).map((link) => link.from);

const reachesGoal = (graph: PlanGraph, id: string): boolean => {
  const byId = new Map(graph.cards.map((card) => [card.id, card]));
  const seen = new Set([id]);
  const queue = [id];
  while (queue.length > 0) {
    for (const parent of parentsOf(graph, queue.shift() as string)) {
      if (seen.has(parent)) continue;
      if (byId.get(parent)?.type === "goal") return true;
      seen.add(parent);
      queue.push(parent);
    }
  }
  return false;
};

/** Groups of cards that block each other round a loop (strongly connected, more than one card). */
const blockingLoops = (graph: PlanGraph): string[][] => {
  const next = new Map<string, string[]>();
  for (const link of graph.links) {
    if (link.relation !== "blocks" || link.from === link.to) continue;
    next.set(link.from, [...(next.get(link.from) ?? []), link.to]);
  }
  // Tarjan's algorithm.
  let index = 0;
  const order = new Map<string, number>();
  const low = new Map<string, number>();
  const stack: string[] = [];
  const onStack = new Set<string>();
  const loops: string[][] = [];
  const visit = (id: string) => {
    order.set(id, index);
    low.set(id, index);
    index += 1;
    stack.push(id);
    onStack.add(id);
    for (const to of next.get(id) ?? []) {
      if (!order.has(to)) {
        visit(to);
        low.set(id, Math.min(low.get(id) as number, low.get(to) as number));
      } else if (onStack.has(to)) {
        low.set(id, Math.min(low.get(id) as number, order.get(to) as number));
      }
    }
    if (low.get(id) === order.get(id)) {
      const group: string[] = [];
      let member: string;
      do {
        member = stack.pop() as string;
        onStack.delete(member);
        group.push(member);
      } while (member !== id);
      if (group.length > 1) loops.push(group.reverse());
    }
  };
  for (const id of next.keys()) if (!order.has(id)) visit(id);
  return loops;
};

const taskName = (task: { id: string; title: string }): string => `${task.id} ${task.title}`;

const HORIZON_ORDER = { now: 0, next: 1, later: 2 } as const;

/** Rule ids (rules.md) and the functions behind them. */
export const CHECKS: Record<string, Check> = {
  "every-feature-has-goal": {
    severity: "warning",
    run: (graph) =>
      graph.cards
        .filter((card) => card.type === "feature" && card.status !== "archived" && !reachesGoal(graph, card.id))
        .map((card) => ({ message: `${card.label} doesn't trace back to a goal. Link it under an impact or a goal.`, cardId: card.id, ...cardLine(card) })),
  },
  "no-self-block": {
    severity: "failing",
    run: (graph) => {
      const byId = new Map(graph.cards.map((card) => [card.id, card]));
      const name = (id: string) => byId.get(id)?.label ?? id;
      const findings: CheckFinding[] = graph.links
        .filter((link) => link.relation === "blocks" && link.from === link.to)
        .map((link) => ({ message: `${name(link.from)} blocks itself.`, cardId: link.from, file: PLAN, line: link.line }));
      for (const loop of blockingLoops(graph)) {
        const first = byId.get(loop[0]);
        findings.push({ message: `${listWords(loop.map(name))} block each other, so none of them can start.`, cardId: loop[0], ...(first ? cardLine(first) : {}) });
      }
      for (const phase of graph.phases) {
        for (const task of phase.tasks) {
          if (task.blockedBy.includes(task.id)) findings.push({ message: `Task ${taskName(task)} is blocked by itself.`, taskId: task.id, file: PLAN, line: task.line });
        }
      }
      return findings;
    },
  },
  "active-tasks-have-done-when": {
    severity: "warning",
    run: (graph) =>
      graph.phases.flatMap((phase) =>
        phase.tasks
          .filter((task) => task.state === "doing" && task.doneWhen.length === 0)
          .map((task) => ({ message: `Task ${taskName(task)} is under way but doesn't say when it's done.`, taskId: task.id, file: PLAN, line: task.line })),
      ),
  },
  "specs-exist": {
    severity: "failing",
    run: (graph) => {
      const paths = new Set(graph.specs.map((spec) => spec.path));
      return graph.cards
        .filter((card) => card.spec !== null && !paths.has(card.spec))
        .map((card) => ({
          message: `plan.md names ${card.spec} as the spec for ${card.label}, but the file isn't in the folder.`,
          cardId: card.id,
          file: PLAN,
          ...(card.rowLine !== null ? { line: card.rowLine } : {}),
        }));
    },
  },
  "map-and-table-agree": {
    severity: "warning",
    run: (graph) =>
      graph.cards.flatMap((card): CheckFinding[] => {
        if (card.line === null && card.rowLine !== null)
          return [{ message: `${card.label} is in the cards table but not on the map.`, cardId: card.id, file: PLAN, line: card.rowLine }];
        if (card.rowLine === null && card.line !== null)
          return [{ message: `${card.label} is on the map but has no row in the cards table.`, cardId: card.id, file: PLAN, line: card.line }];
        return [];
      }),
  },
  "blockers-come-first": {
    severity: "warning",
    run: (graph) => {
      const findings: CheckFinding[] = [];
      const tasks = new Map(graph.phases.flatMap((phase) => phase.tasks.map((task) => [task.id, task] as const)));
      const phases = new Map(graph.phases.map((phase) => [phase.number, phase]));
      const started = (state: string) => state === "doing" || state === "done";
      for (const phase of graph.phases) {
        const waits = phase.after.filter((number) => phases.get(number)?.tasks.some((task) => task.state !== "done"));
        const early = phase.tasks.find((task) => started(task.state));
        if (waits.length > 0 && early) {
          findings.push({ message: `Phase ${phase.number} ${phase.name} has started before phase ${listWords(waits)} is done.`, taskId: early.id, file: PLAN, line: phase.line });
        }
        for (const task of phase.tasks) {
          if (!started(task.state)) continue;
          const open = task.blockedBy.filter((id) => id !== task.id && tasks.has(id) && tasks.get(id)?.state !== "done");
          if (open.length > 0) findings.push({ message: `Task ${taskName(task)} started before ${listWords(open)}, which ${open.length === 1 ? "blocks" : "block"} it.`, taskId: task.id, file: PLAN, line: task.line });
        }
      }
      const byId = new Map(graph.cards.map((card) => [card.id, card]));
      for (const link of graph.links) {
        if (link.relation !== "blocks" || link.from === link.to) continue;
        const blocker = byId.get(link.from);
        const blocked = byId.get(link.to);
        if (!blocker?.horizon || !blocked?.horizon || blocker.status === "done" || blocker.status === "archived") continue;
        if (HORIZON_ORDER[blocked.horizon] < HORIZON_ORDER[blocker.horizon]) {
          findings.push({ message: `${blocked.label} is planned for ${blocked.horizon}, before ${blocker.label}, which blocks it.`, cardId: blocked.id, ...cardLine(blocked) });
        }
      }
      return findings;
    },
  },
  "features-have-scores": {
    severity: "warning",
    run: (graph) =>
      graph.cards.flatMap((card): CheckFinding[] => {
        const score = graph.scores[card.id];
        if (card.type !== "feature" || card.status === "archived" || !score || score.value !== null) return [];
        const missing = score.missing.map((label) => label.toLowerCase());
        return [
          {
            message: missing.length
              ? `${card.label} cannot be ranked until ${listWords(missing)} ${missing.length === 1 ? "is" : "are"} answered.`
              : `${card.label} cannot be ranked yet.`,
            cardId: card.id,
            ...cardLine(card),
          },
        ];
      }),
  },
  "musts-fit-capacity": {
    severity: "warning",
    run: (graph) => {
      if (graph.meta.framework !== "moscow") return [];
      const bucket = (card: Card) =>
        Object.entries(card.fields).find(([key]) => /^(moscow|moscowpriority|priority|bucket)$/i.test(key))?.[1]?.trim().toLowerCase() ?? "";
      const musts = graph.cards.filter((card) => card.type === "feature" && card.status !== "archived" && bucket(card) === "must");
      const work = musts.reduce((sum, card) => sum + (effortOf(card) ?? 0), 0);
      const capacity = graph.meta.capacity ?? 40;
      if (work <= capacity * 0.6) return [];
      return [{ message: `The musts take ${work} person-weeks, more than 60% of the ${capacity} you have. Move some to should or could.` }];
    },
  },
};

/** Runs every rule that rules.md turns on, in its order. A rule Syncrel doesn't know is a warning. */
export const runChecks = (graph: PlanGraph): CheckResult[] =>
  graph.rules
    .filter((rule) => rule.on)
    .map((rule) => {
      const check = CHECKS[rule.id];
      if (!check) {
        return {
          id: rule.id,
          label: rule.label,
          status: "warning" as const,
          findings: [{ message: `Syncrel has no check called ${rule.id}. Turn it off in rules.md or fix its name.`, file: "rules.md", ...(rule.line > 0 ? { line: rule.line } : {}) }],
        };
      }
      const findings = check.run(graph);
      return { id: rule.id, label: rule.label, status: findings.length === 0 ? ("passed" as const) : check.severity, findings };
    });

export const countChecks = (results: readonly CheckResult[]): CheckCounts => ({
  passed: results.filter((result) => result.status === "passed").length,
  warnings: results.filter((result) => result.status === "warning").length,
  failing: results.filter((result) => result.status === "failing").length,
});

/** "14 passed, 1 warning": the counts that aren't zero, passed always first. */
export const checkWords = (counts: CheckCounts): string =>
  [
    `${counts.passed} passed`,
    ...(counts.warnings ? [`${counts.warnings} ${counts.warnings === 1 ? "warning" : "warnings"}`] : []),
    ...(counts.failing ? [`${counts.failing} failing`] : []),
  ].join(", ");
