import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  addCardColumn,
  addCardRow,
  parsePlan,
  removeCardRow,
  setCardCell,
  setCriterionDone,
  setQuestionAnswered,
  setTaskState,
  writeNewPlan,
} from "../../src/format/plan";
import { fromSource } from "../../src/format/source";

const read = (path: string): string => readFileSync(path, "utf8");
const Q3 = read("handoff/examples/q3-product-strategy/.syncrel/plan.md");
const TRAILMARK = read("handoff/examples/trailmark/.syncrel/plan.md");
const EMPTY = read("handoff/examples/empty/.syncrel/plan.md");

/** 1-based numbers of the lines that differ, for edits that keep the line count. */
const changed = (before: string, after: string): number[] => {
  const a = before.split("\n");
  const b = after.split("\n");
  expect(b.length).toBe(a.length);
  return a.flatMap((line, index) => (line === b[index] ? [] : [index + 1]));
};

/** The text of a 1-based line. */
const lineOf = (text: string, line: number): string => text.split("\n")[line - 1];

describe("plan sections", () => {
  it("reads the frontmatter, title and sections of the example", () => {
    const plan = parsePlan(Q3);
    expect(plan.issues).toEqual([]);
    expect(plan.plan).toBe("Q3 product strategy");
    expect(plan.framework).toBe("rice");
    expect(plan.repo).toBe("acme-app");
    expect(plan.updated).toBe("2026-12-05T19:41:00+06:00");
    expect(plan.title).toBe("Q3 product strategy");
    expect(plan.sections.map((section) => section.kind)).toEqual(["map", "cards", "phases", "decisions", "questions"]);
    expect(plan.map?.nodes).toHaveLength(12);
  });

  it("reads the cards table by column name", () => {
    const { cards } = parsePlan(Q3);
    expect(cards?.columns).toEqual([
      "id", "card", "status", "horizon", "owner", "reach", "impact", "confidence", "effort", "value", "metric", "source", "weight", "spec",
    ]);
    expect(cards?.rows.map((row) => row.id)).toEqual(["G1", "A1", "A2", "I1", "I2", "F1", "F2", "F3", "F4", "D1", "R1", "N1"]);
    const f1 = cards?.rows.find((row) => row.id === "F1");
    expect(f1?.cells).toMatchObject({ status: "active", horizon: "now", reach: "12000", impact: "2", confidence: "80%", effort: "24" });
    expect(f1?.cells.spec).toBe("specs/SR-14-usage-billing.md");
    expect(f1?.line).toBe(46);
    const r1 = cards?.rows.find((row) => row.id === "R1");
    expect(r1?.cells).toMatchObject({ status: "", source: "Acme Corp · Intercom", weight: "3" });
  });

  it("reads phases, task states, done-when criteria and after lines", () => {
    const { phases } = parsePlan(Q3);
    expect(phases.map((phase) => [phase.number, phase.name, phase.card])).toEqual([
      ["1", "Metering foundation", "D1"],
      ["2", "Usage-based billing", "F1"],
      ["3", "Engineering export", "F4"],
      ["4", "Reader polls", "F2"],
    ]);
    expect(phases[2].after).toEqual(["2"]);
    const billing = phases[1];
    expect(billing.tasks.map((task) => `${task.id}:${task.state}`)).toEqual(["2.1:done", "2.2:done", "2.3:done", "2.4:doing", "2.5:todo"]);
    expect(billing.tasks[3].title).toBe("Invoice line items");
    expect(billing.tasks[3].doneWhen.map((criterion) => criterion.done)).toEqual([true, false, false]);
    expect(billing.tasks[3].doneWhen[1].text).toBe("Tiers prorate when a plan changes mid-cycle");
  });

  it("reads blocked tasks and their blockers", () => {
    const plan = parsePlan(TRAILMARK);
    expect(plan.issues).toEqual([]);
    const sharing = plan.phases[1];
    expect(sharing.after).toEqual(["4"]);
    expect(sharing.tasks[1]).toMatchObject({ id: "5.2", state: "blocked", blockedBy: ["5.1"] });
    expect(plan.phases[0].tasks[2].doneWhen).toHaveLength(2);
    expect(plan.questions).toEqual([]);
  });

  it("reads decisions with and without a time", () => {
    expect(parsePlan(Q3).decisions.map((decision) => [decision.date, decision.text])).toEqual([
      ["2026-12-05 19:52", "Meter API calls first, from the reader poll (58%)."],
      ["2026-12-04", "Keep seat prices until renewal."],
    ]);
  });

  it("reads a question's task, options and context", () => {
    const [question] = parsePlan(Q3).questions;
    expect(question).toMatchObject({
      answered: false,
      date: "2026-12-05 19:58",
      taskId: "2.4",
      text: "Round partial units up or down?",
      options: ["Round up", "Round down"],
      line: 93,
    });
    expect(question.context).toHaveLength(1);
    expect(question.context[0]).toMatch(/^The pricing doc does not say\./);
  });

  it("keeps unknown sections, and headings inside code, untouched", () => {
    const text = `${Q3}\n## Risks\n\n\`\`\`text\n## not a heading\n\`\`\`\n\n- Pricing review slips\n`;
    const plan = parsePlan(text);
    expect(plan.sections.map((section) => section.heading)).toEqual(["Map", "Cards", "Phases", "Decisions", "Questions", "Risks"]);
    expect(plan.sections.at(-1)?.kind).toBe("other");
    const next = fromSource(setCardCell(plan.source, plan, "F2", "horizon", "next"));
    expect(next.slice(next.indexOf("## Risks"))).toBe(text.slice(text.indexOf("## Risks")));
  });

  it("gives back identical bytes for every example plan, LF and CRLF", () => {
    for (const text of [Q3, TRAILMARK, EMPTY]) {
      expect(fromSource(parsePlan(text).source)).toBe(text);
      const crlf = text.replace(/\n/g, "\r\n");
      const plan = parsePlan(crlf);
      expect(fromSource(plan.source)).toBe(crlf);
      expect(plan.issues).toEqual([]);
    }
  });

  it("reports missing frontmatter keys, a table without ids and repeated rows", () => {
    const missing = parsePlan("---\nrepo: x\n---\n# Plan\n");
    expect(missing.issues.map((found) => found.message)).toEqual([
      "The frontmatter has no plan: line.",
      "The frontmatter has no framework: line. Use framework: none until you pick one.",
    ]);
    expect(parsePlan("# Plan\n").issues[0]).toMatchObject({ line: 1, severity: "error" });
    const table = parsePlan("---\nplan: x\nframework: none\n---\n## Cards\n| key | status |\n|---|---|\n| F1 | active |\n");
    expect(table.issues[0]).toMatchObject({ line: 6, message: "The cards table needs an id column." });
    const repeated = parsePlan("---\nplan: x\nframework: none\n---\n## Cards\n| id | status |\n|---|---|\n| F1 | active |\n| F1 | done |\n");
    expect(repeated.cards?.rows).toHaveLength(1);
    expect(repeated.issues[0]).toMatchObject({ line: 9, severity: "warning" });
  });

  it("reads escaped pipes inside cells", () => {
    const plan = parsePlan("---\nplan: x\nframework: none\n---\n## Cards\n| id | metric |\n|---|---|\n| F1 | A \\| B |\n");
    expect(plan.cards?.rows[0].cells.metric).toBe("A | B");
  });

  it("writes a new plan exactly like the empty example", () => {
    expect(writeNewPlan("New plan")).toBe(EMPTY);
  });
});

describe("plan writers", () => {
  it("changes one line when a cell changes, keeping the other cells' spacing", () => {
    const plan = parsePlan(Q3);
    const next = fromSource(setCardCell(plan.source, plan, "F1", "reach", "15000"));
    expect(changed(Q3, next)).toEqual([46]);
    expect(lineOf(next, 46)).toBe(
      "| F1 | Usage-based billing | active | now | TZ | 15000 | 2 | 80% | 24 | $120k | | | | specs/SR-14-usage-billing.md |",
    );
    expect(setCardCell(plan.source, plan, "F1", "reach", "12000")).toBe(plan.source);
  });

  it("fills an empty cell and clears a filled one, one line each", () => {
    const plan = parsePlan(Q3);
    const filled = fromSource(setCardCell(plan.source, plan, "F3", "effort", "8"));
    expect(changed(Q3, filled)).toEqual([48]);
    expect(lineOf(filled, 48)).toContain("| 60% | 8 | $60k |");
    const cleared = fromSource(setCardCell(plan.source, plan, "F1", "owner", ""));
    expect(lineOf(cleared, 46)).toContain("| now | | 12000 |");
  });

  it("adds a column to every table line and nothing else", () => {
    const plan = parsePlan(TRAILMARK);
    const next = fromSource(addCardColumn(plan.source, plan, "owner"));
    expect(changed(TRAILMARK, next)).toEqual([32, 33, 34, 35, 36, 37, 38, 39, 40, 41]);
    expect(lineOf(next, 32).endsWith("| weight | owner |")).toBe(true);
    expect(lineOf(next, 33).endsWith("|--------|-------|")).toBe(true);
    expect(parsePlan(next).cards?.columns.at(-1)).toBe("owner");
    const direct = fromSource(setCardCell(plan.source, plan, "F1", "owner", "TZ"));
    expect(parsePlan(direct).cards?.rows.find((row) => row.id === "F1")?.cells.owner).toBe("TZ");
  });

  it("adds a card row as one line after the last row", () => {
    const plan = parsePlan(Q3);
    const next = fromSource(addCardRow(plan.source, plan, { id: "F5", card: "Seat caps", status: "planned", reach: "800" }));
    expect(next.split("\n")).toHaveLength(Q3.split("\n").length + 1);
    expect(lineOf(next, 53)).toBe("| F5 | Seat caps | planned | | | 800 | | | | | | | | |");
    expect(() => addCardRow(plan.source, plan, { id: "F1" })).toThrow();
  });

  it("adds a row to the empty plan's table", () => {
    const plan = parsePlan(EMPTY);
    const next = fromSource(addCardRow(plan.source, plan, { id: "G1", status: "active" }));
    expect(next).toBe(`${EMPTY}| G1 | active |\n`);
  });

  it("adds a Cards section to a plan without one", () => {
    const text = "---\nplan: x\nframework: none\n---\n\n# x\n";
    const plan = parsePlan(text);
    const next = fromSource(addCardRow(plan.source, plan, { id: "G1", status: "active" }));
    expect(next).toBe(`${text}\n## Cards\n\n| id | status |\n|----|--------|\n| G1 | active |\n`);
    expect(parsePlan(next).cards?.rows[0].id).toBe("G1");
  });

  it("removes a card row", () => {
    const plan = parsePlan(Q3);
    const next = fromSource(removeCardRow(plan.source, plan, "N1"));
    expect(next).not.toContain("| N1 |");
    expect(next.split("\n")).toHaveLength(Q3.split("\n").length - 1);
  });

  it("ticks tasks, criteria and questions one line at a time", () => {
    const plan = parsePlan(Q3);
    const task = fromSource(setTaskState(plan.source, plan, "2.5", "doing"));
    expect(changed(Q3, task)).toEqual([73]);
    expect(lineOf(task, 73)).toBe("- [~] 2.5 Admin usage preview");
    const criterion = fromSource(setCriterionDone(plan.source, plan, "2.4", 1, true));
    expect(changed(Q3, criterion)).toEqual([71]);
    expect(lineOf(criterion, 71)).toBe("    - [x] Tiers prorate when a plan changes mid-cycle");
    const answered = fromSource(setQuestionAnswered(plan.source, plan.questions[0], true));
    expect(changed(Q3, answered)).toEqual([93]);
    expect(lineOf(answered, 93).startsWith("- [x] 2026-12-05 19:58 · 2.4 ·")).toBe(true);
    expect(() => setTaskState(plan.source, plan, "9.9", "done")).toThrow();
    expect(setTaskState(plan.source, plan, "2.1", "done")).toBe(plan.source);
  });
});
