// Which files in a folder are the plan. Used for dropped folders and for browsers that pick a
// folder as a list of files.

/** Files Syncrel reads from the plan folder: plan.md, log.md, review.md, rules.md and specs/*.md. */
export const planFileName = (inner: string): string | null => {
  const lower = inner.toLowerCase();
  if (/^(plan|log|review|rules)\.md$/.test(lower)) return lower;
  if (/^specs\/[^/]+\.md$/i.test(inner)) return `specs/${inner.slice("specs/".length)}`;
  return null;
};

/**
 * The plan folder among some paths, as a prefix ending in "/" ("acme-app/.syncrel/"), or ""
 * for the top. A `.syncrel` folder wins; otherwise the shallowest folder with a plan.md.
 */
export const findPlanFolder = (paths: readonly string[]): string | null => {
  const folders = paths
    .filter((path) => /(^|\/)plan\.md$/i.test(path))
    .map((path) => path.slice(0, path.length - "plan.md".length));
  if (folders.length === 0) return null;
  const rank = (folder: string): [number, number] => [/(^|\/)\.syncrel\/$/.test(folder) ? 0 : 1, folder.split("/").length];
  return [...folders].sort((a, b) => {
    const [ra, rb] = [rank(a), rank(b)];
    return ra[0] - rb[0] || ra[1] - rb[1] || a.localeCompare(b);
  })[0];
};

/** The plan files under `folder`, as name inside the folder → full path. */
export const planFilesIn = (paths: readonly string[], folder: string): Record<string, string> => {
  const files: Record<string, string> = {};
  for (const path of paths) {
    if (!path.startsWith(folder)) continue;
    const name = planFileName(path.slice(folder.length));
    if (name && !(name in files)) files[name] = path;
  }
  return files;
};
