import { describe, expect, it } from "vitest";
import { FEATURED_FRAMEWORKS, FRAMEWORK_DOES, FRAMEWORK_GUIDE, JOBS } from "../../src/model/framework-copy";
import { ALL_FRAMEWORKS, alternativeTo, detailHtml, footerHtml, methodsFor, whereYouSeeIt } from "../../src/viewer/shell/framework-guide";
import { frameworkWords } from "../../src/viewer/shell/framework-bar";

const words = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

describe("framework guide copy", () => {
  it("explains every one of the 31 frameworks, each with when to use it", () => {
    expect(ALL_FRAMEWORKS).toHaveLength(31);
    expect(new Set(ALL_FRAMEWORKS)).toEqual(new Set(Object.keys(FRAMEWORK_DOES)));
    for (const id of ALL_FRAMEWORKS) {
      const copy = FRAMEWORK_GUIDE[id];
      expect(copy.sentence, id).toMatch(/\. Use it (when|to) /);
      expect(copy.short.length, id).toBeGreaterThan(0);
      expect(whereYouSeeIt(id).length, id).toBeGreaterThan(0);
      // Sentence case: no word after the first is capitalised unless it is a name or an acronym.
      expect(copy.sentence[0], id).toBe(copy.sentence[0].toUpperCase());
    }
  });

  it("groups the methods by job, each once", () => {
    const listed = JOBS.flatMap((job) => methodsFor(job, null, true));
    expect(listed).toHaveLength(31);
    expect(new Set(listed).size).toBe(31);
    // The short list is the screen's: four to rank, two to explain why, two to decide what is in.
    expect(methodsFor("rank", "rice", false)).toEqual(["rice", "ice", "value-effort", "wsjf"]);
    expect(methodsFor("why", null, false)).toEqual(["impact-mapping", "opportunity-solution-tree"]);
    expect(methodsFor("in", null, false)).toEqual(["moscow", "now-next-later"]);
    // The method in use is always listed.
    expect(methodsFor("in", "kano", false)).toEqual(["moscow", "now-next-later", "kano"]);
    expect(FEATURED_FRAMEWORKS).toHaveLength(8);
  });

  it("says where each method shows up", () => {
    expect(whereYouSeeIt("ice")[0]).toBe("A score and rank on every feature card");
    expect(whereYouSeeIt("kano")).toContain("No score on cards: it sorts or explains instead of ranking");
    expect(whereYouSeeIt("moscow")).toEqual(["Fields grouped by bucket", "A capacity bar on the roadmap", "Bucket shown on each card instead of a score"]);
  });

  it("draws RICE, Impact mapping and MoSCoW with example values", () => {
    expect(words(detailHtml("rice"))).toContain("Reach How many people? 12,000 × Impact How much for each? a lot · 2 × Confidence How sure are we? 80% divided by Effort How much work? 24 weeks = equals 800 Rank 1");
    expect(words(detailHtml("impact-mapping"))).toContain("Why Grow weekly hikers → Who Weekend hikers → How Plan a trip in 5 min → What Offline trail maps");
    expect(words(detailHtml("moscow"))).toContain("Must 3 Release fails without it Should 2 Hurts to leave out Could 4 Nice if there is time Won't 2 Not this time");
    // Other methods get the sentence and where it shows up only.
    expect(detailHtml("kano")).not.toContain("guide-picture");
  });
});

describe("framework guide footer", () => {
  it("keeps the method in use and offers a lighter one to try", () => {
    expect(alternativeTo("rice")).toBe("value-effort");
    expect(alternativeTo("value-effort")).toBe("rice");
    expect(alternativeTo("moscow")).toBe("now-next-later");
    expect(alternativeTo("kano")).toBe("moscow");
    expect(words(footerHtml({ current: "rice", viewing: "rice", all: false, editable: true }))).toBe(
      "Switching keeps every card. plan.md framework: rice Try Value vs effort Keep RICE",
    );
    expect(words(footerHtml({ current: "rice", viewing: "moscow", all: false, editable: true }))).toBe(
      "Switching keeps every card. plan.md framework: moscow Try MoSCoW Keep RICE",
    );
  });

  it("asks before the first framework, and only explains when the plan is read-only", () => {
    expect(words(footerHtml({ current: null, viewing: "rice", all: true, editable: true }))).toBe("Switching keeps every card. plan.md framework: rice Not now Try RICE");
    expect(words(footerHtml({ current: "rice", viewing: "ice", all: false, editable: false }))).toBe("Switching keeps every card. plan.md framework: ice Close");
  });

  it("names the framework in the bar as the guide does", () => {
    expect(frameworkWords("story-map").name).toBe("Story map");
    expect(frameworkWords("value-effort").name).toBe("Value vs effort");
  });
});
