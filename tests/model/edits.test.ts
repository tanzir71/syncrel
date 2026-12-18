import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parsePlan } from "../../src/format/plan";
import {
  EditConflict,
  addCard,
  linkCards,
  nextCardId,
  removeCard,
  renameCard,
  setCardType,
  setCardValue,
  unlinkCards,
} from "../../src/model/edits";

const Q3 = readFileSync("public/examples/q3-product-strategy/.syncrel/plan.md", "utf8");
const EMPTY = readFileSync("public/examples/empty/.syncrel/plan.md", "utf8");

/** The lines that differ, as "-old" and "+new", in file order (a plain LCS diff). */
const diff = (before: string, after: string): string[] => {
  const a = before.split("\n");
  const b = after.split("\n");
  const lcs = a.map(() => new Array<number>(b.length + 1).fill(0));
  lcs.push(new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i -= 1)
    for (let j = b.length - 1; j >= 0; j -= 1) lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
  const out: string[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      i += 1;
      j += 1;
    } else if (i < a.length && (j === b.length || lcs[i + 1][j] >= lcs[i][j + 1])) out.push(`-${a[i++]}`);
    else out.push(`+${b[j++]}`);
  }
  return out;
};

describe("plan edits", () => {
  it("sets one cell of one row", () => {
    expect(diff(Q3, setCardValue("F2", "status", "active")(Q3))).toEqual([
      "-| F2 | Inline spec polls | planned | later | | 5500 | 1 | 80% | 12 | $45k | | | | |",
      "+| F2 | Inline spec polls | active | later | | 5500 | 1 | 80% | 12 | $45k | | | | |",
    ]);
    expect(diff(Q3, setCardValue("F3", "reach", "800")(Q3))).toHaveLength(2);
    expect(setCardValue("F2", "status", "planned")(Q3)).toBe(Q3);
  });

  it("renames a card on its map line and in the table", () => {
    expect(diff(Q3, renameCard("F2", "Inline polls")(Q3))).toEqual([
      '-  F2@{ shape: rect, label: "Inline spec polls" }',
      '+  F2@{ shape: rect, label: "Inline polls" }',
      "-| F2 | Inline spec polls | planned | later | | 5500 | 1 | 80% | 12 | $45k | | | | |",
      "+| F2 | Inline polls | planned | later | | 5500 | 1 | 80% | 12 | $45k | | | | |",
    ]);
  });

  it("changes a card's type on its map line only", () => {
    expect(diff(Q3, setCardType("F3", "deliverable")(Q3))).toEqual([
      '-  F3@{ shape: rect, label: "SSO for enterprise admins" }',
      '+  F3@{ shape: hex, label: "SSO for enterprise admins" }',
    ]);
  });

  it("adds a card with the next ID, its row and its link", () => {
    const added = addCard("feature", "Seat caps", { other: "I1", relation: "drives", outgoing: false });
    const after = added.edit(Q3);
    expect(added.id()).toBe("F5");
    const plan = parsePlan(after);
    expect(plan.map?.nodes.find((node) => node.id === "F5")).toMatchObject({ label: "Seat caps", type: "feature" });
    expect(plan.map?.edges.some((edge) => edge.from === "I1" && edge.to === "F5" && edge.relation === "drives")).toBe(true);
    expect(plan.cards?.rows.some((row) => row.id === "F5")).toBe(true);
    expect(diff(Q3, after).every((line) => line.startsWith("+"))).toBe(true);
  });

  it("adds the first card to an empty plan", () => {
    const added = addCard("goal", "Grow revenue");
    const plan = parsePlan(added.edit(EMPTY));
    expect(added.id()).toBe("G1");
    expect(plan.map?.nodes.map((node) => node.id)).toEqual(["G1"]);
    expect(plan.cards?.rows.map((row) => row.id)).toEqual(["G1"]);
  });

  it("links and unlinks cards one line at a time", () => {
    const linked = linkCards("F3", "F4", "blocks")(Q3);
    expect(diff(Q3, linked)).toEqual(["+  F3 --x F4"]);
    expect(linkCards("F3", "F4", "blocks")(linked)).toBe(linked);
    expect(unlinkCards("F3", "F4", "blocks")(linked)).toBe(Q3);
    expect(diff(Q3, unlinkCards("F1", "F4", "blocks")(Q3))).toEqual(["-  F1 --x F4"]);
  });

  it("removes a card with its links and row", () => {
    const after = removeCard("R1")(Q3);
    const plan = parsePlan(after);
    expect(plan.map?.nodes.some((node) => node.id === "R1")).toBe(false);
    expect(plan.map?.edges.some((edge) => edge.from === "R1" || edge.to === "R1")).toBe(false);
    expect(plan.cards?.rows.some((row) => row.id === "R1")).toBe(false);
    expect(diff(Q3, after).every((line) => line.startsWith("-"))).toBe(true);
  });

  it("refuses an edit whose card is gone, so the writer can say so", () => {
    const withoutF2 = removeCard("F2")(Q3);
    expect(() => setCardValue("F2", "status", "done")(withoutF2)).toThrow(EditConflict);
    expect(() => renameCard("F2", "x")(withoutF2)).toThrow(EditConflict);
    expect(() => unlinkCards("I1", "F2", "drives")(withoutF2)).toThrow(EditConflict);
    expect(() => addCard("deliverable", "x", { other: "F2", relation: "handoff", outgoing: false }).edit(withoutF2)).toThrow(EditConflict);
  });

  it("counts IDs up per type letter", () => {
    const plan = parsePlan(Q3);
    expect(nextCardId(plan, "feature")).toBe("F5");
    expect(nextCardId(plan, "note")).toBe("N2");
    expect(nextCardId(plan, "impact")).toBe("I3");
    expect(nextCardId(parsePlan(EMPTY), "actor")).toBe("A1");
  });
});
