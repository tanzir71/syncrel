import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { inlineText, parseInline, parseMarkdown, parsePoll, pollAgreement } from "../../src/format/markdown";
import { parseSpec } from "../../src/format/spec";

const SPEC = parseSpec(readFileSync("public/examples/q3-product-strategy/.syncrel/specs/SR-14-usage-billing.md", "utf8"), "specs/SR-14-usage-billing.md");

describe("the markdown subset", () => {
  it("splits the example spec into blocks with their lines in the file", () => {
    const blocks = parseMarkdown(SPEC.body, SPEC.bodyLine);
    expect(blocks.map((block) => block.kind)).toEqual([
      "heading",
      "heading",
      "paragraph",
      "heading",
      "paragraph",
      "code",
      "heading",
      "code",
      "heading",
      "code",
      "heading",
      "list",
      "heading",
      "paragraph",
      "heading",
      "paragraph",
    ]);
    expect(blocks[0]).toEqual({ kind: "heading", level: 1, text: "Usage-based billing", line: 6 });
    expect(blocks[1]).toMatchObject({ kind: "heading", level: 2, text: "Problem", line: 8 });
    const poll = blocks[5];
    expect(poll).toMatchObject({ kind: "code", lang: "poll", line: 16, endLine: 21, closed: true });
    expect(blocks[7]).toMatchObject({ kind: "code", lang: "mermaid", closed: true });
    const list = blocks[11];
    expect(list.kind === "list" && list.items.map((item) => [item.checked, item.text])).toEqual([
      [false, "Admins see projected usage before the invoice closes"],
      [false, "Usage events export to the finance team as CSV"],
      [false, "Existing seat contracts keep their price until renewal"],
    ]);
  });

  it("reads lists with nesting, ticks, numbers and continued lines", () => {
    const blocks = parseMarkdown("1. First\n   carries on\n2. Second\n\n- [x] Done thing\n  - [ ] Nested\n- Plain");
    expect(blocks).toEqual([
      {
        kind: "list",
        ordered: true,
        line: 1,
        items: [
          { text: "First carries on", checked: null, depth: 0, line: 1 },
          { text: "Second", checked: null, depth: 0, line: 3 },
        ],
      },
      {
        kind: "list",
        ordered: false,
        line: 5,
        items: [
          { text: "Done thing", checked: true, depth: 0, line: 5 },
          { text: "Nested", checked: false, depth: 1, line: 6 },
          { text: "Plain", checked: null, depth: 0, line: 7 },
        ],
      },
    ]);
  });

  it("reads tables with alignment, quotes, rules and paragraphs that wrap", () => {
    const blocks = parseMarkdown("Some text\nthat wraps.\n\n| Unit | Price |\n|:--|--:|\n| API call | $0.01 |\n| GB \\| month |\n\n> A quote\n> goes on\n\n---\n# Title #");
    expect(blocks).toEqual([
      { kind: "paragraph", text: "Some text that wraps.", line: 1 },
      { kind: "table", header: ["Unit", "Price"], align: ["left", "right"], rows: [["API call", "$0.01"], ["GB | month", ""]], line: 4 },
      { kind: "quote", text: "A quote goes on", line: 9 },
      { kind: "rule", line: 12 },
      { kind: "heading", level: 1, text: "Title", line: 13 },
    ]);
  });

  it("keeps an unclosed fence to the end, and a paragraph stops at a heading", () => {
    expect(parseMarkdown("Text\n## Next\n```js\nlet a = 1;\n\nlet b = 2;")).toEqual([
      { kind: "paragraph", text: "Text", line: 1 },
      { kind: "heading", level: 2, text: "Next", line: 2 },
      { kind: "code", lang: "js", text: "let a = 1;\n\nlet b = 2;", line: 3, endLine: 6, closed: false },
    ]);
    // A longer closing fence closes; a ~~~ inside ``` does not.
    expect(parseMarkdown("````\n~~~\n`````")).toEqual([{ kind: "code", lang: "", text: "~~~", line: 1, endLine: 3, closed: true }]);
  });

  it("reads bold, code and links, and leaves single stars and underscores alone", () => {
    expect(parseInline("Ship **API calls** first, see [the doc](https://example.com/a) and `npm test`.")).toEqual([
      { kind: "text", text: "Ship " },
      { kind: "strong", children: [{ kind: "text", text: "API calls" }] },
      { kind: "text", text: " first, see " },
      { kind: "link", href: "https://example.com/a", children: [{ kind: "text", text: "the doc" }] },
      { kind: "text", text: " and " },
      { kind: "code", text: "npm test" },
      { kind: "text", text: "." },
    ]);
    expect(parseInline("a *b* _c_ snake_case \\*\\*not bold\\*\\*")).toEqual([{ kind: "text", text: "a *b* _c_ snake_case **not bold**" }]);
    expect(parseInline("``code with ` tick`` and **unclosed")).toEqual([
      { kind: "code", text: "code with ` tick" },
      { kind: "text", text: " and **unclosed" },
    ]);
    expect(inlineText("**Done** when `ok` [here](x)")).toBe("Done when ok here");
  });

  it("reads a poll's question and counts, and how much readers agree", () => {
    const poll = parsePoll("Which billing unit should ship first?\n- API calls: 7\n- Active seat-hours: 3 votes\n- Storage (GB): 2\n- Not yet counted");
    expect(poll).toEqual({
      question: "Which billing unit should ship first?",
      options: [
        { label: "API calls", votes: 7 },
        { label: "Active seat-hours", votes: 3 },
        { label: "Storage (GB)", votes: 2 },
        { label: "Not yet counted", votes: 0 },
      ],
      total: 12,
    });
    expect(pollAgreement(poll!)).toBe("Medium");
    expect(pollAgreement(parsePoll("question: Q\n- A: 8\n- B: 2")!)).toBe("Strong");
    expect(pollAgreement(parsePoll("Q\n- A: 4\n- B: 3\n- C: 3")!)).toBe("Low");
    expect(pollAgreement(parsePoll("Q\n- A\n- B")!)).toBeNull();
    expect(parsePoll("\n\n")).toBeNull();
  });
});
