// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { graphFromFolder } from "../../src/model/graph";
import { acknowledge, reviewItems, snapshotOf } from "../../src/model/review";
import { type AppState, initialState } from "../../src/store/app-state";
import { agentButton } from "../../src/viewer/shell/topbar";
import { createAgentPanel } from "../../src/viewer/review/agent-panel";
import { agentName, changeWords, clockOf, requestOf, seenScores } from "../../src/viewer/review/changes";
import { agentChange, agentLogEntry } from "../support/agent-change";

const DIR = "public/examples/q3-product-strategy/.syncrel";
const read = (path: string) => readFileSync(`${DIR}/${path}`, "utf8");
const PLAN = read("plan.md");
const LOG = read("log.md");
const BEFORE = graphFromFolder({ "plan.md": PLAN, "log.md": LOG });
const AFTER = graphFromFolder({ "plan.md": agentChange(PLAN), "log.md": agentLogEntry(LOG) });
const NOW = new Date(2026, 11, 5, 19, 59).getTime();
const WROTE = new Date(2026, 11, 5, 19, 58, 56).getTime();
const text = (element: Element | null) => (element?.textContent ?? "").replace(/\s+/g, " ").trim();

const reviewState = (patch: Partial<AppState> = {}): AppState => {
  const seen = snapshotOf(BEFORE, 0);
  return initialState({
    graph: AFTER,
    source: { kind: "folder", repo: "acme-app", readOnly: false },
    sync: { status: "watching", updatedAt: WROTE },
    review: { seen, items: reviewItems(seen, AFTER) },
    agentOpen: true,
    agentWrites: [
      { at: WROTE, path: "plan.md", words: "added a deliverable and a link, re-scored Linear-ready engineering export" },
      { at: WROTE + 1000, path: "log.md", words: "session notes and next step" },
    ],
    ...patch,
  });
};

const setup = (state: AppState = reviewState()) => {
  const actions = { approve: vi.fn(), sendBack: vi.fn(async () => true), show: vi.fn(), changeFolder: vi.fn() };
  const panel = createAgentPanel(actions, { now: () => NOW });
  document.body.replaceChildren(panel.element);
  panel.update(state);
  const $ = (selector: string) => panel.element.querySelector<HTMLElement>(selector) as HTMLElement;
  const $$ = (selector: string) => [...panel.element.querySelectorAll<HTMLElement>(selector)];
  return { panel, actions, $, $$, state };
};

describe("what the agent panel says about each change", () => {
  it("names the agent and what the person asked for", () => {
    expect(agentName(AFTER)).toBe("Claude Code");
    expect(agentName(graphFromFolder({ "plan.md": PLAN }))).toBe("Your agent");
    expect(requestOf(AFTER)).toEqual({ date: "2026-12-05 19:58", text: "Find gaps under our enterprise goal and draft what we should ship next." });
    expect(requestOf(BEFORE)).toBeNull();
    expect(clockOf("2026-12-05 15:10 to 16:02")).toBe("15:10");
    expect(clockOf("2026-12-04")).toBe("2026-12-04");
  });

  it("words new cards, new links and re-scores, with the old and new score", () => {
    const items = reviewItems(snapshotOf(BEFORE), AFTER);
    const before = seenScores(snapshotOf(BEFORE), AFTER);
    const words = items.map((item) => changeWords(item, AFTER, before));
    expect(words[0]).toEqual({ title: "New deliverable: Usage preview in admin console", detail: `Line ${AFTER.cards.find((card) => card.id === "D2")?.line} of plan.md.` });
    expect(words[1].title).toBe("Link: Usage-based billing hands off to Usage preview in admin console");
    expect(words[2].title).toBe("Score: Linear-ready engineering export, impact 3 → 2");
    expect(words[2].score).toEqual({ framework: "RICE", before: "731", after: "488" });
    expect(words[2].detail).toBe("RICE 731 → 488.");
  });

  it("words other changes and what was removed", () => {
    const renamed = graphFromFolder({ "plan.md": PLAN.replace("| F2 | Inline spec polls | planned |", "| F2 | Inline spec polls | active |") });
    const [change] = reviewItems(snapshotOf(BEFORE), renamed);
    expect(changeWords(change, renamed, seenScores(BEFORE, renamed))).toEqual({ title: "Changed: Inline spec polls", detail: "Status planned → active." });
    const removed = reviewItems(snapshotOf(AFTER), BEFORE).map((item) => changeWords(item, BEFORE, seenScores(AFTER, BEFORE)).title);
    expect(removed).toEqual([
      "Score: Linear-ready engineering export, impact 2 → 3",
      "Removed deliverable: Usage preview in admin console",
      "Removed link: Usage-based billing hands off to D2",
    ]);
  });
});

describe("the agent panel", () => {
  it("shows who wrote, where, what they were asked, what they wrote and each change", () => {
    const { $, $$ } = setup();
    expect(text($(".agent-head"))).toBe("Claude Code writing to .syncrel/ · 3s ago");
    expect(text($(".agent-watch"))).toBe("Watching acme-app/.syncrel Change");
    expect(text($(".agent-request"))).toBe("You asked · 19:58 Find gaps under our enterprise goal and draft what we should ship next.");
    expect($$(".agent-writes li").map(text)).toEqual([
      "19:58 plan.md · added a deliverable and a link, re-scored Linear-ready engineering export",
      "19:58 log.md · session notes and next step",
    ]);
    expect(text($("#agent-changes-label"))).toBe("Changed since you looked 3");
    expect($$(".agent-change-title").map(text)).toEqual([
      "New deliverable: Usage preview in admin console",
      "Link: Usage-based billing hands off to Usage preview in admin console",
      "Score: Linear-ready engineering export, impact 3 → 2",
    ]);
    expect($$('[data-change-action="approve"]').map((button) => button.getAttribute("aria-label"))[0]).toBe("Looks good: New deliverable: Usage preview in admin console");
    expect(text($(".agent-foot"))).toBe("Approve all 3 Send back with a note Notes go to .syncrel/review.md. The agent reads it before its next step.");
  });

  it("Looks good marks a row Approved and moves on to the next change", () => {
    const { panel, actions, $, $$, state } = setup();
    $('[data-change-key="card:D2"] [data-change-action="approve"]').click();
    expect(actions.approve).toHaveBeenCalledWith(new Set(["card:D2"]));
    // The app takes the change into the snapshot; the row stays, answered.
    const seen = acknowledge(state.review!.seen, AFTER, new Set(["card:D2"]));
    panel.update({ ...state, review: { seen, items: reviewItems(seen, AFTER) } });
    expect(text($('[data-change-key="card:D2"] .agent-outcome'))).toBe("Approved");
    expect(text($("#agent-changes-label"))).toBe("Changed since you looked 2");
    expect($$(".agent-change")).toHaveLength(3);
    expect(document.activeElement).toBe($('[data-change-key^="link+"] [data-change-action="approve"]'));
    expect(text($('[role="status"]'))).toBe("Approved: New deliverable: Usage preview in admin console.");
  });

  it("Send back asks for a note, sends it, and keeps the words the row had", async () => {
    const { panel, actions, $, state } = setup();
    $('[data-change-key="card:F4"] [data-change-action="send-back"]').click();
    const input = $(".agent-note-input") as HTMLTextAreaElement;
    expect(document.activeElement).toBe(input);
    expect(text($(".agent-note-label"))).toBe("Your note to the agent");
    expect($('[data-change-key="card:F4"] [data-change-action="send-back"]').getAttribute("aria-expanded")).toBe("true");
    // Nothing is sent without a note.
    input.form?.requestSubmit();
    expect(actions.sendBack).not.toHaveBeenCalled();
    input.value = "Keep impact at 3 for finance teams";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", ctrlKey: true, bubbles: true }));
    await vi.waitFor(() => expect(actions.sendBack).toHaveBeenCalledWith(new Set(["card:F4"]), "Keep impact at 3 for finance teams"));
    const seen = acknowledge(state.review!.seen, AFTER, new Set(["card:F4"]));
    panel.update({ ...state, review: { seen, items: reviewItems(seen, AFTER) } });
    await vi.waitFor(() => expect(text($('[data-change-key="card:F4"] .agent-outcome'))).toBe("Sent back · in review.md"));
    expect(text($('[data-change-key="card:F4"] .agent-change-detail'))).toBe("RICE 731 → 488.");
    expect($(".agent-note")).toBeNull();
  });

  it("Esc closes the note box and gives focus back to Send back", () => {
    const { $ } = setup();
    $('[data-change-key="card:F4"] [data-change-action="send-back"]').click();
    $(".agent-note-input").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect($(".agent-note")).toBeNull();
    expect(document.activeElement).toBe($('[data-change-key="card:F4"] [data-change-action="send-back"]'));
  });

  it("Approve all answers every change and says All caught up", () => {
    const { panel, actions, $, $$, state } = setup();
    $('[data-agent-action="approve-all"]').click();
    expect(actions.approve).toHaveBeenCalledWith("all");
    const seen = acknowledge(state.review!.seen, AFTER, "all");
    panel.update({ ...state, review: { seen, items: [] } });
    expect(text($("#agent-changes-label"))).toBe("All caught up");
    expect($$(".agent-outcome").map(text)).toEqual(["Approved", "Approved", "Approved"]);
    expect($(".agent-foot")).toBeNull();
    expect(document.activeElement).toBe($("#agent-changes-label"));
  });

  it("shows a card from its row, and Change opens another folder", () => {
    const { actions, $ } = setup();
    $('[data-change-show="D2"]').click();
    expect(actions.show).toHaveBeenCalledWith("D2");
    $('[data-agent-action="change-folder"]').click();
    expect(actions.changeFolder).toHaveBeenCalled();
  });

  it("offers only Looks good on a read-only plan, and says why", () => {
    const { $, $$ } = setup(reviewState({ source: { kind: "github", repo: "acme/app", readOnly: true }, sync: { status: "read-only", updatedAt: WROTE } }));
    expect($$('[data-change-action="send-back"]')).toHaveLength(0);
    expect($('[data-agent-action="send-back-all"]')).toBeNull();
    expect(text($(".agent-watch"))).toBe("Reading acme/app Change");
    expect(text($(".agent-foot-note"))).toBe("This plan is read-only, so notes can't be written. Looks good marks a change as seen on this computer.");
  });

  it("says when nothing has changed", () => {
    const seen = snapshotOf(AFTER, 0);
    const { $ } = setup(reviewState({ review: { seen, items: [] }, agentWrites: [] }));
    expect(text($("#agent-changes-label"))).toBe("All caught up");
    expect(text($(".agent-empty"))).toBe("Nothing has changed since you last looked. New cards, links and scores from your agent show up here.");
    expect(text($(".agent-status"))).toBe("Last session 2026-12-05 19:58");
  });

  it("starts afresh when another plan opens", () => {
    const { panel, $, $$, state } = setup();
    $('[data-change-key="card:D2"] [data-change-action="approve"]').click();
    panel.update({ ...state, source: { kind: "folder", repo: "other", readOnly: false } });
    expect($$(".agent-outcome")).toHaveLength(0);
    expect($$(".agent-change")).toHaveLength(3);
  });
});

describe("the agent in the top bar", () => {
  it("says how many changes wait, and whether the panel is open", () => {
    const holder = document.createElement("div");
    holder.innerHTML = agentButton(reviewState());
    const button = holder.querySelector("button") as HTMLButtonElement;
    expect(button.getAttribute("aria-label")).toBe("Claude Code: 3 changes since you looked");
    expect(button.getAttribute("aria-pressed")).toBe("true");
    expect(text(button.querySelector(".agent-badge"))).toBe("3");
    holder.innerHTML = agentButton(reviewState({ review: { seen: snapshotOf(AFTER), items: [] }, agentOpen: false }));
    expect(holder.querySelector("button")?.getAttribute("aria-label")).toBe("Claude Code: nothing new since you looked");
    expect(holder.querySelector(".agent-badge")).toBeNull();
  });
});
