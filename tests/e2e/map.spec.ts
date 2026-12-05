import { expect, test, type Page } from "@playwright/test";

/** The map's translate and scale, read from the world layer. */
const viewOf = async (page: Page) => {
  const transform = await page.locator(".map-world").evaluate((element) => (element as HTMLElement).style.transform);
  const match = /translate\((-?[\d.]+)px, (-?[\d.]+)px\) scale\(([\d.]+)\)/.exec(transform);
  if (!match) throw new Error(`Unexpected transform: ${transform}`);
  return { x: Number(match[1]), y: Number(match[2]), zoom: Number(match[3]) };
};

test("the map canvas pans and zooms by pointer, wheel, keys and the zoom control", async ({ page }) => {
  await page.goto("/app/?example=q3-product-strategy");
  const canvas = page.locator(".map-canvas");
  const level = page.locator(".zoom-level");
  await expect(canvas).toBeVisible();
  const fitted = await level.textContent();
  expect(fitted).toMatch(/^\d+%$/);

  // The zoom control: back to 100%, step in and out, fit.
  await level.click();
  await expect(level).toHaveText("100%");
  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect(level).toHaveText("110%");
  await page.getByRole("button", { name: "Zoom out" }).click();
  await page.getByRole("button", { name: "Zoom out" }).click();
  await expect(level).toHaveText("90%");
  await page.getByRole("button", { name: "Fit the plan on screen" }).click();
  await expect(level).toHaveText(fitted as string);
  await page.waitForTimeout(350);

  // Dragging the background pans.
  const box = (await canvas.boundingBox()) as { x: number; y: number; width: number; height: number };
  const before = await viewOf(page);
  await page.mouse.move(box.x + 200, box.y + 200);
  await page.mouse.down();
  await page.mouse.move(box.x + 300, box.y + 250, { steps: 4 });
  await page.mouse.up();
  const dragged = await viewOf(page);
  expect(dragged.x - before.x).toBeCloseTo(100, 0);
  expect(dragged.y - before.y).toBeCloseTo(50, 0);

  // The wheel pans; Ctrl+wheel zooms the map, not the page.
  await page.mouse.wheel(0, 120);
  expect((await viewOf(page)).y).toBeCloseTo(dragged.y - 120, 0);
  await page.keyboard.down("Control");
  await page.mouse.wheel(0, -100);
  await page.keyboard.up("Control");
  expect((await viewOf(page)).zoom).toBeGreaterThan(dragged.zoom);
  expect(await page.evaluate(() => window.visualViewport?.scale ?? 1)).toBe(1);

  // Keys on the focused canvas: arrows pan, 0 goes back to 100%, Shift+1 fits.
  await canvas.focus();
  const keyed = await viewOf(page);
  await page.keyboard.press("ArrowLeft");
  expect((await viewOf(page)).x).toBeCloseTo(keyed.x + 48, 0);
  await page.keyboard.press("0");
  await expect(level).toHaveText("100%");
  await page.keyboard.press("Shift+Digit1");
  await expect(level).toHaveText(fitted as string);

  // Space held: dragging pans from anywhere on the canvas.
  await page.waitForTimeout(350);
  const spaced = await viewOf(page);
  await page.keyboard.down("Space");
  await expect(canvas).toHaveClass(/is-space-held/);
  await page.mouse.move(box.x + 400, box.y + 300);
  await page.mouse.down();
  await page.mouse.move(box.x + 360, box.y + 300, { steps: 3 });
  await page.mouse.up();
  await page.keyboard.up("Space");
  expect((await viewOf(page)).x).toBeCloseTo(spaced.x - 40, 0);

  // Another lens and back: the map is where it was left.
  const left = await viewOf(page);
  await page.getByRole("tab", { name: /Fields/ }).click();
  await page.getByRole("tab", { name: /Map/ }).click();
  expect(await viewOf(page)).toEqual(left);
});
