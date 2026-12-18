import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { graphFromFolder } from "../../src/model/graph";
import { initialState } from "../../src/store/app-state";
import { activeTrace, traceBadgesHtml, traceBarHtml, traceStart, whyHtml } from "../../src/viewer/map/trace-view";

const Q3 = graphFromFolder({ "plan.md": readFileSync("public/examples/q3-product-strategy/.syncrel/plan.md", "utf8") });
const words = (html: string) =>
  html
    .replace(/<[^>]+>/g, "")
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

const tracing = (selected: string, patch = {}) => initialState({ graph: Q3, selected, trace: { cardId: "F1", playing: true }, ...patch });

describe("trace view", () => {
  it("starts a trace at the top of the card's path", () => {
    expect(traceStart(Q3, "F1")).toEqual({ first: "G1", playing: true });
    expect(traceStart(Q3, "R1")).toEqual({ first: "R1", playing: false });
  });

  it("takes the step from the selected card, and ends when the selection leaves the path", () => {
    expect(activeTrace(tracing("I1"))).toMatchObject({ step: 2, playing: true });
    expect(activeTrace(tracing("I1"))?.trace.path).toEqual(["G1", "A1", "I1", "F1", "D1"]);
    expect(activeTrace(tracing("F4"))).toBeNull();
    expect(activeTrace(tracing("I1", { lens: "fields" }))).toBeNull();
    expect(activeTrace(tracing("I1", { layout: "matrix" }))).toBeNull();
    expect(activeTrace(tracing("I1", { trace: null }))).toBeNull();
  });

  it("says why the card exists, each card named in its type colour", () => {
    const html = whyHtml(Q3, "F1");
    expect(words(html)).toBe(
      "Why this card exists To expand enterprise revenue, enterprise admins need faster self-serve upgrades. So we build usage-based billing, which ships as the metered events API. Press T on any card to trace it",
    );
    expect(html).toContain('<span class="trace-why-name tone-goal">expand enterprise revenue</span>');
    expect(html).toContain('<span class="trace-why-name tone-deliverable">the metered events API</span>');
    expect(words(whyHtml(Q3, "N1"))).toContain("This card isn't on a path from a goal yet");
  });

  it("draws the playback bar for the step, with Back and Next only where they lead somewhere", () => {
    const first = activeTrace(tracing("G1"));
    const fourth = activeTrace({ ...tracing("F1"), trace: { cardId: "F1", playing: false } });
    if (!first || !fourth) throw new Error("no trace");
    const bar = traceBarHtml(fourth);
    expect(words(bar)).toBe("Back Play Next Step 4 of 5 · Feature So we build usage-based billing, which ships as the metered events API. Exit");
    expect(bar.match(/trace-segment is-done/g)).toHaveLength(4);
    expect(traceBarHtml(first)).toMatch(/<button type="button" class="trace-button" data-trace="back" data-trace-role="back" disabled>/);
    expect(words(traceBarHtml(first))).toContain("Pause");
  });

  it("numbers the steps on each card's corner, the current one filled", () => {
    const active = activeTrace(tracing("A1"));
    if (!active) throw new Error("no trace");
    const rects = new Map([
      ["G1", { x: 100, y: 0, width: 220, height: 80 }],
      ["A1", { x: 0, y: 120, width: 220, height: 80 }],
    ]);
    expect(traceBadgesHtml(active, rects)).toBe(
      '<span class="trace-badge" style="left:100px;top:0px">1</span><span class="trace-badge is-current" style="left:0px;top:120px">2</span>',
    );
  });
});
