import { describe, expect, it } from "vitest";
import {
  frontmatterRecord,
  frontmatterValue,
  parseFrontmatter,
  quoteIfNeeded,
  removeFrontmatterKey,
  setFrontmatterValue,
  unquote,
  writeFrontmatter,
} from "../../src/format/frontmatter";
import { describeIssue, fromSource, insertLines, removeLines, replaceLine, toSource } from "../../src/format/source";

const changedLines = (before: string, after: string): number[] => {
  const a = before.split("\n");
  const b = after.split("\n");
  const changed: number[] = [];
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) if (a[index] !== b[index]) changed.push(index + 1);
  return changed;
};

describe("source text", () => {
  it("gives back the same bytes for LF, CRLF, CR, mixed and missing final line breaks", () => {
    const samples = ["", "a", "a\n", "a\r\nb\r\n", "a\rb", "a\nb\r\nc\rd", "\n\n", "﻿---\r\nplan: x\r\n---\r\n"];
    for (const text of samples) expect(fromSource(toSource(text))).toBe(text);
  });

  it("uses the file's first line ending for new lines", () => {
    expect(toSource("a\r\nb").eol).toBe("\r\n");
    expect(toSource("a").eol).toBe("\n");
    const source = insertLines(toSource("a\r\nb\r\n"), 1, ["new"]);
    expect(fromSource(source)).toBe("a\r\nnew\r\nb\r\n");
  });

  it("keeps a missing final line break missing after an insert at the end", () => {
    expect(fromSource(insertLines(toSource("a\nb"), 2, ["c"]))).toBe("a\nb\nc");
  });

  it("replaces and removes single lines without touching the others", () => {
    const source = toSource("one\r\ntwo\r\nthree");
    expect(fromSource(replaceLine(source, 2, "TWO"))).toBe("one\r\nTWO\r\nthree");
    expect(fromSource(removeLines(source, 2))).toBe("one\r\nthree");
    expect(fromSource(removeLines(source, 3))).toBe("one\r\ntwo");
    expect(() => replaceLine(source, 4, "x")).toThrow(RangeError);
    expect(() => replaceLine(source, 1, "a\nb")).toThrow();
  });

  it("describes issues with the file and line", () => {
    expect(describeIssue({ file: "plan.md", line: 14, severity: "error", message: "Unknown arrow." })).toBe(
      "plan.md line 14: Unknown arrow.",
    );
  });
});

const PLAN = `---
plan: Q3 product strategy
repo: acme-app
framework: rice
owner-note: "Keep: this key"
updated: 2026-12-05T19:41:00+06:00
---

# Q3 product strategy
`;

describe("frontmatter", () => {
  it("reads keys in file order, unknown keys included", () => {
    const source = toSource(PLAN);
    const { frontmatter, issues } = parseFrontmatter(source, "plan.md");
    expect(issues).toEqual([]);
    expect(frontmatter?.entries.map((entry) => entry.key)).toEqual(["plan", "repo", "framework", "owner-note", "updated"]);
    expect(frontmatter?.startLine).toBe(1);
    expect(frontmatter?.endLine).toBe(7);
    expect(frontmatterValue(frontmatter, "owner-note")).toBe("Keep: this key");
    expect(frontmatterValue(frontmatter, "updated")).toBe("2026-12-05T19:41:00+06:00");
    expect(frontmatterRecord(frontmatter).plan).toBe("Q3 product strategy");
  });

  it("changes one line when a value changes, and keeps unknown keys", () => {
    const source = toSource(PLAN);
    const { frontmatter } = parseFrontmatter(source, "plan.md");
    const next = fromSource(setFrontmatterValue(source, frontmatter, "framework", "moscow"));
    expect(changedLines(PLAN, next)).toEqual([4]);
    expect(next).toContain("framework: moscow\n");
    expect(next).toContain('owner-note: "Keep: this key"');
  });

  it("returns the same text when the value is unchanged", () => {
    const source = toSource(PLAN);
    const { frontmatter } = parseFrontmatter(source, "plan.md");
    expect(setFrontmatterValue(source, frontmatter, "plan", "Q3 product strategy")).toBe(source);
  });

  it("adds a new key before the closing line", () => {
    const source = toSource(PLAN);
    const { frontmatter } = parseFrontmatter(source, "plan.md");
    const next = fromSource(setFrontmatterValue(source, frontmatter, "team", "Billing"));
    expect(next.split("\n").slice(5, 8)).toEqual(["updated: 2026-12-05T19:41:00+06:00", "team: Billing", "---"]);
  });

  it("adds frontmatter to a file that has none", () => {
    const source = toSource("# Notes\n");
    const { frontmatter } = parseFrontmatter(source, "plan.md");
    expect(frontmatter).toBeNull();
    expect(fromSource(setFrontmatterValue(source, frontmatter, "plan", "Notes"))).toBe("---\nplan: Notes\n---\n# Notes\n");
  });

  it("keeps CRLF line endings and the spacing before a value", () => {
    const text = "---\r\nplan:    Trailmark v2\r\nframework: rice\r\n---\r\n";
    const source = toSource(text);
    const { frontmatter } = parseFrontmatter(source, "plan.md");
    expect(fromSource(setFrontmatterValue(source, frontmatter, "plan", "Trailmark v3"))).toBe(
      "---\r\nplan:    Trailmark v3\r\nframework: rice\r\n---\r\n",
    );
  });

  it("removes a key's line", () => {
    const source = toSource(PLAN);
    const { frontmatter } = parseFrontmatter(source, "plan.md");
    const next = fromSource(removeFrontmatterKey(source, frontmatter, "repo"));
    expect(next).not.toContain("repo:");
    expect(next.split("\n")).toHaveLength(PLAN.split("\n").length - 1);
  });

  it("reports a missing closing line and lines that are not key: value", () => {
    const open = parseFrontmatter(toSource("---\nplan: x\n# Title\n"), "plan.md");
    expect(open.frontmatter).toBeNull();
    expect(open.issues[0]).toMatchObject({ line: 1, severity: "error" });
    const odd = parseFrontmatter(toSource("---\nplan: x\n- list item\n# comment\n\n---\n"), "plan.md");
    expect(odd.frontmatter?.entries).toHaveLength(1);
    expect(odd.issues).toHaveLength(1);
    expect(odd.issues[0]).toMatchObject({ line: 3, severity: "warning" });
  });

  it("reads a frontmatter that starts after a byte order mark", () => {
    const { frontmatter } = parseFrontmatter(toSource("﻿---\nid: SR-14\n---\n"), "spec.md");
    expect(frontmatterValue(frontmatter, "id")).toBe("SR-14");
  });

  it("quotes only values plain YAML would misread", () => {
    expect(quoteIfNeeded("Q3 product strategy")).toBe("Q3 product strategy");
    expect(quoteIfNeeded("2026-12-05T19:41:00+06:00")).toBe("2026-12-05T19:41:00+06:00");
    expect(quoteIfNeeded("Plan: B")).toBe('"Plan: B"');
    expect(quoteIfNeeded("yes")).toBe('"yes"');
    expect(quoteIfNeeded("")).toBe('""');
    expect(quoteIfNeeded('say "hi"')).toBe('say "hi"');
    expect(quoteIfNeeded('"hi"')).toBe('"\\"hi\\""');
    expect(unquote(quoteIfNeeded('"hi"'))).toBe('"hi"');
    expect(unquote("'it''s'")).toBe("it's");
    expect(writeFrontmatter([["id", "SR-15"], ["card", "F2"]])).toEqual(["---", "id: SR-15", "card: F2", "---"]);
  });
});
