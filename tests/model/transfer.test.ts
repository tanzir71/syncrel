import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { graphFromFolder } from "../../src/model/graph";
import {
  ImportError,
  exportCsv,
  exportGraphJson,
  exportMermaid,
  fileSlug,
  importCsv,
  importEdit,
  importFile,
  importJson,
  importMarkdown,
  importMermaid,
  importPlanFiles,
  syncrelFiles,
} from "../../src/model/transfer";

const DIR = "public/examples/q3-product-strategy/.syncrel";
const read = (path: string) => readFileSync(`${DIR}/${path}`, "utf8");
const FILES = { "plan.md": read("plan.md"), "log.md": read("log.md"), "review.md": read("review.md"), "rules.md": read("rules.md"), "specs/SR-14-usage-billing.md": read("specs/SR-14-usage-billing.md") };
const GRAPH = graphFromFolder(FILES);
const EMPTY = readFileSync("public/examples/empty/.syncrel/plan.md", "utf8");

const cardsOf = (plan: string) => graphFromFolder({ "plan.md": plan }).cards.map((card) => [card.id, card.type, card.label]);

describe("bringing in a Mermaid diagram", () => {
  it("makes cards from shapes, links from arrows, and values from field comments", () => {
    const imported = importMermaid("billing.mmd", 'flowchart LR\n  A(("Grow revenue")) --> B["Usage pricing"]\n  B ==> C{{"Meter API"}}\n  %% B status=active reach=1200 owner="Priya S"\n');
    expect(imported.mode).toBe("add");
    const graph = graphFromFolder(imported.files);
    expect(graph.meta.name).toBe("billing");
    expect(graph.cards.map((card) => [card.id, card.type, card.label])).toEqual([
      ["A", "goal", "Grow revenue"],
      ["B", "feature", "Usage pricing"],
      ["C", "deliverable", "Meter API"],
    ]);
    expect(graph.links.map((link) => [link.from, link.relation, link.to])).toEqual([
      ["A", "drives", "B"],
      ["B", "handoff", "C"],
    ]);
    const usage = graph.cards.find((card) => card.id === "B");
    expect([usage?.status, usage?.fields.reach, usage?.fields.owner]).toEqual(["active", "1200", "Priya S"]);
  });

  it("says when there is nothing to bring in", () => {
    expect(() => importMermaid("empty.mmd", "flowchart TD\n")).toThrow(ImportError);
  });
});

describe("bringing in a markdown plan", () => {
  const PLAN = [
    "# Billing rewrite",
    "",
    "Some notes.",
    "",
    "## Phase one: events",
    "- [x] Event schema",
    "- [ ] 1.2 Meter API",
    "  - [x] Counts every call",
    "  - [ ] Survives a restart",
    "",
    "## Later",
    "* [~] Invoices",
    "",
    "```",
    "- [ ] not a task, it is code",
    "```",
    "",
    "## Features",
    "",
    "| Feature | Status | Reach | Score |",
    "|---|---|---|---|",
    "| Usage preview | planned | 900 | 12 |",
    "| Seat pricing | someday | | |",
  ].join("\n");

  it("makes phases from headings, tasks from checklists and cards from tables", () => {
    const imported = importMarkdown("PLAN.md", PLAN);
    const graph = graphFromFolder(imported.files);
    expect(graph.meta.name).toBe("Billing rewrite");
    expect(graph.phases.map((phase) => [phase.number, phase.name, phase.tasks.map((task) => `${task.id} ${task.state} ${task.title}`)])).toEqual([
      ["1", "Phase one: events", ["1.1 done Event schema", "1.2 todo Meter API"]],
      ["2", "Later", ["2.1 doing Invoices"]],
    ]);
    expect(graph.phases[0].tasks[1].doneWhen.map((item) => [item.done, item.text])).toEqual([
      [true, "Counts every call"],
      [false, "Survives a restart"],
    ]);
    expect(graph.cards.map((card) => [card.id, card.label, card.status, card.fields.Reach ?? null])).toEqual([
      ["F1", "Usage preview", "planned", "900"],
      ["F2", "Seat pricing", null, null],
    ]);
    expect(graph.cards[0].fields).not.toHaveProperty("Score");
  });

  it("takes a Syncrel plan.md as it is", () => {
    expect(importMarkdown("plan.md", FILES["plan.md"]).files["plan.md"]).toBe(FILES["plan.md"]);
  });

  it("says when there is nothing to bring in", () => {
    expect(() => importMarkdown("notes.md", "# Notes\n\nJust prose.\n")).toThrow("has no checklists or tables");
  });
});

describe("bringing in a spreadsheet", () => {
  it("makes one card per row, with each column a field", () => {
    const imported = importCsv("features.csv", 'Name,Type,Status,Horizon,Reach,"Notes, long",score\nUsage preview,deliverable,Active,now,900,"says ""hi""",3\n,feature,,,,,\nSeat pricing,,,,1200,,\n');
    const graph = graphFromFolder(imported.files);
    expect(graph.cards.map((card) => [card.id, card.type, card.label, card.status, card.horizon])).toEqual([
      ["D1", "deliverable", "Usage preview", "active", "now"],
      ["F1", "feature", "Seat pricing", null, null],
    ]);
    expect(graph.cards[0].fields).toEqual({ Reach: "900", "Notes, long": 'says "hi"' });
  });
});

describe("bringing in another plan", () => {
  it("restores a graph.json export with its files", () => {
    const exported = exportGraphJson(GRAPH, FILES);
    const imported = importJson("graph.json", exported);
    expect(imported.mode).toBe("replace");
    expect(imported.files).toEqual({ "plan.md": FILES["plan.md"], "specs/SR-14-usage-billing.md": FILES["specs/SR-14-usage-billing.md"] });
  });

  it("adds the cards of a graph.json without files", () => {
    const json = JSON.stringify({ cards: [{ id: "x", type: "goal", label: "Win" }, { id: "y", type: "feature", label: "Build", status: "done", fields: { reach: 5 } }], links: [{ from: "x", to: "y", relation: "drives" }] });
    const graph = graphFromFolder(importJson("other.json", json).files);
    expect(graph.cards.map((card) => [card.id, card.label, card.status])).toEqual([
      ["G1", "Win", null],
      ["F1", "Build", "done"],
    ]);
    expect(graph.links.map((link) => [link.from, link.to])).toEqual([["G1", "F1"]]);
  });

  it("takes a repo's plan and specs, and nothing else", () => {
    expect(Object.keys(importPlanFiles("acme/app", FILES).files)).toEqual(["plan.md", "specs/SR-14-usage-billing.md"]);
    expect(() => importPlanFiles("acme/app", { "log.md": "" })).toThrow("has no .syncrel/plan.md");
    expect(() => importJson("x.json", "{")).toThrow("isn't valid JSON");
    expect(() => importJson("x.json", "{}")).toThrow("isn't a Syncrel export");
  });

  it("picks the reader by file name", () => {
    expect(importFile("a.mmd", "flowchart TD\n  A --> B").files["plan.md"]).toContain("A --> B");
    expect(() => importFile("a.pdf", "")).toThrow("Bring in a .mmd, .md, .csv or .json file");
  });
});

describe("into the open plan", () => {
  it("adds new cards with the plan's next IDs and updates the ones it already has", () => {
    const mermaid = 'flowchart TD\n  X["Usage-based billing"] ==> Y{{"Usage preview in admin console"}}\n  Z(("Expand enterprise revenue"))\n  %% X effort=30\n  %% Y status=active\n';
    const edited = importEdit(importMermaid("more.mmd", mermaid))(FILES["plan.md"]);
    const graph = graphFromFolder({ ...FILES, "plan.md": edited });
    const preview = graph.cards.find((card) => card.label === "Usage preview in admin console");
    expect(preview?.id).toBe("D2");
    expect(preview?.status).toBe("active");
    expect(graph.cards.find((card) => card.id === "F1")?.fields.effort).toBe("30");
    expect(graph.links.some((link) => link.from === "F1" && link.to === "D2" && link.relation === "handoff")).toBe(true);
    // The rest of the plan is as it was.
    const before = GRAPH.cards.map((card) => card.id);
    expect(graph.cards.map((card) => card.id).slice(0, before.length)).toEqual(before);
  });

  it("adds a markdown plan's phases after the plan's own", () => {
    const edited = importEdit(importMarkdown("TODO.md", "## Pricing page\n- [ ] Draft copy\n- [x] Pick tiers\n"))(FILES["plan.md"]);
    const phases = graphFromFolder({ "plan.md": edited }).phases;
    const last = phases.at(-1);
    expect(Number(last?.number)).toBe(Math.max(...GRAPH.phases.map((phase) => Number(phase.number))) + 1);
    expect(last?.tasks.map((task) => [task.id, task.state, task.title])).toEqual([
      [`${last?.number}.1`, "todo", "Draft copy"],
      [`${last?.number}.2`, "done", "Pick tiers"],
    ]);
    expect(phases.length).toBe(GRAPH.phases.length + 1);
    // Brought in again, the phase is already there.
    const again = importEdit(importMarkdown("TODO.md", "## pricing page\n- [ ] Draft copy\n"))(edited);
    expect(again).toBe(edited);
  });

  it("starts the phases section in a plan that has none", () => {
    const edited = importEdit(importMarkdown("TODO.md", "## First\n- [ ] One\n\n| card | type |\n|---|---|\n| Grow | goal |\n"))(EMPTY);
    const graph = graphFromFolder({ "plan.md": edited });
    expect(graph.phases.map((phase) => [phase.number, phase.name])).toEqual([["1", "First"]]);
    expect(graph.cards.map((card) => [card.id, card.label])).toEqual([["G1", "Grow"]]);
  });

  it("replaces the plan with another plan's", () => {
    expect(importEdit(importPlanFiles("x", { "plan.md": EMPTY }))(FILES["plan.md"])).toBe(EMPTY);
  });
});

describe("taking it out", () => {
  it("writes a spreadsheet with fields and scores", () => {
    const [header, ...rows] = exportCsv(GRAPH).trim().split("\n");
    expect(header.startsWith("id,type,card,status,horizon,")).toBe(true);
    expect(header.endsWith(",score")).toBe(true);
    expect(rows).toHaveLength(GRAPH.cards.length);
    const f1 = rows.find((row) => row.startsWith("F1,"));
    expect(f1).toContain("Usage-based billing");
    expect(f1?.endsWith(",800")).toBe(true);
    // A spreadsheet brought back in makes the same cards.
    expect(cardsOf(importCsv("plan.csv", exportCsv(GRAPH)).files["plan.md"]).map(([, type, label]) => [type, label])).toEqual(GRAPH.cards.map((card) => [card.type, card.label]));
  });

  it("writes graph.json with IDs, typed links and scores", () => {
    const data = JSON.parse(exportGraphJson(GRAPH, FILES));
    expect(data.format).toBe("syncrel-graph");
    expect(data.cards.find((card: { id: string }) => card.id === "F1").score).toEqual({ value: 800, rank: 1 });
    expect(data.links.length).toBe(GRAPH.links.length);
    expect(Object.keys(data.files)).toEqual(["plan.md", "specs/SR-14-usage-billing.md"]);
  });

  it("writes the map alone, with each card's fields, and reads it back", () => {
    const mermaid = exportMermaid(GRAPH);
    expect(mermaid.startsWith(`---\ntitle: ${GRAPH.meta.name}\n---\nflowchart`)).toBe(true);
    expect(mermaid).toContain("%% F1 status=active horizon=now");
    const back = graphFromFolder(importMermaid("map.mmd", mermaid).files);
    expect(back.meta.name).toBe(GRAPH.meta.name);
    expect(back.cards.map((card) => [card.id, card.label, card.status, card.fields.reach ?? null])).toEqual(GRAPH.cards.map((card) => [card.id, card.label, card.status, card.fields.reach ?? null]));
    expect(back.links.length).toBe(GRAPH.links.length);
  });

  it("names the zip's files and the download", () => {
    expect(Object.keys(syncrelFiles({ "plan.md": "", "specs/a.md": "", ".git/HEAD": "" }))).toEqual([".syncrel/plan.md", ".syncrel/specs/a.md"]);
    expect(fileSlug("Q3 product strategy!")).toBe("q3-product-strategy");
    expect(fileSlug("···")).toBe("plan");
  });
});
