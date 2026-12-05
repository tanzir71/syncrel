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

/** The top of the git repo `start` is in (the folder holding `.git`), or `start` itself outside one. */
export const findRepoRoot = async (start: string): Promise<string> => {
  let dir = resolve(start);
  for (;;) {
    try {
      await stat(join(dir, ".git"));
      return dir;
    } catch {
      // Not here; look one folder up.
    }
    const parent = dirname(dir);
    if (parent === dir) return resolve(start);
    dir = parent;
  }
};

/** A file's text, or null when there is no such file. */
export const readText = async (path: string): Promise<string | null> => ((await isFile(path)) ? readFile(path, "utf8") : null);

/** Writes a file anywhere in the repo, making its folder when needed. */
export const writeText = async (path: string, text: string): Promise<void> => {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, text, "utf8");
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
export const writePlanFile = (planDir: string, path: string, text: string): Promise<void> => writeText(join(planDir, ...path.split("/")), text);

/** A path as a person types it from `cwd`, with forward slashes. */
export const shownPath = (cwd: string, path: string): string => relative(cwd, path).split(sep).join("/") || ".";

export { isFile };
