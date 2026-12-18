// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { graphFromFolder } from "../../src/model/graph";
import { type Commit, type Snapshot, compareGraphs } from "../../src/model/history";
import { type AppState, type CompareState, initialState } from "../../src/store/app-state";
import { compareBannerHtml, markCompare } from "../../src/viewer/history/compare-view";
import { createHistoryPanel, historyListHtml } from "../../src/viewer/history/history-panel";
import { syncPill } from "../../src/viewer/shell/topbar";
import { agentChange, agentLogEntry } from "../support/agent-change";

const DIR = "public/examples/q3-product-strategy/.syncrel";
const read = (path: string) => readFileSync(`${DIR}/${path}`, "utf8");
const PLAN = read("plan.md");
const LOG = read("log.md");
const BEFORE = graphFromFolder({ "plan.md": PLAN, "log.md": LOG });
const AFTER = graphFromFolder({ "plan.md": agentChange(PLAN), "log.md": agentLogEntry(LOG) });
const at = (day: number, hours: number, minutes: number) => new Date(2026, 11, day, hours, minutes).getTime();
const NOW = at(5, 20, 0);
const text = (element: Element | null) => (element?.textContent ?? "").replace(/\s+/g, " ").trim();

const SNAPSHOTS: Snapshot[] = [
  { id: 3, ts: at(5, 19, 59), author: "Claude Code", words: "Added a deliverable; re-scored Linear-ready engineering export", counts: { added: 1, changed: 2, removed: 0 } },
  { id: 2, ts: at(5, 19, 41), author: "You", words: "Approved the plan changes", counts: { added: 0, changed: 0, removed: 0 } },
  { id: 1, ts: at(4, 22, 10), author: "Codex", words: "The plan as Syncrel first saw it", counts: { added: 0, changed: 0, removed: 0 } },
];
const COMMITS: Commit[] = [{ hash: "7be4100".padEnd(40, "0"), ts: at(5, 16, 2), author: "Claude Code", message: "Marked Metered events API done", url: "https://github.com/acme/app/commit/7be4100" }];

const compareState = (patch: Partial<CompareState> = {}): CompareState => ({ viewing: null, base: 2, diff: compareGraphs(BEFORE, AFTER), viewingLabel: "19:59", baseLabel: "19:41", ...patch });

const historyState = (patch: Partial<AppState> = {}): AppState =>
  initialState({
    graph: AFTER,
    source: { kind: "folder", repo: "acme-app", readOnly: false },
    sync: { status: "watching", updatedAt: NOW },
    historyOpen: true,
    versions: { snapshots: SNAPSHOTS, commits: COMMITS },
    ...patch,
  });

describe("the history panel", () => {
  it("lists versions and commits newest first, grouped by day", () => {
    const host = document.createElement("div");
    host.innerHTML = historyListHtml(historyState(), NOW);
    expect([...host.querySelectorAll(".history-day")].map(text)).toEqual(["Today", "Yesterday"]);
    const rows = [...host.querySelectorAll(".history-row")];
    expect(rows.map((row) => text(row.querySelector(".history-time")))).toEqual(["19:59", "19:41", "16:02", "22:10"]);
    expect(text(rows[0])).toContain("Viewing");
    expect(rows[0].querySelector("[data-view-version]")).toBeNull();
    expect(text(rows[0].querySelector(".history-meta"))).toBe("snapshot +1 ~2");
    expect(rows[1].querySelector("[data-compare-version]")?.getAttribute("aria-label")).toBe("Compare with 19:41, You: Approved the plan changes");
    const commit = rows[2].querySelector("a");
    expect(text(commit)).toBe("commit 7be4100");
    expect(commit?.getAttribute("href")).toBe("https://github.com/acme/app/commit/7be4100");
    expect(rows[2].querySelector("[data-compare-version]")).toBeNull();
  });

  it("marks the version viewed and the one compared with", () => {
    const host = document.createElement("div");
    host.innerHTML = historyListHtml(historyState({ compare: compareState() }), NOW);
    const marks = [...host.querySelectorAll(".history-row")].map((row) => text(row.querySelector(".history-mark")));
    expect(marks).toEqual(["Viewing", "Compared with", "", ""]);
    expect(host.querySelector('[data-compare-version="2"]')?.getAttribute("aria-pressed")).toBe("true");
    host.innerHTML = historyListHtml(historyState({ compare: compareState({ viewing: 1, base: 2 }) }), NOW);
    expect([...host.querySelectorAll(".history-row")].map((row) => text(row.querySelector(".history-mark")))).toEqual(["", "Compared with", "", "Viewing"]);
  });

  it("says when there is nothing yet", () => {
    expect(historyListHtml(historyState({ versions: null }), NOW)).toContain("Loading history");
    expect(historyListHtml(historyState({ versions: { snapshots: [], commits: [] } }), NOW)).toContain("Versions show up here as the plan changes");
  });

  it("compares, views and closes", () => {
    const actions = { compareWith: vi.fn(), view: vi.fn(), restore: vi.fn(async () => true), close: vi.fn() };
    const panel = createHistoryPanel(actions, { now: () => NOW });
    document.body.append(panel.element);
    panel.update(historyState());
    panel.element.querySelector<HTMLElement>('[data-compare-version="2"]')?.click();
    expect(actions.compareWith).toHaveBeenCalledWith(2);
    panel.element.querySelector<HTMLElement>('[data-view-version="1"]')?.click();
    expect(actions.view).toHaveBeenCalledWith(1);
    panel.element.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(actions.close).toHaveBeenCalled();
    expect(text(panel.element.querySelector(".history-note"))).toContain("Git keeps both");
    panel.element.remove();
  });

  it("says a restore made a new version", () => {
    const panel = createHistoryPanel({ compareWith: vi.fn(), view: vi.fn(), restore: vi.fn(async () => true), close: vi.fn() }, { now: () => NOW });
    panel.update(historyState({ compare: compareState() }));
    const restored: Snapshot = { id: 4, ts: at(5, 20, 0), author: "You", words: "Restored 19:41", counts: { added: 0, changed: 1, removed: 1 } };
    panel.update(historyState({ compare: null, versions: { snapshots: [restored, ...SNAPSHOTS], commits: COMMITS } }));
    expect(text(panel.element.querySelector(".history-status"))).toBe("Restored 19:41. It is now the newest version.");
  });

  it("can't restore a read-only plan", () => {
    const panel = createHistoryPanel({ compareWith: vi.fn(), view: vi.fn(), restore: vi.fn(async () => true), close: vi.fn() }, { now: () => NOW });
    panel.update(historyState({ source: { kind: "example", repo: "q3-product-strategy", readOnly: true } }));
    expect(text(panel.element.querySelector(".history-note"))).toBe("This plan is read-only here, so versions can be compared but not restored.");
  });
});

describe("the sync pill", () => {
  it("opens the history", () => {
    const host = document.createElement("div");
    host.innerHTML = syncPill({ status: "watching", updatedAt: NOW }, false);
    const pill = host.querySelector("button[data-action=history]");
    expect(pill?.getAttribute("aria-expanded")).toBe("false");
    expect(text(pill)).toMatch(/^History: Watching/);
    host.innerHTML = syncPill({ status: "watching", updatedAt: NOW }, true);
    expect(host.querySelector("button")?.getAttribute("aria-expanded")).toBe("true");
  });
});

describe("two versions on the map", () => {
  it("names the versions, counts the changes and offers Restore", () => {
    const host = document.createElement("div");
    host.innerHTML = compareBannerHtml(compareState(), true);
    expect(text(host.querySelector(".compare-title"))).toBe("Comparing 19:59 with 19:41 3 changes");
    expect([...host.querySelectorAll("button")].map(text)).toEqual(["Restore 19:41", "Back to now"]);
    host.innerHTML = compareBannerHtml(compareState({ diff: compareGraphs(AFTER, AFTER) }), false);
    expect(text(host.querySelector(".compare-title"))).toBe("Comparing 19:59 with 19:41 No changes");
    expect([...host.querySelectorAll("button")].map(text)).toEqual(["Back to now"]);
  });

  it("marks added, changed and unchanged cards, and says so in their names", () => {
    const compare = compareState();
    const world = document.createElement("div");
    const slot = (id: string, name: string) => `<div data-card-slot="${id}"><div data-card-id="${id}" aria-label="${name}"></div></div>`;
    const link = AFTER.links.find((entry) => compare.diff.linksAdded.has(entry.id));
    world.innerHTML = `${slot("D2", "Deliverable: Usage preview in admin console")}${slot("F4", "Feature: Linear-ready engineering export")}${slot("G1", "Goal: Expand enterprise revenue")}<svg><g class="edge" data-link-id="${link?.id}"></g></svg>`;
    markCompare(world, compare);
    const card = (id: string) => world.querySelector(`[data-card-slot="${id}"]`) as HTMLElement;
    expect(card("D2").classList.contains("is-added")).toBe(true);
    expect(text(card("D2").querySelector(".compare-tag"))).toBe("+ Added");
    expect(card("D2").querySelector("[data-card-id]")?.getAttribute("aria-label")).toBe("Deliverable: Usage preview in admin console, added since 19:41");
    expect(card("F4").classList.contains("is-changed-since")).toBe(true);
    expect(text(card("F4").querySelector(".compare-chip"))).toBe("Score 731 → 488");
    expect(card("G1").classList.contains("is-same")).toBe(true);
    expect(world.querySelector("g.edge")?.classList.contains("is-added")).toBe(true);

    // Marking again doesn't repeat the words; clearing takes them off.
    markCompare(world, compare);
    expect(card("D2").querySelectorAll(".compare-mark")).toHaveLength(1);
    markCompare(world, null);
    expect(card("D2").querySelector("[data-card-id]")?.getAttribute("aria-label")).toBe("Deliverable: Usage preview in admin console");
    expect(card("G1").classList.contains("is-same")).toBe(false);
    expect(world.querySelector(".compare-mark")).toBeNull();
  });

  it("shows a removed card from the older version, out of the tab order", () => {
    const compare = compareState({ diff: compareGraphs(AFTER, BEFORE) });
    const world = document.createElement("div");
    world.innerHTML = `<div data-card-slot="D2"><div data-card-id="D2" tabindex="0" aria-label="Deliverable: Usage preview in admin console"></div></div>`;
    markCompare(world, compare);
    expect(text(world.querySelector(".compare-tag"))).toBe("Removed");
    expect(world.querySelector("[data-card-id]")?.getAttribute("tabindex")).toBe("-1");
  });
});
