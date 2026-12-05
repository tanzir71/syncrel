// Reads a `.syncrel` folder over HTTP, for the example plans and public GitHub repos.
// Order (ARCHITECTURE.md §6): plan.md, then the spec paths its Cards table names, then
// log.md, review.md and rules.md. Missing optional files are skipped.

import { parsePlan } from "../format/plan";

export type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

/** A file the server could not give us. */
export class MissingPlanError extends Error {
  constructor(readonly url: string) {
    super(`There is no plan.md at ${url}`);
    this.name = "MissingPlanError";
  }
}

const OPTIONAL_FILES = ["log.md", "review.md", "rules.md"];

/** Spec paths named in the Cards table, inside `specs/`, without duplicates. */
export const specPaths = (planText: string): string[] => {
  const plan = parsePlan(planText);
  const paths: string[] = [];
  for (const row of plan.cards?.rows ?? []) {
    const key = Object.keys(row.cells).find((column) => column.toLowerCase() === "spec");
    const path = key ? row.cells[key].trim() : "";
    if (/^specs\/[^/]+\.md$/i.test(path) && !paths.includes(path)) paths.push(path);
  }
  return paths;
};

/**
 * Fetches one file. A 404, a network error or an HTML page (a static host's fallback for a
 * missing file) all count as missing.
 */
const fetchText = async (fetcher: Fetcher, url: string): Promise<string | null> => {
  try {
    const response = await fetcher(url, { cache: "no-cache" });
    if (!response.ok) return null;
    if ((response.headers.get("content-type") ?? "").includes("text/html")) return null;
    return await response.text();
  } catch {
    return null;
  }
};

/** Reads the folder at `base` (ending in `/`) into path → text. */
export const fetchPlanFolder = async (base: string, fetcher: Fetcher = fetch): Promise<Record<string, string>> => {
  const planUrl = `${base}plan.md`;
  const plan = await fetchText(fetcher, planUrl);
  if (plan === null) throw new MissingPlanError(planUrl);
  const files: Record<string, string> = { "plan.md": plan };
  const rest = [...specPaths(plan), ...OPTIONAL_FILES];
  const texts = await Promise.all(rest.map((path) => fetchText(fetcher, `${base}${path}`)));
  rest.forEach((path, index) => {
    const text = texts[index];
    if (text !== null) files[path] = text;
  });
  return files;
};
