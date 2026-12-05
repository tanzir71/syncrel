import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { addLogEntry, parseLog, writeNewLog } from "../../src/format/log";
import { addReviewNote, appendReviewNote, noteDate, noteSentence, parseReview, questionSubject, resolveReviewNote, writeNewReview } from "../../src/format/review";
import { DEFAULT_RULES, effectiveRules, parseRules, setRuleOn, writeDefaultRules } from "../../src/format/rules";
import { fromSource } from "../../src/format/source";
import { parseSpec, setSpecCheckbox, setSpecStatus, specCheckboxes, specPath, writeNewSpec } from "../../src/format/spec";

const Q3 = "handoff/examples/q3-product-strategy/.syncrel";
const TRAILMARK = "handoff/examples/trailmark/.syncrel";
const read = (path: string): string => readFileSync(path, "utf8");
const SPEC = read(`${Q3}/specs/SR-14-usage-billing.md`);

const changed = (before: string, after: string): number[] => {
  const a = before.split("\n");
  const b = after.split("\n");
  expect(b.length).toBe(a.length);
  return a.flatMap((line, index) => (line === b[index] ? [] : [index + 1]));
};

describe("spec files", () => {
  it("reads the frontmatter, title and body", () => {
    const spec = parseSpec(SPEC, "specs/SR-14-usage-billing.md");
    expect(spec.issues).toEqual([]);
    expect(spec).toMatchObject({ id: "SR-14", card: "F1", status: "active", title: "Usage-based billing", bodyLine: 6 });
    expect(spec.body.startsWith("# Usage-based billing\n\n## Problem\n")).toBe(true);
    expect(spec.body.endsWith("Prepaid credit bundles. Per-seat discounts.\n")).toBe(true);
  });

  it("finds the checkboxes outside code blocks", () => {
    const spec = parseSpec(SPEC, "specs/SR-14-usage-billing.md");
    const boxes = specCheckboxes(spec);
    expect(boxes.map((box) => box.text)).toEqual([
      "Admins see projected usage before the invoice closes",
      "Usage events export to the finance team as CSV",
      "Existing seat contracts keep their price until renewal",
    ]);
    expect(boxes.every((box) => !box.done)).toBe(true);
    const next = fromSource(setSpecCheckbox(spec.source, boxes[1].line, true));
    expect(changed(SPEC, next)).toEqual([boxes[1].line]);
  });

  it("changes the status line only", () => {
    const spec = parseSpec(SPEC, "specs/SR-14-usage-billing.md");
    const next = fromSource(setSpecStatus(spec, "done"));
    expect(changed(SPEC, next)).toEqual([4]);
    expect(next.split("\n")[3]).toBe("status: done");
  });

  it("warns about an unknown status and a missing card", () => {
    const spec = parseSpec("---\nid: SR-1\nstatus: shipped\n---\n# X\n", "specs/SR-1.md");
    expect(spec.status).toBeUndefined();
    expect(spec.issues.map((found) => [found.line, found.severity])).toEqual([
      [3, "warning"],
      [1, "warning"],
    ]);
  });

  it("names and writes new specs that read back", () => {
    expect(specPath("SR-15", "Shareable trip plans")).toBe("specs/SR-15-shareable-trip-plans.md");
    expect(specPath("SR-16", "Café: offline sync for the whole region")).toBe("specs/SR-16-cafe-offline-sync-for.md");
    const spec = parseSpec(writeNewSpec({ id: "SR-15", card: "F2", title: "Shareable trip plans" }), "specs/SR-15.md");
    expect(spec).toMatchObject({ id: "SR-15", card: "F2", status: "planned", title: "Shareable trip plans", issues: [] });
  });
});

describe("log.md", () => {
  it("reads entries, newest first, with labelled items", () => {
    const log = parseLog(read(`${Q3}/log.md`));
    expect(log.issues).toEqual([]);
    expect(log.entries.map((entry) => [entry.date, entry.author])).toEqual([
      ["2026-12-05 19:41", "Claude Code"],
      ["2026-12-05 15:10 to 16:02", "Claude Code"],
      ["2026-12-04 22:10", "Codex"],
      ["2026-12-04 18:30", "You"],
    ]);
    expect(log.entries[0].items.map((item) => item.label)).toEqual(["Did", "Next", "Asked"]);
    expect(log.entries[0].items[2].text).toBe("Round partial units up or down?");
  });

  it("adds an entry at the top without touching the others", () => {
    const text = read(`${TRAILMARK}/log.md`);
    const log = parseLog(text);
    const next = fromSource(
      addLogEntry(log, { date: "2026-12-05 20:10", author: "You", items: [{ label: "Did", text: "Answered 4.3." }] }),
    );
    expect(next).toBe(`# Session log\n\n## 2026-12-05 20:10 · You\n- Did: Answered 4.3.\n\n${text.slice("# Session log\n\n".length)}`);
    expect(parseLog(next).entries).toHaveLength(2);
  });

  it("adds the first entry to a new log", () => {
    const log = parseLog(writeNewLog());
    const next = fromSource(addLogEntry(log, { date: "2026-12-05 09:00", author: "Codex", items: [{ label: "Did", text: "Started." }] }));
    expect(next).toBe("# Session log\n\n## 2026-12-05 09:00 · Codex\n- Did: Started.\n");
  });
});

describe("review.md", () => {
  it("reads notes with their subject, text and reply", () => {
    const review = parseReview(read(`${Q3}/review.md`));
    expect(review.issues).toEqual([]);
    expect(review.notes).toHaveLength(2);
    expect(review.notes[0]).toMatchObject({
      done: true,
      date: "2026-12-04 18:30",
      subject: "F4 Linear-ready engineering export",
      text: "Send back: Sequence it after usage-based billing; it needs the meter data.",
      reply: "added F1 --x F4 and moved F4 to next.",
      line: 4,
    });
    expect(review.notes[1]).toMatchObject({ subject: "Plan", text: "Approved.", reply: "started phase 1." });
  });

  it("adds the first note after the intro", () => {
    const text = read(`${TRAILMARK}/review.md`);
    expect(writeNewReview()).toBe(text);
    const review = parseReview(text);
    expect(review.notes).toEqual([]);
    const next = fromSource(
      addReviewNote(review, { date: "2026-12-05 19:58", subject: "F2 Shareable trip plans", text: "Send back: Where does 280 come from?" }),
    );
    expect(next).toBe(`${text}\n- [ ] 2026-12-05 19:58 · F2 Shareable trip plans · Send back: Where does 280 come from?\n`);
    expect(parseReview(next).notes[0]).toMatchObject({ done: false, subject: "F2 Shareable trip plans" });
  });

  it("adds a note above the others, newest first", () => {
    const text = read(`${Q3}/review.md`);
    const review = parseReview(text);
    const next = fromSource(addReviewNote(review, { date: "2026-12-05 20:02", subject: "Question 2.4", text: "Answer: Round up." }));
    const lines = next.split("\n");
    expect(lines[3]).toBe("- [ ] 2026-12-05 20:02 · Question 2.4 · Answer: Round up.");
    expect(lines.slice(4).join("\n")).toBe(text.split("\n").slice(3).join("\n"));
  });

  it("answers a question in the file's own text, making the file when there is none", () => {
    const note = { date: "2026-12-05 20:02", subject: questionSubject("2.4", "Round partial units up or down?"), text: "Answer: Round up." };
    expect(note.subject).toBe("Question 2.4");
    expect(questionSubject(undefined, "Which unit first?")).toBe("Question: Which unit first?");
    expect(appendReviewNote("", note)).toBe(`${writeNewReview()}\n- [ ] 2026-12-05 20:02 · Question 2.4 · Answer: Round up.\n`);
    const crlf = read(`${Q3}/review.md`).replace(/\r?\n/g, "\r\n");
    const answered = appendReviewNote(crlf, note);
    expect(answered.split("\r\n")[3]).toBe("- [ ] 2026-12-05 20:02 · Question 2.4 · Answer: Round up.");
    expect(answered.replace("- [ ] 2026-12-05 20:02 · Question 2.4 · Answer: Round up.\r\n", "")).toBe(crlf);
  });

  it("writes the date as review.md and log.md do, in local time", () => {
    expect(noteDate(new Date(2026, 11, 6, 9, 5))).toBe("2026-12-06 09:05");
  });

  it("keeps a note on one line, ending in a full stop", () => {
    expect(noteSentence("Round up")).toBe("Round up.");
    expect(noteSentence("  Keep impact at 3\nfor finance teams  ")).toBe("Keep impact at 3 for finance teams.");
    expect(noteSentence("Why not both?")).toBe("Why not both?");
  });

  it("marks a note done with what was done, changing only its line", () => {
    const text = `${writeNewReview()}\n- [ ] 2026-12-05 19:58 · F2 Shareable trip plans · Send back: Where does 280 come from?\n- [x] 2026-12-04 18:30 · Plan · Approved. done: started phase 1.\n`;
    const review = parseReview(text);
    const next = fromSource(resolveReviewNote(review.source, review.notes[0], "  Took it from the 2025 survey;\nsee the spec. "));
    expect(changed(text, next)).toEqual([4]);
    expect(next.split("\n")[3]).toBe(
      "- [x] 2026-12-05 19:58 · F2 Shareable trip plans · Send back: Where does 280 come from? done: Took it from the 2025 survey; see the spec.",
    );
    expect(parseReview(next).notes[0]).toMatchObject({ done: true, text: "Send back: Where does 280 come from?", reply: "Took it from the 2025 survey; see the spec." });
    // A second reply replaces the first.
    const again = fromSource(resolveReviewNote(review.source, review.notes[1], "started phase 2."));
    expect(again.split("\n")[4]).toBe("- [x] 2026-12-04 18:30 · Plan · Approved. done: started phase 2.");
    expect(() => resolveReviewNote(review.source, { line: 1 }, "x")).toThrow("Line 1 of review.md is not a note.");
  });
});

describe("rules.md", () => {
  it("reads which rules are on", () => {
    const rules = parseRules(read(`${Q3}/rules.md`));
    expect(rules.issues).toEqual([]);
    expect(rules.rules.map((rule) => rule.id)).toEqual(DEFAULT_RULES.map((rule) => rule.id));
    expect(rules.rules.filter((rule) => !rule.on).map((rule) => rule.id)).toEqual(["musts-fit-capacity"]);
    expect(rules.rules[0]).toMatchObject({ label: "Every feature traces back to a goal", line: 2 });
  });

  it("writes the defaults exactly like the example file", () => {
    expect(writeDefaultRules()).toBe(read(`${Q3}/rules.md`));
    expect(writeDefaultRules()).toBe(read(`${TRAILMARK}/rules.md`));
  });

  it("fills in default rules a file does not list", () => {
    expect(effectiveRules(null).map((rule) => rule.on)).toEqual(DEFAULT_RULES.map((rule) => rule.on));
    const partial = parseRules("# Plan rules\n- [ ] specs-exist · Specs named in plan.md exist\n");
    const rules = effectiveRules(partial);
    expect(rules).toHaveLength(DEFAULT_RULES.length);
    expect(rules[0]).toMatchObject({ id: "specs-exist", on: false, line: 2 });
  });

  it("turns one rule on with a one-line change", () => {
    const text = read(`${Q3}/rules.md`);
    const rules = parseRules(text);
    const next = fromSource(setRuleOn(rules.source, rules.rules[7], true));
    expect(changed(text, next)).toEqual([9]);
    expect(next.split("\n")[8]).toBe("- [x] musts-fit-capacity · Musts fit in about 60% of the time you have");
  });

  it("warns about bad and repeated rule ids", () => {
    const rules = parseRules("# Plan rules\n- [x] Every Feature · label\n- [x] no-self-block · a\n- [ ] no-self-block · b\n");
    expect(rules.rules).toHaveLength(1);
    expect(rules.issues.map((found) => found.line)).toEqual([2, 4]);
  });
});

describe("byte-for-byte round trips", () => {
  const files: [string, (text: string) => { source: Parameters<typeof fromSource>[0] }][] = [
    [`${Q3}/log.md`, (text) => parseLog(text)],
    [`${Q3}/review.md`, (text) => parseReview(text)],
    [`${Q3}/rules.md`, (text) => parseRules(text)],
    [`${Q3}/specs/SR-14-usage-billing.md`, (text) => parseSpec(text, "specs/SR-14-usage-billing.md")],
    [`${TRAILMARK}/log.md`, (text) => parseLog(text)],
    [`${TRAILMARK}/review.md`, (text) => parseReview(text)],
    [`${TRAILMARK}/rules.md`, (text) => parseRules(text)],
  ];
  it.each(files)("%s reads and writes back the same bytes, LF and CRLF", (path, parse) => {
    const text = read(path);
    expect(fromSource(parse(text).source)).toBe(text);
    const crlf = text.replace(/\n/g, "\r\n");
    expect(fromSource(parse(crlf).source)).toBe(crlf);
  });
});
