// Keyboard shortcuts from the design (DESIGN.md §7): N, L, S, T, 1 to 5, Esc and Ctrl+K, plus
// Ctrl+Z and Ctrl+Shift+Z for the dock's undo and redo.

import { LENS_IDS, type LensId } from "../../store/app-state";

export type Command =
  | { kind: "lens"; lens: LensId }
  | { kind: "new" }
  | { kind: "link" }
  | { kind: "spec" }
  | { kind: "trace" }
  | { kind: "escape" }
  | { kind: "search" }
  | { kind: "undo" }
  | { kind: "redo" };

export const isMac = (): boolean =>
  typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** How search's shortcut reads on this computer: "⌘K" on a Mac, "Ctrl K" elsewhere. */
export const searchKeys = (): string => (isMac() ? "⌘K" : "Ctrl K");

type Keys = Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "altKey" | "shiftKey">;

/** The command a key press asks for, or null. */
export const commandFor = (event: Keys): Command | null => {
  const key = event.key.toLowerCase();
  const command = event.ctrlKey || event.metaKey;
  if (command && !event.altKey) {
    if (key === "k" && !event.shiftKey) return { kind: "search" };
    if (key === "z") return { kind: event.shiftKey ? "redo" : "undo" };
    if (key === "y" && !event.shiftKey) return { kind: "redo" };
    return null;
  }
  if (command || event.altKey) return null;
  if (event.key === "Escape") return { kind: "escape" };
  if (event.shiftKey) return null;
  if (/^[1-5]$/.test(key)) return { kind: "lens", lens: LENS_IDS[Number(key) - 1] };
  if (key === "n") return { kind: "new" };
  if (key === "l") return { kind: "link" };
  if (key === "s") return { kind: "spec" };
  if (key === "t") return { kind: "trace" };
  return null;
};

/** Keys typed into a field, or pressed inside a dialog, are not shortcuts. */
export const isTypingTarget = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.closest("dialog, [role='dialog']") !== null);
