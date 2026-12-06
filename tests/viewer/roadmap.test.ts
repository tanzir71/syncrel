// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { PlanEdit } from "../../src/model/edits";
import { graphFromFolder } from "../../src/model/graph";
import { initialState } from "../../src/store/app-state";
import { blockPath, createRoadmapView } from "../../src/viewer/roadmap/roadmap-view";

const PLAN = readFileSync("public/examples/q3-product-strategy/.syncrel/plan.md", "utf8");
const Q3 = graphFromFolder({ "plan.md": PLAN });
const text = (element: Element | null) => (element?.textContent ?? "").replace(/\s+/g, " ").trim();

const setup = (plan = PLAN, readOnly = false) => {
  const edits: PlanEdit[] = [];
  const actions = {
    select: vi.fn(),
    edit: vi.fn(async (edit: PlanEdit) => {
      edits.push(edit);
      return true;
    }),
    copyViewLink: vi.fn(async () => true),
  };
  const view = createRoadmapView(actions);
  document.body.replaceChildren(view.element);
  view.update(initialState({ graph: graphFromFolder({ "plan.md": plan }), source: { kind: "example", readOnly }, lens: "roadmap" }));
  const $ = <T extends Element = HTMLElement>(selector: string) => view.element.querySelector<T>(selector) as T;
  const $$ = (selector: string) => [...view.element.querySelectorAll<HTMLElement>(selector)];
  return { view, actions, edits, $, $$ };
};

const cardsIn = (root: ReturnType<typeof setup>, lane: string, horizon: string) =>
  root.$$(`[data-lane-row="${lane}"] [data-horizon="${horizon}"] .roadmap-card`).map((card) => card.dataset.cardId);

describe("the roadmap lens", () => {
  it("lays the cards out by impact and horizon, with the load of each horizon", () => {
    const root = setup();
    const { $, $$ } = root;
    expect(text($(".fields-count"))).toBe("Now / Next / Later · 5 cards");
    expect($$(".roadmap-horizon").map((head) => text(head.querySelector(".roadmap-load > [aria-hidden]")))).toEqual(["24 / 40 pw", "12 / 40 pw", "12 / 40 pw"]);
    expect($$(".roadmap-horizon-name").map(text)).toEqual(["Now", "Next", "Later"]);
    expect($$(".roadmap-lane-name").map(text)).toEqual(["Faster self-serve upgrades", "Predictable invoices"]);
    expect([cardsIn(root, "impact:I1", "now"), cardsIn(root, "impact:I1", "later"), cardsIn(root, "impact:I2", "next")]).toEqual([["F1", "D1"], ["F2", "F3"], ["F4"]]);
    expect(text($('.roadmap-card[data-card-id="F1"] .entity-card-meta, .roadmap-card[data-card-id="F1"]'))).toContain("$120k · 24 pw");
    expect(text($('.roadmap-card[data-card-id="F3"]'))).toContain("$60k · not estimated");
    expect(text($('[data-lane-row="impact:I1"] [data-horizon="next"]'))).toBe("Drag a card here to plan it for next");
    expect(text($(".roadmap-check"))).toBe("Linear-ready engineering export: Sequenced after its blocker");
    expect($(".roadmap-check").classList.contains("is-ok")).toBe(true);
  });

  it("warns when a blocked card is planned before its blocker, and marks a horizon over capacity", () => {
    const root = setup(PLAN.replace("| F4 | Linear-ready engineering export | planned | next |", "| F4 | Linear-ready engineering export | planned | now |").replace("updated: 2026", "capacity: 30\nupdated: 2026"));
    expect(text(root.$(".roadmap-check"))).toBe("Linear-ready engineering export: Same horizon as its blocker");
    expect(root.$(".roadmap-check").classList.contains("is-warning")).toBe(true);
    const now = root.$('.roadmap-horizon[data-horizon="now"]');
    expect(now.classList.contains("is-over")).toBe(true);
    expect(text(now.querySelector(".sr-only"))).toBe("36 of 30 person-weeks planned for now. Over by 6.");
  });

  it("moves a card a horizon with Alt and an arrow, and by dropping it in its lane", async () => {
    const { $, $$, edits } = setup();
    $('.roadmap-card[data-card-id="F4"]').dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", altKey: true, bubbles: true }));
    expect(edits).toHaveLength(1);
    expect(edits[0](PLAN)).toContain("| F4 | Linear-ready engineering export | planned | later |");

    const slot = $('[data-drag-card="F2"]');
    slot.dispatchEvent(new Event("dragstart", { bubbles: true }));
    const otherLane = $('[data-lane-row="impact:I2"] [data-horizon="now"]');
    expect(otherLane.classList.contains("can-drop")).toBe(false);
    const target = $('[data-lane-row="impact:I1"] [data-horizon="next"]');
    expect(target.classList.contains("can-drop")).toBe(true);
    const over = new Event("dragover", { bubbles: true, cancelable: true });
    target.dispatchEvent(over);
    expect(over.defaultPrevented).toBe(true);
    // Another lane doesn't take it.
    const refused = new Event("dragover", { bubbles: true, cancelable: true });
    otherLane.dispatchEvent(refused);
    expect(refused.defaultPrevented).toBe(false);
    target.dispatchEvent(new Event("drop", { bubbles: true, cancelable: true }));
    expect(edits[1](PLAN)).toContain("| F2 | Inline spec polls | planned | next |");
    expect($$(".can-drop")).toHaveLength(0);
  });

  it("writes capacity, switches lanes and card types, and copies a view link", async () => {
    const { $, $$, edits, actions } = setup();
    const input = $<HTMLInputElement>("[data-roadmap-capacity]");
    input.value = "30";
    input.dispatchEvent(new Event("change", { bubbles: true }));
    expect(edits[0](PLAN)).toContain("\ncapacity: 30\n");
    $('[data-roadmap-option="lanes:none"]').click();
    expect($$(".roadmap-lane-name").map(text)).toEqual(["All cards"]);
    $('[data-roadmap-option="cards:deliverables"]').click();
    expect($$(".roadmap-card").map((card) => card.dataset.cardId)).toEqual(["D1"]);
    $('[data-roadmap-action="share"]').click();
    await vi.waitFor(() => expect(text($(".roadmap-share"))).toBe("Link copied"));
    expect(actions.copyViewLink).toHaveBeenCalled();
  });

  it("selects a card on click, and is read-only when the plan can't be edited", () => {
    const { $, actions } = setup(PLAN, true);
    $('.roadmap-card[data-card-id="F2"]').click();
    expect(actions.select).toHaveBeenCalledWith("F2");
    expect($('[data-drag-card="F2"]').getAttribute("draggable")).toBeNull();
    expect($("[data-roadmap-capacity]")).toBeNull();
    expect(text($('[data-lane-row="impact:I1"] [data-horizon="next"]'))).toBe("Nothing planned for next");
  });

  it("routes a blocking link round the right when the blocked card is not further right", () => {
    expect(blockPath({ left: 0, right: 100, top: 0, bottom: 40 }, { left: 300, right: 400, top: 200, bottom: 240 }).d).toBe("M 100 20 H 200 V 220 H 294");
    expect(blockPath({ left: 0, right: 100, top: 0, bottom: 40 }, { left: 0, right: 100, top: 100, bottom: 140 }).d).toBe("M 100 20 H 120 V 120 H 106");
  });
});
