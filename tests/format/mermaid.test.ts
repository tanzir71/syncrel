import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  addEdge,
  addNode,
  decodeLabel,
  encodeLabel,
  findMermaidFence,
  parseMapBlock,
  parseMapLines,
  removeEdge,
  removeNode,
  removePin,
  setEdgeRelation,
  setNodeLabel,
  setNodeType,
  setPin,
  writeMapBlock,
} from "../../src/format/mermaid";
import { fromSource, toSource } from "../../src/format/source";
import type { SourceText } from "../../src/format/types";

const Q3 = readFileSync("handoff/examples/q3-product-strategy/.syncrel/plan.md", "utf8");

const parse = (text: string) => {
  const source = toSource(text);
  const fence = findMermaidFence(source);
  if (fence === null) throw new Error("no fence");
  const result = parseMapBlock(source, fence);
  if (!result.map) throw new Error("no map");
  return { source, map: result.map, issues: result.issues };
};

/** Lines that differ, compared position by position. */
const diffLines = (before: string, after: string): { removed: string[]; added: string[] } => {
  const a = before.split(/\r?\n/);
  const b = after.split(/\r?\n/);
  const removed = a.filter((line, index) => !b.includes(line) || b.indexOf(line) !== index);
  const added = b.filter((line) => !a.includes(line));
  return { removed: removed.filter((line) => !b.includes(line)), added };
};

const write = (source: SourceText): string => fromSource(source);

const block = (...lines: string[]): string => ["# Plan", "", "## Map", "", "```mermaid", ...lines, "```", ""].join("\n");

describe("map parser", () => {
  it("reads the example map: twelve cards, eleven links, file line numbers", () => {
    const { map, issues } = parse(Q3);
    expect(issues).toEqual([]);
    expect(map.direction).toBe("TD");
    expect(map.headerLine).toBe(13);
    expect(map.nodes.map((node) => `${node.id}:${node.type}`)).toEqual([
      "G1:goal",
      "A1:actor",
      "A2:actor",
      "I1:impact",
      "I2:impact",
      "F1:feature",
      "F2:feature",
      "F3:feature",
      "F4:feature",
      "D1:deliverable",
      "R1:feedback",
      "N1:note",
    ]);
    expect(map.nodes[0]).toMatchObject({ label: "Expand enterprise revenue", line: 14, syntax: "shape", shape: "circle" });
    expect(map.nodes.find((node) => node.id === "R1")?.label).toBe("We can't renew without metered billing.");
    expect(map.edges).toHaveLength(11);
    expect(map.edges.filter((edge) => edge.line === 27).map((edge) => edge.to)).toEqual(["A1", "A2"]);
    expect(map.edges.find((edge) => edge.from === "F1" && edge.to === "D1")?.relation).toBe("handoff");
    expect(map.edges.find((edge) => edge.from === "F1" && edge.to === "F4")?.relation).toBe("blocks");
    expect(map.edges.find((edge) => edge.from === "R1")?.relation).toBe("signal");
    expect(map.closed).toBe(true);
  });

  it("reads the classic bracket syntax", () => {
    const { map, issues } = parse(
      block('flowchart LR', '  G1(("Grow"))', '  A1(["Hikers"])', '  D1{{"Tile cache"}}', '  R1>"Map went blank"]', '  F1["Offline maps"]', "  F2[Plain label]"),
    );
    expect(issues).toEqual([]);
    expect(map.direction).toBe("LR");
    expect(map.nodes.map((node) => [node.id, node.type, node.label])).toEqual([
      ["G1", "goal", "Grow"],
      ["A1", "actor", "Hikers"],
      ["D1", "deliverable", "Tile cache"],
      ["R1", "feedback", "Map went blank"],
      ["F1", "feature", "Offline maps"],
      ["F2", "feature", "Plain label"],
    ]);
    expect(map.nodes.every((node) => node.syntax === "classic")).toBe(true);
  });

  it("reads chains, fan-in, fan-out, edge text and inline definitions", () => {
    const { map } = parse(block("graph TD", '  A["A"] --> B["B"] --> C["C"] & D["D"]', "  C & D -->|ships as| E{{\"E\"}}", "  A-->B"));
    expect(map.nodes.map((node) => node.id)).toEqual(["A", "B", "C", "D", "E"]);
    expect(map.edges.map((edge) => `${edge.from}>${edge.to}`)).toEqual(["A>B", "B>C", "B>D", "C>E", "D>E", "A>B"]);
    expect(map.edges[3].text).toBe("ships as");
    expect(map.keyword).toBe("graph");
  });

  it("keeps pins, comments and unknown lines, with warnings for the unknown ones", () => {
    const text = block(
      "flowchart TD",
      '  F1@{ shape: rect, label: "One" }',
      "  %% @pos F1 412 380",
      "  %% a note to self",
      "  classDef hot fill:#f00",
      "  F1 --- F1",
      "  subgraph Later",
      "  end",
    );
    const { map, issues } = parse(text);
    expect(map.pins).toEqual([{ id: "F1", x: 412, y: 380, line: 8 }]);
    expect(map.comments).toEqual([{ text: "  %% a note to self", line: 9 }]);
    expect(map.unknown.map((line) => line.line)).toEqual([10, 11, 12, 13]);
    expect(issues.map((found) => [found.line, found.severity])).toEqual([
      [10, "warning"],
      [11, "warning"],
      [12, "warning"],
      [13, "warning"],
    ]);
  });

  it("shows an unknown shape as a note and says so", () => {
    const { map, issues } = parse(block("flowchart TD", '  X1@{ shape: cyl, label: "Store" }', "  X2[(Database)]"));
    expect(map.nodes.map((node) => node.type)).toEqual(["note", "note"]);
    expect(issues).toHaveLength(2);
    expect(issues[0].message).toContain('"cyl"');
  });

  it("reports a missing header, an open fence, an unknown link end and a stray pin", () => {
    const noHeader = parse(block('  F1["One"]'));
    expect(noHeader.issues[0]).toMatchObject({ line: 6, severity: "error" });
    expect(noHeader.map.nodes).toHaveLength(1);

    const open = parseMapBlock(toSource("```mermaid\nflowchart TD\n  F1[\"One\"]\n"), 1);
    expect(open.map?.closed).toBe(false);
    expect(open.issues[0]).toMatchObject({ line: 1, severity: "error" });

    const loose = parse(block("flowchart TD", '  F1["One"]', "  F1 --> F9", "  %% @pos F8 1 2"));
    expect(loose.issues.map((found) => [found.line, found.message.slice(0, 2)])).toEqual([
      [8, "F9"],
      [9, "@p"],
    ]);
  });

  it("reads an empty map", () => {
    const { map, issues } = parse(readFileSync("handoff/examples/empty/.syncrel/plan.md", "utf8"));
    expect(issues).toEqual([]);
    expect(map.nodes).toEqual([]);
    expect(map.edges).toEqual([]);
  });

  it("reads a standalone .mmd file without fences", () => {
    const source = toSource('flowchart LR\n  G1(("Grow"))\n  G1 --> F1\n  F1["Maps"]\n');
    const { map, issues } = parseMapLines(source, 1, source.lines.length, "map.mmd");
    expect(issues).toEqual([]);
    expect(map.nodes.map((node) => node.id)).toEqual(["G1", "F1"]);
    expect(map.edges).toHaveLength(1);
  });

  it("decodes and encodes quotes in labels", () => {
    expect(decodeLabel("Say #quot;hi#quot; #35;1")).toBe('Say "hi" #1');
    expect(encodeLabel('Say "hi"\nnow')).toBe("Say #quot;hi#quot; now");
  });
});

describe("map writer", () => {
  it("changes one line when a label changes (shape syntax)", () => {
    const { source, map } = parse(Q3);
    const next = write(setNodeLabel(source, map, "F1", 'Usage "metered" billing'));
    expect(diffLines(Q3, next)).toEqual({
      removed: ['  F1@{ shape: rect, label: "Usage-based billing" }'],
      added: ['  F1@{ shape: rect, label: "Usage #quot;metered#quot; billing" }'],
    });
    const again = parse(next);
    expect(again.map.nodes.find((node) => node.id === "F1")?.label).toBe('Usage "metered" billing');
  });

  it("changes one line when a label changes (classic syntax, inline in a link)", () => {
    const text = block("flowchart TD", '  G1(("Grow")) --> F1[Maps]');
    const { source, map } = parse(text);
    const next = write(setNodeLabel(source, map, "F1", "Offline maps"));
    expect(diffLines(text, next)).toEqual({
      removed: ['  G1(("Grow")) --> F1[Maps]'],
      added: ['  G1(("Grow")) --> F1["Offline maps"]'],
    });
  });

  it("adds a label key to a shape node that has none", () => {
    const { source, map } = parse(block("flowchart TD", "  F1@{ shape: rect }"));
    expect(write(setNodeLabel(source, map, "F1", "Maps"))).toContain('  F1@{ shape: rect, label: "Maps" }\n');
  });

  it("changes one line when a type changes", () => {
    const { source, map } = parse(Q3);
    const next = write(setNodeType(source, map, "N1", "feature"));
    expect(diffLines(Q3, next).added).toEqual(['  N1@{ shape: rect, label: "Ask Priya about tiered usage caps before the pricing review" }']);

    const classic = parse(block("flowchart TD", '  F1["Maps"]'));
    expect(write(setNodeType(classic.source, classic.map, "F1", "impact"))).toContain('  F1@{ shape: tri, label: "Maps" }\n');
  });

  it("adds a card as one line after the last node", () => {
    const { source, map } = parse(Q3);
    const next = write(addNode(source, map, { id: "F5", type: "feature", label: "Seat caps" }));
    const lines = next.split("\n");
    expect(lines[25]).toBe('  F5@{ shape: rect, label: "Seat caps" }');
    expect(lines.length).toBe(Q3.split("\n").length + 1);
    expect(() => addNode(source, map, { id: "F1", type: "feature", label: "x" })).toThrow();
  });

  it("adds a card and a first link to an empty map", () => {
    const empty = readFileSync("handoff/examples/empty/.syncrel/plan.md", "utf8");
    let { source, map } = parse(empty);
    source = addNode(source, map, { id: "G1", type: "goal", label: "Ship it" });
    ({ map } = parseMapBlock(source, findMermaidFence(source) ?? 0) as { map: NonNullable<ReturnType<typeof parseMapBlock>["map"]> });
    source = addNode(source, map, { id: "F1", type: "feature", label: "First feature" });
    ({ map } = parseMapBlock(source, findMermaidFence(source) ?? 0) as { map: NonNullable<ReturnType<typeof parseMapBlock>["map"]> });
    source = addEdge(source, map, { from: "G1", to: "F1", relation: "drives" });
    expect(write(source)).toContain(
      '```mermaid\nflowchart TD\n  G1@{ shape: circle, label: "Ship it" }\n  F1@{ shape: rect, label: "First feature" }\n\n  G1 --> F1\n```',
    );
  });

  it("adds a link as one line after the last link", () => {
    const { source, map } = parse(Q3);
    const next = write(addEdge(source, map, { from: "F2", to: "F3", relation: "blocks", text: "needs SSO" }));
    expect(diffLines(Q3, next)).toEqual({ removed: [], added: ["  F2 --x|needs SSO| F3"] });
  });

  it("removes one target from a fan-out line", () => {
    const { source, map } = parse(Q3);
    const edge = map.edges.find((candidate) => candidate.from === "I1" && candidate.to === "F2");
    const next = write(removeEdge(source, map, edge!));
    expect(diffLines(Q3, next)).toEqual({ removed: ["  I1 --> F1 & F2 & F3"], added: ["  I1 --> F1 & F3"] });
  });

  it("removes a line that holds only the removed link", () => {
    const { source, map } = parse(Q3);
    const edge = map.edges.find((candidate) => candidate.relation === "signal");
    const next = write(removeEdge(source, map, edge!));
    expect(next.split("\n")).toHaveLength(Q3.split("\n").length - 1);
    expect(next).not.toContain("R1 -.-> F1");
  });

  it("changes only the arrow when a link's relation changes", () => {
    const { source, map } = parse(Q3);
    const edge = map.edges.find((candidate) => candidate.relation === "blocks");
    const next = write(setEdgeRelation(source, map, edge!, "drives"));
    expect(diffLines(Q3, next)).toEqual({ removed: ["  F1 --x F4"], added: ["  F1 --> F4"] });
  });

  it("splits a fan-out line when one of its links changes relation", () => {
    const { source, map } = parse(Q3);
    const edge = map.edges.find((candidate) => candidate.from === "G1" && candidate.to === "A2");
    const next = write(setEdgeRelation(source, map, edge!, "blocks"));
    expect(next).toContain("  G1 --> A1\n  G1 --x A2\n");
  });

  it("adds a pin, then rewrites it in place", () => {
    const { source, map } = parse(Q3);
    const pinned = write(setPin(source, map, "F1", 412.4, 380.6));
    expect(diffLines(Q3, pinned)).toEqual({ removed: [], added: ["  %% @pos F1 412 381"] });
    const again = parse(pinned);
    const moved = write(setPin(again.source, again.map, "F1", 500, 380));
    expect(diffLines(pinned, moved)).toEqual({ removed: ["  %% @pos F1 412 381"], added: ["  %% @pos F1 500 380"] });
    const cleared = parse(moved);
    expect(write(removePin(cleared.source, cleared.map, "F1"))).toBe(Q3);
  });

  it("removes a card with its links and its pin, keeping the other cards on shared lines", () => {
    const pinned = parse(Q3);
    const text = write(setPin(pinned.source, pinned.map, "A2", 10, 20));
    const { source, map } = parse(text);
    const next = write(removeNode(source, map, "A2"));
    const mapText = next.slice(next.indexOf("```mermaid"), next.indexOf("## Cards"));
    expect(mapText).not.toMatch(/A2/);
    expect(next).toContain("  G1 --> A1\n");
    expect(parse(next).map.nodes).toHaveLength(11);
  });

  it("writes a new block that reads back the same", () => {
    const lines = writeMapBlock(
      [
        { id: "G1", type: "goal", label: "Grow" },
        { id: "F1", type: "feature", label: 'The "best" one' },
      ],
      [{ from: "G1", to: "F1", relation: "drives" }],
      [{ id: "F1", x: 10, y: 20 }],
    );
    const { map, issues } = parse(lines.join("\n") + "\n");
    expect(issues).toEqual([]);
    expect(map.nodes.map((node) => node.label)).toEqual(["Grow", 'The "best" one']);
    expect(map.edges).toHaveLength(1);
    expect(map.pins).toEqual([{ id: "F1", x: 10, y: 20, line: 7 }]);
  });

  it("keeps CRLF line endings when it edits", () => {
    const crlf = Q3.replace(/\n/g, "\r\n");
    const { source, map } = parse(crlf);
    const next = write(addNode(setNodeLabel(source, map, "G1", "Grow revenue"), map, { id: "F9", type: "feature", label: "New" }));
    expect(next.includes("\n") && !/[^\r]\n/.test(next)).toBe(true);
  });
});
