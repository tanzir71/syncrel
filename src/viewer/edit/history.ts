// Undo and redo for the person's own edits. Each step remembers plan.md before and after the
// edit. Undo writes the "before" back only while the file is still exactly as the edit left
// it, so it never throws away what the agent wrote since.

import { EditConflict, type PlanEdit } from "../../model/edits";

export interface EditStep {
  before: string;
  after: string;
}

export interface EditHistory {
  /** Notes an edit the person made. Anything undone before is no longer redoable. */
  record(step: EditStep): void;
  /** The edit that takes the last change back, or null when there is none. */
  undo(): PlanEdit | null;
  /** The edit that makes the last undone change again, or null. */
  redo(): PlanEdit | null;
  /** Moves the last step across once its undo or redo is saved. */
  undone(): void;
  redone(): void;
  counts(): { undo: number; redo: number };
  clear(): void;
}

/** Swaps the whole file back, but only from the exact text the step left. */
const swap = (from: string, to: string): PlanEdit => (text) => {
  if (text !== from) throw new EditConflict("plan.md changed since that edit.");
  return to;
};

export const createEditHistory = (limit = 100): EditHistory => {
  let done: EditStep[] = [];
  let undone: EditStep[] = [];
  return {
    record(step) {
      done = [...done, step].slice(-limit);
      undone = [];
    },
    undo() {
      const step = done.at(-1);
      return step ? swap(step.after, step.before) : null;
    },
    redo() {
      const step = undone.at(-1);
      return step ? swap(step.before, step.after) : null;
    },
    undone() {
      const step = done.pop();
      if (step) undone = [...undone, step];
    },
    redone() {
      const step = undone.pop();
      if (step) done = [...done, step];
    },
    counts: () => ({ undo: done.length, redo: undone.length }),
    clear() {
      done = [];
      undone = [];
    },
  };
};
