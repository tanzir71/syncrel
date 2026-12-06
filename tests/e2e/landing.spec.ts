import { expect, test, type Page } from "@playwright/test";

const collectErrors = (page: Page): (() => void) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return () => expect(errors).toEqual([]);
};

test("the landing at / shows every section from the design", async ({ page }) => {
  const assertNoErrors = collectErrors(page);
  await page.goto("/");

  await expect(page).toHaveTitle("Syncrel: your agent plans, you watch and steer");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your agent plans. You watch and steer.");
  const titles = page.locator("main h2");
  await expect(titles).toHaveText([
    "The agent does the planning. You do the judging.",
    "Why not just a markdown file?",
    "Diagrams written as plain text, with Mermaid",
    "Five ways to read the same plan",
    "Works with the agent you already use",
    /A free alternative to Eraser/,
    "Free, and it stays free",
    "Give your agent a plan you can read.",
  ]);
  await expect(page.locator("[data-hero-card]")).toHaveCount(5);
  await expect(page.locator(".build-stamp")).toBeVisible();

  // The design never uses italics, not even as markup.
  await expect(page.locator("#landing em, #landing i")).toHaveCount(0);
  assertNoErrors();
});

test("the landing links open the viewer and the example plan", async ({ page }) => {
  await page.goto("/");
  const hero = page.locator(".lp-hero");
  await expect(hero.getByRole("link", { name: "Open your repo folder" })).toHaveAttribute("href", "app/");
  await hero.getByRole("link", { name: "See an example plan" }).click();
  await expect(page).toHaveURL(/\/app\/\?example=trailmark$/);
  await expect(page.locator(".plan-name")).toBeVisible();
});

test("the nav links jump to their sections and the skip link reaches the content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to the content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();

  for (const [name, id] of [
    ["How it works", "how-it-works"],
    ["Why not markdown", "why-not-markdown"],
    ["Lenses", "lenses"],
    ["Compare", "compare"],
  ]) {
    await expect(page.locator(".lp-nav-links").getByRole("link", { name, exact: true })).toHaveAttribute("href", `#${id}`);
    await expect(page.locator(`#${id}`)).toHaveCount(1);
  }
});

test("the comparison names its source and keeps the dated footnote", async ({ page }) => {
  await page.goto("/");
  const table = page.getByRole("table", { name: "Syncrel compared with the Eraser Free and Eraser Business plans" });
  await expect(table.getByRole("columnheader")).toHaveText(["Syncrel", "Eraser Free", "Eraser Business"]);
  await expect(table.getByRole("rowheader")).toHaveText(["Price", "Files", "AI", "Version history", "Export", "GitHub", "Private files", "Diagram text", "Built for"]);
  await expect(table.getByRole("row", { name: /^Price/ })).toContainText("$45 per member a month, billed yearly; $60 monthly");
  const compare = page.locator("#compare");
  await expect(compare.locator(".lp-tool h4")).toHaveText(["Plain markdown", "GitHub Spec Kit", "Backlog.md", "Task Master"]);
  await expect(compare.getByText("Eraser plans and limits are from eraser.io/pricing, checked December 2026.", { exact: false })).toBeVisible();
  await expect(compare.getByText("Where Eraser is the better choice", { exact: false })).toBeVisible();
});

test("at 360px the landing has no sideways scroll and the diagrams scroll inside their frames", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  for (const selector of ["#how-it-works .lp-scroll", "#free .lp-scroll", "#compare .lp-scroll", ".lp-hero-map", ".lp-mermaid-map"]) {
    const frame = page.locator(selector);
    expect(await frame.evaluate((el) => el.scrollWidth > el.clientWidth), selector).toBe(true);
    await expect(frame).toHaveAttribute("tabindex", "0");
  }
  await expect(page.getByRole("link", { name: "Open a plan" })).toBeVisible();
});

test("the landing has a description, a link preview and icons", async ({ page, request }) => {
  await page.goto("/");
  const meta = (selector: string) => page.locator(selector).getAttribute("content");
  expect(await meta('meta[name="description"]')).toContain("free viewer for the plans your coding agent keeps");
  expect(await meta('meta[property="og:title"]')).toBe("Syncrel: your agent plans, you watch and steer");
  expect(await meta('meta[property="og:image"]')).toBe("https://tanzir71.github.io/syncrel/og-image.png");
  expect(await meta('meta[name="twitter:card"]')).toBe("summary_large_image");
  for (const [selector, type] of [
    ['link[rel="icon"]', "image/svg+xml"],
    ['link[rel="apple-touch-icon"]', "image/png"],
  ]) {
    const href = await page.locator(selector).getAttribute("href");
    const response = await request.get(new URL(href ?? "", page.url()).href);
    expect(response.ok(), selector).toBe(true);
    expect(response.headers()["content-type"]).toContain(type);
  }
  const og = await request.get("og-image.png");
  expect(og.ok()).toBe(true);
  expect(og.headers()["content-type"]).toContain("image/png");
});

const runningIn = (page: Page, selector: string): Promise<number> =>
  page.evaluate((s) => {
    const section = document.querySelector(s);
    return document.getAnimations().filter((a) => a.playState === "running" && a.effect instanceof KeyframeEffect && section?.contains(a.effect.target)).length;
  }, selector);

test("the landing clips play once their section is half in view", async ({ page }) => {
  const assertNoErrors = collectErrors(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect.poll(() => runningIn(page, '[data-clip="M1"]')).toBeGreaterThan(0);
  // A clip far below the fold is not built until it is scrolled to.
  expect(await runningIn(page, '[data-clip="M6"]')).toBe(0);

  for (const clip of ["M2", "M3", "M4", "M5", "M6"]) {
    await page.locator(`[data-clip="${clip}"]`).scrollIntoViewIfNeeded();
    await expect.poll(() => runningIn(page, `[data-clip="${clip}"]`)).toBeGreaterThan(0);
  }
  // The hero is out of view now, so its clip is paused.
  expect(await runningIn(page, '[data-clip="M1"]')).toBe(0);
  assertNoErrors();
});

test("with reduced motion nothing animates and the parts that only move stay hidden", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  for (const clip of ["M1", "M2", "M3", "M4", "M5", "M6"]) await page.locator(`[data-clip="${clip}"]`).scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  const shown = await page.locator(".lp-only-moving").evaluateAll((els) => els.filter((el) => getComputedStyle(el).opacity !== "0").length);
  expect(shown).toBe(0);
  await expect(page.getByText("The agent plans and builds. You judge what changed, in one place.")).toBeVisible();
});

test("the old app stays reachable at /legacy/", async ({ page }) => {
  await page.goto("/legacy/");
  await expect(page.locator(".landing-shell")).toBeVisible();
});
