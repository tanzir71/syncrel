// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { parseMarkdown } from "../../src/format/markdown";
import { graphFromFolder } from "../../src/model/graph";
import { initialState } from "../../src/store/app-state";
import { specDocument } from "../../src/viewer/spec/markdown-html";
import { createSpecView, specText } from "../../src/viewer/spec/spec-view";

const DIR = "public/examples/q3-product-strategy/.syncrel";
const PLAN = readFileSync(`${DIR}/plan.md`, "utf8");
const SPEC = readFileSync(`${DIR}/specs/SR-14-usage-billing.md`, "utf8");
const LOG = readFileSync(`${DIR}/log.md`, "utf8");
const text = (element: Element | null) => (element?.textContent ?? "").replace(/\s+/g, " ").trim();

const setup = (selected: string | null = "F1", files: Record<string, string> = { "plan.md": PLAN, "specs/SR-14-usage-billing.md": SPEC, "log.md": LOG }) => {
  const actions = { select: vi.fn(), copyText: vi.fn(async () => true), download: vi.fn() };
  const view = createSpecView(actions);
  document.body.replaceChildren(view.element);
  const graph = graphFromFolder(files);
  view.update(initialState({ graph, source: { kind: "example", readOnly: false }, lens: "spec", selected }));
  const $ = (selector: string) => view.element.querySelector<HTMLElement>(selector) as HTMLElement;
  const $$ = (selector: string) => [...view.element.querySelectorAll<HTMLElement>(selector)];
  return { view, actions, graph, $, $$ };
};

describe("the spec document", () => {
  it("renders sections with ids, the poll and an outline, without the title heading", () => {
    const doc = specDocument(parseMarkdown("# Title\n## Problem\nIt **hurts**.\n## Problem\n```poll\nWhich?\n- A: 3\n- B: 1\n```\n### Detail"));
    expect(doc.outline).toEqual([
      { id: "spec-problem", label: "Problem", kind: "section" },
      { id: "spec-problem-2", label: "Problem", kind: "section" },
      { id: "spec-poll-which", label: "Poll · Which?", kind: "poll", count: 4 },
    ]);
    const root = document.createElement("div");
    root.innerHTML = doc.html;
    expect(root.querySelector("h1")).toBeNull();
    expect(root.querySelector("#spec-problem")?.textContent).toBe("Problem");
    expect(root.querySelector(".spec-p strong")?.textContent).toBe("hurts");
    expect(text(root.querySelector(".spec-poll-option.is-leading"))).toBe("A: 75%, 3 votes, leading 75% · 3");
    expect(text(root.querySelector(".spec-poll-foot"))).toBe("Strong agreement A leads · votes are counted outside Syncrel");
    expect(root.querySelector(".spec-h3")?.textContent).toBe("Detail");
  });

  it("escapes what it shows and only links to web and mail addresses", () => {
    const doc = specDocument(parseMarkdown('<img src=x onerror=alert(1)> [run](javascript:alert(1)) [site](https://example.com)\n\n```\n<script>\n```'));
    const root = document.createElement("div");
    root.innerHTML = doc.html;
    expect(root.querySelector("img, script")).toBeNull();
    expect([...root.querySelectorAll("a")].map((link) => link.getAttribute("href"))).toEqual(["https://example.com"]);
    expect(root.querySelector(".spec-link-text")?.textContent).toBe("run");
    expect(root.querySelector("a")?.getAttribute("rel")).toBe("noopener noreferrer");
  });
});

describe("the spec lens", () => {
  it("shows the spec as a document with its outline, why it exists, links and files", () => {
    const { $, $$ } = setup();
    expect(text($(".spec-kicker"))).toBe("Feature spec SR-14");
    expect(text($(".spec-title"))).toBe("Usage-based billing");
    expect(text($(".spec-meta"))).toMatch(/^Active rice800 Claude Code edited \S+ ago$/);
    expect($(".spec-meta .score-chip").getAttribute("aria-label")).toBe("RICE score 800, level 5 of 5");
    expect($$(".spec-nav-item[data-spec-jump]").map((item) => text(item.querySelector(".spec-nav-name")))).toEqual([
      "Problem",
      "Proposal",
      "Poll · Which billing unit should ship first?",
      "How a usage event becomes an invoice line",
      "What gets stored",
      "Done when",
      "Success metrics",
      "Out of scope",
    ]);
    expect($(".spec-nav-item.is-current").getAttribute("aria-current")).toBe("location");
    expect($$(".spec-other").map(text)).toEqual(["Inline spec polls, Empty", "SSO for enterprise admins, Empty", "Linear-ready engineering export, Empty"]);
    expect($$(".spec-chain-step").map(text)).toEqual([
      "Goal Expand enterprise revenue",
      "Actor Enterprise admins",
      "Impact Faster self-serve upgrades",
      "This spec Usage-based billing",
    ]);
    expect($$(".spec-linked-row").map(text)).toEqual(["Metered events API Hands off to", "Linear-ready engineering export Blocks", "Acme Corp · Intercom Signal from"]);
    expect($(".spec-linked-words.is-blocks").textContent).toBe("Blocks");
    expect($$(".spec-files-list li").map(text)).toEqual(["specs/SR-14-usage-billing.md", "plan.md, line 19", "log.md"]);
    expect($$(".spec-check").length).toBe(3);
    expect($$(".spec-diagram").length).toBe(2);
  });

  it("copies the path and exports the file as it is", async () => {
    const { $, actions } = setup();
    $('[data-spec-action="copy-path"]').click();
    expect(actions.copyText).toHaveBeenCalledWith(".syncrel/specs/SR-14-usage-billing.md");
    await vi.waitFor(() => expect(text($('[data-spec-action="copy-path"]'))).toBe("Path copied"));
    $('[data-spec-action="export"]').click();
    expect(actions.download).toHaveBeenCalledWith("SR-14-usage-billing.md", SPEC);
  });

  it("opens another card's spec, and says when a card has none", () => {
    const { $, actions, view, graph } = setup();
    $('[data-select-card="F4"].spec-other').click();
    expect(actions.select).toHaveBeenCalledWith("F4");
    $('.spec-chain-text[data-select-card="G1"]').click();
    expect(actions.select).toHaveBeenCalledWith("G1");

    view.update(initialState({ graph, source: { kind: "example", readOnly: false }, lens: "spec", selected: "F4" }));
    expect(text($(".spec-title"))).toBe("Linear-ready engineering export");
    expect(text($(".spec-empty"))).toMatch(/^No spec yet Your agent writes specs in \.syncrel\/specs\/, one file per card\. Ask it to write one for Linear-ready engineering export\./);
    expect($(".spec-files")).toBeNull();
    expect($$Text(view.element, ".spec-linked-row")).toEqual(["Usage-based billing Blocked by"]);
  });

  it("shows the first card with a spec when nothing is selected, and names a missing file", () => {
    const { $ } = setup(null);
    expect(text($(".spec-title"))).toBe("Usage-based billing");
    const missing = setup("F1", { "plan.md": PLAN });
    expect(text(missing.$(".spec-empty"))).toBe("The spec file is missing plan.md points to specs/SR-14-usage-billing.md, but the file isn't in the folder yet.");
    expect(text(missing.$('.spec-other[data-select-card="F2"]'))).toBe("Inline spec polls, Empty");
  });

  it("writes the file back as it was read", () => {
    const { graph } = setup();
    expect(specText(graph.specs[0])).toBe(SPEC);
  });
});

function $$Text(root: Element, selector: string): string[] {
  return [...root.querySelectorAll(selector)].map(text);
}
