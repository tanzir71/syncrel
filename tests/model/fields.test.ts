import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { addField, setCardValue } from "../../src/model/edits";
import { fieldColumns, fieldsTable, impactOf, rankReason, rankWhy, waitsOnOf } from "../../src/model/fields";
import { graphFromFolder } from "../../src/model/graph";

const PLAN = readFileSync("public/examples/q3-product-strategy/.syncrel/plan.md", "utf8");
const Q3 = graphFromFolder({ "plan.md": PLAN });
const card = (id: string) => Q3.cards.find((entry) => entry.id === id)!;

describe("the fields table", () => {
  it("groups features under their impact, best value first, unscored last", () => {
    const table = fieldsTable(Q3);
    expect(table.groups.map((group) => group.impact?.label)).toEqual(["Faster self-serve upgrades", "Predictable invoices"]);
    expect(table.groups.map((group) => group.rows.map((row) => row.card.id))).toEqual([["F1", "F2", "F3"], ["F4"]]);
    expect(table).toMatchObject({ total: 4, shown: 4, unscored: 1, scores: true });
  });

  it("says why each feature ranks where it does, in plain words", () => {
    const why = Object.fromEntries(fieldsTable(Q3).groups.flatMap((group) => group.rows.map((row) => [row.card.id, row.why])));
    expect(why).toEqual({
      F1: "Reaches many people and helps a lot, for 24 weeks of work",
      F2: "Reaches some people and helps a fair amount, for 12 weeks of work",
      F3: "Not ranked yet: reach, impact and effort are unanswered",
      F4: "Helps a great deal for 12 weeks, but waits on #1",
    });
    expect(rankWhy(Q3, card("F4"))).toBe("It helps a great deal for 12 weeks of work. It waits until Usage-based billing ships.");
    expect(rankWhy(Q3, card("F1"))).toBe("It reaches many people and helps each of them a lot, for 24 weeks of work.");
  });

  it("stops waiting once the blocker is done", () => {
    const done = graphFromFolder({ "plan.md": setCardValue("F1", "status", "done")(PLAN) });
    expect(waitsOnOf(done, "F4")).toEqual([]);
    expect(rankReason(done, done.cards.find((entry) => entry.id === "F4")!)).toBe("Helps a great deal for 12 weeks of work");
  });

  it("sorts by name or plan order, filters by status and groups by status", () => {
    expect(fieldsTable(Q3, { group: "none", sort: "name", status: "any" }).groups[0].rows.map((row) => row.card.id)).toEqual(["F2", "F4", "F3", "F1"]);
    expect(fieldsTable(Q3, { group: "none", sort: "plan", status: "any" }).groups[0].rows.map((row) => row.card.id)).toEqual(["F1", "F2", "F3", "F4"]);
    const planned = fieldsTable(Q3, { group: "status", sort: "value", status: "planned" });
    expect(planned.groups.map((group) => group.status)).toEqual(["planned"]);
    expect(planned).toMatchObject({ total: 4, shown: 3, unscored: 1 });
    expect(fieldsTable(Q3, { group: "status", sort: "value", status: "any" }).groups.map((group) => group.status)).toEqual(["active", "planned"]);
  });

  it("puts a feature with no impact above it in its own group", () => {
    const loose = graphFromFolder({ "plan.md": PLAN.replace("  I2 --> F4\n", "") });
    expect(impactOf(loose, "F4")).toBeNull();
    expect(fieldsTable(loose).groups.map((group) => group.key)).toEqual(["impact:I1", "impact:none"]);
  });
});

describe("field columns", () => {
  it("lists the framework's inputs with plain headers, then the plan's own fields", () => {
    expect(fieldColumns(Q3)).toEqual([
      { key: "reach", header: "People reached", input: true },
      { key: "impact", header: "Helps each", input: true },
      { key: "confidence", header: "How sure", input: true },
      { key: "effort", header: "Work", input: true },
    ]);
    const added = graphFromFolder({ "plan.md": addField("Team")(PLAN) });
    expect(fieldColumns(added).at(-1)).toEqual({ key: "Team", header: "Team", input: false });
  });

  it("adds a field as an empty column on every row", () => {
    const next = addField("Team")(PLAN);
    const lines = next.split("\n").filter((line) => line.startsWith("|"));
    const before = PLAN.split("\n").filter((line) => line.startsWith("|"));
    const pipes = (line: string) => line.split("|").length;
    expect(lines[0]).toMatch(/\| spec \| Team \|$/);
    expect(lines.map(pipes)).toEqual(before.map((line) => pipes(line) + 1));
    expect(lines.slice(2).every((line) => line.endsWith(" | |"))).toBe(true);
    expect(() => addField("reach")(PLAN)).toThrow("already has a reach field");
    expect(() => addField("a|b")(PLAN)).toThrow("can't contain");
  });
});
