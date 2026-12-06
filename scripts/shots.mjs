// Saves 1440 × 900 screenshots of the routes a milestone lists to handoff/progress/<milestone>/.
//
//   npm run shots            the current milestone from the STATUS block in handoff/MILESTONES.md
//   npm run shots -- M3      a given milestone
//
// It serves the existing build with `vite preview` (npm run shots builds first).
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";
import { preview } from "vite";

const PORT = 4321;
const VIEWPORT = { width: 1440, height: 900 };

/**
 * Routes per milestone. `path` is relative to the site root. `init` runs before the page loads,
 * `setup` after it, for states that need a click. `viewport` overrides the default size.
 */
const MILESTONE_ROUTES = {
  M0: [
    { name: "app", path: "app/" },
    { name: "gallery", path: "gallery/" },
  ],
  M1: [{ name: "gallery", path: "gallery/", fullPage: true }],
  // M2 is the file format and the model: no screens of its own.
  M2: [],
  M3: [
    { name: "app", path: "app/" },
    { name: "app-example", path: "app/?example=q3-product-strategy" },
  ],
  M4: [{ name: "map-F1", path: "app/?example=q3-product-strategy&card=F1" }],
  M5: [
    { name: "first-run", path: "app/?example=empty" },
    {
      name: "framework-guide",
      path: "app/?example=q3-product-strategy",
      setup: async (page) => {
        await page.locator(".framework-button").click();
        await page.getByRole("dialog", { name: /Framework guide/ }).waitFor();
      },
    },
    {
      name: "score-matrix",
      path: "app/?example=q3-product-strategy",
      setup: async (page) => {
        await page.locator('[data-action="layout-menu"]').click();
        await page.getByRole("menuitemradio", { name: "Score matrix" }).click();
      },
    },
    {
      name: "source-split",
      path: "app/?example=q3-product-strategy&card=F1",
      setup: async (page) => {
        await page.getByRole("button", { name: "Source" }).click();
        await page.getByRole("complementary", { name: "Map source" }).waitFor();
      },
    },
    {
      name: "trace",
      path: "app/?example=q3-product-strategy&card=D1",
      setup: async (page) => {
        await page.locator(".map-canvas").focus();
        await page.keyboard.press("t");
        const playback = page.getByRole("group", { name: "Trace playback" });
        await playback.getByRole("button", { name: "Pause" }).click();
        for (let step = 0; step < 3; step += 1) await playback.getByRole("button", { name: "Next" }).click();
      },
    },
  ],
  M6: [
    { name: "fields", path: "app/?example=q3-product-strategy&lens=fields&card=F1" },
    {
      name: "fields-why",
      path: "app/?example=q3-product-strategy&lens=fields&card=F1",
      setup: async (page) => {
        await page.locator('[data-score-tip="F4"]').hover();
        await page.locator(".fields-tip").waitFor();
      },
    },
    {
      name: "fields-all-inputs",
      path: "app/?example=q3-product-strategy&lens=fields&card=F2",
      setup: async (page) => {
        await page.getByRole("button", { name: "All inputs" }).click();
      },
    },
    { name: "roadmap", path: "app/?example=q3-product-strategy&lens=roadmap" },
  ],
  M7: [
    { name: "spec-F1", path: "app/?example=q3-product-strategy&lens=spec&card=F1" },
    {
      name: "spec-diagrams",
      path: "app/?example=q3-product-strategy&lens=spec&card=F1",
      setup: async (page) => {
        // Every diagram drawn, not just the first.
        await page.waitForFunction(
          () => {
            const canvases = [...document.querySelectorAll(".spec-diagram [data-diagram-canvas]")];
            return canvases.length > 0 && canvases.every((canvas) => canvas.querySelector("svg") || canvas.classList.contains("has-error"));
          },
          null,
          { timeout: 20_000 },
        );
        await page.getByRole("navigation", { name: "Spec outline" }).getByRole("button", { name: "How a usage event becomes an invoice line" }).click();
        await page.waitForTimeout(400);
      },
    },
    { name: "progress", path: "app/?example=q3-product-strategy&lens=progress" },
  ],
  M8: [
    { name: "agent-review", path: "app/", init: exampleFolder, setup: agentWrites },
    {
      name: "compare",
      path: "app/",
      init: exampleFolder,
      setup: async (page) => {
        await agentWrites(page);
        await page.locator('button[data-action="history"]').click();
        await page.getByRole("button", { name: /^Compare with .*The plan as Syncrel first saw it/ }).click();
        await page.getByRole("region", { name: "Comparing versions" }).waitFor();
        await page.evaluate(() => document.activeElement?.blur());
      },
    },
  ],
  M9: [
    {
      name: "import-export",
      path: "app/?example=q3-product-strategy",
      setup: async (page) => {
        await page.locator('[data-action="plan-menu"]').click();
        await page.getByRole("menuitem", { name: "Import and export…" }).click();
        await page.getByRole("dialog", { name: "Import and export" }).waitFor();
        await page.evaluate(() => document.activeElement?.blur());
      },
    },
    {
      name: "import-review",
      path: "app/",
      init: exampleFolder,
      setup: async (page) => {
        await page.getByRole("button", { name: "Choose folder" }).click();
        await mapCount(page, 12);
        await page.locator('[data-action="plan-menu"]').click();
        await page.getByRole("menuitem", { name: "Import and export…" }).click();
        await page.getByRole("button", { name: "Paste" }).click();
        await page
          .getByRole("textbox", { name: "Mermaid to bring in" })
          .fill('flowchart TD\n  X["Usage-based billing"] ==> Y{{"Usage preview in admin console"}}\n  Y --> Z["Seat-based add-on"]\n');
        await page.getByRole("button", { name: "Bring in" }).click();
        await page.getByRole("region", { name: "Bringing in" }).waitFor();
        await page.evaluate(() => document.activeElement?.blur());
        await page.waitForTimeout(600);
      },
    },
    {
      name: "plan-checks",
      path: "app/?example=q3-product-strategy&lens=progress",
      setup: async (page) => {
        await page.locator("[data-checks-toggle]").click();
        await page.locator(".checks-title").waitFor();
        await page.evaluate(() => document.activeElement?.blur());
      },
    },
  ],
  // M10 is the command line and MCP: its one screen is where the viewer hands over to it.
  // handoff/progress/M10/cli-session.txt holds a real terminal session.
  M10: [{ name: "start-a-plan", path: "app/" }],
  M11: [
    { name: "landing-1440", path: "", fullPage: true },
    { name: "landing-390", path: "", fullPage: true, viewport: { width: 390, height: 844 } },
  ],
};

// M8: the example plan in a stand-in folder, changed the way an agent would change it.
const EXAMPLE = "public/examples/q3-product-strategy/.syncrel";
const exampleText = (path) => readFile(join(EXAMPLE, path), "utf8");

async function exampleFolder(page) {
  const { installFakeFolder } = await import("../tests/e2e/support/fake-folder.ts");
  const files = {};
  for (const path of ["plan.md", "log.md", "review.md"]) files[`.syncrel/${path}`] = await exampleText(path);
  await installFakeFolder(page, "acme-app", files);
}

const mapCount = (page, count) =>
  page.waitForFunction((count) => document.getElementById("lens-tab-map")?.textContent?.replace(/\s+/g, " ").trim() === `Map ${count}`, count);

async function agentWrites(page) {
  const { agentChange, agentLogEntry } = await import("../tests/support/agent-change.ts");
  await page.getByRole("button", { name: "Choose folder" }).click();
  await mapCount(page, 12);
  const [plan, log] = [agentChange(await exampleText("plan.md")), agentLogEntry(await exampleText("log.md"))];
  await page.evaluate(
    ([plan, log]) => {
      window.__folder.write(".syncrel/plan.md", plan);
      window.__folder.write(".syncrel/log.md", log);
    },
    [plan, log],
  );
  await mapCount(page, 13);
  await page.getByRole("complementary", { name: "Your agent" }).waitFor();
  // The new card lands past the left edge of the view: step back and bring the changes into view.
  for (let step = 0; step < 3; step += 1) await page.getByRole("button", { name: "Zoom out" }).click();
  const box = await page.locator(".map-canvas").boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, 120);
  await page.waitForTimeout(300);
}

const currentMilestone = async () => {
  const text = await readFile(join("handoff", "MILESTONES.md"), "utf8");
  return text.match(/Current milestone:\s*(M\d+)/)?.[1] ?? "M0";
};

const milestone = (process.argv[2] ?? (await currentMilestone())).toUpperCase();
const routes = MILESTONE_ROUTES[milestone];
if (!routes) {
  console.error(`No routes listed for ${milestone}. Add them to MILESTONE_ROUTES in scripts/shots.mjs.`);
  process.exit(1);
}

if (routes.length === 0) {
  console.log(`${milestone} has no screens to capture.`);
  process.exit(0);
}

const outDir = join("handoff", "progress", milestone);
await mkdir(outDir, { recursive: true });

const server = await preview({ preview: { host: "127.0.0.1", port: PORT, strictPort: true }, logLevel: "warn" });
const browser = await chromium.launch();
const errors = [];
try {
  for (const route of routes) {
    const context = await browser.newContext({ viewport: route.viewport ?? VIEWPORT, reducedMotion: "reduce" });
    const page = await context.newPage();
    page.on("pageerror", (error) => errors.push(`${route.name}: ${error.message}`));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(`${route.name}: ${message.text()}`);
    });
    if (route.init) await route.init(page);
    await page.goto(`http://127.0.0.1:${PORT}/${route.path}`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    if (route.setup) await route.setup(page);
    await page.waitForTimeout(300);
    const file = join(outDir, `${route.name}.png`);
    await page.screenshot({ path: file, fullPage: Boolean(route.fullPage) });
    console.log(`saved ${file.replaceAll("\\", "/")}`);
    await context.close();
  }
} finally {
  await browser.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}

if (errors.length > 0) {
  console.error("Console errors while taking screenshots:\n" + errors.join("\n"));
  process.exit(1);
}
