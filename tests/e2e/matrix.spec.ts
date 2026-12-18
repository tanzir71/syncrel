import { type Page, expect, test } from "@playwright/test";

const chooseLayout = async (page: Page, name: string) => {
  await page.locator('[data-action="layout-menu"]').click();
  await page.getByRole("menuitemradio", { name }).click();
};

test("the score matrix places scored features by value against work", async ({ page }) => {
  await page.goto("/app/?example=q3-product-strategy");
  await chooseLayout(page, "Score matrix");
  const matrix = page.getByRole("group", { name: "Score matrix: more value up, more work across" });
  await expect(matrix).toBeVisible();
  await expect(page.locator(".matrix-quadrant-name")).toHaveText(["Quick wins", "Big bets", "Fill-ins", "Time sinks"]);
  await expect(page.locator(".matrix-axis-title")).toHaveText(["More work →", "More value →"]);
  await expect(page.locator(".matrix-tick.is-across")).toHaveText(["0", "8", "16", "24", "32 pw"]);

  // Each scored feature is a point, named with its score and quadrant.
  const points = matrix.locator(".matrix-point");
  await expect(points).toHaveCount(3);
  await expect(matrix.getByRole("button", { name: "Feature: Usage-based billing, score 800, big bets" })).toBeVisible();

  // The feature that can't be placed waits in the tray, saying what it needs.
  const tray = page.locator(".matrix-tray");
  await expect(tray).toContainText("Not on the matrix");
  await expect(tray.getByRole("button", { name: "Feature: SSO for enterprise admins, needs reach, impact, effort" })).toBeVisible();

  // Points select like cards, by mouse or keyboard; the + handle stays on the free layout.
  await matrix.getByRole("button", { name: /Inline spec polls/ }).click();
  await expect(page).toHaveURL(/card=F2/);
  await expect(page.locator(".inspector-panel .panel-title")).toHaveText("Inline spec polls");
  await expect(matrix.getByRole("button", { name: /Inline spec polls/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".quick-add-handle")).toBeHidden();
  await tray.getByRole("button", { name: /SSO for enterprise admins/ }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/card=F3/);

  // The legend still filters: features off, nothing to place.
  await page.locator('.type-filter[data-type="feature"]').click();
  await expect(points).toHaveCount(0);
  await page.locator('.type-filter[data-type="feature"]').click();

  // Back to the free layout: the cards and links return.
  await chooseLayout(page, "Free");
  await expect(page.locator(".matrix")).toHaveCount(0);
  await expect(page.locator(".map-card")).toHaveCount(12);
});

test("a framework that doesn't weigh work says why the matrix is empty", async ({ page }) => {
  await page.goto("/app/?example=q3-product-strategy");
  await page.locator(".framework-button").click();
  const guide = page.getByRole("dialog", { name: /Framework guide/ });
  await guide.getByRole("button", { name: /^ICE/ }).click();
  await guide.getByRole("button", { name: "Try ICE" }).click();
  await expect(page.locator(".framework-name")).toHaveText("ICE");
  await chooseLayout(page, "Score matrix");
  await expect(page.locator(".matrix-note")).toHaveText(
    "ICE doesn't ask how much work a card is, so the score matrix has nothing to place. RICE, WSJF and Cost of delay do.",
  );
  await expect(page.locator(".matrix-point")).toHaveCount(0);
});
