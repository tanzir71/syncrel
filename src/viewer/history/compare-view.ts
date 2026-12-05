// Two versions compared on the map (screen 12, Figma 43:3265): the banner above the map, and
// the marks on the cards. Added cards get a green outline and "+ Added", removed ones (drawn from
// the older version) a red outline and "Removed", changed values an old → new chip, and what
// didn't change is dimmed. Card names say it too, for screen readers.

import type { ChangeChip } from "../../model/history";
import type { CompareState } from "../../store/app-state";
import { button } from "../ui/controls";
import { esc } from "../ui/html";
import { icon } from "../ui/icons";

/** "Comparing now with 19:41 · 3 changes · Restore 19:41 · Back to now". */
export const compareBannerHtml = (compare: CompareState, canRestore: boolean): string => {
  const count = compare.diff.count + (compare.importing?.phases ?? 0);
  const counted = count === 0 ? "No changes" : `${count} ${count === 1 ? "change" : "changes"}`;
  if (compare.importing) {
    const { name, mode } = compare.importing;
    return `<div class="compare-banner" role="region" aria-label="Bringing in">
    ${icon("download", { size: 14 })}
    <p class="compare-title" role="status">${mode === "replace" ? "Replacing this plan with" : "Bringing in"} ${esc(name)} <span class="compare-count">${counted}, not saved yet</span></p>
    ${button({ label: "Save to plan", kind: "primary", attrs: { "data-compare-action": "save" } })}
    ${button({ label: "Cancel", kind: "ghost", attrs: { "data-compare-action": "exit" } })}
  </div>`;
  }
  return `<div class="compare-banner" role="region" aria-label="Comparing versions">
    ${icon("history", { size: 14 })}
    <p class="compare-title" role="status">Comparing ${esc(compare.viewingLabel)} with ${esc(compare.baseLabel)} <span class="compare-count">${counted}</span></p>
    ${canRestore ? button({ label: `Restore ${compare.baseLabel}`, kind: "secondary", attrs: { "data-compare-action": "restore" } }) : ""}
    ${button({ label: "Back to now", kind: "ghost", attrs: { "data-compare-action": "exit" } })}
  </div>`;
};

const chipHtml = (chip: ChangeChip, place: "top" | "bottom"): string =>
  `<span class="compare-chip compare-chip-${place}" aria-hidden="true"><span class="compare-chip-label">${esc(chip.label)}</span> <s class="compare-was">${esc(chip.before)}</s> <span class="compare-now">→ ${esc(chip.after)}</span></span>`;

/** Marks each drawn card and link against the version compared with; clears them with null. */
export const markCompare = (world: HTMLElement, compare: CompareState | null): void => {
  const diff = compare?.diff;
  for (const slot of world.querySelectorAll<HTMLElement>("[data-card-slot]")) {
    const id = slot.dataset.cardSlot as string;
    for (const mark of slot.querySelectorAll(".compare-mark")) mark.remove();
    const added = diff?.added.has(id) ?? false;
    const removed = diff?.removed.has(id) ?? false;
    const change = diff?.changed.get(id);
    slot.classList.toggle("is-added", added);
    slot.classList.toggle("is-removed", removed);
    slot.classList.toggle("is-changed-since", change !== undefined);
    slot.classList.toggle("is-same", diff !== undefined && !added && !removed && !change);
    const card = slot.querySelector<HTMLElement>("[data-card-id]");
    if (card) {
      // The map may redraw the name in place, so only the words added here are taken off again.
      const current = card.getAttribute("aria-label") ?? "";
      const previous = card.dataset.compareSuffix ?? "";
      const base = previous && current.endsWith(previous) ? current.slice(0, -previous.length) : current;
      const since = compare ? ` since ${compare.baseLabel}` : "";
      const suffix = added ? `, added${since}` : removed ? `, removed${since}` : change ? `, changed${since}` : "";
      card.setAttribute("aria-label", base + suffix);
      if (suffix) card.dataset.compareSuffix = suffix;
      else delete card.dataset.compareSuffix;
      // A removed card is drawn for comparison only: it can't be chosen or edited.
      if (removed) card.setAttribute("tabindex", "-1");
    }
    if (!diff) continue;
    const marks: string[] = [];
    if (added) marks.push(`<span class="compare-tag compare-tag-added" aria-hidden="true">+ Added</span>`);
    if (removed) marks.push(`<span class="compare-tag compare-tag-removed" aria-hidden="true">Removed</span>`);
    if (change?.score) marks.push(chipHtml(change.score, "top"));
    if (change?.other) marks.push(chipHtml(change.other, change.score ? "bottom" : "top"));
    if (marks.length) slot.insertAdjacentHTML("beforeend", `<span class="compare-mark">${marks.join("")}</span>`);
  }
  for (const edge of world.querySelectorAll<SVGGElement>("g.edge")) {
    const id = edge.dataset.linkId as string;
    edge.classList.toggle("is-added", diff?.linksAdded.has(id) ?? false);
    edge.classList.toggle("is-removed", diff?.linksRemoved.has(id) ?? false);
  }
  for (const label of world.querySelectorAll<HTMLElement>(".map-edge-label")) {
    const id = label.dataset.linkId as string;
    label.classList.toggle("is-removed", diff?.linksRemoved.has(id) ?? false);
  }
};
