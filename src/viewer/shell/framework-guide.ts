// The framework guide (screen 14, Figma 53:4097): a popover under the framework button that
// explains each method in plain words. Methods are grouped by the job they do; each has a
// sentence, a picture with example values (RICE, Impact mapping and MoSCoW), and where it shows
// up in Syncrel. The footer shows the `framework:` line, and Keep or Try writes it.

import type { FrameworkId } from "../../domain/types";
import { FEATURED_FRAMEWORKS, FRAMEWORK_GUIDE, type FrameworkJob, JOBS, JOB_TITLES } from "../../model/framework-copy";
import { frameworkScores } from "../../model/scores";
import { glyph } from "../ui/glyph";
import type { EntityType } from "../../domain/types";
import { attrs, esc } from "../ui/html";

export const ALL_FRAMEWORKS = Object.keys(FRAMEWORK_GUIDE) as FrameworkId[];

/** Where a method shows up, when its copy doesn't say: a score, or the fields it adds. */
export const whereYouSeeIt = (id: FrameworkId): readonly string[] =>
  FRAMEWORK_GUIDE[id].where ??
  (frameworkScores(id)
    ? ["A score and rank on every feature card", "Each score explained in plain words in the Score tab", "Its questions as columns in the Fields lens"]
    : ["Its fields as columns in the Fields lens", "No score on cards: it sorts or explains instead of ranking"]);

/** The methods listed for a job: the common ones, plus the one in use; or all of them. */
export const methodsFor = (job: FrameworkJob, current: FrameworkId | null, all: boolean): FrameworkId[] =>
  ALL_FRAMEWORKS.filter((id) => FRAMEWORK_GUIDE[id].job === job && (all || FEATURED_FRAMEWORKS.includes(id) || id === current));

/**
 * What "Try" offers while the method in use is shown: for ranking, the lightest ranking
 * (Value vs effort, two questions); for another job, the next common method for that job.
 */
export const alternativeTo = (id: FrameworkId): FrameworkId => {
  const job = FRAMEWORK_GUIDE[id].job;
  if (job === "rank") return id === "value-effort" ? "rice" : "value-effort";
  return FEATURED_FRAMEWORKS.find((other) => other !== id && FRAMEWORK_GUIDE[other].job === job) ?? "rice";
};

// ---------- Pictures with example values ----------

const tile = (name: string, question: string, value: string): string =>
  `<div class="guide-tile"><span class="guide-tile-name">${esc(name)}</span><span class="guide-tile-text">${esc(question)}</span><span class="guide-tile-value">${esc(value)}</span></div>`;

const times = `<span class="guide-op" aria-hidden="true">×</span>`;

const RICE_PICTURE = `<div class="guide-picture">
    <p class="guide-label">Four questions make one score</p>
    <div class="rice-equation">
      <div class="rice-fraction">
        <div class="rice-row">${tile("Reach", "How many people?", "12,000")}${times}${tile("Impact", "How much for each?", "a lot · 2")}${times}${tile("Confidence", "How sure are we?", "80%")}</div>
        <div class="rice-divide" role="presentation"></div>
        <div class="rice-row rice-under"><span class="sr-only">divided by</span>${tile("Effort", "How much work?", "24 weeks")}</div>
      </div>
      <span class="guide-op rice-equals" aria-hidden="true">=</span>
      <div class="rice-result"><span class="rice-score"><span class="sr-only">equals </span>800</span><span>Rank 1</span></div>
    </div>
    <p class="guide-picture-note">More people, more help and more certainty push a feature up. More work pulls it down.</p>
  </div>`;

const chainTile = (type: EntityType, name: string, text: string): string =>
  `<div class="guide-tile guide-chain-tile"><span class="guide-tile-head">${glyph(type)}<span class="guide-tile-name">${esc(name)}</span></span><span class="guide-tile-text">${esc(text)}</span></div>`;

const arrow = `<span class="guide-op" aria-hidden="true">→</span>`;

const IMPACT_PICTURE = `<div class="guide-picture">
    <p class="guide-label">Read it left to right</p>
    <div class="guide-chain">${[
      chainTile("goal", "Why", "Grow weekly hikers"),
      chainTile("actor", "Who", "Weekend hikers"),
      chainTile("impact", "How", "Plan a trip in 5 min"),
      chainTile("feature", "What", "Offline trail maps"),
    ].join(arrow)}</div>
    <p class="guide-picture-note">If a feature has no path back to a goal, Syncrel lists it under Not linked yet.</p>
  </div>`;

const bucket = (name: string, count: number, text: string): string =>
  `<div class="guide-tile guide-bucket"><span class="guide-tile-head"><span class="guide-tile-name">${esc(name)}</span><span class="guide-tile-count">${count}</span></span><span class="guide-tile-text">${esc(text)}</span></div>`;

const MOSCOW_PICTURE = `<div class="guide-picture">
    <p class="guide-label">Four buckets for one release</p>
    <div class="guide-buckets">${[
      bucket("Must", 3, "Release fails without it"),
      bucket("Should", 2, "Hurts to leave out"),
      bucket("Could", 4, "Nice if there is time"),
      bucket("Won't", 2, "Not this time"),
    ].join("")}</div>
    <p class="guide-picture-note">A common rule: the Musts should fit in about 60% of the time you have. Syncrel warns when they do not.</p>
  </div>`;

const PICTURES: Partial<Record<FrameworkId, string>> = { rice: RICE_PICTURE, "impact-mapping": IMPACT_PICTURE, moscow: MOSCOW_PICTURE };

// ---------- The guide ----------

export interface GuideView {
  /** The framework in use; null when the plan has none yet. */
  current: FrameworkId | null;
  /** The method shown in the detail. */
  viewing: FrameworkId;
  /** "See all 31 methods" is open. */
  all: boolean;
  /** The plan can be edited, so Keep and Try can write the framework line. */
  editable: boolean;
}

const methodHtml = (id: FrameworkId, view: GuideView): string => {
  const copy = FRAMEWORK_GUIDE[id];
  const viewing = id === view.viewing;
  return `<button${attrs({
    type: "button",
    class: "guide-method",
    "data-guide-method": id,
    "aria-current": viewing ? "true" : undefined,
    tabindex: viewing ? 0 : -1,
  })}><span class="guide-method-top"><span class="guide-method-name">${esc(copy.name)}</span>${
    id === view.current ? `<span class="guide-in-use">In use</span>` : ""
  }</span><span class="guide-method-short">${esc(copy.short)}</span></button>`;
};

export const methodsHtml = (view: GuideView): string =>
  `${JOBS.map((job) => {
    const ids = methodsFor(job, view.current, view.all);
    return `<div class="guide-group" role="group" aria-labelledby="guide-job-${job}"><h3 class="guide-job" id="guide-job-${job}">${esc(JOB_TITLES[job])}</h3>${ids
      .map((id) => methodHtml(id, view))
      .join("")}</div>`;
  }).join("")}<button type="button" class="guide-more" data-guide-all aria-expanded="${view.all}">${
    view.all ? "Show the common ones" : `See all ${ALL_FRAMEWORKS.length} methods`
  }</button>`;

export const detailHtml = (id: FrameworkId): string => {
  const copy = FRAMEWORK_GUIDE[id];
  return `<div class="guide-head"><h2 class="guide-name" id="guide-name">${esc(copy.name)}</h2><span class="guide-expands">${esc(copy.expands)}</span></div>
    <p class="guide-sentence">${esc(copy.sentence)}</p>
    ${PICTURES[id] ?? ""}
    <div class="guide-where"><h3 class="guide-label">Where you will see it</h3><ul class="guide-where-list">${whereYouSeeIt(id)
      .map((line) => `<li>${esc(line)}</li>`)
      .join("")}</ul></div>`;
};

export const footerHtml = (view: GuideView): string => {
  const line = `<code class="guide-line" title="The line in plan.md that sets the framework">plan.md  framework: ${esc(view.viewing)}</code>`;
  const name = (id: FrameworkId) => FRAMEWORK_GUIDE[id].name;
  let buttons: string;
  if (!view.editable) {
    buttons = `<button type="button" class="btn btn-secondary btn-text" data-guide-close>Close</button>`;
  } else if (!view.current) {
    buttons = `<button type="button" class="btn btn-secondary btn-text" data-guide-close>Not now</button><button type="button" class="btn btn-primary btn-text" data-guide-use="${view.viewing}">Try ${esc(name(view.viewing))}</button>`;
  } else {
    const other = view.viewing === view.current ? alternativeTo(view.current) : view.viewing;
    buttons = `<button type="button" class="btn btn-secondary btn-text" data-guide-use="${other}">Try ${esc(name(other))}</button><button type="button" class="btn btn-primary btn-text" data-guide-close>Keep ${esc(name(view.current))}</button>`;
  }
  return `<span class="guide-keeps">Switching keeps every card.</span>${line}<span class="guide-spacer"></span>${buttons}`;
};

export const guideHtml = (view: GuideView): string =>
  `<div class="guide-body"><nav class="guide-methods" aria-label="Methods">${methodsHtml(view)}</nav><div class="guide-detail" data-guide-detail>${detailHtml(view.viewing)}</div></div>
  <div class="guide-footer" data-guide-footer>${footerHtml(view)}</div>`;

// ---------- The popover ----------

export interface GuideOptions {
  current: FrameworkId | null;
  editable: boolean;
  /** Open on "See all" (the first run's Browse all 31 frameworks). */
  all?: boolean;
  /** The button it hangs from, and where focus goes back when it closes. The framework bar
      redraws when the framework changes, so this finds the button as it is now. */
  anchor(): HTMLElement | null;
  /** Writes the framework line; resolves true once plan.md has it. */
  use(id: FrameworkId): Promise<boolean>;
}

let open: { element: HTMLElement; close(restore: boolean): void } | null = null;

export const isGuideOpen = (): boolean => open !== null;

export const closeGuide = (restore = true): void => open?.close(restore);

/** Opens the guide on the method in use (or RICE when there is none). */
export const openGuide = (options: GuideOptions): void => {
  closeGuide(false);
  // Focus goes back to what opened it ("How it works", "Browse all 31 frameworks"), or to the
  // framework button when that control has been redrawn since.
  const opener = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
  const view: GuideView = { current: options.current, viewing: options.current ?? "rice", all: options.all ?? false, editable: options.editable };
  const element = document.createElement("div");
  element.className = "framework-guide";
  element.setAttribute("role", "dialog");
  element.setAttribute("aria-labelledby", "guide-title guide-name");
  element.innerHTML = `<h2 class="sr-only" id="guide-title">Framework guide:</h2>${guideHtml(view)}`;
  document.body.append(element);
  options.anchor()?.setAttribute("aria-expanded", "true");

  const place = () => {
    const anchor = options.anchor();
    if (!anchor) return;
    const box = anchor.getBoundingClientRect();
    const width = Math.min(780, window.innerWidth - 16);
    element.style.width = `${width}px`;
    element.style.left = `${Math.max(8, Math.min(box.left, window.innerWidth - width - 8))}px`;
    element.style.top = `${box.bottom + 2}px`;
    element.style.maxHeight = `${window.innerHeight - box.bottom - 12}px`;
  };
  place();

  const methods = () => [...element.querySelectorAll<HTMLElement>("[data-guide-method]")];
  const show = (id: FrameworkId, focus = false) => {
    view.viewing = id;
    for (const button of methods()) {
      const on = button.dataset.guideMethod === id;
      if (on) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
      button.tabIndex = on ? 0 : -1;
      if (on && focus) button.focus();
    }
    const detail = element.querySelector<HTMLElement>("[data-guide-detail]");
    if (detail) {
      detail.innerHTML = detailHtml(id);
      detail.scrollTop = 0;
    }
    const footer = element.querySelector<HTMLElement>("[data-guide-footer]");
    if (footer) footer.innerHTML = footerHtml(view);
  };

  const close = (restore: boolean) => {
    if (open?.element !== element) return;
    open = null;
    element.remove();
    document.removeEventListener("pointerdown", onOutside, true);
    window.removeEventListener("resize", place);
    const anchor = options.anchor();
    anchor?.setAttribute("aria-expanded", "false");
    if (restore) (opener?.isConnected ? opener : anchor)?.focus();
  };
  const onOutside = (event: PointerEvent) => {
    const target = event.target as Node;
    // The button it hangs from toggles it on its own click.
    if (!element.contains(target) && !options.anchor()?.contains(target)) close(false);
  };

  element.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    const method = target.closest<HTMLElement>("[data-guide-method]");
    if (method) {
      show(method.dataset.guideMethod as FrameworkId);
      return;
    }
    if (target.closest("[data-guide-all]")) {
      view.all = !view.all;
      const list = element.querySelector<HTMLElement>(".guide-methods");
      if (list) list.innerHTML = methodsHtml(view);
      list?.querySelector<HTMLElement>("[data-guide-all]")?.focus();
      return;
    }
    if (target.closest("[data-guide-close]")) {
      close(true);
      return;
    }
    const use = target.closest<HTMLElement>("[data-guide-use]")?.dataset.guideUse as FrameworkId | undefined;
    if (use) void options.use(use).then((saved) => saved && close(true));
  });

  element.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close(true);
      return;
    }
    // Tab stays inside the guide until Escape or Close: it sits over the page, at the end of the body.
    if (event.key === "Tab") {
      const stops = [...element.querySelectorAll<HTMLElement>("button, [href], input, select, textarea, summary, [tabindex]")].filter(
        (stop) => stop.tabIndex >= 0 && !stop.matches(":disabled") && stop.getClientRects().length > 0,
      );
      const edge = event.shiftKey ? stops[0] : stops[stops.length - 1];
      if (stops.length && (document.activeElement === edge || !element.contains(document.activeElement))) {
        event.preventDefault();
        (event.shiftKey ? stops[stops.length - 1] : stops[0]).focus();
      }
      return;
    }
    // Up and down move along the methods and show each one.
    const list = methods();
    const index = list.indexOf(document.activeElement as HTMLElement);
    if (index < 0) return;
    const next =
      event.key === "ArrowDown" ? index + 1 : event.key === "ArrowUp" ? index - 1 : event.key === "Home" ? 0 : event.key === "End" ? list.length - 1 : null;
    if (next === null) return;
    event.preventDefault();
    const target = list[(next + list.length) % list.length];
    show(target.dataset.guideMethod as FrameworkId, true);
  });

  document.addEventListener("pointerdown", onOutside, true);
  window.addEventListener("resize", place);
  open = { element, close };
  element.querySelector<HTMLElement>('[data-guide-method][aria-current="true"]')?.focus();
};
