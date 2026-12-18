import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { graphFromFolder } from "../../src/model/graph";
import { QUADRANTS, niceAxis, scoreMatrix } from "../../src/model/matrix";

const PLAN = readFileSync("public/examples/q3-product-strategy/.syncrel/plan.md", "utf8");
const Q3 = graphFromFolder({ "plan.md": PLAN });

describe("score matrix", () => {
  it("picks axis ends that split into four readable steps", () => {
    expect(niceAxis(24)).toEqual({ max: 32, ticks: [0, 8, 16, 24, 32] });
    expect(niceAxis(19200)).toEqual({ max: 24000, ticks: [0, 6000, 12000, 18000, 24000] });
    expect(niceAxis(4)).toEqual({ max: 4.8, ticks: [0, 1.2, 2.4, 3.6, 4.8] });
    expect(niceAxis(0).max).toBe(1);
  });

  it("places RICE features by value against work, in plain-named quadrants", () => {
    const matrix = scoreMatrix(Q3);
    expect(matrix.plotted).toBe(true);
    expect(matrix.workKey).toBe("effort");
    expect(matrix.work.max).toBe(32);
    const points = Object.fromEntries(matrix.points.map((point) => [point.id, point]));
    expect(points.F1).toMatchObject({ value: 19200, work: 24, across: 0.75, up: 0.8, quadrant: "big-bets" });
    expect(points.F4.quadrant).toBe("fill-ins");
    expect(points.F2).toMatchObject({ work: 12, across: 0.375 });
    expect(QUADRANTS["quick-wins"]).toEqual({ name: "Quick wins", hint: "High value, low effort" });
  });

  it("puts features it can't place yet in the tray, with what they need", () => {
    expect(scoreMatrix(Q3).unplaced).toEqual([{ id: "F3", missing: ["reach", "impact", "effort"] }]);
  });

  it("has nothing to plot for a framework that doesn't weigh work", () => {
    const ice = graphFromFolder({ "plan.md": PLAN.replace("framework: rice", "framework: ice") });
    expect(scoreMatrix(ice)).toMatchObject({ plotted: false, points: [], unplaced: [] });
  });

  it("leaves out types switched off in the legend", () => {
    expect(scoreMatrix(Q3, ["feature"])).toMatchObject({ plotted: true, points: [], unplaced: [] });
  });
});

describe("score matrix labels", () => {
  it("writes ticks short and explains an empty matrix", async () => {
    const { tickLabel, unplottedNote } = await import("../../src/viewer/map/matrix-view");
    expect([0, 8, 6000, 12000, 1_500_000, 2.4].map(tickLabel)).toEqual(["0", "8", "6k", "12k", "1.5m", "2.4"]);
    expect(unplottedNote("ice")).toBe("ICE doesn't ask how much work a card is, so the score matrix has nothing to place. RICE, WSJF and Cost of delay do.");
    expect(unplottedNote("none")).toContain("Choose a framework that scores cards");
  });
});
