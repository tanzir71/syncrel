// The framework bar (screen 01): "Planning with [RICE ▾] ranks features by value for the
// effort · How it works", the Layout select, and the type legend that doubles as the filter.
// 44px high.

import { FRAMEWORK_DOES, FRAMEWORK_GUIDE } from "../../model/framework-copy";
import type { PlanMeta } from "../../model/types";
import type { AppState, MapLayout } from "../../store/app-state";
import { typeFilter } from "../ui/controls";
import { ENTITY_TYPES } from "../ui/entity";
import { attrs, esc } from "../ui/html";
import { icon } from "../ui/icons";
import { typeCounts } from "./summary";

/** The short name on the framework button and the sentence after it. */
export const frameworkWords = (framework: PlanMeta["framework"]): { name: string; does: string } => {
  if (!framework || framework === "none") return { name: "None yet", does: "A framework adds scoring fields and a layout. Your cards stay when you switch." };
  return { name: FRAMEWORK_GUIDE[framework].name, does: FRAMEWORK_DOES[framework] };
};

export const LAYOUTS: ReadonlyArray<{ id: MapLayout; label: string }> = [
  { id: "free", label: "Free" },
  { id: "matrix", label: "Score matrix" },
];

const layoutMenu = (current: MapLayout): string => {
  const label = LAYOUTS.find((layout) => layout.id === current)?.label ?? LAYOUTS[0].label;
  return `<div class="layout-menu">
      <span class="bar-label" id="layout-label">Layout</span>
      <button${attrs({
        type: "button",
        class: "layout-button",
        "data-action": "layout-menu",
        "aria-haspopup": "menu",
        "aria-expanded": "false",
        "aria-controls": "layout-menu",
        "aria-labelledby": "layout-label layout-value",
      })}><span id="layout-value">${esc(label)}</span>${icon("chevronDown", { size: 14 })}</button>
      <div class="menu" id="layout-menu" role="menu" aria-label="Layout" hidden>${LAYOUTS.map(
        (layout) =>
          `<button${attrs({
            type: "button",
            class: "menu-item",
            role: "menuitemradio",
            "aria-checked": String(layout.id === current),
            "data-layout": layout.id,
          })}><span class="menu-check">${layout.id === current ? icon("check", { size: 14 }) : ""}</span><span>${esc(layout.label)}</span></button>`,
      ).join("")}</div>
    </div>`;
};

export const frameworkBar = (state: AppState): string => {
  if (!state.graph) return "";
  const framework = state.graph?.meta.framework ?? null;
  const none = !framework || framework === "none";
  const { name, does } = frameworkWords(framework);
  const counts = state.graph ? typeCounts(state.graph) : null;
  return `<div class="framework-start">
      <span class="bar-label" id="framework-label">Planning with</span>
      <button${attrs({
        type: "button",
        class: "framework-button",
        "data-action": "framework",
        "aria-describedby": "framework-label framework-does",
        "aria-haspopup": "dialog",
        "aria-expanded": "false",
      })}>${icon("framework", { size: 14 })}<span class="framework-name">${esc(name)}</span>${icon("chevronDown", { size: 14 })}</button>
      <span class="framework-does${none ? " is-none" : ""}" id="framework-does">${esc(does)}</span>
      ${none ? "" : `<button type="button" class="btn btn-ghost framework-how" data-action="how-it-works">${icon("help", { size: 14 })}<span>How it works</span></button>`}
      <span class="bar-divider" aria-hidden="true"></span>
      ${layoutMenu(state.layout)}
      ${
        state.lens === "map"
          ? `<span class="bar-divider" aria-hidden="true"></span><button${attrs({
              type: "button",
              class: "source-toggle",
              "data-action": "source",
              "aria-pressed": String(state.sourceOpen),
              title: "Show the map's Mermaid text beside it",
            })}>${icon("code", { size: 14 })}<span>Source</span></button>`
          : ""
      }
    </div>
    <div class="legend" role="group" aria-label="Show card types">
      <span class="bar-label" aria-hidden="true">Show</span>
      ${ENTITY_TYPES.map((type) => typeFilter({ type, count: counts?.[type], on: !state.hidden.includes(type) })).join("")}
    </div>`;
};
