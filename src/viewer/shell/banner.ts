// The read-only banner: a quiet strip under the framework bar that says why the plan can't be
// edited here, and what to do about it.

import type { AppState } from "../../store/app-state";
import { esc } from "../ui/html";
import { icon } from "../ui/icons";

/** Whether the open plan can be edited: a folder opened through File System Access. */
export const isEditable = (state: AppState): boolean => state.graph !== null && state.source !== null && !state.source.readOnly;

export const readOnlyBanner = (state: AppState, canEditFolders: boolean): string => {
  const source = state.source;
  if (!state.graph || !source?.readOnly) return "";
  const reason = source.readOnlyReason ?? "This plan can't be edited here.";
  const next = canEditFolders
    ? `<button type="button" class="banner-action" data-action="open-plan">Open a folder to edit</button>`
    : `<span class="banner-hint">Open in Chrome or Edge to edit.</span>`;
  return `${icon("lock", { size: 14 })}<span class="banner-title">Read-only</span> <span class="banner-text">${esc(reason)}</span> ${next}`;
};
