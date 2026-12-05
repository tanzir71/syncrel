import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { graphFromFolder } from "../../src/model/graph";
import type { Card } from "../../src/model/types";
import {
  headerHtml,
  linksHtml,
  linksOf,
  overviewHtml,
  scoreHtml,
  signalsFor,
  sourceLineOf,
  sourceWhen,
  specHtml,
  specPreview,
  tabToShow,
  tabsFor,
  tabsHtml,
} from "../../src/viewer/inspector/inspector";

const DIR = "public/examples/q3-product-strategy/.syncrel";
const read = (path: string) => readFileSync(`${DIR}/${path}`, "utf8");
const graph = graphFromFolder({
  "plan.md": read("plan.md"),
  "log.md": read("log.md"),
  "specs/SR-14-usage-billing.md": read("specs/SR-14-usage-billing.md"),
});
const card = (id: string) => graph.cards.find((entry) => entry.id === id) as Card;
const closed = { math: false, evidence: false };
/** Markup as the words a reader sees. */
const words = (html: string) =>
  html
    .replace(/<\/?strong>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

describe("inspector tabs", () => {
  it("offers Score only for cards the method scores, and opens on it", () => {
    expect(tabsFor(card("F1"), graph)).toEqual(["overview", "score", "spec", "links"]);
    expect(tabsFor(card("G1"), graph)).toEqual(["overview", "spec", "links"]);
    expect(tabToShow(tabsFor(card("F1"), graph), null)).toBe("score");
    expect(tabToShow(tabsFor(card("G1"), graph), "score")).toBe("overview");
    expect(tabToShow(tabsFor(card("G1"), graph), "links")).toBe("links");
  });

  it("marks the shown tab and counts links", () => {
    const html = tabsHtml(["overview", "score", "spec", "links"], "score", 4);
    expect(html).toContain('id="inspector-tab-score" data-inspector-tab="score" aria-selected="true"');
    expect(html.match(/tabindex="0"/g)).toHaveLength(1);
    expect(words(html)).toBe("Overview Score Spec Links 4");
  });
});

describe("inspector content", () => {
  it("reads links from the card's side", () => {
    expect(linksOf(card("F1"), graph).map((row) => `${row.words} ${row.other.id}`)).toEqual([
      "Hands off to D1",
      "Blocks F4",
      "Driven by I1",
      "Signal from R1",
    ]);
    expect(words(linksHtml(card("F4"), graph))).toBe("Driven by Predictable invoices Blocked by Usage-based billing");
    expect(linksHtml(card("N1"), graph)).toContain("Not linked to anything yet.");
    expect(signalsFor(card("F1"), graph).map((entry) => entry.id)).toEqual(["R1"]);
  });

  it("says where the card is written and who wrote last", () => {
    const fromLog = sourceLineOf(card("F1"), graph, { status: "example", updatedAt: null });
    expect(fromLog).toMatchObject({ place: "plan.md:19", author: "Claude Code" });
    expect(sourceWhen(fromLog, (fromLog.at as number) + 4000)).toBe("4s ago");
    const watching = sourceLineOf(card("F1"), graph, { status: "watching", updatedAt: 1000 });
    expect(sourceWhen(watching, 61_000)).toBe("1m ago");
    const header = words(headerHtml(card("F1"), graph, fromLog, (fromLog.at as number) + 4000));
    expect(header).toBe("Feature F1 Usage-based billing Active When: Now TZ plan.md:19 · by Claude Code, 4s ago");
  });

  it("explains the score in plain words, as the design does", () => {
    const html = scoreHtml(card("F1"), graph, closed);
    const text = words(html);
    expect(text).toContain("800 Rank 1 of 3 Best value for the effort so far");
    expect(text).toContain("Reaches about 12,000 people a quarter and helps each of them a lot.");
    expect(text).toContain("How many people will it reach? 12,000 Reach · people per quarter");
    expect(text).toContain("How sure are we? Fairly sure Confidence · 80%, backed by 1 signal");
    expect(html).toContain('href="#inspector-evidence"');
    expect(text).toContain("Evidence 1 signal “We can't renew without metered billing.” Acme Corp · Intercom +3");
    expect(html).not.toContain("Show 0 more");
    expect(html).toContain("12,000 × 2 × 80% ÷ 24 = 800");
    expect(html).not.toContain("<details class=\"score-math\" data-disclosure=\"math\" open");
    expect(scoreHtml(card("F1"), graph, { math: true, evidence: false })).toContain('data-disclosure="math" open');
  });

  it("says what is missing before a card can be ranked", () => {
    const text = words(scoreHtml(card("F3"), graph, closed));
    expect(text).toMatch(/^— Not ranked yet/);
    expect(text).toContain("How many people will it reach? Not answered");
  });

  it("gives an overview: the card's own fields, its work and its evidence", () => {
    const text = words(overviewHtml(card("F1"), graph, closed));
    expect(text).toContain("Value $120k");
    expect(text).toContain("Spec specs/SR-14-usage-billing.md");
    expect(text).toContain("Phase 2 · Usage-based billing 3 of 5 tasks done");
    expect(text).not.toContain("people per quarter");
    expect(words(overviewHtml(card("R1"), graph, closed))).toContain("Acme Corp · Intercom · weight +3");
    expect(words(overviewHtml(card("N1"), graph, closed))).toBe("Nothing else is written about this card yet.");
  });

  it("previews the spec, or says there is none", () => {
    const text = words(specHtml(card("F1"), graph));
    expect(text).toMatch(/^specs\/SR-14-usage-billing\.md Usage-based billing Active Enterprise admins pay per seat/);
    expect(words(specHtml(card("F2"), graph))).toBe("No spec for this card yet. Your agent writes specs in .syncrel/specs/ , one file per card.");
    expect(specPreview("# Title\n\nFirst **bold** [link](x).\n\n- [x] item\n\n```js\ncode\n```", 100)).toBe("First bold link. item");
    expect(specPreview("word ".repeat(100), 20)).toBe("word word word word…");
  });
});
