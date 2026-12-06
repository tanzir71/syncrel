import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { fenceLineIn, mapBlockLines, setMapBlockText, stripMermaidFences } from "../../src/format/mermaid";
import { parsePlan } from "../../src/format/plan";
import { fromSource, toSource } from "../../src/format/source";

const PLAN = readFileSync("public/examples/q3-product-strategy/.syncrel/plan.md", "utf8");

const block = (text: string) => {
  const plan = parsePlan(text);
  if (!plan.map) throw new Error("no map");
  return { source: toSource(text), map: plan.map };
};

describe("the Map block as text", () => {
  it("reads the lines between the fences, with the plan.md line of the first", () => {
    const { source, map } = block(PLAN);
    const { lines, first } = mapBlockLines(source, map);
    expect(first).toBe(13);
    expect(lines[0]).toBe("flowchart TD");
    expect(lines.at(-1)).toBe("  R1 -.-> F1");
    expect(lines).toHaveLength(22);
  });

  it("writes new text between the fences and leaves the rest of the file alone", () => {
    const { source, map } = block(PLAN);
    const text = mapBlockLines(source, map).lines.join("\n").replace('"Metered events API"', '"Metered usage API"');
    const after = fromSource(setMapBlockText(source, map, text));
    expect(after).toBe(PLAN.replace('D1@{ shape: hex, label: "Metered events API" }', 'D1@{ shape: hex, label: "Metered usage API" }'));
  });

  it("can add and remove lines, and keeps Windows line endings", () => {
    const crlf = PLAN.replace(/\n/g, "\r\n");
    const { source, map } = block(crlf);
    const after = fromSource(setMapBlockText(source, map, "flowchart LR\n  G1@{ shape: circle, label: \"Grow\" }"));
    expect(after).toContain("```mermaid\r\nflowchart LR\r\n  G1@{ shape: circle, label: \"Grow\" }\r\n```\r\n");
    expect(after.split("\r\n").length).toBe(crlf.split("\r\n").length - 20);
    expect(after).not.toMatch(/[^\r]\n/);
  });

  it("returns the same file when nothing changed", () => {
    const { source, map } = block(PLAN);
    expect(setMapBlockText(source, map, mapBlockLines(source, map).lines.join("\n"))).toBe(source);
  });

  it("refuses a ``` line inside, and a block with no closing fence", () => {
    const { source, map } = block(PLAN);
    expect(() => setMapBlockText(source, map, "flowchart TD\n```\nA1")).toThrow("Line 2 is a ``` line");
    const open = block("---\nplan: X\nframework: none\n---\n\n# X\n\n## Map\n\n```mermaid\nflowchart TD\n");
    expect(() => setMapBlockText(open.source, open.map, "flowchart LR")).toThrow("no closing");
  });

  it("finds a bare fence line, and strips fences from pasted Mermaid", () => {
    expect(fenceLineIn("flowchart TD\n  A --> B")).toBeNull();
    expect(fenceLineIn("a\n~~~\nb")).toBe(2);
    expect(fenceLineIn("  ```js")).toBeNull();
    expect(stripMermaidFences("﻿\n```mermaid\r\nflowchart TD\r\n  A --> B\r\n```\n\n")).toBe("flowchart TD\n  A --> B");
    expect(stripMermaidFences("flowchart LR\n  A --> B\n")).toBe("flowchart LR\n  A --> B");
  });
});
