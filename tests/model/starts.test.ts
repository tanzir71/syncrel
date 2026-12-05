import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parsePlan } from "../../src/format/plan";
import { EditConflict, setFramework } from "../../src/model/edits";
import { graphFromFolder } from "../../src/model/graph";
import { DEFAULT_START, STARTS, isGhostLabel, startById, startPlan } from "../../src/model/starts";

const EMPTY = readFileSync("public/examples/empty/.syncrel/plan.md", "utf8");
const Q3 = readFileSync("public/examples/q3-product-strategy/.syncrel/plan.md", "utf8");

describe("first-run starts", () => {
  it("offers the three starts of screen 05, Impact Mapping previewed first", () => {
    expect(STARTS.map((start) => start.title)).toEqual(["Which features to build next", "How our work connects to a goal", "What to release, in what order"]);
    expect(STARTS.map((start) => start.framework)).toEqual(["rice", "impact-mapping", "story-map"]);
    expect(DEFAULT_START.id).toBe("impact-mapping");
    expect(DEFAULT_START.steps.map((step) => step.link?.words ?? null)).toEqual([null, "who can make it happen", "by doing what differently", "helped by what we ship"]);
    expect(startById("story-map")?.title).toBe("What to release, in what order");
    expect(startById("nope")).toBeUndefined();
  });

  it("writes the framework line and a linked chain of ghost cards", () => {
    const started = startPlan(DEFAULT_START);
    const text = started.edit(EMPTY);
    expect(started.ids()).toEqual(["G1", "A1", "I1", "D1"]);
    expect(text).toContain("framework: impact-mapping\n");
    expect(text).not.toContain("framework: none");
    expect(text).toContain('G1@{ shape: circle, label: "What outcome are we after?" }');
    const graph = graphFromFolder({ "plan.md": text });
    expect(graph.meta.framework).toBe("impact-mapping");
    expect(graph.cards.map((card) => [card.id, card.type, card.label])).toEqual([
      ["G1", "goal", "What outcome are we after?"],
      ["A1", "actor", "Who has to change their behavior?"],
      ["I1", "impact", "How will their behavior change?"],
      ["D1", "deliverable", "What will we ship to cause it?"],
    ]);
    expect(graph.links.map((link) => `${link.from} ${link.relation} ${link.to}`)).toEqual(["G1 drives A1", "A1 drives I1", "I1 drives D1"]);
    // Each card gets its row, planned.
    expect(parsePlan(text).cards?.rows.map((row) => [row.id, row.cells.status])).toEqual([
      ["G1", "planned"],
      ["A1", "planned"],
      ["I1", "planned"],
      ["D1", "planned"],
    ]);
  });

  it("links feedback as a signal into the feature it backs", () => {
    const text = startPlan(STARTS[0]).edit(EMPTY);
    const graph = graphFromFolder({ "plan.md": text });
    expect(graph.meta.framework).toBe("rice");
    expect(graph.links.map((link) => `${link.from} ${link.relation} ${link.to}`)).toEqual(["G1 drives F1", "R1 signal F1"]);
    const story = graphFromFolder({ "plan.md": startPlan(STARTS[2]).edit(EMPTY) });
    expect(story.links.map((link) => `${link.from} ${link.relation} ${link.to}`)).toEqual(["A1 drives F1", "F1 handoff D1"]);
  });

  it("leaves a plan that has cards alone", () => {
    expect(() => startPlan(DEFAULT_START).edit(Q3)).toThrow(EditConflict);
  });

  it("tells ghost cards from named ones", () => {
    expect(isGhostLabel("goal", "What outcome are we after?")).toBe(true);
    expect(isGhostLabel("goal", " What outcome are we after? ")).toBe(true);
    expect(isGhostLabel("actor", "What outcome are we after?")).toBe(false);
    expect(isGhostLabel("goal", "Grow paid teams")).toBe(false);
  });

  it("sets the framework on its own line, keeping the rest", () => {
    expect(setFramework("moscow")(EMPTY)).toBe(EMPTY.replace("framework: none", "framework: moscow"));
    expect(setFramework("none")(EMPTY)).toBe(EMPTY);
  });
});
