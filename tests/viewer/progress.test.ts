// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { appendReviewNote } from "../../src/format/review";
import { graphFromFolder } from "../../src/model/graph";
import { initialState } from "../../src/store/app-state";
import { createProgressView, whenOf, whenWords } from "../../src/viewer/progress/progress-view";

const DIR = "public/examples/q3-product-strategy/.syncrel";
const read = (path: string) => readFileSync(`${DIR}/${path}`, "utf8");
const FILES: Record<string, string> = {
  "plan.md": read("plan.md"),
  "log.md": read("log.md"),
  "review.md": read("review.md"),
  "rules.md": read("rules.md"),
  "specs/SR-14-usage-billing.md": read("specs/SR-14-usage-billing.md"),
};
/** The evening the example was written: 5 December 2026, 20:10. */
const NOW = new Date(2026, 11, 5, 20, 10).getTime();
const text = (element: Element | null) => (element?.textContent ?? "").replace(/\s+/g, " ").trim();

const setup = (files: Record<string, string> = FILES, readOnly = false) => {
  const actions = { openSpec: vi.fn(), answer: vi.fn(async () => true) };
  const view = createProgressView(actions, { now: () => NOW });
  document.body.replaceChildren(view.element);
  const graph = graphFromFolder(files);
  view.update(initialState({ graph, source: { kind: "example", readOnly }, lens: "progress" }));
  const $ = (selector: string) => view.element.querySelector<HTMLElement>(selector) as HTMLElement;
  const $$ = (selector: string) => [...view.element.querySelectorAll<HTMLElement>(selector)];
  return { view, actions, graph, $, $$ };
};

describe("dates as people say them", () => {
  it("says the time today, Yesterday, or the day, and reads a session's end", () => {
    expect(whenWords("2026-12-05 19:41", NOW)).toBe("19:41");
    expect(whenWords("2026-12-04 22:10", NOW)).toBe("Yesterday 22:10");
    expect(whenWords("2026-12-04", NOW)).toBe("Yesterday");
    expect(whenWords("2026-12-05", NOW)).toBe("Today");
    expect(whenWords("2026-11-28 09:05", NOW)).toBe("28 Nov 09:05");
    expect(whenWords("2025-12-28", NOW)).toBe("28 Dec 2025");
    expect(whenWords("last Tuesday", NOW)).toBe("last Tuesday");
    expect(whenOf("2026-12-05 15:10 to 16:02", NOW)).toEqual({ start: "15:10", end: "16:02", today: true });
  });
});

describe("the progress lens", () => {
  it("shows the totals, the checks and the phases with their done counts", () => {
    const { $, $$ } = setup();
    expect(text($(".progress-toolbar"))).toBe("Progress kept by your agent in plan.md and log.md 7 of 15 tasks 47% Checks: 6 passed, 1 warning");
    expect($(".progress-meter").getAttribute("aria-valuenow")).toBe("47");
    expect($(".progress-checks").classList.contains("is-warning")).toBe(true);
    expect($$(".progress-phase-head").map(text)).toEqual([
      "Done: 1 Metering foundation 4 of 4 tasks done 4/4",
      "Under way: 2 Usage-based billing 3 of 5 tasks done 3/5",
      "Not started: 3 Engineering export 0 of 3 tasks done 0/3",
      "Not started: 4 Reader polls 0 of 3 tasks done 0/3",
    ]);
    expect($$(".progress-phase:nth-child(2) .progress-segment.is-done").length).toBe(3);
    expect(text($(".progress-phase:nth-child(3) .progress-waits"))).toBe("Waits on phase 2");
    // The phase under way is open, the others closed.
    expect($$(".progress-phase-head").map((head) => head.getAttribute("aria-expanded"))).toEqual(["false", "true", "false", "false"]);
    expect(text($(".progress-task.is-current"))).toBe("Under way: 2.4 Invoice line items now");
    expect($(".progress-task.is-current").getAttribute("aria-current")).toBe("step");
  });

  it("opens and closes a phase's tasks", () => {
    const { $ } = setup();
    $('[data-phase="1"]').focus();
    $('[data-phase="1"]').click();
    expect($('[data-phase="1"]').getAttribute("aria-expanded")).toBe("true");
    expect(($("#progress-phase-1") as HTMLElement).hidden).toBe(false);
    expect(document.activeElement).toBe($('[data-phase="1"]'));
    $('[data-phase="2"]').click();
    expect(($("#progress-phase-2") as HTMLElement).hidden).toBe(true);
  });

  it("shows the task under way with its done-when list, and opens its spec", () => {
    const { $, $$, actions } = setup();
    const now = $(".progress-now");
    expect(text(now.querySelector(".progress-card-head"))).toBe("Working on now started 19:41 · Claude Code");
    expect(text(now.querySelector(".progress-now-title"))).toBe("2.4 Invoice line items");
    expect(text(now.querySelector(".progress-builds"))).toBe("Usage-based billing · Spec SR-14");
    expect($$(".progress-criterion").map(text)).toEqual([
      "Done: One invoice line per meter per workspace",
      "Not yet: Tiers prorate when a plan changes mid-cycle",
      "Not yet: Totals match the admin usage preview",
    ]);
    $('[data-open-spec="F1"]').click();
    expect(actions.openSpec).toHaveBeenCalledWith("F1");
  });

  it("shows what waits on the person, what comes next, and the decisions", () => {
    const { $, $$ } = setup();
    const question = $(".progress-question");
    expect(text(question.querySelector(".progress-card-head"))).toBe("Waiting on you asked 19:58");
    expect(text(question.querySelector(".progress-question-text"))).toBe("Round partial units up or down?");
    expect(text(question.querySelector(".progress-context"))).toMatch(/^The pricing doc does not say\./);
    expect($$(".progress-question button").map(text)).toEqual(["Round up", "Round down", "Answer in your own words"]);
    expect($$('[aria-labelledby="progress-next-label"] .progress-row').map(text)).toEqual([
      "2.5 Admin usage preview highest score that is not blocked",
      "3.1 Export schema after phase 2",
    ]);
    expect($('[aria-labelledby="progress-next-label"] .progress-row:nth-child(2) .progress-row-why').classList.contains("is-waiting")).toBe(true);
    expect($$('[aria-labelledby="progress-decisions-label"] .progress-row').map(text)).toEqual([
      "19:52 Meter API calls first, from the reader poll (58%).",
      "Yesterday Keep seat prices until renewal.",
    ]);
  });

  it("shows the session log, newest first, with who worked and when", () => {
    const { $$ } = setup();
    expect($$(".progress-entry-head").map(text)).toEqual(["Claude Code 19:41 to now", "Claude Code 15:10 to 16:02", "Codex Yesterday 22:10", "You Yesterday 18:30"]);
    expect($$(".progress-entry:first-child .progress-entry-item").map(text)).toEqual([
      "Did Finished the aggregation job. Started invoice line items.",
      "Next Prorated tiers.",
      "Asked Round partial units up or down?",
    ]);
    expect($$(".progress-entry .avatar").length).toBe(1);
  });

  it("answers with a quick answer or the person's own words", async () => {
    const { $, actions } = setup();
    $('[data-option="Round up"]').click();
    expect(actions.answer).toHaveBeenCalledWith(expect.objectContaining({ taskId: "2.4", text: "Round partial units up or down?" }), "Round up");

    $("[data-own]").click();
    const area = $(".progress-own textarea") as HTMLTextAreaElement;
    expect(document.activeElement).toBe(area);
    area.value = "Round up, but show the exact usage";
    area.dispatchEvent(new Event("input", { bubbles: true }));
    $(".progress-own").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    expect(actions.answer).toHaveBeenLastCalledWith(expect.objectContaining({ taskId: "2.4" }), "Round up, but show the exact usage");
    await vi.waitFor(() => expect(actions.answer).toHaveBeenCalledTimes(2));
  });

  it("cancels an answer in the person's own words, back to the answer buttons", () => {
    const { $, actions } = setup();
    $("[data-own]").click();
    $("[data-own-cancel]").click();
    expect($(".progress-own")).toBeNull();
    expect(document.activeElement).toBe($("[data-own]"));
    expect(actions.answer).not.toHaveBeenCalled();
  });

  it("says when the answer is in review.md, and offers no answers while read-only", () => {
    const review = appendReviewNote(FILES["review.md"], { date: "2026-12-05 20:02", subject: "Question 2.4", text: "Answer: Round up." });
    const { $ } = setup({ ...FILES, "review.md": review });
    expect(text($(".progress-sent"))).toBe(`You answered "Round up". It's in review.md for your agent's next step.`);
    expect($(".progress-question [data-option]")).toBeNull();

    const readOnly = setup(FILES, true);
    expect(readOnly.$(".progress-question [data-option]")).toBeNull();
    expect(text(readOnly.$(".progress-question .progress-empty"))).toBe("Open your plan's folder to answer here, or add your answer to review.md.");
  });

  it("explains each empty part for a plan with no phases, log or decisions", () => {
    const { $, $$ } = setup({ "plan.md": "---\nplan: Empty\n---\n" });
    expect(text($(".progress-toolbar .progress-count"))).toBe("0 of 0 tasks");
    expect($$(".progress-empty").map(text)).toEqual([
      'No phases yet. Your agent lists phases and their tasks in plan.md under "## Phases".',
      "Nothing is under way. When your agent starts a task, it marks it [~] in plan.md and it shows here.",
      "No tasks are waiting to start.",
      'No decisions yet. Your agent writes them in plan.md under "## Decisions".',
      "No sessions yet. Your agent adds one to log.md when it finishes a session: what it did, what is next, and what it asked.",
    ]);
  });
});
