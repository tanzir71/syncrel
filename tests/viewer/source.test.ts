// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type PlanEdit, setMapText } from "../../src/model/edits";
import { graphFromFolder } from "../../src/model/graph";
import { initialState } from "../../src/store/app-state";
import { SAVE_AFTER_MS, blockIssues, createSourcePanel, highlightLine, sourceCounts } from "../../src/viewer/map/source-view";

const PLAN = readFileSync("public/examples/q3-product-strategy/.syncrel/plan.md", "utf8");
const Q3 = graphFromFolder({ "plan.md": PLAN });

describe("source highlighting", () => {
  it("colours shape names by type, arrows by relation, and quiets comments and keywords", () => {
    expect(highlightLine('  F1@{ shape: rect, label: "Usage-based billing" }')).toBe(
      '  F1@{ shape: <span class="src-shape tone-feature">rect</span>, label: <span class="src-label">&quot;Usage-based billing&quot;</span> }',
    );
    expect(highlightLine("  F1 --x|blocks| F4")).toBe('  F1 <span class="src-arrow is-blocks">--x|blocks|</span> F4');
    expect(highlightLine("  R1 -.-> F1")).toContain('<span class="src-arrow is-signal">-.-&gt;</span>');
    expect(highlightLine("  F1 ==> D1")).toContain('class="src-arrow is-handoff"');
    expect(highlightLine("  G1 --> A1 & A2")).toBe('  G1 <span class="src-arrow is-drives">--&gt;</span> A1 &amp; A2');
    expect(highlightLine("flowchart TD")).toBe('<span class="src-keyword">flowchart</span> TD');
    expect(highlightLine("  %% @pos F1 10 20")).toBe('<span class="src-comment">  %% @pos F1 10 20</span>');
    // A shape Syncrel doesn't know stays plain.
    expect(highlightLine("  X@{ shape: cloud }")).toBe("  X@{ shape: cloud }");
  });
});

describe("source problems and counts", () => {
  it("counts the map's cards and links", () => {
    expect(sourceCounts(Q3, 0)).toBe("12 cards · 11 links · 0 errors");
    expect(sourceCounts({ cards: Q3.cards.slice(0, 1), links: Q3.links.slice(0, 1) }, 1)).toBe("1 card · 1 link · 1 error");
  });

  it("puts the plan's problems on the block's own lines", () => {
    const broken = graphFromFolder({ "plan.md": PLAN.replace('  D1@{ shape: hex, label: "Metered events API" }', "  D1 is a metered API") });
    expect(blockIssues(Q3)).toEqual([]);
    const issues = blockIssues(broken);
    // The line it can't read, and the link that now points at nothing.
    expect(issues.map((found) => found.line)).toEqual([11, 20]);
    expect(issues[0]).toMatchObject({ severity: "warning" });
    expect(issues[0].message).toContain("D1 is a metered API");
    expect(issues[1].message).toBe("D1 is linked in the map but has no node of its own.");
  });
});

describe("the source panel", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const state = (graph = Q3, readOnly = false) => initialState({ graph, source: { kind: "example", readOnly }, selected: "F1", sourceOpen: true });

  it("shows the block's text with line numbers and the selected card's line", () => {
    const panel = createSourcePanel({ edit: async () => true });
    panel.update(state());
    const input = panel.element.querySelector("textarea") as HTMLTextAreaElement;
    expect(input.value.split("\n")).toHaveLength(22);
    expect(input.readOnly).toBe(false);
    const rows = panel.element.querySelectorAll(".source-row");
    expect(rows).toHaveLength(22);
    expect(panel.element.querySelector(".source-row.is-current .source-line")?.textContent).toBe('  F1@{ shape: rect, label: "Usage-based billing" }');
    expect(panel.element.querySelector(".source-row.is-current .source-num")?.textContent).toBe("7");
    expect(panel.element.querySelector(".source-sync")?.textContent).toBe("In sync with the map");
    expect(panel.element.querySelector(".source-counts")?.textContent).toBe("12 cards · 11 links · 0 errors");
  });

  it("saves typed text a moment after the last key, as one Map block edit", async () => {
    const edits: PlanEdit[] = [];
    const panel = createSourcePanel({
      edit: async (edit) => {
        edits.push(edit);
        return true;
      },
    });
    panel.update(state());
    const input = panel.element.querySelector("textarea") as HTMLTextAreaElement;
    input.value = input.value.replace("Metered events API", "Metered usage API");
    input.dispatchEvent(new Event("input"));
    expect(panel.element.querySelector(".source-sync")?.textContent).toBe("Saving…");
    await vi.advanceTimersByTimeAsync(SAVE_AFTER_MS - 50);
    expect(edits).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(100);
    expect(edits).toHaveLength(1);
    expect(edits[0](PLAN)).toBe(setMapText(input.value)(PLAN));
    expect(edits[0](PLAN)).toBe(PLAN.replace("Metered events API", "Metered usage API"));
  });

  it("takes the map's changes when nothing typed is waiting, and keeps typing that is", () => {
    const panel = createSourcePanel({ edit: async () => true });
    panel.update(state());
    const input = panel.element.querySelector("textarea") as HTMLTextAreaElement;
    const renamed = graphFromFolder({ "plan.md": PLAN.replace("Inline spec polls", "Reader polls") });
    panel.update(state(renamed));
    expect(input.value).toContain("Reader polls");
    input.value += "\n  F9";
    input.dispatchEvent(new Event("input"));
    panel.update(state(graphFromFolder({ "plan.md": PLAN })));
    expect(input.value).toContain("  F9");
  });

  it("won't save a ``` line, and says which line it is", async () => {
    const edit = vi.fn(async () => true);
    const panel = createSourcePanel({ edit });
    panel.update(state());
    const input = panel.element.querySelector("textarea") as HTMLTextAreaElement;
    input.value = "flowchart TD\n```";
    input.dispatchEvent(new Event("input"));
    await vi.advanceTimersByTimeAsync(SAVE_AFTER_MS * 2);
    expect(edit).not.toHaveBeenCalled();
    expect(panel.element.querySelector(".source-sync")?.textContent).toBe("Not saved");
    expect(panel.element.querySelector(".source-problem")?.textContent).toContain("Line 2");
    expect(panel.element.querySelector(".source-row.has-error .source-num")?.textContent).toBe("2");
  });

  it("is read-only for a plan that can't be edited", () => {
    const panel = createSourcePanel({ edit: async () => true });
    panel.update(state(Q3, true));
    expect((panel.element.querySelector("textarea") as HTMLTextAreaElement).readOnly).toBe(true);
    expect(panel.element.querySelector(".source-hint")?.textContent).toContain("read-only");
  });
});
