import { describe, expect, it } from "vitest";
import { parseMarkdown } from "../../src/format/markdown";
import { DIAGRAM_KINDS, appendSpecDiagram, diagramKindOf, diagramTemplate } from "../../src/format/spec";

describe("spec diagrams", () => {
  it("names what a Mermaid block draws from its first line", () => {
    expect(diagramKindOf("sequenceDiagram\n  A->>B: hi")).toBe("sequence");
    expect(diagramKindOf("%% a note\n\nerDiagram\n  A ||--o{ B : has")).toBe("entity");
    expect(diagramKindOf("---\ntitle: Flow\n---\nflowchart LR\n  A --> B")).toBe("flow");
    expect(diagramKindOf("graph TD\n  A --> B")).toBe("flow");
    expect(diagramKindOf("stateDiagram-v2\n  [*] --> A")).toBe("state");
    expect(diagramKindOf("gantt\n  dateFormat YYYY-MM-DD")).toBe("timeline");
    expect(diagramKindOf("timeline\n  2026 : Ship")).toBe("timeline");
    expect(diagramKindOf("classDiagram\n  A <|-- B")).toBeNull();
    expect(diagramKindOf("")).toBeNull();
  });

  it("has a template of every kind that reads back as that kind", () => {
    for (const kind of DIAGRAM_KINDS) {
      const { heading, mermaid } = diagramTemplate(kind, new Date(2026, 11, 7));
      expect(heading).not.toBe("");
      expect(diagramKindOf(mermaid.join("\n"))).toBe(kind);
    }
    expect(diagramTemplate("timeline", new Date(2026, 0, 5)).mermaid).toContain("  First part :first, 2026-01-05, 7d");
  });

  it("appends a diagram under its own heading and leaves the rest of the spec alone", () => {
    const spec = "---\nid: SR-1\ncard: F1\n---\n# Title\n\n## Done when\n- [ ] It works\n\n\n";
    const next = appendSpecDiagram(spec, "sequence");
    expect(next.startsWith("---\nid: SR-1\ncard: F1\n---\n# Title\n\n## Done when\n- [ ] It works\n\n## Who talks to whom\n\n```mermaid\nsequenceDiagram\n")).toBe(true);
    expect(next.endsWith("  App-->>Person: Shows the answer\n```\n")).toBe(true);
    const blocks = parseMarkdown(next);
    expect(blocks.slice(-2).map((block) => block.kind)).toEqual(["heading", "code"]);
    expect(blocks[blocks.length - 1]).toMatchObject({ lang: "mermaid", closed: true });

    // Windows line endings stay Windows line endings.
    const crlf = appendSpecDiagram("# Title\r\n", "state");
    expect(crlf).toBe("# Title\r\n\r\n## The states it moves through\r\n\r\n```mermaid\r\nstateDiagram-v2\r\n  [*] --> Draft\r\n  Draft --> InReview: Sent for review\r\n  InReview --> Draft: Changes asked\r\n  InReview --> Done: Approved\r\n  Done --> [*]\r\n```\r\n");
    expect(appendSpecDiagram("", "entity").startsWith("## What is stored\n")).toBe(true);
  });
});
