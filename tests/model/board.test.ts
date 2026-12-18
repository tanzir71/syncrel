import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { setCapacity, setCardValue } from "../../src/model/edits";
import { DEFAULT_CAPACITY, effortOf, roadmapBoard, sequenceOf } from "../../src/model/board";
import { graphFromFolder } from "../../src/model/graph";

const PLAN = readFileSync("public/examples/q3-product-strategy/.syncrel/plan.md", "utf8");
const Q3 = graphFromFolder({ "plan.md": PLAN });
const ids = (cards: Array<{ id: string }>) => cards.map((card) => card.id);

describe("the roadmap board", () => {
  it("puts features and deliverables in their impact's lane, by horizon", () => {
    const board = roadmapBoard(Q3);
    expect(board.lanes.map((lane) => lane.impact?.label)).toEqual(["Faster self-serve upgrades", "Predictable invoices"]);
    expect(board.lanes.map((lane) => lane.actors.map((actor) => actor.label))).toEqual([["Enterprise admins"], ["Finance teams"]]);
    const [first, second] = board.lanes;
    expect([ids(first.cells.now), ids(first.cells.next), ids(first.cells.later)]).toEqual([["F1", "D1"], [], ["F2", "F3"]]);
    expect([ids(second.cells.now), ids(second.cells.next), ids(second.cells.later)]).toEqual([[], ["F4"], []]);
    expect(board.placed).toBe(5);
    expect(board.unplanned).toEqual([]);
  });

  it("adds up the person-weeks in each horizon against the capacity", () => {
    expect(roadmapBoard(Q3).horizons).toEqual([
      { id: "now", used: 24, capacity: DEFAULT_CAPACITY, unestimated: 0 },
      { id: "next", used: 12, capacity: DEFAULT_CAPACITY, unestimated: 0 },
      { id: "later", used: 12, capacity: DEFAULT_CAPACITY, unestimated: 1 },
    ]);
    const tight = graphFromFolder({ "plan.md": setCapacity(20)(PLAN) });
    expect(tight.meta.capacity).toBe(20);
    expect(roadmapBoard(tight).horizons[0]).toMatchObject({ used: 24, capacity: 20 });
    expect(effortOf(Q3.cards.find((card) => card.id === "F3")!)).toBeNull();
  });

  it("writes capacity as one frontmatter line", () => {
    const next = setCapacity(32)(PLAN);
    expect(next).toBe(PLAN.replace("updated: 2026-12-05T19:41:00+06:00\n", "updated: 2026-12-05T19:41:00+06:00\ncapacity: 32\n"));
    expect(setCapacity(30)(next)).toBe(next.replace("capacity: 32", "capacity: 30"));
    expect(() => setCapacity(0)(PLAN)).toThrow("above zero");
  });

  it("checks that blocked cards come after their blockers", () => {
    expect(roadmapBoard(Q3).checks.map((check) => [check.blocker.id, check.blocked.id, check.sequence])).toEqual([["F1", "F4", "after"]]);
    const early = graphFromFolder({ "plan.md": setCardValue("F4", "horizon", "now")(PLAN) });
    expect(roadmapBoard(early).checks[0].sequence).toBe("same");
    expect(sequenceOf("next", "now")).toBe("before");
    // A done blocker no longer holds anything up.
    const done = graphFromFolder({ "plan.md": setCardValue("F1", "status", "done")(PLAN) });
    expect(roadmapBoard(done).checks).toEqual([]);
  });

  it("filters card types, drops the lanes, and keeps unplanned cards aside", () => {
    const loose = graphFromFolder({ "plan.md": setCardValue("F2", "horizon", "")(PLAN) });
    const board = roadmapBoard(loose, { lanes: "none", cards: "features" });
    expect(board.lanes.map((lane) => lane.key)).toEqual(["all"]);
    expect(ids(board.lanes[0].cells.now)).toEqual(["F1"]);
    expect(board.unplanned.map((entry) => [entry.card.id, entry.lane])).toEqual([["F2", "all"]]);
    expect(roadmapBoard(Q3, { lanes: "impact", cards: "deliverables" }).lanes.map((lane) => lane.key)).toEqual(["impact:I1"]);
  });
});
