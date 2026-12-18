import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { graphFromFolder } from "../../src/model/graph";
import { cardData, weightLabel } from "../../src/viewer/map/cards";
import { crossings, edgeSentence, labelFor, labelWidth, markerPath, pathData, routeEdge } from "../../src/viewer/map/edges";
import { startView } from "../../src/viewer/map/viewport";

const card = (x: number, y: number, height = 89) => ({ x, y, width: 224, height });

describe("edge routes", () => {
  it("drives out of the bottom, bends in the gap between rows, and ends just above the next card", () => {
    // G at (328, 40) driving A1 at (176, 170): Figma's "G drives A1".
    const route = routeEdge("drives", card(328, 40), card(176, 170), []);
    expect(route.points).toEqual([
      { x: 440, y: 133 },
      { x: 440, y: 149.5 },
      { x: 288, y: 149.5 },
      { x: 288, y: 168 },
    ]);
    expect(routeEdge("drives", card(300, 40), card(300, 200), []).points).toEqual([
      { x: 412, y: 133 },
      { x: 412, y: 198 },
    ]);
  });

  it("blocks across the facing sides, straight when the cards line up", () => {
    // F1 at (300, 452) blocks F2 at (588, 452): a straight line 40px down, 2px off each card.
    expect(routeEdge("blocks", card(300, 452, 96), card(588, 452, 115), []).points).toEqual([
      { x: 526, y: 492 },
      { x: 586, y: 492 },
    ]);
  });

  it("jogs a signal between cards that don't line up, as in the map screen", () => {
    // Feedback at (588, 600) is a signal for F1 at (300, 452).
    expect(routeEdge("signal", card(588, 600, 113), card(300, 452, 96), []).points).toEqual([
      { x: 586, y: 632 },
      { x: 556, y: 632 },
      { x: 556, y: 540 },
      { x: 526, y: 540 },
    ]);
  });

  it("goes under the row when cards sit between the two ends", () => {
    const between = [card(560, 452), card(840, 452)];
    const route = routeEdge("blocks", card(280, 452), card(1120, 452), between);
    expect(crossings(route.points, between)).toBe(0);
    expect(route.points[0].y).toBe(452 + 89 + 4);
    expect(route.points[1].y).toBe(452 + 89 + 20);
    expect(route.points.at(-1)).toEqual({ x: 1120 + 112 - 40, y: 452 + 89 + 2 });
  });

  it("flows sideways in left-to-right maps", () => {
    const route = routeEdge("drives", card(0, 0), card(320, 120), [], "LR");
    expect(route.points[0]).toEqual({ x: 228, y: 44.5 });
    expect(route.points.at(-1)).toEqual({ x: 318, y: 164.5 });
    expect(route.points.every((point, index) => index === 0 || point.x === route.points[index - 1].x || point.y === route.points[index - 1].y)).toBe(true);
  });

  it("draws rounded bends and end markers", () => {
    expect(pathData([{ x: 0, y: 0 }, { x: 0, y: 20 }, { x: 30, y: 20 }])).toBe("M 0 0 L 0 14 Q 0 20 6 20 L 30 20");
    expect(pathData([{ x: 0, y: 0 }, { x: 0, y: 4 }, { x: 30, y: 4 }])).toBe("M 0 0 L 0 2 Q 0 4 2 4 L 30 4");
    expect(markerPath("arrow", [{ x: 0, y: 0 }, { x: 0, y: 20 }])).toBe("M -5 14 L 0 20 L 5 14");
    expect(markerPath("diamond", [{ x: 0, y: 0 }, { x: 20, y: 0 }])).toBe("M 20 0 L 15 3.5 L 10 0 L 15 -3.5 Z");
    expect(markerPath("dot", [{ x: 10, y: 0 }, { x: 0, y: 0 }])).toContain("a 4 4");
  });

  it("labels a route where there is room, and always labels Blocks", () => {
    const short = [{ x: 0, y: 50 }, { x: 52, y: 50 }];
    expect(labelFor("signal", short, labelWidth("signal", "Signal from"))).toBeNull();
    expect(labelFor("blocks", short, labelWidth("blocks", "Blocks"))).toEqual({ at: { x: 26, y: 42 }, placement: "above" });
    const upright = [{ x: 412, y: 558 }, { x: 412, y: 598 }];
    expect(labelFor("handoff", upright, 80)).toEqual({ at: { x: 398, y: 578 }, placement: "left" });
    expect(labelFor("signal", [{ x: 0, y: 0 }, { x: 556, y: 0 }, { x: 556, y: 92 }], 72)).toEqual({ at: { x: 278, y: -8 }, placement: "above" });
  });

  it("says what an edge means", () => {
    expect(edgeSentence("blocks", "Usage-based billing", "Linear-ready engineering export")).toBe("Usage-based billing blocks Linear-ready engineering export");
    expect(edgeSentence("handoff", "Usage-based billing", "Metered events API")).toBe("Usage-based billing hands off to Metered events API");
    expect(edgeSentence("signal", "“We can't renew”", "Usage-based billing")).toBe("“We can't renew” is a signal for Usage-based billing");
  });
});

describe("map cards", () => {
  const DIR = "public/examples/q3-product-strategy/.syncrel";
  const graph = graphFromFolder({ "plan.md": readFileSync(`${DIR}/plan.md`, "utf8") });
  const byId = (id: string) => graph.cards.find((candidate) => candidate.id === id) as (typeof graph.cards)[number];

  it("shows status, one metric and the score", () => {
    expect(cardData(byId("F1"), graph)).toMatchObject({ title: "Usage-based billing", status: "active", metric: "$120k", score: { value: 800, level: 5 }, links: 4 });
    expect(cardData(byId("F3"), graph).score).toBeNull();
    expect(cardData(byId("G1"), graph)).toMatchObject({ metric: "Q3 target $1.2M" });
    expect(cardData(byId("G1"), graph).score).toBeUndefined();
  });

  it("shows where feedback came from and its weight, and who wrote a note", () => {
    expect(cardData(byId("R1"), graph)).toMatchObject({ type: "feedback", weight: "+3", source: "Acme Corp · Intercom" });
    expect(cardData(byId("N1"), graph)).toMatchObject({ type: "note", source: "TZ" });
    expect(weightLabel("-2")).toBe("-2");
    expect(weightLabel(" ")).toBeUndefined();
  });

  it("keeps the map's direction", () => {
    expect(graph.meta.direction).toBe("TD");
  });
});

describe("start view", () => {
  const frame = { width: 880, height: 808 };

  it("shows a plan that fits at a readable size whole", () => {
    expect(startView({ x: 0, y: 0, width: 800, height: 600 }, frame, null)).toEqual({ zoom: 1, x: 40, y: 76 });
  });

  it("opens a wide plan at 90%, at its top, centred on the focus card and kept within the plan", () => {
    const wide = { x: 0, y: 0, width: 1600, height: 700 };
    const centred = startView(wide, frame, { x: 700, y: 0, width: 224, height: 89 });
    expect(centred.zoom).toBe(0.9);
    expect(centred.y).toBe(40);
    expect(centred.x).toBeCloseTo(440 - 812 * 0.9);
    // A card at the far left can't be centred without showing empty space: the plan's edge stays put.
    expect(startView(wide, frame, { x: 0, y: 0, width: 224, height: 89 }).x).toBe(24);
  });

  it("scrolls down to a focus card below the fold", () => {
    const tall = { x: 0, y: 0, width: 1600, height: 2000 };
    const view = startView(tall, frame, { x: 700, y: 1500, width: 224, height: 89 });
    expect(view.y).toBeCloseTo(404 - 1544.5 * 0.9);
  });
});
