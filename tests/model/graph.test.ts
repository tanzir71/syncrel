import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { confidenceWords, impactWords, soloMonths } from "../../src/model/framework-copy";
import { graphFromFolder, typeFromId } from "../../src/model/graph";
import { levelFor, parseNumber, phraseText } from "../../src/model/scores";

/** Every file under a `.syncrel` folder, by path relative to it. */
const loadFolder = (root: string): Record<string, string> => {
  const files: Record<string, string> = {};
  const walk = (dir: string, prefix: string): void => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path, `${prefix}${name}/`);
      else files[`${prefix}${name}`] = readFileSync(path, "utf8");
    }
  };
  walk(root, "");
  return files;
};

const Q3 = loadFolder("handoff/examples/q3-product-strategy/.syncrel");
const TRAILMARK = loadFolder("handoff/examples/trailmark/.syncrel");
const EMPTY = loadFolder("handoff/examples/empty/.syncrel");

const plan = (framework: string, rows: string[], map = ""): Record<string, string> => ({
  "plan.md": [
    "---",
    "plan: Test",
    `framework: ${framework}`,
    "---",
    "## Map",
    "```mermaid",
    "flowchart TD",
    map,
    "```",
    "## Cards",
    ...rows,
    "",
  ].join("\n"),
});

describe("plan graph", () => {
  it("merges each map node with its table row", () => {
    const graph = graphFromFolder(Q3);
    expect(graph.issues).toEqual([]);
    expect(graph.meta).toMatchObject({ name: "Q3 product strategy", framework: "rice", repo: "acme-app" });
    expect(graph.cards).toHaveLength(12);
    const f1 = graph.cards.find((card) => card.id === "F1");
    expect(f1).toMatchObject({
      type: "feature",
      label: "Usage-based billing",
      status: "active",
      horizon: "now",
      spec: "specs/SR-14-usage-billing.md",
      line: 19,
      rowLine: 46,
      pin: null,
    });
    expect(f1?.fields).toEqual({ owner: "TZ", reach: "12000", impact: "2", confidence: "80%", effort: "24", value: "$120k" });
    expect(graph.cards.find((card) => card.id === "R1")?.fields).toEqual({ source: "Acme Corp · Intercom", weight: "3" });
    expect(graph.cards.find((card) => card.id === "R1")?.status).toBeNull();
  });

  it("turns every arrow into a link with a unique id", () => {
    const graph = graphFromFolder(Q3);
    expect(graph.links).toHaveLength(11);
    expect(new Set(graph.links.map((link) => link.id)).size).toBe(11);
    expect(graph.links.find((link) => link.id === "F1-blocks-F4")).toMatchObject({ from: "F1", to: "F4", line: 33 });
    expect(graph.links.filter((link) => link.relation === "handoff").map((link) => link.id)).toEqual(["F1-handoff-D1"]);
  });

  it("carries the phases, decisions, questions, specs, log, review and rules", () => {
    const graph = graphFromFolder(Q3);
    expect(graph.phases).toHaveLength(4);
    expect(graph.decisions).toHaveLength(2);
    expect(graph.questions).toHaveLength(1);
    expect(graph.specs.map((spec) => [spec.path, spec.card])).toEqual([["specs/SR-14-usage-billing.md", "F1"]]);
    expect(graph.specs[0]).not.toHaveProperty("source");
    expect(graph.log).toHaveLength(4);
    expect(graph.review).toHaveLength(2);
    expect(graph.rules).toHaveLength(8);
  });

  it("reads the empty plan, with the default rules", () => {
    const graph = graphFromFolder(EMPTY);
    expect(graph.issues).toEqual([]);
    expect(graph.meta.framework).toBe("none");
    expect(graph.cards).toEqual([]);
    expect(graph.scores).toEqual({});
    expect(graph.rules.map((rule) => rule.line)).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
  });

  it("keeps cards that are only in the table or only in the map, and their pins", () => {
    const graph = graphFromFolder(
      plan("none", ["| id | status |", "|---|---|", "| F1 | active |", "| D7 | shipped |"], '  F1["One"]\n  G1(("Goal"))\n  G1 --> F1\n  %% @pos F1 40 60'),
    );
    expect(graph.cards.map((card) => [card.id, card.type, card.line !== null, card.rowLine !== null])).toEqual([
      ["F1", "feature", true, true],
      ["G1", "goal", true, false],
      ["D7", "deliverable", false, true],
    ]);
    expect(graph.cards[0].pin).toEqual({ x: 40, y: 60 });
    expect(graph.cards[2].status).toBeNull();
    expect(graph.issues).toEqual([expect.objectContaining({ line: 17, message: expect.stringContaining('"shipped"') })]);
    expect(typeFromId("X9")).toBe("note");
  });

  it("reports a framework it does not know and scores nothing", () => {
    const graph = graphFromFolder(plan("bogus", ["| id | reach |", "|---|---|", "| F1 | 10 |"], '  F1["One"]'));
    expect(graph.meta.framework).toBeNull();
    expect(graph.scores).toEqual({});
    expect(graph.issues[0]).toMatchObject({ line: 3, severity: "warning" });
  });
});

describe("scores", () => {
  it("ranks the example's features like the design", () => {
    const { scores } = graphFromFolder(Q3);
    const pick = (id: string) => [Math.round(scores[id].value ?? -1), scores[id].rank, scores[id].of, scores[id].level];
    expect(pick("F1")).toEqual([800, 1, 3, 5]);
    expect(pick("F4")).toEqual([731, 2, 3, 4]);
    expect(pick("F2")).toEqual([367, 3, 3, 3]);
    expect(scores.F3).toMatchObject({ value: null, rank: null, of: 3, level: 0, missing: ["Reach", "Impact", "Effort"] });
    expect(phraseText(scores.F3.sentence)).toBe("Not ranked yet: reach, impact and effort are unanswered.");
    expect(scores.F3.standing).toBe("Can't be ranked yet");
    expect(Object.keys(scores).sort()).toEqual(["F1", "F2", "F3", "F4"]);
  });

  it("matches the expected trailmark scores", () => {
    const { scores } = graphFromFolder(TRAILMARK);
    expect(["F1", "F2", "F3"].map((id) => Math.round(scores[id].value ?? 0))).toEqual([2057, 720, 417]);
    expect(["F1", "F2", "F3"].map((id) => scores[id].rank)).toEqual([1, 2, 3]);
  });

  it("explains a RICE score in plain words", () => {
    const score = graphFromFolder(Q3).scores.F1;
    expect(phraseText(score.sentence)).toBe(
      "Reaches about 12,000 people a quarter and helps each of them a lot. We are fairly sure of that, and it takes about 24 weeks of work.",
    );
    expect(score.sentence.filter((phrase) => phrase.strong).map((phrase) => phrase.text)).toEqual([
      "12,000 people",
      "a lot",
      "fairly sure",
      "24 weeks",
    ]);
    expect(score.standing).toBe("Best value for the effort so far");
    expect(score.math).toBe("12,000 × 2 × 80% ÷ 24 = 800");
    expect(score.inputs.map((input) => [input.question, input.answer, input.helper])).toEqual([
      ["How many people will it reach?", "12,000", "Reach · people per quarter"],
      ["How much will it help each one?", "A lot", "Impact · from a little to massive"],
      ["How sure are we?", "Fairly sure", "Confidence · 80%, backed by 1 signal"],
      ["How much work is it?", "24 weeks", "Effort · person-weeks, about 6 months solo"],
    ]);
    expect(graphFromFolder(Q3).scores.F4.standing).toBe("Behind 1 card");
  });

  it("says when a score is a guess", () => {
    const { scores } = graphFromFolder(TRAILMARK);
    expect(phraseText(scores.F3.sentence)).toBe(
      "Reaches about 2,500 people a quarter and helps each of them a fair amount. We are somewhat sure of that, and it takes about 3 weeks of work.",
    );
    const guess = graphFromFolder(plan("rice", ["| id | reach | impact | confidence | effort |", "|---|---|---|---|---|", "| F1 | 1 | 0.5 | 30% | 1 |"], '  F1["One"]'));
    expect(phraseText(guess.scores.F1.sentence)).toBe(
      "Reaches about 1 person a quarter and helps each of them some. That is a guess, and it takes about 1 week of work.",
    );
  });

  it("gives tied cards the same rank", () => {
    const graph = graphFromFolder(
      plan("rice", ["| id | reach | impact | confidence | effort |", "|---|---|---|---|---|", "| F1 | 10 | 1 | 100% | 1 |", "| F2 | 10 | 1 | 100% | 1 |", "| F3 | 5 | 1 | 100% | 1 |"], '  F1["a"]\n  F2["b"]\n  F3["c"]'),
    );
    expect(["F1", "F2", "F3"].map((id) => graph.scores[id].rank)).toEqual([1, 1, 3]);
  });

  it("leaves effort of zero unscored instead of dividing by it", () => {
    const graph = graphFromFolder(plan("rice", ["| id | reach | impact | confidence | effort |", "|---|---|---|---|---|", "| F1 | 10 | 1 | 100% | 0 |"], '  F1["a"]'));
    expect(graph.scores.F1).toMatchObject({ value: null, missing: ["Effort"] });
  });

  it("scores other frameworks from their catalog fields", () => {
    const ice = graphFromFolder(plan("ice", ["| id | impact | confidence | ease |", "|---|---|---|---|", "| F1 | 8 | 70% | 5 |"], '  F1["a"]'));
    expect(ice.scores.F1.value).toBeCloseTo(28);
    expect(ice.scores.F1.math).toBe("8 × 70% × 5 = 28");
    expect(phraseText(ice.scores.F1.sentence)).toBe("Impact 8, confidence somewhat sure and ease 5.");
    const wsjf = graphFromFolder(plan("wsjf", ["| id | userBusinessValue | timeCriticality | riskReduction | jobSize |", "|---|---|---|---|---|", "| F1 | 8 | 5 | 3 | 5 |"], '  F1["a"]'));
    expect(wsjf.scores.F1.value).toBeCloseTo(3.2);
    const moscow = graphFromFolder(plan("moscow", ["| id | moscowPriority |", "|---|---|", "| F1 | Must |"], '  F1["a"]'));
    expect(moscow.scores).toEqual({});
  });

  it("scores a non-feature card only when it has inputs", () => {
    const graph = graphFromFolder(
      plan("rice", ["| id | reach | impact | confidence | effort |", "|---|---|---|---|---|", "| D1 | 100 | 1 | 50% | 2 |", "| D2 | | | | |"], '  D1{{"a"}}\n  D2{{"b"}}'),
    );
    expect(Object.keys(graph.scores)).toEqual(["D1"]);
    expect(graph.scores.D1.value).toBe(25);
  });
});

describe("plain answer words", () => {
  it("reads impact, confidence and effort the way DESIGN.md says", () => {
    expect([0.25, 0.5, 1, 2, 3].map(impactWords)).toEqual(["a little", "some", "a fair amount", "a lot", "a great deal"]);
    expect(impactWords(1.5)).toBe("a lot");
    expect(impactWords(0.3)).toBe("a little");
    expect([100, 80, 79, 50, 49, 0].map(confidenceWords)).toEqual([
      "Fairly sure",
      "Fairly sure",
      "Somewhat sure",
      "Somewhat sure",
      "A guess",
      "A guess",
    ]);
    expect([24, 12, 7, 4, 3].map(soloMonths)).toEqual([
      "about 6 months solo",
      "about 3 months solo",
      "about 2 months solo",
      "about a month solo",
      "under a month solo",
    ]);
  });

  it("fills the meter by rank: five bars for the top fifth", () => {
    expect([1, 2, 3].map((rank) => levelFor(rank, 3))).toEqual([5, 4, 3]);
    expect([1, 2, 3, 5, 10].map((rank) => levelFor(rank, 10))).toEqual([5, 5, 4, 3, 1]);
    expect(levelFor(null, 3)).toBe(0);
  });

  it("reads numbers the way people type them", () => {
    expect(["12000", "12,000", "$120k", "1.5m", "80%", " 7 ", "-2"].map(parseNumber)).toEqual([12000, 12000, 120000, 1500000, 80, 7, -2]);
    expect(["", "lots", "12 weeks"].map(parseNumber)).toEqual([null, null, null]);
  });
});
