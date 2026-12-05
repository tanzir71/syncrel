import { cp, mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { findPlanDir, readPlanFiles, shownPath } from "../../src/cli/folder";
import { USAGE, run } from "../../src/cli/main";

const EXAMPLES = join(process.cwd(), "public/examples");
const EXAMPLE = join(EXAMPLES, "q3-product-strategy/.syncrel");

const made: string[] = [];

const tempDir = async (): Promise<string> => {
  const dir = await mkdtemp(join(tmpdir(), "syncrel-cli-"));
  made.push(dir);
  return dir;
};

/** A temporary repo holding a copy of an example plan, the Q3 one unless named. */
const exampleRepo = async (name?: string): Promise<string> => {
  const dir = await tempDir();
  await cp(name ? join(EXAMPLES, name, ".syncrel") : EXAMPLE, join(dir, ".syncrel"), { recursive: true });
  return dir;
};

const syncrel = async (cwd: string, ...argv: string[]) => {
  let out = "";
  let err = "";
  const code = await run(argv, {
    cwd,
    out: (text) => (out += text),
    err: (text) => (err += text),
    now: () => new Date(2026, 11, 6, 9, 30),
  });
  return { code, out, err };
};

afterEach(async () => {
  await Promise.all(made.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("syncrel command line", () => {
  it("prints usage for help and for no command", async () => {
    const dir = await tempDir();
    expect(await syncrel(dir, "--help")).toEqual({ code: 0, out: USAGE, err: "" });
    expect((await syncrel(dir)).code).toBe(1);
    const unknown = await syncrel(dir, "launch");
    expect(unknown.code).toBe(1);
    expect(unknown.err).toContain("syncrel has no command called launch.");
    const badFlag = await syncrel(dir, "next", "--loud");
    expect(badFlag.code).toBe(1);
    expect(badFlag.err).toContain("--loud");
  });

  it("finds .syncrel/ from a folder deeper in the repo", async () => {
    const dir = await exampleRepo();
    const deep = join(dir, "src", "billing");
    await mkdir(deep, { recursive: true });
    expect(await findPlanDir(deep)).toBe(join(dir, ".syncrel"));
    const files = await readPlanFiles(join(dir, ".syncrel"));
    expect(Object.keys(files)).toEqual(expect.arrayContaining(["plan.md", "log.md", "review.md", "specs/SR-14-usage-billing.md"]));
    expect(shownPath(deep, join(dir, ".syncrel", "plan.md"))).toBe("../../.syncrel/plan.md");
    const result = await syncrel(deep, "next");
    expect(result.code).toBe(0);
    expect(result.out).toContain("Spec: ../../.syncrel/specs/SR-14-usage-billing.md");
  });

  it("says how to start when there is no plan", async () => {
    const dir = await tempDir();
    for (const command of ["next", "check", "review"]) {
      const result = await syncrel(dir, command);
      expect(result.code).toBe(1);
      expect(result.err).toContain("No .syncrel/plan.md here or in any folder above. Run syncrel init to start one.");
    }
  });

  it("next names the task under way with its phase, card, spec and done-when list", async () => {
    const dir = await exampleRepo();
    const result = await syncrel(dir, "next");
    expect(result.code).toBe(0);
    expect(result.out).toBe(
      [
        "Under way: 2.4 Invoice line items",
        "Phase: 2 Usage-based billing",
        "Card: F1 Usage-based billing",
        "Spec: .syncrel/specs/SR-14-usage-billing.md",
        "Done when:",
        "  [x] One invoice line per meter per workspace",
        "  [ ] Tiers prorate when a plan changes mid-cycle",
        "  [ ] Totals match the admin usage preview",
        "",
      ].join("\n"),
    );
    const json = JSON.parse((await syncrel(dir, "next", "--json")).out);
    expect(json).toMatchObject({
      underWay: true,
      task: { id: "2.4", title: "Invoice line items" },
      phase: { number: "2", name: "Usage-based billing" },
      card: { id: "F1", label: "Usage-based billing" },
      spec: ".syncrel/specs/SR-14-usage-billing.md",
    });
    expect(json.doneWhen).toHaveLength(3);
  });

  it("check lists warnings with their line and exits 1 only when a rule fails", async () => {
    const dir = await exampleRepo();
    const result = await syncrel(dir, "check");
    expect(result.code).toBe(0);
    expect(result.out).toContain("Q3 product strategy: 6 passed, 1 warning");
    expect(result.out).toContain("Warning: Every feature has a score");
    expect(result.out).toMatch(/\(\.syncrel\/plan\.md, line \d+\)/);
    const json = JSON.parse((await syncrel(dir, "check", "--json")).out);
    expect(json.counts).toEqual({ passed: 6, warnings: 1, failing: 0 });

    // A card that blocks itself fails the check.
    const planPath = join(dir, ".syncrel", "plan.md");
    const plan = await readFile(planPath, "utf8");
    await writeFile(planPath, plan.replace("  I2 --> F4", "  I2 --> F4\n  F2 --x F2"));
    const failing = await syncrel(dir, "check");
    expect(failing.code).toBe(1);
    expect(failing.out).toContain("Failing: Nothing blocks itself");
    expect(failing.out).toContain("blocks itself.");
  });

  it("done ticks a task in plan.md and names what comes next", async () => {
    const dir = await exampleRepo();
    const result = await syncrel(dir, "done", "2.4");
    expect(result.code).toBe(0);
    expect(result.out).toContain("Ticked 2.4 Invoice line items in plan.md.");
    expect(result.out).toContain("Its done-when list still has 2 open");
    expect(result.out).toContain("Next: 2.5 Admin usage preview.");
    expect(await readFile(join(dir, ".syncrel", "plan.md"), "utf8")).toMatch(/- \[x\] 2\.4 Invoice line items/);

    expect((await syncrel(dir, "done", "2.4")).out).toContain("2.4 Invoice line items was already done.");
    const unknown = await syncrel(dir, "done", "9.9");
    expect(unknown.code).toBe(1);
    expect(unknown.err).toContain("plan.md has no task 9.9.");
    const missing = await syncrel(dir, "done");
    expect(missing.code).toBe(1);
    expect(missing.err).toContain("Say which task: syncrel done 2.4");
  });

  it("log adds a session to the top of log.md", async () => {
    const dir = await exampleRepo();
    expect((await syncrel(dir, "log")).code).toBe(1);
    const result = await syncrel(dir, "log", "--did", "Wired invoice lines", "--next", "Proration", "--asked", "Round up?", "--by", "Claude");
    expect(result).toMatchObject({ code: 0, out: "Added a session by Claude to the top of log.md.\n" });
    const log = await readFile(join(dir, ".syncrel", "log.md"), "utf8");
    expect(log.split("\n").slice(0, 7)).toEqual([
      "# Session log",
      "",
      "## 2026-12-06 09:30 · Claude",
      "- Did: Wired invoice lines",
      "- Next: Proration",
      "- Asked: Round up?",
      "",
    ]);
    expect(log).toContain("## 2026-12-05 19:41 · Claude Code");
  });

  it("review lists open notes, or every note with --all", async () => {
    const dir = await exampleRepo();
    expect((await syncrel(dir, "review")).out).toBe("No open review notes.\n");
    const all = await syncrel(dir, "review", "--all");
    expect(all.out).toContain("[x] 2026-12-04 18:30 · Plan · Approved.");
    const json = JSON.parse((await syncrel(dir, "review", "--all", "--json")).out);
    expect(json[0]).toMatchObject({ done: true, subject: expect.any(String), text: expect.any(String) });
  });

  it.each([
    ["empty", "New plan: 7 passed", "plan.md has no tasks yet."],
    ["q3-product-strategy", "Q3 product strategy: 6 passed, 1 warning", "Under way: 2.4 Invoice line items"],
    ["trailmark", "Trailmark v2: 7 passed", "Next: 4.3 Cache eviction"],
  ])("reads the %s example", async (name, checked, upNext) => {
    const dir = await exampleRepo(name);
    const result = await syncrel(dir, "check");
    expect(result.code).toBe(0);
    expect(result.out.split("\n")[0]).toBe(checked);
    expect((await syncrel(dir, "next")).out).toContain(upNext);
  });

  it("init starts a plan once and leaves an existing one alone", async () => {
    const dir = await tempDir();
    const result = await syncrel(dir, "init", "--name", "Test plan");
    expect(result).toMatchObject({ code: 0, out: "Started .syncrel/ for Test plan: plan.md, log.md, review.md and rules.md.\n" });
    const plan = await readFile(join(dir, ".syncrel", "plan.md"), "utf8");
    expect(plan).toContain("# Test plan");
    expect((await syncrel(dir, "check")).code).toBe(0);
    expect((await syncrel(dir, "init")).out).toBe(".syncrel/plan.md is already here. Nothing was changed.\n");
    expect(await readFile(join(dir, ".syncrel", "plan.md"), "utf8")).toBe(plan);
  });
});
