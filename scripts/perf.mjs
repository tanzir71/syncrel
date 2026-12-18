// Performance pass (M12.3): the first load of each example, and panning a plan of 200 cards.
//
//   npm run perf            build, then measure
//   npm run perf -- --fast  measure without slowing the CPU
//
// It serves the build with `vite preview`. A "mid laptop" is this machine (a desktop Ryzen 5) with
// the CPU slowed 2 times (PERF_CPU=4 for a slower one) and a home broadband line (40 ms, 20 Mbit/s),
// set through the Chrome DevTools Protocol.
// Targets: the example is drawn in under 1.5 s, and panning 200 cards keeps 60 frames a second
// (frames that take longer than 1.5 frames, about 25 ms, count as dropped).
import { chromium } from "playwright";
import { preview } from "vite";

const PORT = 4322;
const BASE = `http://127.0.0.1:${PORT}`;
const VIEWPORT = { width: 1440, height: 900 };
const FAST = process.argv.includes("--fast");
const CPU = FAST ? 1 : Number(process.env.PERF_CPU || 2);
const NETWORK = { offline: false, latency: 40, downloadThroughput: (20 * 1024 * 1024) / 8, uploadThroughput: (5 * 1024 * 1024) / 8 };
const LOAD_BUDGET_MS = 1500;
const EXAMPLES = ["q3-product-strategy", "trailmark", "empty"];

/** A plan with `total` cards in a tree: goals, actors, impacts, features and deliverables, all linked. */
export const bigPlan = (total = 200) => {
  const counts = { G: 2, A: 8, I: 20, D: 50 };
  counts.F = total - counts.G - counts.A - counts.I - counts.D;
  const shapes = { G: "circle", A: "stadium", I: "tri", F: "rect", D: "hex" };
  const names = { G: "Goal", A: "Actor", I: "Impact", F: "Feature", D: "Deliverable" };
  const ids = Object.fromEntries(Object.entries(counts).map(([type, count]) => [type, Array.from({ length: count }, (_, i) => `${type}${i + 1}`)]));
  const nodes = Object.entries(ids).flatMap(([type, list]) => list.map((id) => `  ${id}@{ shape: ${shapes[type]}, label: "${names[type]} ${id.slice(1)}" }`));
  const links = [];
  const spread = (from, to, arrow = "-->") => to.forEach((id, i) => links.push(`  ${from[Math.floor((i * from.length) / to.length)]} ${arrow} ${id}`));
  spread(ids.G, ids.A);
  spread(ids.A, ids.I);
  spread(ids.I, ids.F);
  spread(ids.F.slice(0, ids.D.length), ids.D, "==>");
  const rows = Object.entries(ids).flatMap(([type, list]) =>
    list.map((id, i) =>
      type === "F"
        ? `| ${id} | ${names[type]} ${id.slice(1)} | planned | ${["now", "next", "later"][i % 3]} | | ${1000 + i * 37} | ${1 + (i % 3)} | 80% | ${2 + (i % 9)} | | | | | |`
        : `| ${id} | ${names[type]} ${id.slice(1)} | active | | | | | | | | | | | |`,
    ),
  );
  return [
    "---",
    `plan: ${total} cards`,
    "framework: rice",
    "---",
    "",
    `# ${total} cards`,
    "",
    "## Map",
    "",
    "```mermaid",
    "flowchart TD",
    ...nodes,
    "",
    ...links,
    "```",
    "",
    "## Cards",
    "",
    "| id | card | status | horizon | owner | reach | impact | confidence | effort | value | metric | source | weight | spec |",
    "|----|------|--------|---------|-------|-------|--------|------------|--------|-------|--------|--------|--------|------|",
    ...rows,
    "",
  ].join("\n");
};

const slowDown = async (page) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp.send("Network.emulateNetworkConditions", NETWORK);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU });
  return cdp;
};

/** Milliseconds from navigation until the plan is drawn: its name, its cards and their edges. */
const firstLoad = async (browser, example) => {
  const context = await browser.newContext({ viewport: VIEWPORT });
  const page = await context.newPage();
  await slowDown(page);
  await page.goto(`${BASE}/app/?example=${example}`, { waitUntil: "commit" });
  await page.waitForFunction(
    () => {
      const name = document.querySelector(".plan-name")?.textContent?.trim();
      const cards = document.querySelectorAll(".map-card").length;
      const firstRun = document.querySelector(".start-card");
      return Boolean(name) && (firstRun || (cards > 0 && document.querySelector(".map-edges path")));
    },
    null,
    { polling: 16, timeout: 30_000 },
  );
  const drawn = await page.evaluate(() => performance.now());
  await context.close();
  return drawn;
};

/** Pans a plan of 200 cards for about two seconds and reports the frame times. */
const panning = async (browser) => {
  const context = await browser.newContext({ viewport: VIEWPORT });
  const page = await context.newPage();
  await page.goto(`${BASE}/app/`);
  await page.getByRole("dialog", { name: "Open a plan" }).waitFor();
  await page.evaluate((text) => {
    const data = new DataTransfer();
    data.items.add(new File([text], "PLAN.md"));
    for (const type of ["dragenter", "dragover", "drop"]) window.dispatchEvent(new DragEvent(type, { dataTransfer: data, bubbles: true, cancelable: true }));
  }, bigPlan(200));
  await page.waitForFunction(() => document.querySelectorAll(".map-card").length === 200, null, { timeout: 30_000 });
  // At 100%, so the cards show in full and every one is drawn.
  await page.locator(".map-canvas").focus();
  await page.keyboard.press("0");
  await page.waitForTimeout(500);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU });

  const box = await page.locator(".map-canvas").boundingBox();
  const start = { x: box.x + 40, y: box.y + box.height - 140 };
  // Pan on an empty spot of the canvas: the bottom left corner, under no card.
  await page.evaluate(() => {
    window.__frames = [];
    const tick = (time) => {
      window.__frames.push(time);
      if (window.__frames.length < 100000 && !window.__stop) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  for (let i = 1; i <= 120; i += 1) {
    const t = i / 120;
    await page.mouse.move(start.x + Math.sin(t * Math.PI * 2) * 500, start.y - Math.sin(t * Math.PI) * 400);
  }
  await page.mouse.up();
  const frames = await page.evaluate(() => {
    window.__stop = true;
    return window.__frames;
  });
  const transform = await page.locator(".map-world").evaluate((world) => world.style.transform);
  await context.close();
  const gaps = frames.slice(1).map((time, i) => time - frames[i]);
  const sorted = [...gaps].sort((a, b) => a - b);
  const pick = (q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
  const duration = frames[frames.length - 1] - frames[0];
  return {
    frames: gaps.length,
    seconds: duration / 1000,
    fps: gaps.length / (duration / 1000),
    median: pick(0.5),
    p95: pick(0.95),
    dropped: gaps.filter((gap) => gap > 25).length,
    transform,
  };
};

const server = await preview({ preview: { port: PORT, strictPort: true, host: "127.0.0.1" } });
const browser = await chromium.launch();
let failed = false;
try {
  console.log(`CPU ${CPU}x slower, ${NETWORK.latency} ms and 20 Mbit/s, no cache\n`);
  for (const example of EXAMPLES) {
    const runs = [];
    for (let i = 0; i < 3; i += 1) runs.push(await firstLoad(browser, example));
    const best = Math.min(...runs);
    const ok = best <= LOAD_BUDGET_MS;
    if (!ok) failed = true;
    console.log(`first load ${example}: ${runs.map((ms) => `${Math.round(ms)} ms`).join(", ")} (best ${Math.round(best)} ms, ${ok ? "ok" : "over 1.5 s"})`);
  }
  const pan = await panning(browser);
  const smooth = pan.median <= 17.5 && pan.dropped / pan.frames <= 0.05;
  if (!smooth) failed = true;
  console.log(
    `\npanning 200 cards: ${pan.frames} frames in ${pan.seconds.toFixed(2)} s, ${pan.fps.toFixed(1)} fps, median ${pan.median.toFixed(1)} ms, p95 ${pan.p95.toFixed(1)} ms, ${pan.dropped} dropped (${smooth ? "ok" : "not smooth"})`,
  );
  console.log(`  map moved to ${pan.transform}`);
} finally {
  await browser.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}
if (failed) process.exit(1);
