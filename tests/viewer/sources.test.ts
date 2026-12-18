import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parsePlan, planFromMermaid } from "../../src/format/plan";
import { graphFromFolder } from "../../src/model/graph";
import { folderLabel, planFromFiles } from "../../src/sources/drop";
import { exampleName, exampleSource } from "../../src/sources/example";
import { branchFromHead, folderSource, resolvePlanDirectory } from "../../src/sources/folder";
import { githubSource } from "../../src/sources/github";
import { findPlanFolder, planFileName, planFilesIn } from "../../src/sources/plan-files";
import { NO_PLAN_HERE, PlanSourceError, describeSourceError } from "../../src/sources/types";

const DIR = "public/examples/q3-product-strategy/.syncrel";
const PLAN = readFileSync(`${DIR}/plan.md`, "utf8");
const SPEC = readFileSync(`${DIR}/specs/SR-14-usage-billing.md`, "utf8");

describe("planFromMermaid", () => {
  it("turns a dropped diagram into a plan whose map is the diagram", () => {
    const text = planFromMermaid("billing", "flowchart LR\n  G1@{ shape: circle, label: \"Grow\" }\n  F1[Meter usage]\n  G1 --> F1\n");
    const plan = parsePlan(text);
    expect(plan.issues).toEqual([]);
    expect(plan.plan).toBe("billing");
    expect(plan.framework).toBe("none");
    expect(plan.map?.direction).toBe("LR");
    expect(plan.map?.nodes.map((node) => [node.id, node.type])).toEqual([
      ["G1", "goal"],
      ["F1", "feature"],
    ]);
    expect(plan.map?.edges).toHaveLength(1);
  });

  it("adds a header when the diagram has none, and reads a Mermaid title", () => {
    const text = planFromMermaid("x", "---\ntitle: Q3 bets\n---\n```mermaid\nA1([Admins]) --> I1{{Faster upgrades}}\n```\n");
    const plan = parsePlan(text);
    expect(plan.plan).toBe("Q3 bets");
    expect(plan.map?.direction).toBe("TD");
    expect(plan.map?.nodes.map((node) => node.id)).toEqual(["A1", "I1"]);
    expect(planFromMermaid("y", "\r\n%% a note\r\ngraph TD\r\n  A --> B\r\n")).toContain("```mermaid\n%% a note\ngraph TD\n  A --> B\n```");
  });
});

describe("plan files in a folder", () => {
  const paths = [
    "acme-app/README.md",
    "acme-app/docs/plan.md",
    "acme-app/.syncrel/plan.md",
    "acme-app/.syncrel/log.md",
    "acme-app/.syncrel/notes.txt",
    "acme-app/.syncrel/specs/SR-14-usage-billing.md",
    "acme-app/.syncrel/specs/deep/x.md",
    "acme-app/src/index.ts",
  ];

  it("prefers the .syncrel folder, then the shallowest plan.md", () => {
    expect(findPlanFolder(paths)).toBe("acme-app/.syncrel/");
    expect(findPlanFolder(["a/b/plan.md", "a/plan.md"])).toBe("a/");
    expect(findPlanFolder(["PLAN.md"])).toBe("");
    expect(findPlanFolder(["a/README.md"])).toBeNull();
  });

  it("keeps only the files Syncrel reads", () => {
    expect(planFilesIn(paths, "acme-app/.syncrel/")).toEqual({
      "plan.md": "acme-app/.syncrel/plan.md",
      "log.md": "acme-app/.syncrel/log.md",
      "specs/SR-14-usage-billing.md": "acme-app/.syncrel/specs/SR-14-usage-billing.md",
    });
    expect(planFileName("PLAN.md")).toBe("plan.md");
    expect(planFileName("specs/a.md")).toBe("specs/a.md");
    expect(planFileName("notes.md")).toBeNull();
    expect(folderLabel("acme-app/.syncrel/")).toBe("acme-app");
    expect(folderLabel(".syncrel/")).toBeUndefined();
    expect(folderLabel("plans/")).toBe("plans");
  });

  it("reads dropped files: a folder, a single PLAN.md, or a Mermaid file", async () => {
    const file = (text: string, name = "f") => new File([text], name);
    const folder = await planFromFiles([
      { path: "acme-app/.syncrel/plan.md", file: file(PLAN) },
      { path: "acme-app/.syncrel/specs/SR-14-usage-billing.md", file: file(SPEC) },
      { path: "acme-app/.syncrel/README.md", file: file("ignored") },
    ]);
    expect(folder.folder).toBe("acme-app/.syncrel/");
    expect(Object.keys(folder.files).sort()).toEqual(["plan.md", "specs/SR-14-usage-billing.md"]);
    expect(graphFromFolder(folder.files).cards).toHaveLength(12);

    expect((await planFromFiles([{ path: "PLAN.md", file: file(PLAN) }])).files["plan.md"]).toBe(PLAN);
    const mermaid = await planFromFiles([{ path: "roadmap.mmd", file: file("flowchart TD\n  A --> B\n") }]);
    expect(parsePlan(mermaid.files["plan.md"]).plan).toBe("roadmap");
    await expect(planFromFiles([{ path: "a/notes.md", file: file("x") }, { path: "a/b.md", file: file("y") }])).rejects.toThrow(NO_PLAN_HERE);
  });
});

/** A small in-memory stand-in for a File System Access directory. */
type Tree = { [name: string]: string | Tree };
const directory = (name: string, tree: Tree): FileSystemDirectoryHandle => {
  const notFound = () => new DOMException("Not found", "NotFoundError");
  const handle = {
    kind: "directory",
    name,
    async getDirectoryHandle(child: string) {
      const value = tree[child];
      if (typeof value !== "object") throw notFound();
      return directory(child, value);
    },
    async getFileHandle(child: string) {
      const value = tree[child];
      if (typeof value !== "string") throw notFound();
      // The change time follows the length, so an edit that changes the length "touches" the file.
      return { kind: "file", name: child, getFile: async () => new File([value], child, { lastModified: value.length }) };
    },
    async *values() {
      for (const [child, value] of Object.entries(tree)) {
        yield typeof value === "string" ? await handle.getFileHandle(child) : directory(child, value);
      }
    },
  };
  return handle as unknown as FileSystemDirectoryHandle;
};

describe("FolderSource", () => {
  const repo = directory("acme-app", {
    ".git": { HEAD: "ref: refs/heads/main\n" },
    ".syncrel": { "plan.md": PLAN, "log.md": "# Session log\n", "notes.txt": "x", specs: { "SR-14-usage-billing.md": SPEC, "draft.txt": "x" } },
    src: { "index.ts": "" },
  });

  it("finds the plan in the repo root, in .syncrel itself, or in a folder with plan.md", async () => {
    expect((await resolvePlanDirectory(repo)).plan.name).toBe(".syncrel");
    expect((await resolvePlanDirectory(directory(".syncrel", { "plan.md": PLAN }))).root).toBeNull();
    expect((await resolvePlanDirectory(directory("plans", { "plan.md": PLAN }))).plan.name).toBe("plans");
    await expect(resolvePlanDirectory(directory("empty", { src: {} }))).rejects.toThrow(NO_PLAN_HERE);
  });

  it("reads the plan files with the repo name and branch", async () => {
    const source = await folderSource(repo);
    expect(source.info).toEqual({ kind: "folder", repo: "acme-app", branch: "main", readOnly: false });
    const files = await source.read();
    expect(Object.keys(files).sort()).toEqual(["log.md", "plan.md", "specs/SR-14-usage-billing.md"]);
    expect(files["plan.md"]).toBe(PLAN);
    expect(await source.refresh()).toEqual([]);
    expect(branchFromHead("ref: refs/heads/feature/x\n")).toBe("feature/x");
    expect(branchFromHead("4b825dc642cb6eb9a060e54bf8d69288fbee4904\n")).toBeUndefined();
  });
});

describe("FolderSource refresh", () => {
  it("reports only the files that changed, were added or were removed", async () => {
    const plan: Tree = { "plan.md": PLAN, "log.md": "# Session log\n", specs: {} };
    const source = await folderSource(directory(".syncrel", plan));
    await source.read();
    expect(await source.refresh()).toEqual([]);

    plan["log.md"] = "# Session log\n\n## 2026-12-05 · Claude Code\n";
    (plan.specs as Tree)["F2-polls.md"] = "---\nid: SR-15\n---\n# Polls\n";
    expect((await source.refresh()).sort()).toEqual(["log.md", "specs/F2-polls.md"]);

    delete plan["log.md"];
    expect(await source.refresh()).toEqual(["log.md"]);
    expect(await source.refresh()).toEqual([]);

    delete plan["plan.md"];
    await expect(source.refresh()).rejects.toThrow("plan.md is missing from the folder.");
  });
});

describe("HTTP sources", () => {
  const fetcher = (files: Record<string, string>) => async (url: string) => {
    const path = Object.keys(files).find((candidate) => url.endsWith(candidate));
    return path ? new Response(files[path]) : new Response("", { status: 404 });
  };

  it("loads an example and names a missing one", async () => {
    const page = "https://example.test/app/?example=q3";
    const source = exampleSource("q3", page, fetcher({ "examples/q3/.syncrel/plan.md": PLAN }));
    expect(source.info).toEqual({ kind: "example", readOnly: false });
    expect(await source.read()).toEqual({ "plan.md": PLAN });
    await expect(exampleSource("nope", page, fetcher({})).read()).rejects.toThrow("There is no example plan called nope.");
    expect(exampleName("Q3-product-strategy")).toBe("q3-product-strategy");
    expect(exampleName("../x")).toBeNull();
  });

  it("loads a public repo read-only and says when it has no plan", async () => {
    const source = githubSource({ owner: "acme", repo: "acme-app", ref: "main" }, fetcher({ "acme/acme-app/main/.syncrel/plan.md": PLAN }));
    expect(source.info).toMatchObject({ kind: "github", repo: "acme/acme-app", branch: "main", readOnly: true });
    expect((await source.read())["plan.md"]).toBe(PLAN);
    await expect(githubSource({ owner: "acme", repo: "none" }, fetcher({})).read()).rejects.toThrow(
      "Couldn't find .syncrel/plan.md in acme/none. Check that the repo is public and has a plan.",
    );
  });

  it("words errors plainly", () => {
    expect(describeSourceError(new PlanSourceError("Plain words."))).toBe("Plain words.");
    expect(describeSourceError(new DOMException("x", "NotAllowedError"))).toBe("Syncrel needs your permission to read this folder.");
    expect(describeSourceError(new Error("boom"))).toBe("Something went wrong while reading the plan.");
  });
});
