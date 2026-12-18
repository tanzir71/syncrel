// The inspector panel (screen 01, Figma "Inspector"). It lives as long as the shell, so the tab
// the person chose, "Show the math", a half-typed name and the scroll position survive the agent
// writing. Editing controls write through the writer (ARCHITECTURE.md §6).

import type { EntityStatus, EntityType } from "../../domain/types";
import type { Horizon } from "../../format/types";
import { type PlanEdit, linkCards, removeCard, renameCard, setCardType, setCardValue, unlinkCards } from "../../model/edits";
import type { Card } from "../../model/types";
import type { AppState, LensId } from "../../store/app-state";
import { isEditable } from "../shell/banner";
import { closeMenu, closeMenuWithin } from "../shell/menu";
import { searchKeys } from "../shell/shortcuts";
import { quickAddForKey, quickAddMenuHtml, quickAddOptions } from "../edit/quick-add";
import { attrs } from "../ui/html";
import { icon } from "../ui/icons";
import {
  type Disclosures,
  type Editing,
  type InspectorTab,
  emptyHtml,
  headerHtml,
  linkChoice,
  linksOf,
  sourceLineOf,
  sourceWhen,
  tabHtml,
  tabToShow,
  tabsFor,
  tabsHtml,
} from "./inspector";

export interface InspectorActions {
  select(id: string | null): void;
  openLens(lens: LensId): void;
  /** Writes an edit to plan.md; resolves true once the plan has it. */
  edit(edit: PlanEdit): Promise<boolean>;
  /** Adds a card linked to `from`, selects it and opens it for naming. */
  addLinked(from: string, type: EntityType): Promise<void>;
  /** Traces a card's path on the map. */
  trace?(id: string): void;
}

export interface InspectorView {
  element: HTMLElement;
  update(state: AppState): void;
  /** Keeps "4s ago" current. */
  tick(now?: number): void;
  /** Opens the card's name for typing as soon as it shows. */
  beginRename(id: string): void;
  /** Shows the card's Score tab and asks its first unanswered question as soon as it shows. */
  beginScoring(id: string): void;
}

/** A selector that finds the same control after a re-render. */
const focusKey = (element: Element | null): string | null => {
  if (!(element instanceof HTMLElement)) return null;
  for (const name of ["data-draft", "data-inspector-tab", "data-inspector-action", "data-action", "data-answer", "data-unlink", "data-select-card", "data-disclosure"]) {
    const value = element.getAttribute(name) ?? element.closest(`[${name}]`)?.getAttribute(name);
    if (value) return `[${name}="${CSS.escape(value)}"]`;
  }
  return null;
};

type Field = HTMLInputElement | HTMLSelectElement;

export const createInspectorView = (actions: InspectorActions): InspectorView => {
  const element = document.createElement("div");
  element.className = "inspector";

  let state: AppState | null = null;
  let shownCard: string | null = null;
  let chosen: InspectorTab | null = null;
  let open: Disclosures = { math: false, evidence: false };
  let source: ReturnType<typeof sourceLineOf> | null = null;
  /** The card whose name is being typed, and whether its input should take focus. */
  let renaming: string | null = null;
  let focusRename = false;
  /** The Score question being answered, by input key. */
  let answering: string | null = null;
  /** The card whose first unanswered question should be asked when it shows. */
  let scoring: string | null = null;
  let focusAnswer = false;
  let confirmRemove = false;
  /** What is typed or chosen in inputs, kept across re-renders of the same card. */
  let drafts = new Map<string, string>();
  /** True while the panel replaces its content, so inputs leaving the page don't save. */
  let rendering = false;

  const currentCard = (): Card | undefined => (state?.selected ? state.graph?.cards.find((entry) => entry.id === state?.selected) : undefined);

  const render = () => {
    rendering = true;
    try {
      draw();
    } finally {
      rendering = false;
    }
  };

  const draw = () => {
    closeMenuWithin(element);
    const graph = state?.graph;
    const card = currentCard();
    const active = document.activeElement;
    const key = active && element.contains(active) ? focusKey(active) : null;
    const caret = active instanceof HTMLInputElement && element.contains(active) ? [active.selectionStart, active.selectionEnd] : null;
    if (!graph || !card || !state) {
      shownCard = null;
      source = null;
      element.innerHTML = graph && state ? emptyHtml(isEditable(state), searchKeys()) : "";
      return;
    }
    const sameCard = card.id === shownCard;
    if (sameCard) {
      for (const field of element.querySelectorAll<Field>("[data-draft]")) drafts.set(field.dataset.draft as string, field.value);
    } else {
      open = { math: false, evidence: false };
      answering = null;
      confirmRemove = false;
      drafts = new Map();
      if (renaming !== card.id) renaming = null;
    }
    if (scoring === card.id) {
      scoring = null;
      const first = graph.scores[card.id]?.inputs.find((input) => input.answer === "");
      chosen = "score";
      answering = first?.key ?? null;
      focusAnswer = answering !== null;
    }
    const scroll = sameCard ? (element.querySelector(".inspector-body")?.scrollTop ?? 0) : 0;
    shownCard = card.id;
    source = sourceLineOf(card, graph, state.sync);
    const editing: Editing = { on: isEditable(state), renaming: renaming === card.id, answering, confirmRemove };
    const tabs = tabsFor(card, graph);
    const tab = tabToShow(tabs, chosen);
    const adds = editing.on && quickAddOptions(card).length > 0;
    const footer = [
      card.spec
        ? `<button${attrs({ type: "button", class: "btn btn-primary btn-text inspector-open-spec", "data-inspector-action": "open-spec" })}>${icon("spec", { size: 14 })}<span>Open spec</span></button>`
        : "",
      adds
        ? `<div class="menu-anchor">${`<button${attrs({
            type: "button",
            class: "btn btn-secondary btn-text",
            "data-action": "inspector-add-menu",
            "aria-haspopup": "menu",
            "aria-expanded": "false",
            "aria-controls": "inspector-add-menu",
            "data-edit": true,
          })}>${icon("plus", { size: 14 })}<span>Add linked card</span></button>`}${quickAddMenuHtml(card, "inspector-add-menu").replace("menu quick-add-menu", "menu quick-add-menu menu-up menu-end")}</div>`
        : "",
    ].filter(Boolean);
    element.innerHTML = `${headerHtml(card, graph, source, Date.now(), editing)}
      ${tabsHtml(tabs, tab, linksOf(card, graph).length)}
      <div class="inspector-body" role="tabpanel" id="inspector-tabpanel" aria-labelledby="inspector-tab-${tab}" data-tab="${tab}">${tabHtml(tab, card, graph, open, editing)}</div>
      ${footer.length ? `<div class="inspector-footer">${footer.join("")}</div>` : ""}`;
    for (const field of element.querySelectorAll<Field>("[data-draft]")) {
      const draft = drafts.get(field.dataset.draft as string);
      if (draft !== undefined && [...(field instanceof HTMLSelectElement ? field.options : [{ value: draft }])].some((option) => option.value === draft)) {
        field.value = draft;
      }
    }
    const body = element.querySelector<HTMLElement>(".inspector-body");
    if (body) body.scrollTop = scroll;
    if (focusAnswer && answering) {
      focusAnswer = false;
      const input = element.querySelector<HTMLInputElement>(`[data-answer-input="${CSS.escape(answering)}"]`);
      input?.focus();
      input?.select();
    } else if (editing.renaming && focusRename) {
      focusRename = false;
      const input = element.querySelector<HTMLInputElement>(".inspector-title-input");
      input?.focus();
      input?.select();
    } else if (key) {
      const target = element.querySelector<HTMLElement>(key);
      target?.focus();
      if (caret && target instanceof HTMLInputElement) target.setSelectionRange(caret[0], caret[1]);
    }
  };

  const update = (next: AppState) => {
    state = next;
    render();
  };

  const tick = (now: number = Date.now()) => {
    const time = element.querySelector<HTMLElement>("[data-inspector-time]");
    if (!time || !source) return;
    const text = sourceWhen(source, now);
    if (time.textContent !== text) time.textContent = text;
  };

  const focus = (selector: string) => element.querySelector<HTMLElement>(selector)?.focus();

  const showTab = (tab: InspectorTab, focusTab = false) => {
    chosen = tab;
    render();
    if (focusTab) focus(`[data-inspector-tab="${tab}"]`);
  };

  // ---------- Editing ----------

  const write = (edit: PlanEdit) => actions.edit(edit);

  const finishRename = (save: boolean) => {
    const card = currentCard();
    const input = element.querySelector<HTMLInputElement>(".inspector-title-input");
    if (!card || renaming !== card.id || !input) return;
    const value = input.value.trim();
    renaming = null;
    drafts.delete("title");
    render();
    focus('[data-action="card-more-menu"]');
    if (save && value && value !== card.label) void write(renameCard(card.id, value));
  };

  const finishAnswer = (save: boolean) => {
    const card = currentCard();
    const key = answering;
    const input = key ? element.querySelector<HTMLInputElement>(`[data-answer-input="${CSS.escape(key)}"]`) : null;
    if (!card || !key || !input) return;
    const value = input.value.trim();
    const before = state?.graph?.scores[card.id]?.inputs.find((entry) => entry.key === key)?.raw ?? "";
    answering = null;
    drafts.delete(`answer:${key}`);
    render();
    focus(`[data-answer="${CSS.escape(key)}"]`);
    if (save && value !== before) void write(setCardValue(card.id, key, value));
  };

  const linkFromForm = (form: HTMLFormElement) => {
    const card = currentCard();
    const relation = linkChoice((form.elements.namedItem("relation") as HTMLSelectElement | null)?.value ?? "");
    const other = form.elements.namedItem("other") as HTMLSelectElement | null;
    if (!card || !relation || !other) return;
    if (!other.value) {
      other.focus();
      return;
    }
    const [from, to] = relation.outgoing ? [card.id, other.value] : [other.value, card.id];
    void write(linkCards(from, to, relation.relation)).then((saved) => {
      if (!saved) return;
      drafts.delete("link:other");
      render();
    });
  };

  element.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    const card = currentCard();
    const tab = target.closest<HTMLElement>("[data-inspector-tab]")?.dataset.inspectorTab as InspectorTab | undefined;
    if (tab) {
      showTab(tab);
      return;
    }
    const selectCard = target.closest<HTMLElement>("[data-select-card]")?.dataset.selectCard;
    if (selectCard) {
      actions.select(selectCard);
      return;
    }
    const choice = target.closest<HTMLElement>("[data-set-type], [data-set-status], [data-set-horizon]");
    if (choice && card) {
      closeMenu();
      if (choice.dataset.setType) void write(setCardType(card.id, choice.dataset.setType as EntityType));
      else if (choice.dataset.setStatus) void write(setCardValue(card.id, "status", choice.dataset.setStatus as EntityStatus));
      else void write(setCardValue(card.id, "horizon", (choice.dataset.setHorizon ?? "") as Horizon | ""));
      return;
    }
    const add = target.closest<HTMLElement>("[data-quick-add]")?.dataset.quickAdd as EntityType | undefined;
    if (add && card) {
      closeMenu(false);
      void actions.addLinked(card.id, add);
      return;
    }
    const answer = target.closest<HTMLElement>("[data-answer]")?.dataset.answer;
    if (answer) {
      answering = answer;
      render();
      const input = element.querySelector<HTMLInputElement>(`[data-answer-input="${CSS.escape(answer)}"]`);
      input?.focus();
      input?.select();
      return;
    }
    const unlink = target.closest<HTMLElement>("[data-unlink]")?.dataset.unlink;
    if (unlink) {
      const link = state?.graph?.links.find((entry) => entry.id === unlink);
      if (link) void write(unlinkCards(link.from, link.to, link.relation));
      return;
    }
    const action = target.closest<HTMLElement>("[data-inspector-action]")?.dataset.inspectorAction;
    if (action === "close") actions.select(null);
    else if (action === "open-spec") actions.openLens("spec");
    else if (action === "more-evidence") {
      open = { ...open, evidence: !open.evidence };
      render();
    } else if (action === "evidence") {
      event.preventDefault();
      const evidence = element.querySelector<HTMLElement>("#inspector-evidence");
      evidence?.scrollIntoView({ block: "nearest" });
      evidence?.focus();
    } else if (action === "trace" && card) {
      closeMenu(false);
      actions.trace?.(card.id);
    } else if (action === "rename" && card) {
      closeMenu(false);
      renaming = card.id;
      focusRename = true;
      render();
    } else if (action === "remove") {
      closeMenu(false);
      confirmRemove = true;
      render();
      focus('[data-inspector-action="cancel-remove"]');
    } else if (action === "cancel-remove") {
      confirmRemove = false;
      render();
      focus('[data-action="card-more-menu"]');
    } else if (action === "confirm-remove" && card) {
      void write(removeCard(card.id)).then((removed) => {
        if (removed) actions.select(null);
      });
    }
  });

  element.addEventListener("submit", (event) => {
    const form = event.target as HTMLFormElement;
    if (!form.matches("[data-link-form]")) return;
    event.preventDefault();
    linkFromForm(form);
  });

  // <details> opens itself; remember it so a re-render keeps it open.
  element.addEventListener(
    "toggle",
    (event) => {
      const details = event.target as HTMLDetailsElement;
      if (details.dataset.disclosure === "math") open = { ...open, math: details.open };
    },
    true,
  );

  // Leaving a name or an answer saves it, as in a spreadsheet.
  element.addEventListener("focusout", (event) => {
    if (rendering) return;
    const target = event.target as HTMLElement;
    if (target.matches(".inspector-title-input")) finishRename(true);
    else if (target.matches("[data-answer-input]")) finishAnswer(true);
  });

  element.addEventListener("keydown", (event) => {
    const target = event.target as HTMLElement;
    // Names and answers: Enter saves, Escape puts back what was there.
    if (target.matches(".inspector-title-input, [data-answer-input]") && (event.key === "Enter" || event.key === "Escape")) {
      event.preventDefault();
      event.stopPropagation();
      const save = event.key === "Enter";
      if (target.matches(".inspector-title-input")) finishRename(save);
      else finishAnswer(save);
      return;
    }
    // In the Add linked card menu, the letter beside a type picks it.
    const menu = target.closest<HTMLElement>(".quick-add-menu");
    if (menu && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const item = quickAddForKey(menu, event.key);
      if (item) {
        event.preventDefault();
        item.click();
      }
      return;
    }
    // Tabs: arrows, Home and End move between tabs and show them.
    if (!target.matches('[role="tab"]')) return;
    const tabs = [...element.querySelectorAll<HTMLElement>('[role="tab"]')].map((entry) => entry.dataset.inspectorTab as InspectorTab);
    const index = tabs.indexOf(target.dataset.inspectorTab as InspectorTab);
    const next =
      event.key === "ArrowRight" ? index + 1 : event.key === "ArrowLeft" ? index - 1 : event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : null;
    if (next === null) return;
    event.preventDefault();
    showTab(tabs[(next + tabs.length) % tabs.length], true);
  });

  const beginRename = (id: string) => {
    renaming = id;
    focusRename = true;
    if (state?.selected === id) render();
  };

  const beginScoring = (id: string) => {
    scoring = id;
    if (state?.selected === id) render();
  };

  return { element, update, tick, beginRename, beginScoring };
};
