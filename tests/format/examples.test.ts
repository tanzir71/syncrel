// The example plans the viewer serves from public/examples/: every file reads and writes
// back byte for byte, and every edit Syncrel makes to them touches exactly one line.

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { parseLog } from "../../src/format/log";
import { findMermaidFence, parseMapBlock, setNodeLabel } from "../../src/format/mermaid";
import { parsePlan, setCardCell, setTaskState } from "../../src/format/plan";
import { parseReview } from "../../src/format/review";
import { parseRules } from "../../src/format/rules";
import { fromSource } from "../../src/format/source";
import { parseSpec } from "../../src/format/spec";
import type { FormatIssue, SourceText } from "../../src/format/types";
import { graphFromFolder } from "../../src/model/graph";

const ROOT = "public/examples";

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path.replaceAll("\\", "/")];
  });

const exampleFiles = walk(ROOT).filter((path) => path.includes("/.syncrel/"));
const plans = exampleFiles.filter((path) => path.endsWith("/.syncrel/plan.md"));
const read = (path: string): string => readFileSync(path, "utf8");

/** The path inside `.syncrel/`. */
const inner = (path: string): string => path.slice(path.indexOf("/.syncrel/") + "/.syncrel/".length);

const parseAny = (path: string, text: string): { source: SourceText; issues: FormatIssue[] } => {
  const name = inner(path);
  if (name === "plan.md") return parsePlan(text);
  if (name === "log.md") return parseLog(text);
  if (name === "review.md") return parseReview(text);
  if (name === "rules.md") return parseRules(text);
  if (name.startsWith("specs/")) return parseSpec(text, name);
  throw new Error(`No parser for ${path}`);
};

const changedLines = (before: string, after: string): number[] => {
  const a = before.split("\n");
  const b = after.split("\n");
  if (a.length !== b.length) return [-1];
  return a.flatMap((line, index) => (line === b[index] ? [] : [index + 1]));
};

describe("public examples", () => {
  it("are the handoff examples, byte for byte", () => {
    const handoff = walk("handoff/examples").map((path) => relative("handoff/examples", path).replaceAll("\\", "/"));
    const served = walk(ROOT).map((path) => relative(ROOT, path).replaceAll("\\", "/"));
    expect(served.sort()).toEqual(handoff.sort());
    for (const path of served) expect(read(`${ROOT}/${path}`)).toBe(read(`handoff/examples/${path}`));
    expect(exampleFiles).toHaveLength(10);
  });

  it.each(exampleFiles)("%s reads cleanly and writes back identical bytes, LF and CRLF", (path) => {
    const text = read(path);
    const parsed = parseAny(path, text);
    expect(parsed.issues).toEqual([]);
    expect(fromSource(parsed.source)).toBe(text);
    const crlf = text.replace(/\n/g, "\r\n");
    expect(fromSource(parseAny(path, crlf).source)).toBe(crlf);
  });

  it.each(plans)("%s: editing any cell changes exactly that cell's line", (path) => {
    const text = read(path);
    const plan = parsePlan(text);
    let edits = 0;
    for (const row of plan.cards?.rows ?? []) {
      for (const column of plan.cards?.columns ?? []) {
        if (column === "id") continue;
        const value = row.cells[column] ? "" : "edited";
        const next = fromSource(setCardCell(plan.source, plan, row.id, column, value));
        expect(changedLines(text, next), `${row.id}.${column}`).toEqual([row.line]);
        expect(parsePlan(next).cards?.rows.find((candidate) => candidate.id === row.id)?.cells[column]).toBe(value);
        edits += 1;
      }
    }
    expect(edits).toBe((plan.cards?.rows.length ?? 0) * ((plan.cards?.columns.length ?? 1) - 1));
  });

  it.each(plans)("%s: renaming any card changes exactly its map line", (path) => {
    const text = read(path);
    const source = parsePlan(text).source;
    const map = parseMapBlock(source, findMermaidFence(source) ?? 0).map;
    for (const node of map?.nodes ?? []) {
      const next = fromSource(setNodeLabel(source, map!, node.id, `${node.label} (renamed)`));
      expect(changedLines(text, next)).toEqual([node.line]);
      expect(parsePlan(next).map?.nodes.find((candidate) => candidate.id === node.id)?.label).toBe(`${node.label} (renamed)`);
    }
  });

  it.each(plans)("%s: ticking any task changes exactly its line", (path) => {
    const text = read(path);
    const plan = parsePlan(text);
    for (const task of plan.phases.flatMap((phase) => phase.tasks)) {
      const state = task.state === "done" ? "todo" : "done";
      const next = fromSource(setTaskState(plan.source, plan, task.id, state));
      expect(changedLines(text, next)).toEqual([task.line]);
    }
  });

  it.each(["q3-product-strategy", "trailmark", "empty"])("%s builds a graph with no issues", (name) => {
    const dir = `${ROOT}/${name}/.syncrel`;
    const files = Object.fromEntries(walk(dir).map((path) => [inner(path), read(path)]));
    const graph = graphFromFolder(files);
    expect(graph.issues).toEqual([]);
    expect(graph.cards.length).toBe(parsePlan(files["plan.md"]).map?.nodes.length);
  });
});
