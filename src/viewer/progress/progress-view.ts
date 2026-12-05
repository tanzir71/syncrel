// The Progress lens (screen 11, Figma 42:3108): the phases and their tasks on the left, what
// the agent is working on and what waits on the person in the middle, and the session log on
// the right. The agent keeps all of it in plan.md and log.md; the person answers questions,
// which Syncrel adds to review.md for the agent to read at its next step.

import { checkWords, countChecks, runChecks } from "../../checks/checks";
import type { Decision, LogEntry, Question, Task, TaskState } from "../../format/types";
import { questionSubject } from "../../format/review";
import { listWords } from "../../model/framework-copy";
import { type NextTask, type PhaseProgress, type Progress, progressOf } from "../../model/progress";
import type { PlanGraph } from "../../model/types";
import type { AppState } from "../../store/app-state";
import { isEditable } from "../shell/banner";
import { agentAvatar, avatar } from "../ui/controls";
import { glyph } from "../ui/glyph";
import { attrs, cx, esc } from "../ui/html";
import { icon } from "../ui/icons";
import { statusIcon } from "../ui/status";

export interface ProgressActions {
  /** Opens the Spec lens on a card. */
  openSpec(cardId: string): void;
  /** Adds the person's answer to review.md; resolves whether it was saved. */
  answer(question: Question, text: string): Promise<boolean>;
  /** Shows a card on the map, selected. */
  openCard(cardId: string): void;
  /** Adds a note for the agent to review.md; resolves whether it was saved. */
  ask(subject: string, text: string): Promise<boolean>;
}

export interface ProgressOptions {
  /** The clock, for "19:41" and "Yesterday". */
  now?: () => number;
}

export interface ProgressView {
  element: HTMLElement;
  update(state: AppState): void;
}

// ---------- Dates as people say them ----------

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DATE = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?(?:\s*(?:to|–|-)\s*(\d{1,2}):(\d{2}))?\s*$/;

export interface When {
  /** "19:41", "Yesterday 22:10", "4 Dec 18:30", "Yesterday". */
  start: string;
  /** "16:02" when the log names the end of a session. */
  end?: string;
  today: boolean;
}

const two = (value: string | number) => String(value).padStart(2, "0");

/** Reads "2026-12-05 19:41", "2026-12-04" or "2026-12-05 15:10 to 16:02" against today. */
export const whenOf = (text: string, now: number): When | null => {
  const match = DATE.exec(text.trim());
  if (!match) return null;
  const [, year, month, day, hour, minute, endHour, endMinute] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const days = Math.round((today.getTime() - date.getTime()) / 86_400_000);
  const time = hour !== undefined ? `${two(hour)}:${minute}` : "";
  let dayWords: string;
  if (days === 0) dayWords = time ? "" : "Today";
  else if (days === 1) dayWords = "Yesterday";
  else dayWords = `${Number(day)} ${MONTHS[Number(month) - 1]}${date.getFullYear() === today.getFullYear() ? "" : ` ${year}`}`;
  return {
    start: [dayWords, time].filter(Boolean).join(" "),
    ...(endHour !== undefined ? { end: `${two(endHour)}:${endMinute}` } : {}),
    today: days === 0,
  };
};

/** The date as a person would say it, or as written when it isn't a date. */
export const whenWords = (text: string, now: number): string => whenOf(text, now)?.start ?? text;

// ---------- Pieces ----------

const TASK_WORDS: Record<TaskState, string> = { done: "Done", doing: "Under way", todo: "To do", blocked: "Blocked" };

const taskIcon = (state: TaskState): string =>
  state === "blocked"
    ? `<span class="progress-blocked-icon">${icon("blocked", { size: 12 })}</span>`
    : statusIcon(state === "done" ? "done" : state === "doing" ? "active" : "planned");

const stateIcon = (state: TaskState | PhaseProgress["state"]): string =>
  `<span class="${cx("progress-state", `is-${state}`)}">${taskIcon(state)}</span>`;

const mono = (text: string, className = "progress-id"): string => `<span class="${className}">${esc(text)}</span>`;

const label = (text: string, id?: string, count?: number): string =>
  `<h3${attrs({ class: "progress-label", id })}>${esc(text)}${count !== undefined ? ` ${mono(String(count), "progress-label-count")}` : ""}</h3>`;

const phaseWaits = (numbers: string[]): string => `${numbers.length === 1 ? "phase" : "phases"} ${listWords(numbers)}`;

// ---------- Toolbar ----------

const toolbarHtml = (progress: Progress, graph: PlanGraph, checksOpen: boolean): string => {
  const counts = countChecks(runChecks(graph));
  const tone = counts.failing ? "failing" : counts.warnings ? "warning" : "passed";
  return `<header class="progress-toolbar">
    <h2 class="progress-title">Progress</h2>
    <p class="progress-kept">kept by your agent in plan.md and log.md</p>
    <div class="progress-totals">
      <span class="progress-count">${progress.done} of ${progress.total} tasks</span>
      <span${attrs({
        class: "progress-meter",
        role: "progressbar",
        "aria-label": "Tasks done",
        "aria-valuemin": 0,
        "aria-valuemax": 100,
        "aria-valuenow": progress.percent,
      })}><span class="progress-meter-fill" style="width:${progress.percent}%"></span></span>
      <span class="progress-percent">${progress.percent}%</span>
      <span class="progress-rule" aria-hidden="true"></span>
      <button${attrs({
        type: "button",
        id: "progress-checks-toggle",
        class: cx("progress-checks", `is-${tone}`, checksOpen && "is-open"),
        "data-checks-toggle": "",
        "aria-expanded": String(checksOpen),
        "aria-controls": "progress-side",
      })}><span class="progress-dot" aria-hidden="true"></span>Checks: ${esc(checkWords(counts))}</button>
    </div>
  </header>`;
};

// ---------- Phases ----------

const segmentsHtml = (entry: PhaseProgress): string =>
  `<span class="progress-segments" aria-hidden="true">${entry.phase.tasks
    .map((task) => `<span class="${cx("progress-segment", task.state === "done" && "is-done")}"></span>`)
    .join("")}</span>`;

const taskRowHtml = (task: Task, current: boolean, author: string | null): string =>
  `<li class="${cx("progress-task", `is-${task.state}`, current && "is-current")}"${current ? ` aria-current="step"` : ""}>
    ${stateIcon(task.state)}<span class="sr-only">${TASK_WORDS[task.state]}:</span>
    ${mono(task.id)} <span class="progress-task-title">${esc(task.title)}</span>${
      current ? ` <span class="progress-task-now">${agentAvatar(author ?? "Your agent")}<span>now</span></span>` : ""
    }
  </li>`;

const phaseHtml = (entry: PhaseProgress, open: boolean, progress: Progress): string => {
  const { phase } = entry;
  const tasksId = `progress-phase-${phase.number.replace(/[^\w-]/g, "-")}`;
  const current = progress.current?.task;
  const author = progress.current?.session?.author ?? null;
  const tasks = phase.tasks.length
    ? `<ul class="progress-tasks" id="${tasksId}"${open ? "" : " hidden"}>${phase.tasks
        .map((task) => taskRowHtml(task, task === current, author))
        .join("")}</ul>`
    : "";
  const head = `${stateIcon(entry.state)}<span class="sr-only">${entry.state === "done" ? "Done" : entry.state === "doing" ? "Under way" : "Not started"}:</span>
      <span class="progress-phase-name"><span class="progress-phase-number">${esc(phase.number)}</span> ${esc(phase.name)}</span>
      <span class="progress-phase-count"><span class="sr-only">${entry.done} of ${entry.total} tasks done</span> <span aria-hidden="true">${entry.done}/${entry.total}</span></span>`;
  return `<li class="${cx("progress-phase", `is-${entry.state}`, open && "is-open")}">
    ${
      phase.tasks.length
        ? `<button${attrs({ type: "button", class: "progress-phase-head", "data-phase": phase.number, "aria-expanded": String(open), "aria-controls": tasksId })}>${head}</button>`
        : `<div class="progress-phase-head">${head}</div>`
    }
    ${segmentsHtml(entry)}
    ${tasks}
    ${
      entry.waitsOn.length && entry.state !== "done"
        ? `<p class="progress-waits">${icon("blocked", { size: 12 })}<span>Waits on ${esc(phaseWaits(entry.waitsOn))}</span></p>`
        : ""
    }
  </li>`;
};

const phasesHtml = (progress: Progress, open: ReadonlySet<string>): string =>
  `${label("Phases", "progress-phases-label", progress.phases.length)}${
    progress.phases.length
      ? `<ol class="progress-phase-list">${progress.phases.map((entry) => phaseHtml(entry, open.has(entry.phase.number), progress)).join("")}</ol>`
      : `<p class="progress-empty">No phases yet. Your agent lists phases and their tasks in plan.md under "## Phases".</p>`
  }`;

// ---------- Working on now ----------

const nowHtml = (progress: Progress, graph: PlanGraph, now: number): string => {
  const current = progress.current;
  if (!current) {
    return `<section class="progress-card progress-now" aria-labelledby="progress-now-label">
      <div class="progress-card-head">${label("Working on now", "progress-now-label")}</div>
      <p class="progress-empty">Nothing is under way. When your agent starts a task, it marks it [~] in plan.md and it shows here.</p>
    </section>`;
  }
  const { task, card, session } = current;
  const when = session ? whenWords(session.date, now) : "";
  const meta = session ? `<span class="progress-when">${current.started ? "started" : "last session"} ${esc(when)} · ${esc(session.author)}</span>` : "";
  const spec = card?.spec ? graph.specs.find((entry) => entry.path === card.spec) : undefined;
  const specLink =
    card && spec
      ? ` <span class="progress-sep" aria-hidden="true">·</span> <button type="button" class="progress-link" data-open-spec="${esc(card.id)}">Spec ${esc(spec.id ?? card.id)}</button>`
      : "";
  const builds = card
    ? `<p class="progress-builds">${glyph(card.type, { size: 12, labelled: true })}<span>${esc(card.label)}</span>${specLink}</p>`
    : "";
  const criteria = task.doneWhen.length
    ? `<h4 class="progress-label progress-done-label">Done when</h4>
      <ul class="progress-criteria">${task.doneWhen
        .map(
          (criterion) =>
            `<li class="${cx("progress-criterion", criterion.done && "is-done")}">${statusIcon(criterion.done ? "done" : "planned")}<span class="sr-only">${
              criterion.done ? "Done" : "Not yet"
            }:</span> <span>${esc(criterion.text)}</span></li>`,
        )
        .join("")}</ul>`
    : `<p class="progress-empty">This task doesn't say when it's done yet.</p>`;
  return `<section class="progress-card progress-now" aria-labelledby="progress-now-label">
    <div class="progress-card-head">${agentAvatar(session?.author ?? "Your agent")}${label("Working on now", "progress-now-label")} ${meta}</div>
    <p class="progress-now-title"><span class="progress-now-id">${esc(task.id)}</span> ${esc(task.title)}</p>
    ${builds}
    ${criteria}
  </section>`;
};

// ---------- Waiting on you ----------

interface Draft {
  open: boolean;
  text: string;
}

/** The note in review.md that answers a question, while the agent hasn't dealt with it. */
const sentAnswer = (graph: PlanGraph, question: Question): string | null => {
  const subject = questionSubject(question.taskId, question.text);
  const note = graph.review.find((entry) => !entry.done && entry.subject === subject && /^answer:/i.test(entry.text));
  return note ? note.text.replace(/^answer:\s*/i, "").replace(/\.$/, "") : null;
};

const questionHtml = (question: Question, index: number, graph: PlanGraph, draft: Draft | undefined, editable: boolean, now: number): string => {
  const id = `progress-question-${index}`;
  const sent = sentAnswer(graph, question);
  let answers: string;
  if (sent !== null) {
    answers = `<p class="progress-sent" role="status">${statusIcon("done")}<span>You answered "${esc(sent)}". It's in review.md for your agent's next step.</span></p>`;
  } else if (!editable) {
    answers = `<p class="progress-empty">Open your plan's folder to answer here, or add your answer to review.md.</p>`;
  } else if (draft?.open) {
    answers = `<form class="progress-own" data-own-answer="${question.line}">
      <label class="progress-label" for="${id}-own">Your answer</label>
      <textarea class="progress-own-text" id="${id}-own" rows="3">${esc(draft.text)}</textarea>
      <div class="progress-answers">
        <button type="submit" class="btn btn-primary btn-text">Send</button>
        <button type="button" class="btn btn-ghost btn-text" data-own-cancel="${question.line}">Cancel</button>
      </div>
    </form>`;
  } else {
    answers = `<div class="progress-answers" role="group" aria-label="Answers">${question.options
      .map((option) => `<button type="button" class="btn btn-secondary btn-text" data-answer="${question.line}" data-option="${esc(option)}">${esc(option)}</button>`)
      .join("")}<button type="button" class="btn btn-ghost btn-text" data-own="${question.line}">Answer in your own words</button></div>`;
  }
  return `<section class="progress-card progress-question" aria-labelledby="${id}" data-question="${question.line}">
    <div class="progress-card-head">${label("Waiting on you")} <span class="progress-when">asked ${esc(whenWords(question.date, now))}</span></div>
    <p class="progress-question-text" id="${id}">${esc(question.text)}</p>
    ${question.context.length ? `<p class="progress-context">${esc(question.context.join(" "))}</p>` : ""}
    ${answers}
  </section>`;
};

// ---------- Up next and decisions ----------

const nextWhy = (entry: NextTask, graph: PlanGraph): string => {
  if (entry.waitsOnPhase) return `after ${phaseWaits(entry.waitsOn)}`;
  if (entry.waitsOn.length) return `after ${listWords(entry.waitsOn)}`;
  if (entry.task.state === "blocked") return "blocked";
  const scored = entry.card ? graph.scores[entry.card.id]?.value != null : false;
  return scored ? "highest score that is not blocked" : "the next task that can start";
};

const upNextHtml = (progress: Progress, graph: PlanGraph): string =>
  `<section class="progress-column" aria-labelledby="progress-next-label">${label("Up next", "progress-next-label")}${
    progress.upNext.length
      ? `<ul class="progress-rows">${progress.upNext
          .map((entry) => {
            const waiting = entry.waitsOn.length > 0 || entry.task.state === "blocked";
            return `<li class="progress-row"><span class="progress-row-main">${mono(entry.task.id)} ${esc(entry.task.title)}</span> <span class="${cx(
              "progress-row-why",
              waiting && "is-waiting",
            )}">${esc(nextWhy(entry, graph))}</span></li>`;
          })
          .join("")}</ul>`
      : `<p class="progress-empty">${progress.total && progress.done === progress.total ? "Every task is done." : "No tasks are waiting to start."}</p>`
  }</section>`;

const decisionsHtml = (decisions: Decision[], now: number): string =>
  `<section class="progress-column" aria-labelledby="progress-decisions-label">${label("Decisions", "progress-decisions-label")}${
    decisions.length
      ? `<ul class="progress-rows">${decisions
          .map((decision) => `<li class="progress-row">${mono(whenWords(decision.date, now), "progress-date")} <span class="progress-row-main">${esc(decision.text)}</span></li>`)
          .join("")}</ul>`
      : `<p class="progress-empty">No decisions yet. Your agent writes them in plan.md under "## Decisions".</p>`
  }</section>`;

// ---------- Session log ----------

const entryHtml = (entry: LogEntry, newest: boolean, underWay: boolean, now: number): string => {
  const when = whenOf(entry.date, now);
  const span = when ? `${when.start}${when.end ? ` to ${when.end}` : newest && underWay && when.today ? " to now" : ""}` : entry.date;
  const you = /^you$/i.test(entry.author);
  return `<li class="progress-entry">
    ${you ? avatar({ name: "You", initials: "Y" }) : agentAvatar(entry.author)}
    <div class="progress-entry-body">
      <p class="progress-entry-head"><span class="progress-entry-author">${esc(entry.author)}</span> <span class="progress-when">${esc(span)}</span></p>
      ${
        entry.items.length
          ? `<dl class="progress-entry-items">${entry.items
              .map((item) => `<div class="progress-entry-item"><dt>${esc(item.label || "Note")}</dt> <dd>${esc(item.text)}</dd></div>`)
              .join("")}</dl>`
          : ""
      }
    </div>
  </li>`;
};

const logHtml = (graph: PlanGraph, underWay: boolean, now: number): string =>
  `<div class="progress-log-head">${label("Session log", "progress-log-label")}<span class="progress-file">log.md</span></div>${
    graph.log.length
      ? `<ol class="progress-entries">${graph.log.map((entry, index) => entryHtml(entry, index === 0, underWay, now)).join("")}</ol>`
      : `<p class="progress-empty progress-log-empty">No sessions yet. Your agent adds one to log.md when it finishes a session: what it did, what is next, and what it asked.</p>`
  }`;

// ---------- The view ----------

/** The phase to open first: the one under way, else the first with work left. */
const openFirst = (progress: Progress): string | null =>
  (progress.phases.find((entry) => entry.current) ?? progress.phases.find((entry) => entry.state !== "done"))?.phase.number ?? null;

export const createProgressView = (actions: ProgressActions, options: ProgressOptions = {}): ProgressView => {
  const clock = options.now ?? Date.now;
  const element = document.createElement("div");
  element.className = "progress-lens";
  element.dataset.lensView = "progress";
  element.innerHTML = `<div class="progress-top"></div>
    <div class="progress-columns">
      <section class="progress-phases" aria-labelledby="progress-phases-label"></section>
      <div class="progress-middle"></div>
      <section class="progress-log" id="progress-side" aria-labelledby="progress-log-label"></section>
    </div>`;
  const top = element.querySelector(".progress-top") as HTMLElement;
  const phases = element.querySelector(".progress-phases") as HTMLElement;
  const middle = element.querySelector(".progress-middle") as HTMLElement;
  const log = element.querySelector(".progress-log") as HTMLElement;

  let state: AppState | null = null;
  let shown: PlanGraph | null = null;
  let progress: Progress | null = null;
  /** Phases the person opened or closed; the phase under way starts open. */
  let open: Set<string> | null = null;
  const drafts = new Map<number, Draft>();
  /** The checks panel, in the log's place, and its lazy module once loaded. */
  let checksOpen = false;
  let checksShowAll = false;
  let checksPanel: typeof import("./checks-panel") | null = null;
  /** When the plan last changed, and what it was before: the checks ran then. */
  let ranAt = clock();
  let before: PlanGraph | null = null;
  /** A check just asked about: focus moves to its "Asked" line once it shows. */
  let askedFocus: string | null = null;

  /** Re-renders a region, keeping focus on the same control. */
  const fill = (region: HTMLElement, html: string) => {
    const active = document.activeElement as HTMLElement | null;
    let selector: string | null = null;
    if (active && region.contains(active)) {
      for (const name of ["data-phase", "data-option", "data-own", "data-open-spec", "data-check-ask", "data-check-open", "data-checks-more"]) {
        const value = active.getAttribute(name);
        if (value !== null) {
          selector = name === "data-option" ? `[data-answer="${CSS.escape(active.dataset.answer ?? "")}"][data-option="${CSS.escape(value)}"]` : `[${name}="${CSS.escape(value)}"]`;
          break;
        }
      }
      if (!selector && active.id) selector = `#${CSS.escape(active.id)}`;
    }
    region.innerHTML = html;
    if (selector) region.querySelector<HTMLElement>(selector)?.focus();
  };

  const renderPhases = () => {
    if (progress && open) fill(phases, phasesHtml(progress, open));
  };

  const renderMiddle = () => {
    const graph = state?.graph;
    if (!graph || !progress) return;
    const now = clock();
    const editable = state ? isEditable(state) : false;
    fill(
      middle,
      `${nowHtml(progress, graph, now)}${progress.waiting
        .map((question, index) => questionHtml(question, index, graph, drafts.get(question.line), editable, now))
        .join("")}<div class="progress-pair">${upNextHtml(progress, graph)}${decisionsHtml(graph.decisions, now)}</div>`,
    );
  };

  const render = () => {
    const graph = state?.graph;
    if (!graph) {
      top.innerHTML = "";
      phases.innerHTML = "";
      middle.innerHTML = "";
      log.innerHTML = "";
      return;
    }
    progress = progressOf(graph);
    if (!open) {
      const first = openFirst(progress);
      open = new Set(first ? [first] : []);
    }
    const now = clock();
    fill(top, toolbarHtml(progress, graph, checksOpen));
    renderPhases();
    renderMiddle();
    renderSide();
  };

  /** The right column: the session log, or the checks when they are open. */
  const renderSide = () => {
    const graph = state?.graph;
    if (!graph || !progress) return;
    log.classList.toggle("is-checks", checksOpen);
    log.setAttribute("aria-labelledby", checksOpen ? "progress-checks-label" : "progress-log-label");
    if (!checksOpen) {
      fill(log, logHtml(graph, progress.current !== null, clock()));
      return;
    }
    if (checksPanel) {
      fill(log, checksPanel.checksPanelHtml(graph, { ranAt, before, showAll: checksShowAll, editable: state ? isEditable(state) : false }));
      focusAsked();
      return;
    }
    log.innerHTML = `<p class="progress-empty">Loading checks…</p>`;
    void import("./checks-panel").then((module) => {
      checksPanel = module;
      if (checksOpen) renderSide();
    });
  };

  const toggleChecks = (open: boolean) => {
    checksOpen = open;
    if (!open) checksShowAll = false;
    if (progress && state?.graph) fill(top, toolbarHtml(progress, state.graph, checksOpen));
    renderSide();
  };

  const focusAsked = () => {
    const line = askedFocus ? log.querySelector<HTMLElement>(`[data-check-asked="${CSS.escape(askedFocus)}"]`) : null;
    if (!line) return;
    askedFocus = null;
    line.focus();
  };

  const ask = (id: string) => {
    const graph = state?.graph;
    const note = graph && checksPanel ? checksPanel.askFor(graph, id) : null;
    if (!note) return;
    askedFocus = id;
    void actions.ask(note.subject, note.text).then((saved) => {
      // The new graph shows the check as asked, now or when the file is read again; focus goes there.
      if (saved) focusAsked();
      else askedFocus = null;
    });
  };

  const send = (line: number, text: string) => {
    const question = progress?.waiting.find((entry) => entry.line === line);
    const answer = text.trim();
    if (!question || !answer) return;
    void actions.answer(question, answer).then((saved) => {
      if (!saved) return;
      drafts.delete(line);
      // The new graph re-renders the card as sent; keep focus inside it.
      middle.querySelector<HTMLElement>(`[data-question="${line}"] .progress-sent`)?.setAttribute("tabindex", "-1");
      middle.querySelector<HTMLElement>(`[data-question="${line}"] .progress-sent`)?.focus();
    });
  };

  element.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    if (target.closest("[data-checks-toggle]")) {
      toggleChecks(!checksOpen);
      return;
    }
    if (target.closest("[data-checks-more]")) {
      checksShowAll = !checksShowAll;
      renderSide();
      return;
    }
    const check = target.closest<HTMLElement>("[data-check-ask]");
    if (check && !check.hasAttribute("disabled")) {
      ask(check.dataset.checkAsk as string);
      return;
    }
    const card = target.closest<HTMLElement>("[data-check-open]")?.dataset.checkOpen;
    if (card) {
      actions.openCard(card);
      return;
    }
    const phase = target.closest<HTMLElement>("[data-phase]")?.dataset.phase;
    if (phase !== undefined && open) {
      if (open.has(phase)) open.delete(phase);
      else open.add(phase);
      renderPhases();
      return;
    }
    const spec = target.closest<HTMLElement>("[data-open-spec]")?.dataset.openSpec;
    if (spec) {
      actions.openSpec(spec);
      return;
    }
    const option = target.closest<HTMLElement>("[data-option]");
    if (option?.dataset.answer) {
      send(Number(option.dataset.answer), option.dataset.option ?? "");
      return;
    }
    const own = target.closest<HTMLElement>("[data-own]")?.dataset.own;
    if (own) {
      drafts.set(Number(own), { open: true, text: drafts.get(Number(own))?.text ?? "" });
      renderMiddle();
      middle.querySelector<HTMLTextAreaElement>(`[data-own-answer="${own}"] textarea`)?.focus();
      return;
    }
    const cancel = target.closest<HTMLElement>("[data-own-cancel]")?.dataset.ownCancel;
    if (cancel) {
      drafts.delete(Number(cancel));
      renderMiddle();
      middle.querySelector<HTMLElement>(`[data-own="${cancel}"]`)?.focus();
    }
  });

  element.addEventListener("input", (event) => {
    const area = event.target as HTMLElement;
    const form = area.closest<HTMLElement>("[data-own-answer]");
    if (form && area instanceof HTMLTextAreaElement) drafts.set(Number(form.dataset.ownAnswer), { open: true, text: area.value });
  });

  element.addEventListener("submit", (event) => {
    const form = (event.target as HTMLElement).closest<HTMLFormElement>("[data-own-answer]");
    if (!form) return;
    event.preventDefault();
    send(Number(form.dataset.ownAnswer), form.querySelector("textarea")?.value ?? "");
  });

  element.addEventListener("keydown", (event) => {
    // Ctrl or Cmd + Enter sends an answer written in the person's own words.
    const area = event.target as HTMLElement;
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && area instanceof HTMLTextAreaElement) {
      const form = area.closest<HTMLFormElement>("[data-own-answer]");
      if (form) {
        event.preventDefault();
        send(Number(form.dataset.ownAnswer), area.value);
      }
    } else if (event.key === "Escape" && checksOpen && log.contains(area)) {
      // Esc closes the checks and goes back to the button that opened them.
      event.stopPropagation();
      toggleChecks(false);
      top.querySelector<HTMLElement>("[data-checks-toggle]")?.focus();
    } else if (event.key === "Escape" && area instanceof HTMLTextAreaElement) {
      const line = area.closest<HTMLElement>("[data-own-answer]")?.dataset.ownAnswer;
      if (line) {
        event.stopPropagation();
        drafts.delete(Number(line));
        renderMiddle();
        middle.querySelector<HTMLElement>(`[data-own="${line}"]`)?.focus();
      }
    }
  });

  return {
    element,
    update(next) {
      const same = state !== null && next.graph === shown && isEditable(next) === isEditable(state);
      state = next;
      if (same) return;
      if (next.graph !== shown && shown !== null && next.graph && shown) {
        // Keep the person's open phases when the plan changes; drop the ones that went away.
        const numbers = new Set(next.graph.phases.map((phase) => phase.number));
        if (open) for (const number of [...open]) if (!numbers.has(number)) open.delete(number);
      }
      if (next.graph !== shown) {
        before = shown;
        ranAt = clock();
      }
      shown = next.graph;
      render();
    },
  };
};
