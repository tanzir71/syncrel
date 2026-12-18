// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { buildStampText, renderBuildStamp } from "../../src/viewer/ui/build-stamp";
import {
  LENSES,
  agentAvatar,
  avatar,
  button,
  edgeLabel,
  initialsOf,
  kbd,
  lensTab,
  typeFilter,
} from "../../src/viewer/ui/controls";
import { ENTITY_STATUSES, ENTITY_TYPES } from "../../src/viewer/ui/entity";
import { type EntityCardData, cardLabel, entityCard, zoomTier } from "../../src/viewer/ui/entity-card";
import { glyph } from "../../src/viewer/ui/glyph";
import { attrs, cx, esc } from "../../src/viewer/ui/html";
import { ICON_NAMES, icon } from "../../src/viewer/ui/icons";
import { formatScore, scoreChip, scoreMeter, scoreTier } from "../../src/viewer/ui/score";
import { statusBadge } from "../../src/viewer/ui/status";

/** Render an HTML string and return its first element. */
const render = (html: string): HTMLElement => {
  const host = document.createElement("div");
  host.innerHTML = html.trim();
  const element = host.firstElementChild;
  if (!(element instanceof HTMLElement || element instanceof SVGElement)) throw new Error("Nothing rendered");
  return element as HTMLElement;
};

describe("html helpers", () => {
  it("escapes markup and quotes", () => {
    expect(esc(`<b>"x" & 'y'</b>`)).toBe("&lt;b&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/b&gt;");
    expect(esc(null)).toBe("");
  });

  it("joins classes and attributes, skipping empty values", () => {
    expect(cx("a", false, null, "b", undefined)).toBe("a b");
    expect(attrs({ id: "x", hidden: true, disabled: false, title: undefined, n: 2 })).toBe(` id="x" hidden n="2"`);
  });
});

describe("icons", () => {
  it("has the 40 Figma icons plus help, code and alert", () => {
    expect(ICON_NAMES).toHaveLength(43);
    expect(ICON_NAMES).toEqual(expect.arrayContaining(["help", "code", "alert"]));
    expect(new Set(ICON_NAMES).size).toBe(ICON_NAMES.length);
  });

  it("renders every icon as a 16px currentColor SVG hidden from screen readers", () => {
    for (const name of ICON_NAMES) {
      const svg = render(icon(name));
      expect(svg.tagName.toLowerCase()).toBe("svg");
      expect(svg.getAttribute("viewBox")).toBe("0 0 16 16");
      expect(svg.getAttribute("width")).toBe("16");
      expect(svg.getAttribute("stroke")).toBe("currentColor");
      expect(svg.getAttribute("aria-hidden")).toBe("true");
      expect(svg.querySelectorAll("path").length).toBeGreaterThan(0);
      expect(svg.outerHTML).not.toMatch(/#[0-9a-f]{6}/i);
    }
  });

  it("gives a labelled icon a name and keeps the size option", () => {
    const svg = render(icon("search", { label: `Search "plans"`, size: 12 }));
    expect(svg.getAttribute("role")).toBe("img");
    expect(svg.getAttribute("aria-label")).toBe(`Search "plans"`);
    expect(svg.getAttribute("aria-hidden")).toBeNull();
    expect(svg.getAttribute("width")).toBe("12");
  });
});

describe("glyph", () => {
  it("renders one coloured shape per type, decorative by default", () => {
    for (const type of ENTITY_TYPES) {
      const svg = render(glyph(type));
      expect(svg.classList.contains(`glyph-${type}`)).toBe(true);
      expect(svg.getAttribute("aria-hidden")).toBe("true");
      expect(svg.children.length).toBeGreaterThan(0);
    }
  });

  it("names the type when labelled and supports 12px", () => {
    const svg = render(glyph("deliverable", { size: 12, labelled: true }));
    expect(svg.getAttribute("role")).toBe("img");
    expect(svg.getAttribute("aria-label")).toBe("Deliverable");
    expect(svg.getAttribute("width")).toBe("12");
  });
});

describe("status", () => {
  it("pairs each shape with its word", () => {
    const words = { planned: "Planned", active: "Active", done: "Done", archived: "Archived" };
    for (const status of ENTITY_STATUSES) {
      const badge = render(statusBadge(status));
      expect(badge.dataset.status).toBe(status);
      expect(badge.classList.contains(`status-${status}`)).toBe(true);
      expect(badge.textContent).toBe(words[status]);
      expect(badge.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    }
  });

  it("keeps the word for screen readers in icon-only mode", () => {
    const badge = render(statusBadge("done", { iconOnly: true }));
    expect(badge.querySelector(".sr-only")?.textContent).toBe("Done");
    expect(badge.querySelector(".status-label")).toBeNull();
  });

  it("draws planned as a dashed ring", () => {
    expect(render(statusBadge("planned")).querySelector("circle")?.getAttribute("stroke-dasharray")).toBe("2 2");
  });
});

describe("score meter and chip", () => {
  it("lights as many bars as the level and clamps out-of-range levels", () => {
    for (const level of [0, 1, 2, 3, 4, 5]) {
      const svg = render(scoreMeter(level));
      expect(svg.querySelectorAll("rect")).toHaveLength(5);
      expect(svg.querySelectorAll(".meter-on")).toHaveLength(level);
    }
    expect(render(scoreMeter(9)).querySelectorAll(".meter-on")).toHaveLength(5);
    expect(render(scoreMeter(-2)).querySelectorAll(".meter-on")).toHaveLength(0);
    expect(render(scoreMeter(Number.NaN)).dataset.level).toBe("0");
  });

  it("labels the meter only when asked", () => {
    expect(render(scoreMeter(3)).getAttribute("aria-hidden")).toBe("true");
    expect(render(scoreMeter(3, { labelled: true })).getAttribute("aria-label")).toBe("Score level 3 of 5");
  });

  it("picks the tier from the value and level", () => {
    expect(scoreTier(800, 5)).toBe("top");
    expect(scoreTier(367, 3)).toBe("default");
    expect(scoreTier(undefined, 5)).toBe("unscored");
    expect(scoreTier(null, 0)).toBe("unscored");
  });

  it("renders the top and default tiers with a number, a meter and a spoken label", () => {
    const top = render(scoreChip({ value: 800, level: 5, framework: "rice" }));
    expect(top.dataset.tier).toBe("top");
    expect(top.querySelector(".score-value")?.textContent).toBe("800");
    expect(top.querySelector(".score-framework")?.textContent).toBe("rice");
    expect(top.getAttribute("aria-label")).toBe("RICE score 800, level 5 of 5");
    const plain = render(scoreChip({ value: 12000.4, level: 3 }));
    expect(plain.dataset.tier).toBe("default");
    expect(plain.querySelector(".score-value")?.textContent).toBe("12,000");
    expect(plain.getAttribute("aria-label")).toBe("Score 12,000, level 3 of 5");
  });

  it("renders unscored as a visible call to action, optionally a button", () => {
    const chip = render(scoreChip({ framework: "rice" }));
    expect(chip.tagName).toBe("SPAN");
    expect(chip.textContent).toBe("riceScore it");
    const asButton = render(scoreChip({ asButton: true }));
    expect(asButton.tagName).toBe("BUTTON");
    expect(asButton.getAttribute("type")).toBe("button");
  });

  it("formats scores", () => {
    expect(formatScore(800)).toBe("800");
    expect(formatScore(1234.6)).toBe("1,235");
    expect(formatScore(3.14)).toBe("3.1");
    expect(formatScore(Number.POSITIVE_INFINITY)).toBe("–");
    expect(formatScore("A")).toBe("A");
  });
});

describe("entity card", () => {
  const feature: EntityCardData = {
    id: "F1",
    type: "feature",
    title: "Usage-based billing",
    status: "active",
    metric: "$120k",
    score: { value: 800, level: 5 },
    links: 2,
  };

  it("renders the header, title and meta row for structural types", () => {
    for (const type of ["goal", "actor", "impact", "feature", "deliverable"] as const) {
      const card = render(entityCard({ ...feature, type }));
      expect(card.dataset.type).toBe(type);
      expect(card.classList.contains(`entity-card-${type}`)).toBe(true);
      expect(card.querySelector(".card-header .glyph")).not.toBeNull();
      expect(card.querySelector(".card-type")?.textContent).toBe(type[0].toUpperCase() + type.slice(1));
      expect(card.querySelector(".card-title")?.textContent).toBe("Usage-based billing");
      expect(card.querySelector(".card-meta .status")?.textContent).toBe("Active");
      expect(card.querySelector(".card-metric")?.textContent).toBe("$120k");
      expect(card.querySelector(".score-chip")?.getAttribute("data-tier")).toBe("top");
    }
  });

  it("drops the score chip when the card has no score and shows Score it when unscored", () => {
    expect(render(entityCard({ ...feature, score: undefined })).querySelector(".score-chip")).toBeNull();
    expect(render(entityCard({ ...feature, score: null })).querySelector(".score-chip")?.textContent).toBe("Score it");
  });

  it("renders feedback as quoted text with its weight and no header band", () => {
    const card = render(
      entityCard({ id: "S1", type: "feedback", title: "We can't renew without metered billing.", weight: "+3", source: "Acme Corp · Intercom" }),
    );
    expect(card.querySelector(".card-header")).toBeNull();
    expect(card.querySelector(".card-tag .card-type")?.textContent).toBe("Feedback");
    expect(card.querySelector(".card-weight")?.textContent).toBe("+3");
    expect(card.querySelector(".card-text")?.textContent).toBe("“We can't renew without metered billing.”");
    expect(card.querySelector(".card-metric")?.textContent).toBe("Acme Corp · Intercom");
    const quoted = render(entityCard({ id: "S2", type: "feedback", title: "“Already quoted”" }));
    expect(quoted.querySelector(".card-text")?.textContent).toBe("“Already quoted”");
  });

  it("renders notes as plain text without quotes", () => {
    const card = render(entityCard({ id: "N1", type: "note", title: "Ask Priya", source: "TZ · 2 days ago" }));
    expect(card.querySelector(".card-text")?.textContent).toBe("Ask Priya");
    expect(card.querySelector(".card-weight")).toBeNull();
  });

  it("is a pressable, focusable control on the map and reports selection", () => {
    const idle = render(entityCard(feature, { interactive: true }));
    expect(idle.getAttribute("role")).toBe("button");
    expect(idle.getAttribute("tabindex")).toBe("0");
    expect(idle.getAttribute("aria-pressed")).toBe("false");
    const selected = render(entityCard(feature, { interactive: true, selected: true }));
    expect(selected.classList.contains("is-selected")).toBe(true);
    expect(selected.getAttribute("aria-pressed")).toBe("true");
    const preview = render(entityCard(feature));
    expect(preview.getAttribute("role")).toBe("group");
    expect(preview.getAttribute("tabindex")).toBeNull();
  });

  it("names the card in one sentence", () => {
    expect(cardLabel(feature)).toBe("Feature: Usage-based billing, Active, score 800");
    expect(cardLabel({ ...feature, score: null })).toBe("Feature: Usage-based billing, Active, not scored yet");
    expect(render(entityCard(feature)).getAttribute("aria-label")).toBe(cardLabel(feature));
  });

  it("escapes titles and shows the link count only when there are links", () => {
    const card = render(entityCard({ ...feature, title: "<img src=x onerror=alert(1)>" }));
    expect(card.querySelector("img")).toBeNull();
    expect(card.querySelector(".card-title")?.textContent).toBe("<img src=x onerror=alert(1)>");
    expect(card.querySelector(".card-links")?.textContent).toBe("2");
    expect(render(entityCard({ ...feature, links: 0 })).querySelector(".card-links")).toBeNull();
  });

  it("picks the semantic zoom tier from the on-screen width", () => {
    expect(zoomTier(40)).toBe("far");
    expect(zoomTier(79.9)).toBe("far");
    expect(zoomTier(80)).toBe("mid");
    expect(zoomTier(160)).toBe("mid");
    expect(zoomTier(161)).toBe("close");
    expect(render(entityCard(feature, { zoom: "mid" })).dataset.zoom).toBe("mid");
  });
});

describe("controls", () => {
  it("renders buttons by kind with an optional icon", () => {
    const primary = render(button({ label: "Share", kind: "primary", icon: "share" }));
    expect(primary.tagName).toBe("BUTTON");
    expect(primary.getAttribute("type")).toBe("button");
    expect(primary.classList.contains("btn-primary")).toBe(true);
    expect(primary.textContent).toBe("Share");
    expect(primary.querySelector("svg")).not.toBeNull();
    const text = render(button({ label: "Open spec" }));
    expect(text.classList.contains("btn-secondary")).toBe(true);
    expect(text.classList.contains("btn-text")).toBe(true);
    expect(render(button({ label: "Off", disabled: true })).hasAttribute("disabled")).toBe(true);
  });

  it("names icon-only buttons", () => {
    const close = render(button({ label: "Close", kind: "ghost", icon: "close", iconOnly: true }));
    expect(close.getAttribute("aria-label")).toBe("Close");
    expect(close.getAttribute("title")).toBe("Close");
    expect(close.textContent).toBe("");
  });

  it("labels edges, with the blocked icon only on Blocks", () => {
    expect(render(edgeLabel("drives")).textContent).toBe("Drives");
    expect(render(edgeLabel("signal")).textContent).toBe("Signal from");
    expect(render(edgeLabel("handoff")).textContent).toBe("Hands off to");
    const blocks = render(edgeLabel("blocks"));
    expect(blocks.textContent).toBe("Blocks");
    expect(blocks.querySelector(".icon-blocked")).not.toBeNull();
    expect(render(edgeLabel("drives")).querySelector("svg")).toBeNull();
  });

  it("renders lens tabs as tabs with roving focus", () => {
    expect(LENSES.map((lens) => lens.id)).toEqual(["map", "fields", "roadmap", "spec", "progress"]);
    const active = render(lensTab({ lens: "map", active: true, count: 12 }));
    expect(active.getAttribute("role")).toBe("tab");
    expect(active.getAttribute("aria-selected")).toBe("true");
    expect(active.getAttribute("tabindex")).toBe("0");
    expect(active.querySelector(".lens-count")?.textContent).toBe("12");
    const idle = render(lensTab({ lens: "progress", count: "60%" }));
    expect(idle.getAttribute("aria-selected")).toBe("false");
    expect(idle.getAttribute("tabindex")).toBe("-1");
    expect(idle.textContent).toBe("Progress 60%");
  });

  it("renders the type filter as a toggle", () => {
    const on = render(typeFilter({ type: "feature", count: 4 }));
    expect(on.getAttribute("aria-pressed")).toBe("true");
    expect(on.textContent).toBe("Features 4");
    expect(on.getAttribute("title")).toBe("Hide features");
    const off = render(typeFilter({ type: "feedback", on: false }));
    expect(off.getAttribute("aria-pressed")).toBe("false");
    expect(off.classList.contains("is-off")).toBe(true);
    expect(off.getAttribute("title")).toBe("Show feedback");
  });

  it("renders people round with initials and agents square with the sparkle", () => {
    const person = render(avatar({ name: "Tanzir Rahman" }));
    expect(person.getAttribute("aria-label")).toBe("Tanzir Rahman");
    expect(person.textContent).toBe("TR");
    expect(person.classList.contains("avatar-ink")).toBe(true);
    expect(render(avatar({ name: "Tanzir", initials: "TZ", tone: "light" })).classList.contains("avatar-light")).toBe(true);
    const agent = render(agentAvatar("Claude Code"));
    expect(agent.getAttribute("aria-label")).toBe("Claude Code");
    expect(agent.querySelector(".icon-sparkle")).not.toBeNull();
    expect(initialsOf("Priya")).toBe("PR");
    expect(initialsOf("  ")).toBe("?");
  });

  it("renders keys", () => {
    const key = render(kbd("⌘K"));
    expect(key.tagName).toBe("KBD");
    expect(key.textContent).toBe("⌘K");
  });
});

describe("build stamp", () => {
  it("shows the milestone and the short commit", () => {
    expect(buildStampText({ sha: "a1b2c3d4e5f6", ref: "redesign", milestone: "M4", time: "" })).toBe("M4 · a1b2c3d");
    expect(buildStampText({ sha: "local", ref: "local", milestone: "local", time: "" })).toBe("local");
  });

  it("renders a footer with the branch and time in its title", () => {
    const footer = render(
      renderBuildStamp({ sha: "a1b2c3d4", ref: "redesign", milestone: "M1", time: "2026-12-05T20:00:00Z" }),
    );
    expect(footer.tagName).toBe("FOOTER");
    expect(footer.textContent).toBe("M1 · a1b2c3d");
    expect(footer.getAttribute("title")).toBe("Branch redesign, built 2026-12-05T20:00:00Z");
  });
});
