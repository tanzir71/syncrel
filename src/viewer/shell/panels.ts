// The body: outline (232px) | workspace | inspector (328px). The outline shows on the map
// only; the lenses fill the workspace.

import type { AppState, LensId } from "../../store/app-state";
import { plural } from "../../model/framework-copy";
import { LENSES } from "../ui/controls";
import { esc } from "../ui/html";

export const outlinePanel = (state: AppState): string => {
  const count = state.graph?.cards.length ?? 0;
  return `<div class="panel-header">
      <h2 class="panel-title">Outline</h2>
      <span class="panel-count">${count} ${plural(count, "card")}</span>
    </div>`;
};

/** What each lens will hold, while it is being built. */
const LENS_PLACEHOLDERS: Record<LensId, string> = {
  map: "The map of your plan will show here.",
  fields: "Your features and their scores will show here as a table.",
  roadmap: "Now, next and later will show here.",
  spec: "Specs from the specs/ folder will show here.",
  progress: "Phases, tasks and decisions will show here.",
};

export const lensView = (state: AppState): string => {
  const lens = LENSES.find((entry) => entry.id === state.lens) ?? LENSES[0];
  return `<div class="lens-placeholder" data-lens-view="${lens.id}">
      <h2 class="lens-placeholder-title">${esc(lens.label)}</h2>
      <p>${esc(LENS_PLACEHOLDERS[lens.id])}</p>
    </div>`;
};

export const inspectorPanel = (state: AppState): string => {
  const card = state.selected ? state.graph?.cards.find((candidate) => candidate.id === state.selected) : undefined;
  if (!card) {
    return `<div class="inspector-empty">
        <p>Select a card to see its details here.</p>
      </div>`;
  }
  return `<div class="panel-header"><h2 class="panel-title">${esc(card.label)}</h2></div>`;
};
