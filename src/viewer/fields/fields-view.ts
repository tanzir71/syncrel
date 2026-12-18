// The Fields lens (screen 02, Figma 15:606): the plan's features as a white sheet on the
// workspace. Simple shows card, status, score and why it ranks there; All inputs adds the
// framework's fields and the plan's own. Rows group by impact (or status), sort by best value
// and filter by status. Cells write through the writer, so the map and roadmap follow at once.

import type { EntityStatus } from "../../domain/types";
import { type PlanEdit, addField, renameCard, setCardValue } from "../../model/edits";
import {
  DEFAULT_FIELDS,
  type FieldColumn,
  type FieldGroup,
  type FieldRow,
  type FieldsGroup,
  type FieldsOptions,
  type FieldsSort,
  type FieldsTable,
  type StatusFilter,
  cellOf,
  fieldColumns,
  fieldsTable,
  rankWhy,
} from "../../model/fields";
import { plural } from "../../model/framework-copy";
import type { Card, PlanGraph } from "../../model/types";
import type { AppState } from "../../store/app-state";
import { isEditable } from "../shell/banner";
import { closeMenu, closeMenuWithin, toggleMenu } from "../shell/menu";
import { ENTITY_STATUSES, STATUS_LABELS } from "../ui/entity";
import { glyph } from "../ui/glyph";
import { attrs, cx, esc } from "../ui/html";
import { icon } from "../ui/icons";
import { formatScore, scoreMeter } from "../ui/score";
import { statusBadge, statusIcon } from "../ui/status";

export interface FieldsActions {
  select(id: string | null): void;
  /** Writes an edit to plan.md; resolves true once the plan has it. */
  edit(edit: PlanEdit): Promise<boolean>;
  /** Adds a feature, selects it and opens it for naming. */
  addFeature(): Promise<void>;
  /** Selects a card and asks its first unanswered score question. */
  scoreIt(id: string): void;
}

export interface FieldsView {
  element: HTMLElement;
  update(state: AppState): void;
}

export type FieldsColumns = "simple" | "all";

const GROUPS: ReadonlyArray<{ id: FieldsGroup; label: string; words: string }> = [
  { id: "impact", label: "Impact", words: "within each impact" },
  { id: "status", label: "Status", words: "within each status" },
  { id: "none", label: "None", words: "" },
];

const SORTS: ReadonlyArray<{ id: FieldsSort; label: string }> = [
  { id: "value", label: "best value first" },
  { id: "name", label: "name, A to Z" },
  { id: "plan", label: "plan order" },
];

const STATUSES: ReadonlyArray<{ id: StatusFilter; label: string }> = [
  { id: "any", label: "any" },
  ...ENTITY_STATUSES.map((status) => ({ id: status, label: STATUS_LABELS[status].toLowerCase() })),
];

/** What the view keeps between renders. */
interface Settings extends FieldsOptions {
  columns: FieldsColumns;
}

/** The cell being typed in: a card's name or one of its fields. */
interface Typing {
  cardId: string;
  key: string;
}

interface Tip {
  cardId: string;
  pinned: boolean;
  math: boolean;
}

const NAME = "card";

// ---------- Pieces ----------

const choiceMenu = (id: string, label: string, choices: ReadonlyArray<{ value: string; label: string; checked: boolean; lead?: string }>): string =>
  `<div${attrs({ class: "menu fields-menu", id, role: "menu", "aria-label": label, hidden: true })}>${choices
    .map(
      (choice) =>
        `<button${attrs({ type: "button", class: "menu-item", role: "menuitemradio", "aria-checked": String(choice.checked), "data-fields-option": choice.value })}><span class="menu-check">${
          choice.checked ? icon("check", { size: 14 }) : ""
        }</span>${choice.lead ?? ""}<span>${esc(choice.label)}</span></button>`,
    )
    .join("")}</div>`;

const menuButton = (menu: string, className: string, label: string, content: string): string =>
  `<button${attrs({
    type: "button",
    class: className,
    "data-fields-menu": menu,
    "aria-haspopup": "menu",
    "aria-expanded": "false",
    "aria-controls": `fields-${menu}-menu`,
    "aria-label": label,
  })}>${content}</button>`;

const toolbarMenu = (menu: string, label: string, shown: string, lead: string, choices: Parameters<typeof choiceMenu>[2]): string =>
  `<div class="menu-anchor">${menuButton(menu, "fields-tool", `${label}: ${shown}`, `${lead}<span>${esc(label)}: ${esc(shown)}</span>${icon("chevronDown", { size: 12 })}`)}${choiceMenu(
    `fields-${menu}-menu`,
    label,
    choices,
  )}</div>`;

const toolbarHtml = (settings: Settings, table: FieldsTable, editable: boolean, addingField: boolean): string => {
  const group = GROUPS.find((entry) => entry.id === settings.group) ?? GROUPS[0];
  const sort = SORTS.find((entry) => entry.id === settings.sort) ?? SORTS[0];
  const status = STATUSES.find((entry) => entry.id === settings.status) ?? STATUSES[0];
  const count = table.shown === table.total ? `${table.total} ${plural(table.total, "feature")}` : `${table.shown} of ${table.total} ${plural(table.total, "feature")}`;
  const segment = (id: FieldsColumns, label: string) =>
    `<button${attrs({ type: "button", class: "fields-segment", "data-fields-columns": id, "aria-pressed": String(settings.columns === id) })}>${label}</button>`;
  const unscored = table.unscored
    ? `<button type="button" class="fields-unscored" data-fields-action="first-unscored"><span class="fields-unscored-count">${table.unscored} unscored</span> <span class="fields-unscored-why">· can't be ranked yet</span></button>`
    : "";
  const add = !editable
    ? ""
    : addingField
      ? `<form class="fields-add-field" data-fields-form="add-field"><label class="sr-only" for="fields-new-field">Field name</label><input id="fields-new-field" class="fields-input" name="field" placeholder="Field name" autocomplete="off" maxlength="40"><button type="submit" class="btn btn-primary btn-text">Add</button><button type="button" class="btn btn-ghost btn-text" data-fields-action="cancel-field">Cancel</button></form>`
      : `<button type="button" class="btn btn-secondary btn-text fields-add" data-fields-action="add-field">${icon("plus", { size: 14 })}<span>Add field</span></button>`;
  return `<div class="fields-toolbar">
      <h2 class="fields-title">Fields</h2>
      <span class="fields-count">${esc(count)}</span>
      ${toolbarMenu(
        "group",
        "Group",
        group.label,
        icon("outline", { size: 14 }),
        GROUPS.map((entry) => ({ value: `group:${entry.id}`, label: entry.label, checked: entry.id === settings.group })),
      )}
      ${toolbarMenu(
        "sort",
        "Sort",
        sort.label,
        "",
        SORTS.map((entry) => ({ value: `sort:${entry.id}`, label: entry.label[0].toUpperCase() + entry.label.slice(1), checked: entry.id === settings.sort })),
      )}
      ${toolbarMenu(
        "status",
        "Status",
        status.label,
        icon("filter", { size: 14 }),
        STATUSES.map((entry) => ({
          value: `status:${entry.id}`,
          label: entry.id === "any" ? "Any status" : STATUS_LABELS[entry.id as EntityStatus],
          checked: entry.id === settings.status,
          lead: entry.id === "any" ? undefined : statusIcon(entry.id as EntityStatus),
        })),
      )}
      <div class="fields-segments" role="group" aria-label="Columns">${segment("simple", "Simple")}${segment("all", "All inputs")}</div>
      <span class="fields-spacer"></span>
      ${unscored}
      ${add}
    </div>`;
};

const blockedChip = (row: FieldRow): string =>
  row.waitsOn.length
    ? `<span class="fields-blocked" title="Waits on ${esc(row.waitsOn.map((card) => card.label).join(" and "))}">${icon("blocked", { size: 12 })}<span>Blocked</span></span>`
    : "";

const nameCell = (row: FieldRow, typing: Typing | null, editable: boolean): string => {
  const { card } = row;
  if (typing?.cardId === card.id && typing.key === NAME) {
    return `<td class="fields-card"><div class="fields-card-line">${glyph(card.type)}<input${attrs({
      class: "fields-input fields-name-input",
      "data-fields-input": `${card.id}|${NAME}`,
      value: card.label,
      "aria-label": "Card name",
      autocomplete: "off",
    })}></div></td>`;
  }
  return `<td class="fields-card"><div class="fields-card-line">${glyph(card.type)}<button${attrs({
    type: "button",
    class: "fields-name",
    "data-select-card": card.id,
    "aria-keyshortcuts": editable ? "F2" : undefined,
    title: editable ? `${card.label}. Double-click or press F2 to rename` : card.label,
  })}>${esc(card.label)}</button>${blockedChip(row)}</div></td>`;
};

const statusCell = (card: Card, editable: boolean): string => {
  const shown = card.status ? statusBadge(card.status) : `<span class="fields-empty">No status</span>`;
  if (!editable) return `<td class="fields-status">${shown}</td>`;
  const label = card.status ? `Status: ${STATUS_LABELS[card.status]}. Change the status of ${card.label}` : `Set the status of ${card.label}`;
  return `<td class="fields-status"><div class="menu-anchor">${menuButton(`status-${card.id}`, "fields-status-button", label, `${shown}${icon("chevronDown", { size: 12, className: "fields-chevron" })}`)}${choiceMenu(
    `fields-status-${card.id}-menu`,
    "Status",
    ENTITY_STATUSES.map((status) => ({ value: `set-status:${card.id}:${status}`, label: STATUS_LABELS[status], lead: statusIcon(status), checked: status === card.status })),
  )}</div></td>`;
};

/** What an input cell shows: the plain answer for a framework input, the cell for the rest. */
const shownValue = (row: FieldRow, column: FieldColumn): string => {
  if (column.input) {
    const input = row.score?.inputs.find((entry) => entry.key === column.key);
    if (input?.answer) return input.answer;
  }
  return cellOf(row.card, column.key);
};

const inputCell = (row: FieldRow, column: FieldColumn, typing: Typing | null, editable: boolean): string => {
  const key = `${row.card.id}|${column.key}`;
  const raw = cellOf(row.card, column.key);
  if (typing?.cardId === row.card.id && typing.key === column.key) {
    return `<td class="fields-value"><input${attrs({ class: "fields-input", "data-fields-input": key, value: raw, "aria-label": `${column.header} for ${row.card.label}`, autocomplete: "off" })}></td>`;
  }
  const shown = shownValue(row, column);
  const text = shown ? esc(shown) : `<span class="fields-empty">${editable ? "Add" : "–"}</span>`;
  if (!editable) return `<td class="fields-value">${text}</td>`;
  return `<td class="fields-value"><button${attrs({
    type: "button",
    class: "fields-cell",
    "data-fields-edit": key,
    "aria-label": `${column.header} for ${row.card.label}: ${shown || "empty"}. Edit`,
  })}>${text}</button></td>`;
};

const scoreCell = (row: FieldRow, tip: Tip | null): string => {
  const { score, card } = row;
  if (!score) return `<td class="fields-score"></td>`;
  if (score.value === null) {
    return `<td class="fields-score"><button type="button" class="fields-score-it" data-score-it="${esc(card.id)}" aria-label="Needs: Score it. ${esc(card.label)} needs ${esc(score.missing.join(", ").toLowerCase())}."><span class="fields-needs">Needs</span> <span>Score it</span></button></td>`;
  }
  const open = tip?.cardId === card.id;
  return `<td class="fields-score"><button${attrs({
    type: "button",
    class: cx("fields-score-button", open && "is-open"),
    "data-score-tip": card.id,
    "aria-expanded": String(open),
    "aria-controls": open ? "fields-tip" : undefined,
    // The name starts with what the button shows, "#2 731", so people using voice control can say it.
    "aria-label": `Rank #${score.rank}, ${formatScore(score.value)} (score, ${score.rank} of ${score.of}). Why #${score.rank}?`,
  })}><span class="fields-rank">#${score.rank}</span> <span class="fields-score-value">${esc(formatScore(score.value))}</span>${scoreMeter(score.level)}</button></td>`;
};

const rowHtml = (row: FieldRow, columns: readonly FieldColumn[], settings: Settings, scored: boolean, state: AppState, typing: Typing | null, tip: Tip | null, editable: boolean): string => {
  const selected = state.selected === row.card.id;
  const inputs = settings.columns === "all" ? columns.map((column) => inputCell(row, column, typing, editable)).join("") : "";
  return `<tr${attrs({ class: cx("fields-row", selected && "is-selected"), "data-card-row": row.card.id, "aria-selected": String(selected) })}>${nameCell(row, typing, editable)}${statusCell(row.card, editable)}${inputs}${
    scored ? `${scoreCell(row, tip)}<td class="fields-why">${esc(row.why)}</td>` : ""
  }</tr>`;
};

const groupHeader = (group: FieldGroup, span: number, collapsed: boolean): string => {
  if (group.key === "all") return "";
  const count = `${group.rows.length} ${plural(group.rows.length, "feature")}`;
  const label = group.impact
    ? `<span class="fields-group-name tone-impact">${glyph("impact")}<span>${esc(group.impact.label)}</span></span>`
    : group.status
      ? `<span class="fields-group-name">${statusIcon(group.status)}<span>${esc(STATUS_LABELS[group.status])}</span></span>`
      : `<span class="fields-group-name"><span>${group.key === "impact:none" ? "Not under an impact yet" : "No status yet"}</span></span>`;
  return `<tr class="fields-group"><th colspan="${span}" scope="colgroup"><button${attrs({
    type: "button",
    class: "fields-group-toggle",
    "data-fields-group": group.key,
    "aria-expanded": String(!collapsed),
  })}>${icon(collapsed ? "chevronRight" : "chevronDown", { size: 12, className: "fields-chevron" })}${label} <span class="fields-group-count">${count}</span></button></th></tr>`;
};

const footerText = (settings: Settings, table: FieldsTable): string => {
  const sort = SORTS.find((entry) => entry.id === settings.sort) ?? SORTS[0];
  const group = GROUPS.find((entry) => entry.id === settings.group) ?? GROUPS[0];
  const shown = `${table.shown} ${plural(table.shown, "feature")}`;
  const needs = table.scores ? `${table.unscored} ${table.unscored === 1 ? "needs" : "need"} scoring` : "";
  const order = [sort.label, group.words].filter(Boolean).join(" ");
  return [shown, needs, order].filter(Boolean).join(" · ");
};

const tipHtml = (graph: PlanGraph, tip: Tip | null): string => {
  const card = tip ? graph.cards.find((entry) => entry.id === tip.cardId) : undefined;
  const score = card ? graph.scores[card.id] : undefined;
  if (!tip || !card || !score || score.value === null) return "";
  return `<div${attrs({ class: cx("fields-tip", tip.pinned && "is-pinned"), id: "fields-tip", role: "group", "aria-labelledby": "fields-tip-title", "data-tip-for": card.id })}>
      <p class="fields-tip-title" id="fields-tip-title">Why #${score.rank}?</p>
      <p class="fields-tip-text">${esc(rankWhy(graph, card))}</p>
      ${tip.math ? `<p class="fields-tip-math">${esc(score.math)}</p>` : ""}
      <button type="button" class="fields-tip-link" data-fields-action="math" aria-expanded="${tip.math}">${tip.math ? "Hide the math" : "Show the math"}</button>
    </div>`;
};

// ---------- The view ----------

const FOCUS_KEYS = [
  "data-fields-input",
  "data-fields-edit",
  "data-select-card",
  "data-score-tip",
  "data-score-it",
  "data-fields-menu",
  "data-fields-group",
  "data-fields-columns",
  "data-fields-action",
];

const focusKey = (element: Element | null): string | null => {
  if (!(element instanceof HTMLElement)) return null;
  for (const name of FOCUS_KEYS) {
    const value = element.getAttribute(name);
    if (value) return `[${name}="${CSS.escape(value)}"]`;
  }
  return null;
};

export const createFieldsView = (actions: FieldsActions): FieldsView => {
  const element = document.createElement("div");
  element.className = "fields";
  element.dataset.lensView = "fields";

  let state: AppState | null = null;
  const settings: Settings = { ...DEFAULT_FIELDS, columns: "simple" };
  const collapsed = new Set<string>();
  let typing: Typing | null = null;
  let tip: Tip | null = null;
  let addingField = false;
  /** True while the content is replaced, so inputs leaving the page don't save. */
  let rendering = false;
  let closeTimer: number | undefined;
  /** True while focus goes back to a score after Escape, so its tip stays closed. */
  let quiet = false;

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
    if (!graph || !state) {
      element.innerHTML = "";
      return;
    }
    const active = document.activeElement;
    const key = active && element.contains(active) ? focusKey(active) : null;
    const draft = active instanceof HTMLInputElement && element.contains(active) ? active.value : null;
    const scroll = element.querySelector(".fields-scroll");
    const scrollTop = scroll?.scrollTop ?? 0;
    const scrollLeft = scroll?.scrollLeft ?? 0;
    const editable = isEditable(state);
    if (!editable) {
      typing = null;
      addingField = false;
    }
    const table = fieldsTable(graph, settings);
    if (tip && !table.groups.some((group) => group.rows.some((row) => row.card.id === tip?.cardId && row.score?.value !== null))) tip = null;
    const columns = fieldColumns(graph);
    const shownColumns = settings.columns === "all" ? columns : [];
    const span = 2 + shownColumns.length + (table.scores ? 2 : 0);
    const help = table.scores
      ? `<button type="button" class="fields-help" data-action="how-it-works" aria-label="How the score works">${icon("help", { size: 13 })}</button>`
      : "";
    const head = `<tr><th scope="col" class="fields-col-card">Card</th><th scope="col" class="fields-col-status">Status</th>${shownColumns
      .map((column) => `<th scope="col" class="${cx("fields-col-value", !column.input && "is-custom")}">${esc(column.header)}</th>`)
      .join("")}${table.scores ? `<th scope="col" class="fields-col-score"><span class="fields-th">Score${help}</span></th><th scope="col" class="fields-col-why">Why it ranks here</th>` : ""}</tr>`;
    const body = table.groups
      .map((group) => {
        const closed = collapsed.has(group.key);
        const rows = closed ? "" : group.rows.map((row) => rowHtml(row, columns, settings, table.scores, state as AppState, typing, tip, editable)).join("");
        return groupHeader(group, span, closed) + rows;
      })
      .join("");
    const empty = table.total === 0
      ? `<tr class="fields-message"><td colspan="${span}">No features yet. ${editable ? "Add one below, or on the map." : "Features added to the plan show up here."}</td></tr>`
      : table.shown === 0
        ? `<tr class="fields-message"><td colspan="${span}">No features are ${esc(STATUSES.find((entry) => entry.id === settings.status)?.label ?? "")}. Set Status to any to see them all.</td></tr>`
        : "";
    const add = editable
      ? `<tr class="fields-new"><td colspan="${span}"><button type="button" class="fields-new-button" data-fields-action="new-feature">${icon("plus", { size: 12 })}<span>New feature</span></button></td></tr>`
      : "";
    element.innerHTML = `${toolbarHtml(settings, table, editable, addingField)}
      <div class="fields-scroll">
        <div class="fields-sheet-wrap">
          <table class="${cx("fields-sheet", settings.columns === "all" && "is-all")}" aria-label="Features">
            <thead>${head}</thead>
            <tbody>${empty}${body}${add}</tbody>
          </table>
          ${tipHtml(graph, tip)}
        </div>
      </div>
      <div class="fields-footer">
        <span>${esc(footerText(settings, table))}</span>
        <span>${editable ? "Edits here update the map and roadmap instantly" : "This plan is read-only here"}</span>
      </div>`;
    const nextScroll = element.querySelector(".fields-scroll");
    if (nextScroll) {
      nextScroll.scrollTop = scrollTop;
      nextScroll.scrollLeft = scrollLeft;
    }
    placeTip();
    const typed = element.querySelector<HTMLInputElement>("[data-fields-input], #fields-new-field");
    if (typed && (typing || addingField)) {
      if (key && typed.matches(key) && draft !== null) typed.value = draft;
      if (!key || !typed.matches(key)) {
        typed.focus();
        typed.select();
        return;
      }
    }
    if (key) element.querySelector<HTMLElement>(key)?.focus();
  };

  /** Puts the score's explanation under its score. */
  const placeTip = () => {
    const box = element.querySelector<HTMLElement>(".fields-tip");
    const wrap = element.querySelector<HTMLElement>(".fields-sheet-wrap");
    const anchor = tip ? element.querySelector<HTMLElement>(`[data-score-tip="${CSS.escape(tip.cardId)}"]`) : null;
    if (!box || !wrap || !anchor) return;
    const outer = wrap.getBoundingClientRect();
    const at = anchor.getBoundingClientRect();
    box.style.left = `${at.left - outer.left}px`;
    box.style.top = `${at.bottom - outer.top + 4}px`;
  };

  const write = (edit: PlanEdit) => actions.edit(edit);

  const showTip = (cardId: string, pinned: boolean) => {
    window.clearTimeout(closeTimer);
    if (tip?.cardId === cardId && tip.pinned === pinned) return;
    tip = { cardId, pinned: pinned || (tip?.cardId === cardId && tip.pinned), math: tip?.cardId === cardId ? tip.math : false };
    render();
  };

  const hideTip = (force = false) => {
    window.clearTimeout(closeTimer);
    if (!tip || (tip.pinned && !force)) return;
    tip = null;
    render();
  };

  /** Hover leaves: close soon, unless the pointer reaches the tip or the score. */
  const hideSoon = () => {
    window.clearTimeout(closeTimer);
    closeTimer = window.setTimeout(() => {
      const hovered = element.querySelector(".fields-tip:hover, .fields-score-button:hover");
      const focused = element.querySelector(".fields-tip")?.contains(document.activeElement);
      if (!hovered && !focused) hideTip();
    }, 150);
  };

  const startTyping = (cardId: string, key: string) => {
    if (!state || !isEditable(state)) return;
    typing = { cardId, key };
    tip = null;
    render();
  };

  const finishTyping = (save: boolean) => {
    const current = typing;
    const input = current ? element.querySelector<HTMLInputElement>(`[data-fields-input="${CSS.escape(`${current.cardId}|${current.key}`)}"]`) : null;
    if (!current || !input) return;
    const card = state?.graph?.cards.find((entry) => entry.id === current.cardId);
    const value = input.value.trim();
    typing = null;
    render();
    const selector = current.key === NAME ? `[data-select-card="${CSS.escape(current.cardId)}"]` : `[data-fields-edit="${CSS.escape(`${current.cardId}|${current.key}`)}"]`;
    element.querySelector<HTMLElement>(selector)?.focus();
    if (!save || !card) return;
    if (current.key === NAME) {
      if (value && value !== card.label) void write(renameCard(card.id, value));
    } else if (value !== cellOf(card, current.key)) {
      void write(setCardValue(card.id, current.key, value));
    }
  };

  const finishField = (save: boolean) => {
    const input = element.querySelector<HTMLInputElement>("#fields-new-field");
    const name = input?.value.trim() ?? "";
    addingField = false;
    if (save && name) {
      settings.columns = "all";
      void write(addField(name)).then(() => render());
    }
    render();
    element.querySelector<HTMLElement>('[data-fields-action="add-field"]')?.focus();
  };

  const firstUnscored = (): string | null => {
    const graph = state?.graph;
    if (!graph) return null;
    for (const group of fieldsTable(graph, settings).groups) {
      const row = group.rows.find((entry) => entry.score !== null && entry.score.value === null);
      if (row) return row.card.id;
    }
    return null;
  };

  element.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    const menu = target.closest<HTMLElement>("[data-fields-menu]");
    if (menu) {
      toggleMenu(menu, event.detail === 0);
      return;
    }
    const option = target.closest<HTMLElement>("[data-fields-option]")?.dataset.fieldsOption;
    if (option) {
      closeMenu();
      const [kind, first, second] = option.split(":");
      if (kind === "group") settings.group = first as FieldsGroup;
      else if (kind === "sort") settings.sort = first as FieldsSort;
      else if (kind === "status") settings.status = first as StatusFilter;
      else if (kind === "set-status" && first && second) {
        void write(setCardValue(first, "status", second));
        return;
      }
      render();
      return;
    }
    const columns = target.closest<HTMLElement>("[data-fields-columns]")?.dataset.fieldsColumns as FieldsColumns | undefined;
    if (columns) {
      settings.columns = columns;
      render();
      return;
    }
    const group = target.closest<HTMLElement>("[data-fields-group]")?.dataset.fieldsGroup;
    if (group) {
      if (collapsed.has(group)) collapsed.delete(group);
      else collapsed.add(group);
      render();
      return;
    }
    const scoreIt = target.closest<HTMLElement>("[data-score-it]")?.dataset.scoreIt;
    if (scoreIt) {
      actions.scoreIt(scoreIt);
      return;
    }
    const scoreTip = target.closest<HTMLElement>("[data-score-tip]")?.dataset.scoreTip;
    if (scoreTip) {
      if (tip?.cardId === scoreTip && tip.pinned) hideTip(true);
      else showTip(scoreTip, true);
      return;
    }
    const edit = target.closest<HTMLElement>("[data-fields-edit]")?.dataset.fieldsEdit;
    if (edit) {
      const [cardId, key] = edit.split("|");
      startTyping(cardId, key);
      return;
    }
    const action = target.closest<HTMLElement>("[data-fields-action]")?.dataset.fieldsAction;
    if (action === "math" && tip) {
      tip = { ...tip, pinned: true, math: !tip.math };
      render();
      element.querySelector<HTMLElement>('[data-fields-action="math"]')?.focus();
      return;
    }
    if (action === "new-feature") {
      void actions.addFeature();
      return;
    }
    if (action === "add-field") {
      addingField = true;
      render();
      return;
    }
    if (action === "cancel-field") {
      finishField(false);
      return;
    }
    if (action === "first-unscored") {
      const id = firstUnscored();
      if (id) actions.scoreIt(id);
      return;
    }
    // A row, or its name: select the card. Inputs and controls in the row keep their own clicks.
    if (target.closest("input, button:not([data-select-card]), a")) return;
    const row = target.closest<HTMLElement>("[data-card-row]")?.dataset.cardRow;
    if (row) actions.select(row);
  });

  element.addEventListener("dblclick", (event) => {
    const name = (event.target as HTMLElement).closest<HTMLElement>("[data-select-card]")?.dataset.selectCard;
    if (name) startTyping(name, NAME);
  });

  element.addEventListener("submit", (event) => {
    const form = event.target as HTMLFormElement;
    if (!form.matches('[data-fields-form="add-field"]')) return;
    event.preventDefault();
    finishField(true);
  });

  element.addEventListener("keydown", (event) => {
    const target = event.target as HTMLElement;
    if (target.matches("[data-fields-input]") && (event.key === "Enter" || event.key === "Escape")) {
      event.preventDefault();
      event.stopPropagation();
      finishTyping(event.key === "Enter");
      return;
    }
    if (target.matches("#fields-new-field") && event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      finishField(false);
      return;
    }
    if (event.key === "F2") {
      const name = target.closest<HTMLElement>("[data-select-card]")?.dataset.selectCard;
      if (name) {
        event.preventDefault();
        startTyping(name, NAME);
      }
      return;
    }
    if (event.key === "Escape" && tip) {
      event.preventDefault();
      event.stopPropagation();
      const id = tip.cardId;
      hideTip(true);
      quiet = true;
      element.querySelector<HTMLElement>(`[data-score-tip="${CSS.escape(id)}"]`)?.focus();
      quiet = false;
    }
  });

  // Leaving a cell saves it, as in a spreadsheet.
  element.addEventListener("focusout", (event) => {
    if (rendering) return;
    const target = event.target as HTMLElement;
    if (target.matches("[data-fields-input]")) finishTyping(true);
    const next = (event as FocusEvent).relatedTarget as Node | null;
    if (tip && !tip.pinned && !(next && (element.querySelector(".fields-tip")?.contains(next) || (next as HTMLElement).matches?.("[data-score-tip]")))) hideSoon();
  });

  element.addEventListener("focusin", (event) => {
    if (rendering || quiet) return;
    const score = (event.target as HTMLElement).closest<HTMLElement>("[data-score-tip]")?.dataset.scoreTip;
    if (score && event.target instanceof HTMLElement && event.target.matches(":focus-visible")) showTip(score, false);
  });

  element.addEventListener("pointerover", (event) => {
    const score = (event.target as HTMLElement).closest<HTMLElement>("[data-score-tip]")?.dataset.scoreTip;
    if (score) showTip(score, false);
    else if ((event.target as HTMLElement).closest(".fields-tip")) window.clearTimeout(closeTimer);
  });

  element.addEventListener("pointerout", (event) => {
    const from = (event.target as HTMLElement).closest("[data-score-tip], .fields-tip");
    const to = (event as PointerEvent).relatedTarget as HTMLElement | null;
    if (from && !to?.closest?.("[data-score-tip], .fields-tip")) hideSoon();
  });

  return {
    element,
    update(next) {
      const before = state;
      state = next;
      // A card added here is named in the inspector; nothing else to do on a plain re-read.
      if (before && before.graph === next.graph && before.selected === next.selected && before.source === next.source) return;
      render();
    },
  };
};
