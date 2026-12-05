import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { diffGraphs } from "../../src/model/diff";
import { graphFromFolder } from "../../src/model/graph";
import { CARD_GAP, CARD_WIDTH, ROW_PITCH, layoutGraph, matrixPoints } from "../../src/model/layout";
import { phraseText } from "../../src/model/scores";
import { traceCard, traceSteps, whyItExists } from "../../src/model/trace";

const folder = (dir: string): Record<string, string> =>
  Object.fromEntries(readdirSync(dir).filter((name) => name.endsWith(".md")).map((name) => [name, readFileSync(`${dir}/${name}`, "utf8")]));

const Q3_FILES = folder("handoff/examples/q3-product-strategy/.syncrel");
const Q3 = graphFromFolder(Q3_FILES);
const TRAILMARK = graphFromFolder(folder("handoff/examples/trailmark/.syncrel"));

/** Replaces one line of plan.md and rebuilds the graph. */
const edited = (find: string, replace: string) =>
  graphFromFolder({ ...Q3_FILES, "plan.md": Q3_FILES["plan.md"].replace(find, replace) });

describe("layout", () => {
  const { positions } = layoutGraph(Q3);
  const centre = (id: string) => positions[id].x + CARD_WIDTH / 2;

  it("puts each type on its own row", () => {
    expect(["G1", "A1", "A2", "I1", "I2", "F1", "F2", "F3", "F4", "D1"].map((id) => positions[id].y / ROW_PITCH)).toEqual([
      0, 1, 1, 2, 2, 3, 3, 3, 3, 4,
    ]);
  });

  it("centres siblings under their parent", () => {
    expect(centre("G1")).toBe((centre("A1") + centre("A2")) / 2);
    expect(centre("I1")).toBe(centre("A1"));
    expect(centre("D1")).toBe(centre("F1"));
    const features = ["F1", "F2", "F3"].map((id) => positions[id].x);
    expect(features[1] - features[0]).toBeGreaterThanOrEqual(CARD_WIDTH + CARD_GAP);
  });

  it("puts feedback beside the card it links to, and unlinked notes after the rest", () => {
    expect(positions.R1).toEqual({ x: positions.F1.x + CARD_WIDTH + CARD_GAP, y: positions.F1.y });
    expect(positions.N1.y).toBe(positions.D1.y);
    expect(positions.N1.x).toBeGreaterThan(Math.max(...["F4", "D1", "R1"].map((id) => positions[id].x)));
  });

  it("never puts two cards in the same place", () => {
    for (const graph of [Q3, TRAILMARK]) {
      const points = Object.values(layoutGraph(graph).positions);
      for (const a of points) {
        const overlapping = points.filter((b) => b !== a && b.y === a.y && Math.abs(b.x - a.x) < CARD_WIDTH);
        expect(overlapping).toEqual([]);
      }
    }
  });

  it("lets @pos pins win and is the same every time", () => {
    const pinned = edited("  R1 -.-> F1\n", "  R1 -.-> F1\n  %% @pos F2 -400 900\n");
    expect(layoutGraph(pinned).positions.F2).toEqual({ x: -400, y: 900 });
    expect(layoutGraph(Q3)).toEqual(layoutGraph(Q3));
  });

  it("turns rows into columns for left-to-right maps", () => {
    const sideways = layoutGraph(Q3, "LR").positions;
    expect(sideways.G1.x).toBe(0);
    expect(sideways.A1.x).toBeGreaterThan(sideways.G1.x);
    expect(sideways.A1.y).not.toBe(sideways.A2.y);
  });

  it("places scored cards by value against effort for the matrix", () => {
    const points = Object.fromEntries(matrixPoints(Q3).map((point) => [point.id, point]));
    expect(Object.keys(points).sort()).toEqual(["F1", "F2", "F4"]);
    expect(points.F1).toMatchObject({ value: 19200, effort: 24, x: 1, y: 1 });
    expect(points.F4.value).toBeCloseTo(8775);
    expect(points.F2.y).toBe(0.5);
  });
});

describe("trace", () => {
  it("follows a feature up to its goal and down to what ships", () => {
    expect(traceCard(Q3, "F1")).toEqual({
      cardId: "F1",
      up: ["G1", "A1", "I1"],
      down: ["D1"],
      path: ["G1", "A1", "I1", "F1", "D1"],
      links: ["G1-drives-A1", "A1-drives-I1", "I1-drives-F1", "F1-handoff-D1"],
    });
  });

  it("does not follow blocks or signals", () => {
    expect(traceCard(Q3, "F4").path).toEqual(["G1", "A2", "I2", "F4"]);
    expect(traceCard(Q3, "R1").path).toEqual(["R1"]);
  });

  it("goes down every branch from a card higher up", () => {
    expect(traceCard(Q3, "A1").down).toEqual(["I1", "F1", "F2", "F3", "D1"]);
  });

  it("explains why a card exists, naming each card", () => {
    const why = whyItExists(Q3, "F1");
    expect(phraseText(why)).toBe(
      "To expand enterprise revenue, enterprise admins need faster self-serve upgrades. So we build usage-based billing, which ships as the metered events API.",
    );
    expect(why.filter((phrase) => phrase.cardId).map((phrase) => phrase.cardId)).toEqual(["G1", "A1", "I1", "F1", "D1"]);
    expect(phraseText(whyItExists(Q3, "I2"))).toBe("To expand enterprise revenue, finance teams need predictable invoices.");
    expect(phraseText(whyItExists(Q3, "A2"))).toBe("To expand enterprise revenue, we serve finance teams.");
    expect(phraseText(whyItExists(Q3, "G1"))).toBe("Expand enterprise revenue is a goal. Everything under it serves it.");
    expect(whyItExists(Q3, "N1")).toEqual([]);
    expect(() => traceCard(Q3, "Z9")).toThrow();
  });

  it("gives each step of the path its own line", () => {
    expect(traceSteps(Q3, traceCard(Q3, "F1")).map((step) => [step.id, step.type, step.caption])).toEqual([
      ["G1", "goal", "It starts with the goal: expand enterprise revenue."],
      ["A1", "actor", "It serves enterprise admins."],
      ["I1", "impact", "Enterprise admins need faster self-serve upgrades."],
      ["F1", "feature", "So we build usage-based billing, which ships as the metered events API."],
      ["D1", "deliverable", "It ships as the metered events API."],
    ]);
    expect(traceSteps(Q3, traceCard(Q3, "F4")).at(-1)?.caption).toBe("So we build linear-ready engineering export.");
    expect(traceSteps(Q3, traceCard(Q3, "R1"))).toEqual([
      { id: "R1", type: "feedback", caption: "This card isn't on a path from a goal yet. Link it under an impact or a goal to give it one." },
    ]);
  });
});

describe("diff", () => {
  it("finds nothing between a graph and itself", () => {
    expect(diffGraphs(Q3, Q3).empty).toBe(true);
  });

  it("reports changed fields one by one", () => {
    const after = edited("| F2 | Inline spec polls | planned | later |", "| F2 | Inline spec polls | active | next |");
    const diff = diffGraphs(Q3, after);
    expect(diff.cards.changed).toEqual([
      {
        id: "F2",
        label: "Inline spec polls",
        changes: [
          { field: "status", before: "planned", after: "active" },
          { field: "horizon", before: "later", after: "next" },
        ],
      },
    ]);
    expect(diff.cards.added).toEqual([]);
    expect(diff.links.added).toEqual([]);
  });

  it("reports cards and links added and removed", () => {
    const after = edited('  N1@{ shape: doc, label: "Ask Priya about tiered usage caps before the pricing review" }\n', '  F5@{ shape: rect, label: "Seat caps" }\n')
      .cards;
    const graph = graphFromFolder({
      ...Q3_FILES,
      "plan.md": Q3_FILES["plan.md"]
        .replace('  N1@{ shape: doc, label: "Ask Priya about tiered usage caps before the pricing review" }\n', '  F5@{ shape: rect, label: "Seat caps" }\n')
        .replace("| N1 | Ask Priya about tiered usage caps before the pricing review | | | TZ | | | | | | | | | |\n", "")
        .replace("  F1 --x F4\n", "  F1 --x F4\n  I1 --> F5\n")
        .replace("  R1 -.-> F1\n", ""),
    });
    expect(after.some((card) => card.id === "F5")).toBe(true);
    const diff = diffGraphs(Q3, graph);
    expect(diff.cards.added.map((card) => card.id)).toEqual(["F5"]);
    expect(diff.cards.removed.map((card) => card.id)).toEqual(["N1"]);
    expect(diff.links.added.map((link) => link.id)).toEqual(["I1-drives-F5"]);
    expect(diff.links.removed.map((link) => link.id)).toEqual(["R1-signal-F1"]);
    expect(diff.empty).toBe(false);
  });

  it("ignores moved lines and pins, which are not content", () => {
    const moved = edited("  F1 --x F4\n", "  %% @pos F1 10 10\n  F1 --x F4\n");
    expect(diffGraphs(Q3, moved).empty).toBe(true);
  });
});
