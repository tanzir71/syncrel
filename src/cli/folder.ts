// The repo's .syncrel/ folder, for the CLI: found from where the command runs, read into the
// same path → text map the viewer reads, and written one file at a time. Node only.

import { mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";

export const PLAN_DIR = ".syncrel";

const isFile = async (path: string): Promise<boolean> => {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
};

/** The nearest `.syncrel/` with a plan.md, from `start` up to the top of the disk; null when none. */
export const findPlanDir = async (start: string): Promise<string | null> => {
  let dir = resolve(start);
  for (;;) {
    const candidate = join(dir, PLAN_DIR);
    if (await isFile(join(candidate, "plan.md"))) return candidate;
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
};

/** The plan's markdown files, keyed as the viewer keys them: "plan.md", "specs/SR-14-usage-billing.md". */
export const readPlanFiles = async (planDir: string): Promise<Record<string, string>> => {
  const files: Record<string, string> = {};
  const walk = async (dir: string): Promise<void> => {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) await walk(path);
      else if (entry.isFile() && entry.name.endsWith(".md")) files[relative(planDir, path).split(sep).join("/")] = await readFile(path, "utf8");
    }
  };
  await walk(planDir);
  return files;
};

/** Writes one file of the plan, making its folder when needed. */
export const writePlanFile = async (planDir: string, path: string, text: string): Promise<void> => {
  const target = join(planDir, ...path.split("/"));
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, text, "utf8");
};

/** A path as a person types it from `cwd`, with forward slashes. */
export const shownPath = (cwd: string, path: string): string => relative(cwd, path).split(sep).join("/") || ".";

export { isFile };
