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

test("the old app stays reachable at /legacy/", async ({ page }) => {
  await page.goto("/legacy/");
  await expect(page.locator(".landing-shell")).toBeVisible();
});
