// The writer: every edit the viewer makes goes through here (ARCHITECTURE.md §6). It reads the
// file as it is now, runs the edit on that text, and writes the result. Edits are written as
// "set this cell of row F1" or "add this line", so an agent's write in the meantime is fine;
// only an edit whose card or link is gone fails, and the person is told so.

import { EditConflict, type PlanEdit } from "../../model/edits";
import type { PlanSource } from "../../sources/types";

export const PLAN_PATH = "plan.md";

export type EditOutcome =
  | { status: "saved"; before: string; after: string }
  | { status: "unchanged" }
  | { status: "conflict"; message: string }
  | { status: "failed"; message: string };

type Writable = Pick<PlanSource, "readFile" | "writeFile">;

const reason = (error: unknown): string => {
  const name = error instanceof DOMException || error instanceof Error ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "Syncrel no longer has permission to change this folder.";
  if (name === "NotFoundError") return "The file is gone from the folder.";
  if (name === "NoModificationAllowedError" || name === "InvalidStateError") return "Another program is holding the file.";
  return "Something stopped the write.";
};

/**
 * Reads the file, runs the edit on what is there now, and writes the result. With `create`, a
 * missing file is read as empty and made (review.md, for one, is only there once used).
 */
export const applyEdit = async (source: Writable, edit: PlanEdit, path: string = PLAN_PATH, options: { create?: boolean } = {}): Promise<EditOutcome> => {
  if (!source.readFile || !source.writeFile) return { status: "failed", message: "This plan can't be edited here." };
  let before: string | null;
  try {
    before = await source.readFile(path);
  } catch (error) {
    return { status: "failed", message: `Syncrel couldn't read ${path}. ${reason(error)}` };
  }
  if (before === null && options.create) before = "";
  if (before === null) return { status: "conflict", message: `${path} is no longer in the folder. Your change was not saved.` };
  let after: string;
  try {
    after = edit(before);
  } catch (error) {
    if (error instanceof EditConflict) return { status: "conflict", message: `${path} changed while you were editing. Your change was not saved.` };
    throw error;
  }
  if (after === before) return { status: "unchanged" };
  try {
    await source.writeFile(path, after);
  } catch (error) {
    return { status: "failed", message: `Syncrel couldn't save ${path}. ${reason(error)}` };
  }
  return { status: "saved", before, after };
};

/** Runs writes one after another, so two quick edits never read the same old text. */
export const createWriteQueue = () => {
  let last: Promise<unknown> = Promise.resolve();
  return <T>(task: () => Promise<T>): Promise<T> => {
    const next = last.then(task, task);
    last = next.catch(() => undefined);
    return next;
  };
};
