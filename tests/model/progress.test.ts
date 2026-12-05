import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { graphFromFolder } from "../../src/model/graph";
import { nextTask, nextTasks, progressOf } from "../../src/model/progress";

const DIR = "handoff/examples/q3-product-strategy/.syncrel";
const read = (path: string) => readFileSync(`${DIR}/${path}`, "utf8");
const Q3 = { "plan.md": read("plan.md"), "log.md": read("log.md"), "review.md": read("review.md") };

const plan = (phases: string[], log?: string) => ({
  "plan.md": ["---", "plan: Test", "framework: rice", "---", "## Cards", "| id | card | reach | impact | confidence | effort |", "|---|---|---|---|---|---|", "| F1 | Low | 10 | 1 | 50% | 10 |", "| F2 | High | 1000 | 3 | 100% | 1 |", "## Phases", ...phases, ""].join("\n"),
  ...(log ? { "log.md": log } : {}),
});

describe("progress", () => {
  it("counts the example's tasks and phases, and finds the task under way", () => {
    const progress = progressOf(graphFromFolder(Q3));
    expect([progress.done, progress.total, progress.percent]).toEqual([7, 15, 47]);
    expect(progress.phases.map((entry) => [entry.phase.number, entry.done, entry.total, entry.state, entry.waitsOn, entry.current])).toEqual([
      ["1", 4, 4, "done", [], false],
      ["2", 3, 5, "doing", [], true],
      ["3", 0, 3, "todo", ["2"], false],
      ["4", 0, 3, "todo", [], false],
    ]);
    expect(progress.current?.task.id).toBe("2.4");
    expect(progress.current?.card?.id).toBe("F1");
    // The session that says it started the task.
    expect(progress.current?.session?.date).toBe("2026-12-05 19:41");
    expect(progress.current?.started).toBe(true);
    expect(progress.waiting.map((question) => [question.taskId, question.text, question.options])).toEqual([["2.4", "Round partial units up or down?", ["Round up", "Round down"]]]);
  });

  it("puts the best task that can start first, then those that wait", () => {
    const progress = progressOf(graphFromFolder(Q3));
    expect(progress.upNext.map((entry) => [entry.task.id, entry.waitsOn, entry.waitsOnPhase])).toEqual([
      ["2.5", [], false],
      ["3.1", ["2"], true],
    ]);
    // Phase 4's first task can start too, but scores lower than billing.
    expect(nextTasks(graphFromFolder(Q3)).map((entry) => entry.task.id)).toEqual(["2.5", "4.1", "3.1"]);
    expect(nextTask(graphFromFolder(Q3))?.task.id).toBe("2.5");
  });

  it("ranks tasks that can start by the score of the card their phase builds", () => {
    const graph = graphFromFolder(plan(["### 1 Low", "card: F1", "- [ ] 1.1 Slow", "### 2 High", "card: F2", "- [ ] 2.1 Quick"]));
    expect(nextTasks(graph).map((entry) => entry.task.id)).toEqual(["2.1", "1.1"]);
  });

  it("holds back tasks blocked by open tasks, and says when nothing can start", () => {
    const graph = graphFromFolder(plan(["### 1 Build", "- [~] 1.1 Base", "### 2 Next", "- [ ] 2.1 Top", "  - blocked by: 1.1", "### 3 Held", "- [!] 3.1 Stuck"]));
    expect(nextTasks(graph).map((entry) => [entry.task.id, entry.waitsOn])).toEqual([
      ["2.1", ["1.1"]],
      ["3.1", []],
    ]);
    expect(nextTask(graph)).toBeNull();
    const progress = progressOf(graph);
    expect(progress.upNext.map((entry) => entry.task.id)).toEqual(["2.1", "3.1"]);
    // No log: the task is under way without a session.
    expect(progress.current?.session).toBeNull();
  });

  it("falls back to the newest session when none names the task", () => {
    const log = "# Session log\n\n## 2026-12-01 10:00 · Codex\n- Did: Older.\n\n## 2026-12-02 09:00 · Claude Code\n- Did: Something else.\n";
    const progress = progressOf(graphFromFolder(plan(["### 1 Build", "- [~] 1.1 Base"], log)));
    expect(progress.current?.session?.author).toBe("Claude Code");
    expect(progress.current?.started).toBe(false);
  });

  it("is empty for a plan without phases", () => {
    const progress = progressOf(graphFromFolder({ "plan.md": "---\nplan: Empty\n---\n" }));
    expect([progress.done, progress.total, progress.percent, progress.current, progress.upNext]).toEqual([0, 0, 0, null, []]);
  });
});
