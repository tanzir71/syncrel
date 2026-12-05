// What every plan source gives the viewer: where it came from, and the plan files.

import type { SourceInfo } from "../store/app-state";

/** The plan files, keyed by their path inside `.syncrel/` ("plan.md", "specs/SR-14-usage-billing.md"). */
export type PlanTexts = Record<string, string>;

/** What a watching source tells the viewer after each check. */
export interface WatchHandlers {
  /** Files changed: `files` is the whole plan folder now, `paths` the files that changed. */
  changed(files: PlanTexts, paths: string[]): void;
  /** A check failed: the folder moved, permission went away, or the network is down. */
  failed(error: unknown): void;
  /** A check worked, whether or not anything changed. */
  ok(): void;
}

export interface PlanSource {
  readonly info: SourceInfo;
  /** Reads every plan file. */
  read(): Promise<PlanTexts>;
  /** Starts watching for changes after a read. Returns a function that stops. */
  watch?(handlers: WatchHandlers): () => void;
  /** Reads one plan file as it is now, or null when it is missing. Only sources that can write have it. */
  readFile?(path: string): Promise<string | null>;
  /** Writes one plan file. The next watch check does not report it as a change. */
  writeFile?(path: string, text: string): Promise<void>;
  /** `.git/logs/HEAD` and `.git/config`, when the repo root is open; null otherwise. */
  gitLog?(): Promise<{ log: string; config: string | null } | null>;
}

/** A reason a plan could not be opened, worded for the person. */
export class PlanSourceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PlanSourceError";
  }
}

export const NO_PLAN_HERE =
  "This folder has no .syncrel folder or plan.md. Run npx syncrel init in your repo first, or choose the .syncrel folder itself.";

/** Plain words for any error a source throws. */
export const describeSourceError = (error: unknown): string => {
  if (error instanceof PlanSourceError) return error.message;
  if (error instanceof DOMException && error.name === "NotAllowedError") return "Syncrel needs your permission to read this folder.";
  if (error instanceof DOMException && error.name === "NotFoundError") return "The folder has moved or been deleted.";
  return "Something went wrong while reading the plan.";
};
