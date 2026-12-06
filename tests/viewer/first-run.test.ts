import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { graphFromFolder } from "../../src/model/graph";
import { STARTS } from "../../src/model/starts";
import { initialState } from "../../src/store/app-state";
import { emptyHtml } from "../../src/viewer/inspector/inspector";
import { FIRST_RUN_HTML, previewHtml, showsFirstRun } from "../../src/viewer/map/first-run";

const EMPTY = graphFromFolder({ "plan.md": readFileSync("public/examples/empty/.syncrel/plan.md", "utf8") });
const Q3 = graphFromFolder({ "plan.md": readFileSync("public/examples/q3-product-strategy/.syncrel/plan.md", "utf8") });
const words = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

describe("first run", () => {
  const editable = initialState({ graph: EMPTY, source: { kind: "example", readOnly: false } });

  it("asks what you are deciding only on the map of an empty plan you can edit", () => {
    expect(showsFirstRun(editable)).toBe(true);
    expect(showsFirstRun({ ...editable, startBlank: true })).toBe(false);
    expect(showsFirstRun({ ...editable, lens: "fields" })).toBe(false);
    expect(showsFirstRun({ ...editable, graph: Q3 })).toBe(false);
    expect(showsFirstRun({ ...editable, source: { kind: "github", readOnly: true } })).toBe(false);
  });

  it("previews a start as ghost cards joined by labelled arrows", () => {
    const text = words(previewHtml(STARTS[1]));
    expect(text).toBe(
      "Preview · Impact Mapping Goal What outcome are we after? who can make it happen Actor Who has to change their behavior? by doing what differently Impact How will their behavior change? helped by what we ship Deliverable What will we ship to cause it? Click any ghost card to fill it in. Press Esc to keep a blank canvas.",
    );
    expect(previewHtml(STARTS[0])).toContain('aria-label="Fill in the feedback: What have users asked for?"');
  });

  it("marks the previewed start and offers the way out", () => {
    const html = FIRST_RUN_HTML();
    expect(html.match(/aria-current="true"/g)).toHaveLength(1);
    expect(html).toMatch(/data-start="impact-mapping" aria-current="true"/);
    expect(words(html)).toContain("Browse all 31 frameworks Open an example Start blank");
  });

  it("turns the empty inspector into the keys worth knowing", () => {
    expect(words(emptyHtml(true, "Ctrl K"))).toBe(
      "Nothing selected Select a card to edit its fields, score and spec. Everything you change shows up in every lens. Keys worth knowing N New card of the type you last used L Link the selected card to another S Open the selected card's spec 1 to 5 Switch between the five lenses Ctrl K Search cards or run any command",
    );
    // Read-only: no keys that change the plan.
    const readOnly = words(emptyHtml(false, "⌘K"));
    expect(readOnly).not.toContain("New card");
    expect(readOnly).toContain("Select a card to see its fields, score and spec.");
    expect(readOnly).toContain("⌘K Search cards or run any command");
  });
});
