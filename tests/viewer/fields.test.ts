// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { PlanEdit } from "../../src/model/edits";
import { graphFromFolder } from "../../src/model/graph";
import { initialState } from "../../src/store/app-state";
import { createFieldsView } from "../../src/viewer/fields/fields-view";

const PLAN = readFileSync("public/examples/q3-product-strategy/.syncrel/plan.md", "utf8");
const Q3 = graphFromFolder({ "plan.md": PLAN });

const text = (element: Element | null) => (element?.textContent ?? "").replace(/\s+/g, " ").trim();

const setup = (readOnly = false) => {
  const edits: PlanEdit[] = [];
  const actions = {
    select: vi.fn(),
    edit: vi.fn(async (edit: PlanEdit) => {
      edits.push(edit);
      return true;
    }),
    addFeature: vi.fn(async () => {}),
    scoreIt: vi.fn(),
  };
  const view = createFieldsView(actions);
  document.body.replaceChildren(view.element);
  view.update(initialState({ graph: Q3, source: { kind: "example", readOnly }, lens: "fields", selected: "F1" }));
  const $ = <T extends Element = HTMLElement>(selector: string) => view.element.querySelector<T>(selector) as T;
  const $$ = (selector: string) => [...view.element.querySelectorAll<HTMLElement>(selector)];
  return { view, actions, edits, $, $$ };
};

describe("the fields lens", () => {
  it("shows features under their impact with their rank and why", () => {
    const { $, $$ } = setup();
    expect($$("thead th").map(text)).toEqual(["Card", "Status", "Score", "Why it ranks here"]);
    expect($$(".fields-group-toggle").map(text)).toEqual(["Faster self-serve upgrades 3 features", "Predictable invoices 1 feature"]);
    expect($$(".fields-row").map((row) => row.dataset.cardRow)).toEqual(["F1", "F2", "F3", "F4"]);
    const f4 = ["fields-name", "fields-blocked", "fields-status-button", "fields-score-button", "fields-why"].map((name) => text($(`[data-card-row="F4"] .${name}`)));
    expect(f4).toEqual(["Linear-ready engineering export", "Blocked", "Planned", "#2 731", "Helps a great deal for 12 weeks, but waits on #1"]);
    expect($('[data-score-tip="F4"]').getAttribute("aria-label")).toBe("Rank #2, 731 (score, 2 of 3). Why #2?");
    expect(text($('[data-card-row="F3"] .fields-score'))).toBe("Needs Score it");
    expect($('[data-card-row="F1"]').classList.contains("is-selected")).toBe(true);
    expect(text($(".fields-unscored"))).toBe("1 unscored · can't be ranked yet");
    expect(text($(".fields-footer"))).toBe("4 features · 1 needs scoring · best value first within each impact Edits here update the map and roadmap instantly");
  });

  it("explains a score in words, with the math a click away", () => {
    const { $ } = setup();
    $('[data-score-tip="F4"]').click();
    expect(text($(".fields-tip"))).toBe("Why #2? It helps a great deal for 12 weeks of work. It waits until Usage-based billing ships. Show the math");
    $('[data-fields-action="math"]').click();
    expect(text($(".fields-tip-math"))).toBe("3,900 × 3 × 75% ÷ 12 = 731");
    $('[data-score-tip="F4"]').click();
    expect($(".fields-tip")).toBeNull();
  });

  it("groups, sorts and filters from the toolbar", () => {
    const { $, $$ } = setup();
    $('[data-fields-option="group:status"]').click();
    expect($$(".fields-group-name").map(text)).toEqual(["Active", "Planned"]);
    $('[data-fields-option="sort:name"]').click();
    expect($$(".fields-row").map((row) => row.dataset.cardRow)).toEqual(["F1", "F2", "F4", "F3"]);
    $('[data-fields-option="status:planned"]').click();
    expect(text($(".fields-count"))).toBe("3 of 4 features");
    $('[data-fields-group="status:planned"]').click();
    expect($$(".fields-row")).toHaveLength(0);
    expect($('[data-fields-group="status:planned"]').getAttribute("aria-expanded")).toBe("false");
  });

  it("adds the framework's inputs under plain headers, and their cells write through the writer", async () => {
    const { $, $$, edits } = setup();
    $('[data-fields-columns="all"]').click();
    expect($$("thead th").map(text)).toEqual(["Card", "Status", "People reached", "Helps each", "How sure", "Work", "Score", "Why it ranks here"]);
    expect(text($('[data-fields-edit="F1|effort"]'))).toBe("24 weeks");
    $('[data-fields-edit="F2|effort"]').click();
    const input = $<HTMLInputElement>('[data-fields-input="F2|effort"]');
    expect(input.value).toBe("12");
    input.value = "6";
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await Promise.resolve();
    expect(edits).toHaveLength(1);
    expect(edits[0](PLAN)).toBe(PLAN.replace("| F2 | Inline spec polls | planned | later | | 5500 | 1 | 80% | 12 |", "| F2 | Inline spec polls | planned | later | | 5500 | 1 | 80% | 6 |"));
  });

  it("changes a status from its menu and renames with F2", () => {
    const { $, edits } = setup();
    $('[data-fields-option="set-status:F3:active"]').click();
    expect(edits[0](PLAN)).toContain("| F3 | SSO for enterprise admins | active |");
    $('[data-select-card="F2"]').dispatchEvent(new KeyboardEvent("keydown", { key: "F2", bubbles: true }));
    const name = $<HTMLInputElement>('[data-fields-input="F2|card"]');
    expect(name.value).toBe("Inline spec polls");
    name.value = "Reader polls";
    name.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(edits[1](PLAN)).toContain('F2@{ shape: rect, label: "Reader polls" }');
  });

  it("sends Score it, rows, New feature and the unscored count to their actions", () => {
    const { $, actions } = setup();
    $('[data-score-it="F3"]').click();
    expect(actions.scoreIt).toHaveBeenCalledWith("F3");
    $('.fields-unscored').click();
    expect(actions.scoreIt).toHaveBeenCalledTimes(2);
    ($('[data-card-row="F2"] .fields-why') as HTMLElement).click();
    expect(actions.select).toHaveBeenCalledWith("F2");
    $('[data-fields-action="new-feature"]').click();
    expect(actions.addFeature).toHaveBeenCalled();
  });

  it("adds a field as a new column", () => {
    const { $, edits } = setup();
    $('[data-fields-action="add-field"]').click();
    const input = $<HTMLInputElement>("#fields-new-field");
    input.value = "Team";
    $('[data-fields-form="add-field"]').dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    expect(edits[0](PLAN).split("\n").find((line) => line.startsWith("| id |"))).toMatch(/\| spec \| Team \|$/);
    expect($('[data-fields-columns="all"]').getAttribute("aria-pressed")).toBe("true");
  });

  it("is read-only for a plan that can't be edited", () => {
    const { $, $$ } = setup(true);
    expect($$(".fields-status-button, .fields-cell, .fields-new-button, .fields-add")).toHaveLength(0);
    expect(text($(".fields-footer"))).toContain("This plan is read-only here");
    // The score still explains itself.
    expect($('[data-score-tip="F1"]')).not.toBeNull();
  });
});
