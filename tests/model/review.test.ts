import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { graphFromFolder } from "../../src/model/graph";
import { absorb, acknowledge, describeFileChange, describePlanChange, itemCards, noteSubject, reviewItems, snapshotOf } from "../../src/model/review";
import { agentChange, agentLogEntry } from "../support/agent-change";

const DIR = "handoff/examples/q3-product-strategy/.syncrel";
const PLAN = readFileSync(`${DIR}/plan.md`, "utf8");
const LOG = readFileSync(`${DIR}/log.md`, "utf8");
const BEFORE = graphFromFolder({ "plan.md": PLAN, "log.md": LOG });
const AFTER = graphFromFolder({ "plan.md": agentChange(PLAN), "log.md": LOG });

const summary = (items: ReturnType<typeof reviewItems>) =>
  items.map((item) => {
    if (item.kind === "card-added") return [item.key, item.kind, item.card.label];
    if (item.kind === "card-changed") return [item.key, item.kind, item.changes.map((change) => `${change.field} ${change.before} → ${change.after}`).join(", ")];
    if (item.kind === "card-removed") return [item.key, item.kind, item.before.label];
    return [item.kind, `${item.link.from} ${item.link.relation} ${item.link.to}`];
  });

describe("changed since you looked", () => {
  it("lists new cards, new links, then changed cards", () => {
    const items = reviewItems(snapshotOf(BEFORE), AFTER);
    expect(summary(items)).toEqual([
      ["card:D2", "card-added", "Usage preview in admin console"],
      ["link-added", "F1 handoff D2"],
      ["card:F4", "card-changed", "impact 3 → 2"],
    ]);
    expect(items.map(itemCards)).toEqual([["D2"], ["F1", "D2"], ["F4"]]);
    expect(reviewItems(snapshotOf(AFTER), AFTER)).toEqual([]);
  });

  it("acknowledges one change at a time, or all of them", () => {
    const seen = snapshotOf(BEFORE);
    const items = reviewItems(seen, AFTER);
    const afterOne = acknowledge(seen, AFTER, new Set([items[0].key]));
    expect(summary(reviewItems(afterOne, AFTER)).map((row) => row[0])).toEqual(["link-added", "card:F4"]);
    const afterLink = acknowledge(afterOne, AFTER, new Set([items[1].key]));
    expect(summary(reviewItems(afterLink, AFTER))).toEqual([["card:F4", "card-changed", "impact 3 → 2"]]);
    expect(reviewItems(acknowledge(seen, AFTER, "all"), AFTER)).toEqual([]);
  });

  it("lists removed cards and links, and acknowledging puts the snapshot in step", () => {
    const seen = snapshotOf(AFTER);
    const items = reviewItems(seen, BEFORE);
    expect(summary(items)).toEqual([
      ["card:F4", "card-changed", "impact 2 → 3"],
      ["card:D2", "card-removed", "Usage preview in admin console"],
      ["link-removed", "F1 handoff D2"],
    ]);
    expect(reviewItems(acknowledge(seen, BEFORE, new Set(items.map((item) => item.key))), BEFORE)).toEqual([]);
  });

  it("takes in the person's own edits without hiding the agent's", () => {
    // The agent lowered F4's impact; then the person renamed F4 and added a note in Syncrel.
    const seen = snapshotOf(BEFORE);
    const mine = graphFromFolder({
      "plan.md": agentChange(PLAN)
        .replace("| F4 | Linear-ready engineering export |", "| F4 | Linear export |")
        .replace('F4@{ shape: rect, label: "Linear-ready engineering export" }', 'F4@{ shape: rect, label: "Linear export" }'),
    });
    const absorbed = absorb(seen, AFTER, mine);
    expect(summary(reviewItems(absorbed, mine))).toEqual([
      ["card:D2", "card-added", "Usage preview in admin console"],
      ["link-added", "F1 handoff D2"],
      ["card:F4", "card-changed", "impact 3 → 2"],
    ]);
  });

  it("names what a Send back note is about: the card, the link, or the plan", () => {
    const items = reviewItems(snapshotOf(BEFORE), AFTER);
    expect(noteSubject([items[0]], AFTER)).toBe("D2 Usage preview in admin console");
    expect(noteSubject([items[1]], AFTER)).toBe("Link from Usage-based billing to Usage preview in admin console");
    expect(noteSubject([items[2]], AFTER)).toBe("F4 Linear-ready engineering export");
    expect(noteSubject(items, AFTER)).toBe("Plan");
    const removed = reviewItems(snapshotOf(AFTER), BEFORE).find((item) => item.kind === "card-removed");
    expect(removed && noteSubject([removed], BEFORE)).toBe("D2 Usage preview in admin console");
  });

    it("says what each file change did, in a few words", () => {
    expect(describePlanChange(BEFORE, AFTER)).toBe("added a deliverable and a link, re-scored Linear-ready engineering export");
    expect(describePlanChange(AFTER, BEFORE)).toBe("re-scored Linear-ready engineering export, removed Usage preview in admin console and a link");
    const started = graphFromFolder({ "plan.md": PLAN.replace("- [ ] 2.5 Admin usage preview", "- [~] 2.5 Admin usage preview").replace("- [~] 2.4 Invoice line items", "- [x] 2.4 Invoice line items") });
    expect(describePlanChange(BEFORE, started)).toBe("finished 2.4, started 2.5");
    expect(describePlanChange(BEFORE, BEFORE)).toBe("edited the plan");

    const logged = graphFromFolder({ "plan.md": PLAN, "log.md": agentLogEntry(LOG) });
    expect(describeFileChange("log.md", BEFORE, logged)).toBe("session notes and next step");
    expect(describeFileChange("rules.md", BEFORE, BEFORE)).toBe("changed the plan rules");
    expect(describeFileChange("specs/SR-14-usage-billing.md", BEFORE, BEFORE)).toBe("wrote spec SR-14-usage-billing");
  });
});
