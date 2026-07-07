import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";

const DEFAULT_BUDGET_BYTES = 350 * 1024;
const DIST_ASSETS_DIR = join(process.cwd(), "dist", "assets");
const APP_CHUNK_PATTERN = /^app-[\w-]+\.js$/;

const budgetBytes = Number.parseInt(process.env.BUNDLE_BUDGET_BYTES ?? "", 10) || DEFAULT_BUDGET_BYTES;

const formatBytes = (bytes) => `${(bytes / 1024).toFixed(2)} kB`;

const files = await readdir(DIST_ASSETS_DIR);
const appChunks = files.filter((file) => APP_CHUNK_PATTERN.test(file));

if (appChunks.length === 0) {
  console.error("No app-*.js bundle found in dist/assets. Run npm run build first.");
  process.exit(1);
}

let failed = false;
for (const file of appChunks) {
  const { size } = await stat(join(DIST_ASSETS_DIR, file));
  const status = size <= budgetBytes ? "ok" : "over budget";
  console.log(`${file}: ${formatBytes(size)} / ${formatBytes(budgetBytes)} (${status})`);
  if (size > budgetBytes) failed = true;
}

if (failed) {
  process.exit(1);
}
