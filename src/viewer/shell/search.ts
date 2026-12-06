// Search and commands (Ctrl+K or the top bar's Search): find a card by name or ID, switch lens,
// or add a card. A modal dialog with a combobox and a list; arrows move, Enter picks.

import type { EntityType } from "../../domain/types";
import type { Card, PlanGraph } from "../../model/types";
import { LENS_IDS, type LensId } from "../../store/app-state";
import { LENSES } from "../ui/controls";
import { ENTITY_META, ENTITY_TYPES } from "../ui/entity";
import { quote } from "../ui/entity-card";
import { glyph } from "../ui/glyph";
import { attrs, esc } from "../ui/html";
import { icon } from "../ui/icons";
import { addLabel } from "../map/dock";

export type SearchResult = { kind: "card"; card: Card } | { kind: "lens"; lens: LensId; label: string } | { kind: "add"; type: EntityType; label: string };

/** Cards first when the query names some, then the commands that match. */
export const searchResults = (graph: Pick<PlanGraph, "cards">, query: string, editable: boolean, limit = 8): SearchResult[] => {
  const text = query.trim().toLowerCase();
  const matches = (words: string) => text === "" || words.toLowerCase().includes(text);
  const cards: SearchResult[] = text
    ? graph.cards
        .filter((card) => card.id.toLowerCase() === text || card.label.toLowerCase().includes(text))
        .slice(0, limit)
        .map((card) => ({ kind: "card", card }))
    : [];
  const lenses: SearchResult[] = LENS_IDS.map((lens) => ({ kind: "lens" as const, lens, label: `Go to ${LENSES.find((entry) => entry.id === lens)?.label ?? lens}` })).filter(
    (entry) => matches(entry.label),
  );
  const adds: SearchResult[] = editable ? ENTITY_TYPES.map((type) => ({ kind: "add" as const, type, label: addLabel(type) })).filter((entry) => matches(entry.label)) : [];
  return [...cards, ...lenses, ...adds];
};

const optionHtml = (result: SearchResult, index: number, active: number): string => {
  const base = { role: "option", id: `search-option-${index}`, class: "search-option", "data-index": index, "aria-selected": String(index === active) };
  if (result.kind === "card") {
    const { card } = result;
    const title = card.type === "feedback" ? quote(card.label) : card.label;
    return `<li${attrs({ ...base, "aria-label": `${ENTITY_META[card.type].label}: ${title}, ${card.id}` })}>${glyph(card.type)}<span class="search-option-label">${esc(title)}</span> <span class="search-option-id">${esc(card.id)}</span></li>`;
  }
  const lead = result.kind === "lens" ? icon(LENSES.find((entry) => entry.id === result.lens)?.icon ?? "outline", { size: 14 }) : glyph(result.type);
  return `<li${attrs(base)}>${lead}<span class="search-option-label">${esc(result.label)}</span></li>`;
};

export const resultsHtml = (results: readonly SearchResult[], active: number, query: string): string => {
  if (results.length === 0) return `<p class="search-empty">Nothing matches “${esc(query.trim())}”.</p>`;
  const groups: Array<[string, SearchResult[]]> = [
    ["Cards", results.filter((result) => result.kind === "card")],
    ["Commands", results.filter((result) => result.kind !== "card")],
  ];
  let index = 0;
  return groups
    .filter(([, entries]) => entries.length > 0)
    .map(
      ([name, entries]) =>
        `<div class="search-group" role="group" aria-label="${name}"><div class="search-group-title" aria-hidden="true">${name}</div>${entries
          .map((result) => optionHtml(result, index++, active))
          .join("")}</div>`,
    )
    .join("");
};

export interface SearchOptions {
  graph: PlanGraph;
  editable: boolean;
  pick(result: SearchResult): void;
}

let openDialog: HTMLDialogElement | null = null;

/** Opens the search dialog, or focuses it if it is already open. */
export const openSearch = (options: SearchOptions): void => {
  if (openDialog) {
    openDialog.querySelector<HTMLInputElement>("input")?.focus();
    return;
  }
  const returnTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const dialog = document.createElement("dialog");
  dialog.className = "search-dialog";
  dialog.setAttribute("aria-label", "Search");
  dialog.innerHTML = `<div class="search-field">${icon("search", { size: 16 })}<input${attrs({
    type: "text",
    class: "search-input",
    role: "combobox",
    "aria-label": "Find a card or a command",
    "aria-expanded": "true",
    "aria-controls": "search-results",
    "aria-autocomplete": "list",
    placeholder: "Find a card or a command",
    autocomplete: "off",
    spellcheck: "false",
  })}></div><div class="search-results" id="search-results" role="listbox" aria-label="Results"></div>`;
  document.body.append(dialog);
  openDialog = dialog;
  const input = dialog.querySelector<HTMLInputElement>("input") as HTMLInputElement;
  const list = dialog.querySelector<HTMLElement>(".search-results") as HTMLElement;
  let results: SearchResult[] = [];
  let active = 0;

  const render = () => {
    results = searchResults(options.graph, input.value, options.editable);
    active = Math.min(active, Math.max(results.length - 1, 0));
    list.innerHTML = resultsHtml(results, active, input.value);
    if (results.length) input.setAttribute("aria-activedescendant", `search-option-${active}`);
    else input.removeAttribute("aria-activedescendant");
    list.querySelector(`#search-option-${active}`)?.scrollIntoView({ block: "nearest" });
  };

  const close = () => {
    if (dialog.open) dialog.close();
  };
  const pick = (index: number) => {
    const result = results[index];
    if (!result) return;
    close();
    options.pick(result);
  };

  dialog.addEventListener("close", () => {
    dialog.remove();
    openDialog = null;
    // Back to where the person was, unless picking a result moved focus somewhere new.
    if (returnTo?.isConnected && (document.activeElement === null || document.activeElement === document.body)) returnTo.focus();
  });
  input.addEventListener("input", () => {
    active = 0;
    render();
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (results.length === 0) return;
      active = (active + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length;
      render();
    } else if (event.key === "Enter") {
      event.preventDefault();
      pick(active);
    } else if (event.key === "Tab") {
      event.preventDefault();
    }
  });
  list.addEventListener("click", (event) => {
    const option = (event.target as HTMLElement).closest<HTMLElement>("[data-index]");
    if (option) pick(Number(option.dataset.index));
  });
  // A click on the backdrop closes it.
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) close();
  });
  render();
  dialog.showModal();
  input.focus();
};

export const isSearchOpen = (): boolean => openDialog !== null;
