import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { graphFromFolder } from "../../src/model/graph";
import { DEFAULT_START, startPlan } from "../../src/model/starts";
import type { Card, PlanGraph } from "../../src/model/types";
import {
  type OutlineNode,
  ancestorsOf,
  filterOutline,
  gettingStarted,
  outlineCards,
  outlineOf,
  visibleRows,
} from "../../src/viewer/outline/tree";

const DIR = "public/examples/q3-product-strategy/.syncrel";
const graph = graphFromFolder({ "plan.md": readFileSync(`${DIR}/plan.md`, "utf8") });

/** The tree as nested ids, for compact expectations. */
const shape = (nodes: readonly OutlineNode[]): unknown[] =>
  nodes.map((node) => (node.children.length ? { [node.card.id]: shape(node.children) } : node.card.id));

describe("outline tree", () => {
  it("puts each card under the card that drives it or hands off to it, goal first", () => {
    const outline = outlineOf(graph);
    expect(shape(outline.roots)).toEqual([
      { G1: [{ A1: [{ I1: [{ F1: ["D1"] }, "F2", "F3"] }] }, { A2: [{ I2: ["F4"] }] }] },
    ]);
  });

  it("lists feedback and notes under Not linked yet, as the design does", () => {
    expect(outlineOf(graph).loose.map((card) => card.id)).toEqual(["R1", "N1"]);
  });

  it("moves the children of a hidden type up to the nearest shown card", () => {
    const noFeatures = outlineOf(graph, ["feature"]);
    expect(shape(noFeatures.roots)).toEqual([{ G1: [{ A1: [{ I1: ["D1"] }] }, { A2: ["I2"] }] }]);
    expect(shape(outlineOf(graph, ["actor"]).roots)).toEqual([{ G1: [{ I1: [{ F1: ["D1"] }, "F2", "F3"] }, { I2: ["F4"] }] }]);
    expect(outlineOf(graph, ["note"]).loose.map((card) => card.id)).toEqual(["R1"]);
  });

  it("keeps a lone goal in the tree and a card with no structure in Not linked yet", () => {
    const card = (id: string, type: Card["type"]): Card => ({ id, type, label: id, fields: {} }) as Card;
    const lone = outlineOf({ cards: [card("G", "goal"), card("F", "feature")], links: [] });
    expect(shape(lone.roots)).toEqual(["G"]);
    expect(lone.loose.map((entry) => entry.id)).toEqual(["F"]);
  });

  it("finds a card's ancestors, nearest first", () => {
    const outline = outlineOf(graph);
    expect(ancestorsOf(outline, "D1")).toEqual(["F1", "I1", "A1", "G1"]);
    expect(ancestorsOf(outline, "G1")).toEqual([]);
    expect(ancestorsOf(outline, "R1")).toEqual([]);
  });

  it("lists the rows that show, with depth and place among siblings, skipping collapsed ones", () => {
    const outline = outlineOf(graph);
    const rows = visibleRows(outline, new Set());
    expect(rows.map((row) => `${row.node.card.id}@${row.depth}`)).toEqual([
      "G1@0", "A1@1", "I1@2", "F1@3", "D1@4", "F2@3", "F3@3", "A2@1", "I2@2", "F4@3",
    ]);
    const f2 = rows.find((row) => row.node.card.id === "F2");
    expect(f2).toMatchObject({ parent: "I1", position: 2, siblings: 3 });
    const collapsed = visibleRows(outline, new Set(["I1"])).map((row) => row.node.card.id);
    expect(collapsed).toEqual(["G1", "A1", "I1", "A2", "I2", "F4"]);
  });

  it("narrows to matching cards and keeps the cards above them", () => {
    const outline = outlineOf(graph);
    const metered = filterOutline(outline, "  Metered ");
    expect(shape(metered.roots)).toEqual([{ G1: [{ A1: [{ I1: [{ F1: ["D1"] }] }] }] }]);
    expect(metered.loose.map((card) => card.id)).toEqual(["R1"]);
    expect(shape(filterOutline(outline, "f4").roots)).toEqual([{ G1: [{ A2: [{ I2: ["F4"] }] }] }]);
    expect(filterOutline(outline, "nothing like this").roots).toEqual([]);
    expect(filterOutline(outline, "")).toBe(outline);
    expect(outlineCards(outline)).toHaveLength(12);
  });
});

describe("getting started", () => {
  it("ticks what the plan already has", () => {
    // RICE is chosen, there is a goal and actors; F3 is not scored yet; nothing shared.
    expect(gettingStarted(graph).map((step) => [step.label, step.done])).toEqual([
      ["Choose what to decide", true],
      ["Name the goal", true],
      ["Map who it affects", true],
      ["Score your features", false],
      ["Share a view link", false],
    ]);
    expect(gettingStarted(graph, true).at(-1)?.done).toBe(true);
  });

  it("starts empty for a new plan", () => {
    const empty = { meta: { ...graph.meta, framework: "none" }, cards: [], scores: {} } as unknown as PlanGraph;
    expect(gettingStarted(empty).filter((step) => step.done)).toEqual([]);
  });

  it("does not count a card still named with its first-run question", () => {
    const started = graphFromFolder({ "plan.md": startPlan(DEFAULT_START).edit(readFileSync("public/examples/empty/.syncrel/plan.md", "utf8")) });
    expect(gettingStarted(started).map((step) => step.done)).toEqual([true, false, false, false, false]);
  });
});
