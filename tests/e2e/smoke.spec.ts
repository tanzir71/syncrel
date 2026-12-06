import { expect, test, type Page, type TestInfo } from "@playwright/test";

const collectUnexpectedErrors = (page: Page): (() => void) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return () => expect(errors).toEqual([]);
};

const uniqueRoom = (testInfo: TestInfo): string => {
  const titleSlug = testInfo.title.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase();
  return `e2e-${testInfo.workerIndex}-${titleSlug}-${Date.now()}`.slice(0, 64);
};

const screenshotPath = (name: "landing.png" | "workspace.png"): string =>
  `tests/e2e/__screenshots__/${name}`;

test("landing renders and primary CTA navigates to a room", async ({ page }) => {
  const assertNoErrors = collectUnexpectedErrors(page);

  await page.goto("/legacy/");
  await expect(page.locator(".landing-shell")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Product strategy that stays connected." })).toBeVisible();
  await page.screenshot({ path: screenshotPath("landing.png"), fullPage: true });

  await page.locator(".landing-actions [data-landing-app-link]").click();

  await expect(page).toHaveURL(/room=syncrel-/);
  await expect(page.locator(".app-shell")).toBeVisible();
  await expect(page.locator("[data-sync-kind]")).toBeVisible();
  assertNoErrors();
});

test("app boots a seeded room, adds a card, and shows it in the grid", async ({ page }, testInfo) => {
  const assertNoErrors = collectUnexpectedErrors(page);

  await page.goto(`/legacy/?room=${uniqueRoom(testInfo)}&p2p=0`);
  await expect(page.locator(".app-shell")).toBeVisible();
  await expect(page.locator("[data-card-id]").first()).toBeVisible();
  await page.screenshot({ path: screenshotPath("workspace.png"), fullPage: false });

  const cards = page.locator("[data-card-id]");
  const initialCardCount = await cards.count();
  await page.locator('[data-tool-mode="node"]').click();
  await page.locator("[data-map-surface]").click({ position: { x: 540, y: 320 } });

  await expect(page.locator("[data-share-toast]")).toContainText("Card added");
  await expect(cards).toHaveCount(initialCardCount + 1);

  await page.locator('.bottom-toolbar [data-tool-toggle="grid"]').click();
  const gridPanel = page.locator('[data-tool-panel="grid"]');
  await expect(gridPanel).toBeVisible();
  await expect(gridPanel.locator("[data-grid-name]")).toHaveCount(initialCardCount + 1);
  assertNoErrors();
});

test("360px landing has no horizontal scroll", async ({ page }) => {
  const assertNoErrors = collectUnexpectedErrors(page);
  await page.setViewportSize({ width: 360, height: 740 });

  await page.goto("/legacy/");
  await expect(page.locator(".landing-shell")).toBeVisible();

  const overflow = await page.evaluate(() => {
    const root = document.documentElement;
    const body = document.body;
    return Math.max(root.scrollWidth, body.scrollWidth) - root.clientWidth;
  });
  expect(overflow).toBeLessThanOrEqual(1);
  assertNoErrors();
});

test("375px app route shows the mobile gate", async ({ page }, testInfo) => {
  const assertNoErrors = collectUnexpectedErrors(page);
  await page.setViewportSize({ width: 375, height: 740 });

  await page.goto(`/legacy/?room=${uniqueRoom(testInfo)}&p2p=0`);

  await expect(page.locator("[data-mobile-gate]")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Syncrel is built for desktop browsers" })).toBeVisible();
  await expect(page.locator("[data-copy-current-link]")).toBeVisible();

  const gateOwnsViewportCenter = await page.evaluate(() => (
    document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2)?.closest("[data-mobile-gate]") !== null
  ));
  const overflow = await page.evaluate(() => {
    const root = document.documentElement;
    const body = document.body;
    return Math.max(root.scrollWidth, body.scrollWidth) - root.clientWidth;
  });

  expect(gateOwnsViewportCenter).toBe(true);
  expect(overflow).toBeLessThanOrEqual(1);
  assertNoErrors();
});
