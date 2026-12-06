import { describe, expect, it } from "vitest";
import { cardId, readViewState, sourceKey, viewSearch } from "../../src/viewer/url-state";

describe("view state in the URL", () => {
  it("reads the lens and card, ignoring ones that aren't valid", () => {
    expect(readViewState("?example=q3-product-strategy&lens=fields&card=F1")).toEqual({ lens: "fields", card: "F1" });
    expect(readViewState("?lens=board&card=%3Cscript%3E")).toEqual({ lens: null, card: null });
    expect(readViewState("")).toEqual({ lens: null, card: null });
    expect(cardId("SR-14")).toBe("SR-14");
    expect(cardId("risk_2.b")).toBe("risk_2.b");
    expect(cardId("a b")).toBeNull();
  });

  it("writes the view after the source, leaving the source as written and the map lens out", () => {
    expect(viewSearch("?src=gh:acme/acme-app@main", { lens: "roadmap", card: "F1" })).toBe("?src=gh:acme/acme-app@main&lens=roadmap&card=F1");
    expect(viewSearch("?example=q3&lens=roadmap&card=F1", { lens: "map", card: null })).toBe("?example=q3");
    expect(viewSearch("?card=F1&example=q3&lens=spec", { lens: "spec", card: "F2" })).toBe("?example=q3&lens=spec&card=F2");
    expect(viewSearch("?lens=fields", { lens: "map", card: null })).toBe("");
    expect(viewSearch("", { lens: "progress", card: null })).toBe("?lens=progress");
  });

  it("names the plan a link loads", () => {
    expect(sourceKey("?src=gh:acme/acme-app&lens=spec")).toBe("src:gh:acme/acme-app");
    expect(sourceKey("?example=trailmark")).toBe("example:trailmark");
    expect(sourceKey("?lens=spec")).toBeNull();
  });
});
