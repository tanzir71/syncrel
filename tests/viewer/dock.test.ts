import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EditConflict, setCardValue } from "../../src/model/edits";
import { graphFromFolder } from "../../src/model/graph";
import { createEditHistory } from "../../src/viewer/edit/history";
import { relationBetween } from "../../src/viewer/edit/quick-add";
import { addLabel } from "../../src/viewer/map/dock";
import { searchResults } from "../../src/viewer/shell/search";
import { commandFor } from "../../src/viewer/shell/shortcuts";

const PLAN = readFileSync("public/examples/q3-product-strategy/.syncrel/plan.md", "utf8");
const keys = (key: string, extra: Partial<KeyboardEvent> = {}) => ({ key, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...extra });

describe("undo and redo", () => {
  it("swap plan.md back and forth, one step at a time", () => {
    const history = createEditHistory();
    const first = setCardValue("F2", "status", "active")(PLAN);
    const second = setCardValue("F3", "status", "done")(first);
    history.record({ before: PLAN, after: first });
    history.record({ before: first, after: second });
    expect(history.counts()).toEqual({ undo: 2, redo: 0 });
    expect(history.undo()?.(second)).toBe(first);
    history.undone();
    expect(history.undo()?.(first)).toBe(PLAN);
    history.undone();
    expect(history.counts()).toEqual({ undo: 0, redo: 2 });
    expect(history.undo()).toBeNull();
    expect(history.redo()?.(PLAN)).toBe(first);
    history.redone();
    // A new edit drops what was undone.
    history.record({ before: first, after: PLAN });
    expect(history.counts()).toEqual({ undo: 2, redo: 0 });
  });

  it("refuses to overwrite a file that changed since", () => {
    const history = createEditHistory();
    const after = setCardValue("F2", "status", "active")(PLAN);
    history.record({ before: PLAN, after });
    const agent = setCardValue("F4", "status", "done")(after);
    expect(() => history.undo()?.(agent)).toThrow(EditConflict);
  });

  it("keeps a limited number of steps", () => {
    const history = createEditHistory(2);
    for (const text of ["a", "b", "c"]) history.record({ before: "", after: text });
    expect(history.counts().undo).toBe(2);
  });
});

describe("shortcuts", () => {
  it("map the design's keys", () => {
    expect(commandFor(keys("k", { ctrlKey: true }))).toEqual({ kind: "search" });
    expect(commandFor(keys("k", { metaKey: true }))).toEqual({ kind: "search" });
    expect(commandFor(keys("z", { ctrlKey: true }))).toEqual({ kind: "undo" });
    expect(commandFor(keys("Z", { ctrlKey: true, shiftKey: true }))).toEqual({ kind: "redo" });
    expect(commandFor(keys("y", { ctrlKey: true }))).toEqual({ kind: "redo" });
    expect(commandFor(keys("3"))).toEqual({ kind: "lens", lens: "roadmap" });
    expect(commandFor(keys("N"))).toEqual({ kind: "new" });
    expect(commandFor(keys("l"))).toEqual({ kind: "link" });
    expect(commandFor(keys("s"))).toEqual({ kind: "spec" });
    expect(commandFor(keys("T"))).toEqual({ kind: "trace" });
    expect(commandFor(keys("Escape"))).toEqual({ kind: "escape" });
  });

  it("leave other keys alone", () => {
    expect(commandFor(keys("6"))).toBeNull();
    expect(commandFor(keys("!", { shiftKey: true }))).toBeNull();
    expect(commandFor(keys("n", { altKey: true }))).toBeNull();
    expect(commandFor(keys("c", { ctrlKey: true }))).toBeNull();
    expect(commandFor(keys("t", { shiftKey: true }))).toBeNull();
  });
});

describe("search and the dock", () => {
  const graph = graphFromFolder({ "plan.md": PLAN });

  it("finds cards by name or ID, then commands", () => {
    const results = searchResults(graph, "billing", true);
    expect(results.filter((result) => result.kind === "card").map((result) => (result.kind === "card" ? result.card.id : ""))).toEqual(["F1", "R1"]);
    expect(searchResults(graph, "d1", true)[0]).toMatchObject({ kind: "card", card: { id: "D1" } });
    expect(searchResults(graph, "go to f", false)).toEqual([{ kind: "lens", lens: "fields", label: "Go to Fields" }]);
    expect(searchResults(graph, "", false).every((result) => result.kind === "lens")).toBe(true);
    expect(searchResults(graph, "add an", true).map((result) => (result.kind === "add" ? result.label : ""))).toEqual(["Add an actor", "Add an impact"]);
  });

  it("names its buttons and draws the link a connect makes", () => {
    expect(addLabel("feedback")).toBe("Add feedback");
    expect(addLabel("goal")).toBe("Add a goal");
    expect(relationBetween({ type: "feedback" }, { type: "feature" })).toBe("signal");
    expect(relationBetween({ type: "feature" }, { type: "deliverable" })).toBe("handoff");
    expect(relationBetween({ type: "impact" }, { type: "feature" })).toBe("drives");
  });
});
