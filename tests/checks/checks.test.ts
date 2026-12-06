import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHECKS, checkWords, countChecks, runChecks } from "../../src/checks/checks";
import { graphFromFolder } from "../../src/model/graph";

const DIR = "handoff/examples/q3-product-strategy/.syncrel";
const read = (path: string) => readFileSync(`${DIR}/${path}`, "utf8");
const Q3 = {
  "plan.md": read("plan.md"),
  "rules.md": read("rules.md"),
  "log.md": read("log.md"),
  "specs/SR-14-usage-billing.md": read("specs/SR-14-usage-billing.md"),
};

interface PlanParts {
  framework?: string;
  capacity?: number;
  map?: string[];
  rows?: string[];
  columns?: string;
  phases?: string[];
}

/** A small plan: a map, a cards table and phases. */
const plan = ({ framework = "rice", capacity, map = [], rows = [], columns = "| id | card | status | horizon | reach | impact | confidence | effort | spec |", phases = [] }: PlanParts): string =>
  [
    "---",
    "plan: Test",
    `framework: ${framework}`,
    ...(capacity ? [`capacity: ${capacity}`] : []),
    "---",
    "## Map",
    "```mermaid",
    "flowchart TD",
    ...map.map((line) => `  ${line}`),
    "```",
    "## Cards",
    columns,
    `|${columns.split("|").slice(1, -1).map(() => "---").join("|")}|`,
    ...rows,
    "",
    "## Phases",
    ...phases,
    "",
  ].join("\n");

const run = (id: string, files: Record<string, string>) => CHECKS[id].run(graphFromFolder(files));

describe("plan checks", () => {
  it("passes the example plan but for the feature without a score", () => {
    const results = runChecks(graphFromFolder(Q3));
    expect(results.map((result) => [result.id, result.status])).toEqual([
      ["every-feature-has-goal", "passed"],
      ["no-self-block", "passed"],
      ["active-tasks-have-done-when", "passed"],
      ["specs-exist", "passed"],
      ["map-and-table-agree", "passed"],
      ["blockers-come-first", "passed"],
      ["features-have-scores", "warning"],
    ]);
    expect(results[6].findings).toEqual([
      { message: "SSO for enterprise admins cannot be ranked until reach, impact and effort are answered.", cardId: "F3", file: "plan.md", line: 21 },
    ]);
    expect(checkWords(countChecks(results))).toBe("6 passed, 1 warning");
  });

  it("finds features that don't trace back to a goal, through impacts and hand-offs", () => {
    const files = {
      "plan.md": plan({
        map: ['G1@{ shape: circle, label: "Grow" }', 'I1@{ shape: tri, label: "Faster" }', 'F1@{ shape: rect, label: "Linked" }', 'F2@{ shape: rect, label: "Alone" }', 'D1@{ shape: hex, label: "After" }', 'F3@{ shape: rect, label: "Handed" }', "G1 --> I1", "I1 --> F1", "F1 ==> F3"],
      }),
    };
    expect(run("every-feature-has-goal", files).map((finding) => finding.cardId)).toEqual(["F2"]);
    expect(run("every-feature-has-goal", files)[0].message).toBe("Alone doesn't trace back to a goal. Link it under an impact or a goal.");
  });

  it("fails cards that block themselves or each other, and tasks blocked by themselves", () => {
    const files = {
      "plan.md": plan({
        map: ['F1@{ shape: rect, label: "One" }', 'F2@{ shape: rect, label: "Two" }', 'F3@{ shape: rect, label: "Three" }', "F1 --x F1", "F2 --x F3", "F3 --x F2"],
        phases: ["### 1 Build", "- [ ] 1.1 Loop", "  - blocked by: 1.1"],
      }),
    };
    expect(run("no-self-block", files).map((finding) => finding.message)).toEqual([
      "One blocks itself.",
      "Two and Three block each other, so none of them can start.",
      "Task 1.1 Loop is blocked by itself.",
    ]);
    expect(CHECKS["no-self-block"].severity).toBe("failing");
  });

  it("warns when a task under way doesn't say when it's done", () => {
    const files = { "plan.md": plan({ phases: ["### 1 Build", "- [~] 1.1 Started", "- [~] 1.2 Clear", "  - done when:", "    - [ ] It works"] }) };
    expect(run("active-tasks-have-done-when", files)).toEqual([{ message: "Task 1.1 Started is under way but doesn't say when it's done.", taskId: "1.1", file: "plan.md", line: 15 }]);
  });

  it("fails when plan.md names a spec that isn't in the folder", () => {
    const files = { "plan.md": plan({ rows: ["| F1 | Billing | active | | | | | | specs/F1.md |", "| F2 | Polls | active | | | | | | specs/F2.md |"] }), "specs/F2.md": "# Polls\n" };
    expect(run("specs-exist", files)).toEqual([
      { message: "plan.md names specs/F1.md as the spec for Billing, but the file isn't in the folder.", cardId: "F1", file: "plan.md", line: 12 },
    ]);
  });

  it("warns when the map and the cards table disagree", () => {
    const files = { "plan.md": plan({ map: ['F1@{ shape: rect, label: "On the map" }'], rows: ["| F2 | In the table | planned | | | | | | |"] }) };
    expect(run("map-and-table-agree", files).map((finding) => finding.message)).toEqual(["On the map is on the map but has no row in the cards table.", "In the table is in the cards table but not on the map."]);
  });

  it("warns when work starts before what blocks it, or is planned before its blocker", () => {
    const files = {
      "plan.md": plan({
        map: ['F1@{ shape: rect, label: "Billing" }', 'F2@{ shape: rect, label: "Export" }', "F1 --x F2"],
        rows: ["| F1 | Billing | active | next | | | | | |", "| F2 | Export | planned | now | | | | | |"],
        phases: ["### 1 Billing", "- [ ] 1.1 Meter", "- [x] 1.2 Bill", "  - blocked by: 1.1", "### 2 Export", "after: 1", "- [~] 2.1 Schema"],
      }),
    };
    expect(run("blockers-come-first", files).map((finding) => finding.message)).toEqual([
      "Task 1.2 Bill started before 1.1, which blocks it.",
      "Phase 2 Export has started before phase 1 is done.",
      "Export is planned for now, before Billing, which blocks it.",
    ]);
  });

  it("warns about features that can't be ranked, naming what is missing", () => {
    const files = {
      "plan.md": plan({
        map: ['F1@{ shape: rect, label: "Half" }', 'F2@{ shape: rect, label: "Full" }'],
        rows: ["| F1 | Half | planned | | 100 | | 80% | | |", "| F2 | Full | planned | | 100 | 2 | 80% | 4 | |"],
      }),
    };
    expect(run("features-have-scores", files).map((finding) => finding.message)).toEqual(["Half cannot be ranked until impact and effort are answered."]);
  });

  it("warns when the musts take more than 60% of the time there is, under MoSCoW only", () => {
    const columns = "| id | card | status | moscow | effort |";
    const rows = ["| F1 | Login | planned | must | 20 |", "| F2 | Export | planned | must | 6 |", "| F3 | Polls | planned | could | 10 |"];
    const map = ['F1@{ shape: rect, label: "Login" }', 'F2@{ shape: rect, label: "Export" }', 'F3@{ shape: rect, label: "Polls" }'];
    expect(run("musts-fit-capacity", { "plan.md": plan({ framework: "moscow", capacity: 40, columns, rows, map }) })).toEqual([
      { message: "The musts take 26 person-weeks, more than 60% of the 40 you have. Move some to should or could." },
    ]);
    expect(run("musts-fit-capacity", { "plan.md": plan({ framework: "moscow", capacity: 50, columns, rows, map }) })).toEqual([]);
    expect(run("musts-fit-capacity", { "plan.md": plan({ framework: "rice", capacity: 10, columns, rows, map }) })).toEqual([]);
  });

  it("skips the rules rules.md turns off, and names a rule it doesn't know", () => {
    const rules = "# Plan rules\n- [ ] every-feature-has-goal · Every feature traces back to a goal\n- [x] no-self-block · Nothing blocks itself\n- [x] check-the-moon · The moon is full\n";
    const results = runChecks(graphFromFolder({ "plan.md": plan({}), "rules.md": rules }));
    // Rules the file doesn't mention keep their defaults.
    expect(results.map((result) => result.id)).toEqual([
      "no-self-block",
      "check-the-moon",
      "active-tasks-have-done-when",
      "specs-exist",
      "map-and-table-agree",
      "blockers-come-first",
      "features-have-scores",
    ]);
    expect(results[1]).toEqual({
      id: "check-the-moon",
      label: "The moon is full",
      status: "warning",
      findings: [{ message: "Syncrel has no check called check-the-moon. Turn it off in rules.md or fix its name.", file: "rules.md", line: 4 }],
    });
  });

  it("says the counts in words, passed first and only what isn't zero", () => {
    expect(checkWords({ passed: 14, warnings: 1, failing: 0 })).toBe("14 passed, 1 warning");
    expect(checkWords({ passed: 3, warnings: 2, failing: 1 })).toBe("3 passed, 2 warnings, 1 failing");
    expect(checkWords({ passed: 0, warnings: 0, failing: 0 })).toBe("0 passed");
  });
});
