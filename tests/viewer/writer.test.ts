import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { removeCard, setCardValue } from "../../src/model/edits";
import { applyEdit, createWriteQueue } from "../../src/viewer/edit/writer";
import { newCardLabel, quickAddNote, quickAddOptions } from "../../src/viewer/edit/quick-add";

const Q3 = readFileSync("public/examples/q3-product-strategy/.syncrel/plan.md", "utf8");

/** A folder in memory that counts its writes. */
const memory = (files: Record<string, string>) => {
  const writes: string[] = [];
  return {
    files,
    writes,
    async readFile(path: string) {
      return files[path] ?? null;
    },
    async writeFile(path: string, text: string) {
      writes.push(path);
      files[path] = text;
    },
  };
};

describe("the writer", () => {
  it("runs the edit on the file as it is now, and writes it", async () => {
    const folder = memory({ "plan.md": Q3 });
    const outcome = await applyEdit(folder, setCardValue("F2", "status", "active"));
    expect(outcome.status).toBe("saved");
    expect(folder.files["plan.md"]).toContain("| F2 | Inline spec polls | active |");
    expect(outcome).toMatchObject({ before: Q3 });
  });

  it("keeps an agent's write that landed first", async () => {
    const folder = memory({ "plan.md": Q3 });
    // The agent marks F3 done after the viewer showed the plan, before the person's edit lands.
    folder.files["plan.md"] = setCardValue("F3", "status", "done")(Q3);
    await applyEdit(folder, setCardValue("F2", "status", "active"));
    expect(folder.files["plan.md"]).toContain("| F3 | SSO for enterprise admins | done |");
    expect(folder.files["plan.md"]).toContain("| F2 | Inline spec polls | active |");
  });

  it("says so, and writes nothing, when the card is gone", async () => {
    const folder = memory({ "plan.md": removeCard("F2")(Q3) });
    const outcome = await applyEdit(folder, setCardValue("F2", "status", "active"));
    expect(outcome).toEqual({ status: "conflict", message: "plan.md changed while you were editing. Your change was not saved." });
    expect(folder.writes).toEqual([]);
  });

  it("skips the write when nothing changes, and reports a failed write in plain words", async () => {
    const folder = memory({ "plan.md": Q3 });
    expect(await applyEdit(folder, setCardValue("F2", "status", "planned"))).toEqual({ status: "unchanged" });
    expect(folder.writes).toEqual([]);
    const locked = {
      readFile: folder.readFile,
      writeFile: async () => {
        throw new DOMException("denied", "NotAllowedError");
      },
    };
    expect(await applyEdit(locked, setCardValue("F2", "status", "done"))).toEqual({
      status: "failed",
      message: "Syncrel couldn't save plan.md. Syncrel no longer has permission to change this folder.",
    });
    expect(await applyEdit({}, setCardValue("F2", "status", "done"))).toMatchObject({ status: "failed" });
  });

  it("runs writes one after another", async () => {
    const queue = createWriteQueue();
    const order: string[] = [];
    const slow = queue(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      order.push("first");
    });
    const fast = queue(async () => {
      order.push("second");
    });
    const failing = queue(async () => {
      throw new Error("no");
    });
    await Promise.all([slow, fast, failing.catch(() => undefined)]);
    await queue(async () => order.push("after a failure"));
    expect(order).toEqual(["first", "second", "after a failure"]);
  });
});

describe("typed quick-add", () => {
  it("offers only what comes next, with the link it writes", () => {
    const feature = quickAddOptions({ id: "F1", type: "feature" });
    expect(feature.map((option) => `${option.key} ${option.type} ${option.words}`)).toEqual([
      "D deliverable hands off to",
      "F feedback signal from",
      "N note annotates",
    ]);
    expect(feature[0].link).toEqual({ other: "F1", relation: "handoff", outgoing: false });
    expect(feature[1].link).toEqual({ other: "F1", relation: "signal", outgoing: true });
    expect(feature[2].link).toBeNull();
    expect(quickAddOptions({ id: "G1", type: "goal" })[0]).toMatchObject({ type: "actor", link: { other: "G1", relation: "drives", outgoing: false } });
    expect(quickAddOptions({ id: "N1", type: "note" })).toEqual([]);
  });

  it("says what the structure allows, in the design's words", () => {
    expect(quickAddNote("feature")).toBe("Impact Mapping allows these next. Goals and actors are added from above.");
    expect(quickAddNote("impact")).toBe("Impact Mapping allows these next. Goals are added from above.");
    expect(quickAddNote("goal")).toBe("Impact Mapping allows these next.");
    expect(newCardLabel("deliverable")).toBe("New deliverable");
  });
});
