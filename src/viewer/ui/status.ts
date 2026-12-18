import type { EntityStatus } from "../../domain/types";
import { STATUS_LABELS } from "./entity";
import { cx, esc } from "./html";

// Status is a shape progression with a word (Components, node 5:39): Planned is a dashed
// ring, Active a half-filled ring, Done a filled check, Archived a ring with a dash.
// Icons are 12px; the word is Small/12 Medium; gap 5.
const STATUS_SHAPES: Record<EntityStatus, string> = {
  planned: `<circle cx="6" cy="6" r="4.75" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2 2"/>`,
  active: `<circle cx="6" cy="6" r="4.75" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M6 3A3 3 0 0 1 6 9Z" fill="currentColor"/>`,
  done: `<circle cx="6" cy="6" r="4.75" fill="currentColor" stroke="currentColor" stroke-width="1.5"/><path class="status-check" d="M3.3 6.2L5.1 8L8.7 4.2" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  archived: `<circle cx="6" cy="6" r="4.75" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="3" y="5.25" width="6" height="1.5" fill="currentColor"/>`,
};

/** Just the 12px status shape, decorative. */
export const statusIcon = (status: EntityStatus): string =>
  `<svg class="status-icon" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" focusable="false">${STATUS_SHAPES[status]}</svg>`;

export interface StatusOptions {
  /** Hide the word visually but keep it for screen readers (tight spots like the outline). */
  iconOnly?: boolean;
  className?: string;
}

/** Status shape plus its word. */
export const statusBadge = (status: EntityStatus, options: StatusOptions = {}): string => {
  const label = STATUS_LABELS[status];
  return `<span class="${cx("status", `status-${status}`, options.className)}" data-status="${status}">${statusIcon(
    status,
  )}<span class="${options.iconOnly ? "sr-only" : "status-label"}">${esc(label)}</span></span>`;
};
