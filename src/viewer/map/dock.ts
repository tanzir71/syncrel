// The floating creation dock (screen 01, Figma "Creation dock" 12:556): select, hand and connect
// tools, Add by type, then undo and redo. It is a toolbar: one tab stop, arrows move along it.

import type { EntityType } from "../../domain/types";
import type { AppState, MapTool } from "../../store/app-state";
import { ENTITY_META, ENTITY_TYPES } from "../ui/entity";
import { glyph } from "../ui/glyph";
import { attrs } from "../ui/html";
import { type IconName, icon } from "../ui/icons";

const ARTICLE: Partial<Record<EntityType, string>> = { actor: "an ", impact: "an ", feedback: "" };

/** "Add a goal", "Add an impact", "Add feedback". */
export const addLabel = (type: EntityType): string => `Add ${ARTICLE[type] ?? "a "}${ENTITY_META[type].label.toLowerCase()}`;

const TOOLS: ReadonlyArray<{ kind: MapTool["kind"]; icon: IconName; label: string; title: string; edit?: boolean; keys?: string }> = [
  { kind: "select", icon: "select", label: "Select", title: "Select" },
  { kind: "hand", icon: "hand", label: "Hand", title: "Hand: drag anywhere to move around" },
  { kind: "connect", icon: "connector", label: "Connect two cards", title: "Connect two cards (L)", edit: true, keys: "L" },
];

const toolButton = (tool: (typeof TOOLS)[number]): string =>
  `<button${attrs({
    type: "button",
    class: "dock-button",
    "data-tool": tool.kind,
    "aria-pressed": String(tool.kind === "select"),
    "aria-label": tool.label,
    "aria-keyshortcuts": tool.keys,
    title: tool.title,
    "data-edit": tool.edit,
    tabindex: tool.kind === "select" ? 0 : -1,
  })}>${icon(tool.icon)}</button>`;

export const DOCK_HTML = `<div class="dock" role="toolbar" aria-label="Tools">
    ${TOOLS.map(toolButton).join("")}
    <span class="dock-divider" data-edit aria-hidden="true"></span>
    <span class="dock-label" data-edit aria-hidden="true">Add</span>
    ${ENTITY_TYPES.map(
      (type) =>
        `<button${attrs({ type: "button", class: "dock-button dock-add", "data-dock-add": type, "aria-label": addLabel(type), title: addLabel(type), "data-edit": true, tabindex: -1 })}>${glyph(type)}</button>`,
    ).join("")}
    <span class="dock-divider" data-edit aria-hidden="true"></span>
    <button${attrs({ type: "button", class: "dock-button dock-history", "data-dock": "undo", "aria-label": "Undo", title: "Undo (Ctrl+Z)", "aria-keyshortcuts": "Control+Z", "data-edit": true, tabindex: -1, disabled: true })}>${icon("undo")}</button>
    <button${attrs({ type: "button", class: "dock-button dock-history", "data-dock": "redo", "aria-label": "Redo", title: "Redo (Ctrl+Shift+Z)", "aria-keyshortcuts": "Control+Shift+Z", "data-edit": true, tabindex: -1, disabled: true })}>${icon("redo")}</button>
  </div>`;

/** Shows the current tool and whether undo and redo have anything to do. */
export const updateDock = (dock: HTMLElement, state: Pick<AppState, "tool" | "history" | "lastType">): void => {
  for (const button of dock.querySelectorAll<HTMLElement>("[data-tool]")) {
    button.setAttribute("aria-pressed", String(button.dataset.tool === state.tool.kind));
  }
  for (const button of dock.querySelectorAll<HTMLElement>("[data-dock-add]")) {
    // N adds the type used last.
    if (button.dataset.dockAdd === state.lastType) button.setAttribute("aria-keyshortcuts", "N");
    else button.removeAttribute("aria-keyshortcuts");
  }
  const undo = dock.querySelector<HTMLButtonElement>('[data-dock="undo"]');
  const redo = dock.querySelector<HTMLButtonElement>('[data-dock="redo"]');
  if (undo) undo.disabled = state.history.undo === 0;
  if (redo) redo.disabled = state.history.redo === 0;
  // The tab stop never sits on a button that can't take focus.
  const stops = dockButtons(dock);
  if (!stops.some((button) => button.tabIndex === 0)) stops[0]?.setAttribute("tabindex", "0");
};

/** The buttons a person can reach now: shown and enabled. */
export const dockButtons = (dock: HTMLElement): HTMLButtonElement[] =>
  [...dock.querySelectorAll<HTMLButtonElement>(".dock-button")].filter((button) => !button.disabled && button.getClientRects().length > 0);

/** Arrows, Home and End move along the toolbar. Returns whether the key was used. */
export const moveInDock = (dock: HTMLElement, key: string): boolean => {
  const buttons = dockButtons(dock);
  const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
  if (index < 0) return false;
  const next =
    key === "ArrowRight" ? index + 1 : key === "ArrowLeft" ? index - 1 : key === "Home" ? 0 : key === "End" ? buttons.length - 1 : null;
  if (next === null) return false;
  const target = buttons[(next + buttons.length) % buttons.length];
  for (const button of dock.querySelectorAll<HTMLElement>(".dock-button")) button.setAttribute("tabindex", button === target ? "0" : "-1");
  target.focus();
  return true;
};
