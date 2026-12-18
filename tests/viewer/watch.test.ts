import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildGraph, graphFromFolder, parsePlanFolder, reparsePlanFolder } from "../../src/model/graph";
import { changedPaths } from "../../src/sources/github";
import { WRITING_WINDOW, createActivity } from "../../src/store/activity";

const DIR = "public/examples/q3-product-strategy/.syncrel";
const read = (path: string): string => readFileSync(`${DIR}/${path}`, "utf8");
const FILES = {
  "plan.md": read("plan.md"),
  "log.md": read("log.md"),
  "review.md": read("review.md"),
  "rules.md": read("rules.md"),
  "specs/SR-14-usage-billing.md": read("specs/SR-14-usage-billing.md"),
};

describe("agent activity", () => {
  it("calls two or more writes within 3 seconds of each other a burst, until it settles", () => {
    const activity = createActivity();
    expect(activity.writing(0)).toBe(false);
    activity.record(1000);
    expect(activity.writing(1000)).toBe(false);
    activity.record(2500);
    expect(activity.writing(2500)).toBe(true);
    activity.record(5000);
    expect(activity.writing(7900)).toBe(true);
    expect(activity.settlesAt()).toBe(5000 + WRITING_WINDOW);
    expect(activity.writing(8001)).toBe(false);
    activity.record(20_000);
    expect(activity.writing(20_000)).toBe(false);
  });
});

describe("changes between reads", () => {
  it("lists edited, added and removed files", () => {
    expect(changedPaths({ "plan.md": "a", "log.md": "b" }, { "plan.md": "a2", "rules.md": "c" })).toEqual(["log.md", "plan.md", "rules.md"]);
    expect(changedPaths(FILES, { ...FILES })).toEqual([]);
  });

  it("re-parses only what changed and gives the same graph as a full parse", () => {
    const before = parsePlanFolder(FILES);
    const plan = FILES["plan.md"].replace("| F2 | Inline spec polls | planned | later |", "| F2 | Inline spec polls | active | next |");
    const spec = "---\nid: SR-15\ncard: F2\nstatus: draft\n---\n\n# Inline spec polls\n";
    const after = { ...FILES, "plan.md": plan, "specs/SR-15-inline-polls.md": spec };
    delete (after as Record<string, string>)["log.md"];

    const updated = reparsePlanFolder(before, after, ["plan.md", "specs/SR-15-inline-polls.md", "log.md"]);
    expect(buildGraph(updated)).toEqual(graphFromFolder(after));
    expect(updated.log).toBeNull();
    expect(updated.review).toBe(before.review);
    expect(updated.specs?.find((item) => item.path === "specs/SR-14-usage-billing.md")).toBe(before.specs?.[0]);
    expect(buildGraph(updated).cards.find((card) => card.id === "F2")?.status).toBe("active");
  });
});
