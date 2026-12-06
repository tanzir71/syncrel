import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";

// Each entry's main chunk has its own budget (bytes, before gzip).
// "Main chunk" is the entry chunk plus every chunk it imports statically, because
// Rollup moves code shared between entries (viewer and gallery) into its own chunk.
// Lazy chunks (dynamic imports such as Mermaid) are not counted.
const KB = 1024;
const ENTRIES = [
  // The old app keeps its Yjs vendor chunk outside the budget, as before the redesign.
  { name: "app", label: "old app at /legacy/", budget: 350 * KB, required: true, exclude: [/^assets\/sync-/] },
  { name: "viewer", label: "viewer at /app/", budget: 350 * KB, required: true, exclude: [] },
  { name: "landing", label: "landing at /", budget: 150 * KB, required: true, exclude: [] },
];

const DIST = join(process.cwd(), "dist");
const override = Number.parseInt(process.env.BUNDLE_BUDGET_BYTES ?? "", 10);
const formatBytes = (bytes) => `${(bytes / KB).toFixed(2)} kB`;

let manifest;
try {
  manifest = JSON.parse(await readFile(join(DIST, ".vite", "manifest.json"), "utf8"));
} catch {
  console.error("dist/.vite/manifest.json is missing. Run npm run build first.");
  process.exit(1);
}

// Entries are matched by their rollupOptions.input name in vite.config.ts.
const findEntry = (entry) => Object.entries(manifest).find(([, chunk]) => chunk.isEntry && chunk.name === entry.name);

const staticClosure = (key, seen = new Set()) => {
  if (seen.has(key)) return seen;
  seen.add(key);
  for (const next of manifest[key]?.imports ?? []) staticClosure(next, seen);
  return seen;
};

let failed = false;
for (const entry of ENTRIES) {
  const found = findEntry(entry);
  if (!found) {
    if (entry.required) {
      console.error(`${entry.name} (${entry.label}): no entry chunk in the manifest.`);
      failed = true;
    }
    continue;
  }
  const budget = override || entry.budget;
  const files = [...staticClosure(found[0])]
    .map((key) => manifest[key].file)
    .filter((file) => file.endsWith(".js") && !entry.exclude.some((pattern) => pattern.test(file)));
  let total = 0;
  for (const file of files) total += (await stat(join(DIST, file))).size;
  const ok = total <= budget;
  console.log(
    `${entry.name} (${entry.label}): ${formatBytes(total)} / ${formatBytes(budget)} (${ok ? "ok" : "over budget"})`,
  );
  for (const file of files) console.log(`  ${file}`);
  if (!ok) failed = true;
}

if (failed) process.exit(1);
