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
  // A plan too wide to read whole opens at 90%; Fit shows all of it.
  await expect(level).toHaveText("90%");
  await page.getByRole("button", { name: "Fit the plan on screen" }).click();
  const fitted = await level.textContent();
  expect(fitted).toMatch(/^\d+%$/);
  expect(Number.parseInt(fitted as string, 10)).toBeLessThan(90);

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
  // The top-left corner is clear of cards in the fitted view.
  await page.mouse.move(box.x + 10, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + 110, box.y + 60, { steps: 4 });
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

test("cards sit where the layout puts them, joined by labelled edges that explain themselves", async ({ page }) => {
  await page.goto("/app/?example=q3-product-strategy");
  await expect(page.locator(".map-card-slot")).toHaveCount(12);
  await expect(page.locator(".map-edges g.edge")).toHaveCount(11);
  await expect(page.locator(".map-edges g.edge-blocks")).toHaveCount(1);
  await expect(page.locator(".map-edge-label .edge-label-blocks")).toHaveText("Blocks");
  await expect(page.locator(".map-edge-label .edge-label-handoff")).toHaveText("Hands off to");
  await expect(page.locator(".map-link-list li")).toContainText(["Usage-based billing blocks Linear-ready engineering export"]);

  // Hovering an edge shows its sentence.
  await page.getByRole("button", { name: "Fit the plan on screen" }).click();
  await page.waitForTimeout(350);
  const point = await page.locator(".map-edges g.edge-blocks .edge-hit").evaluate((path) => {
    const line = path as SVGPathElement;
    const at = line.getPointAtLength(line.getTotalLength() / 2);
    const matrix = line.getScreenCTM() as DOMMatrix;
    return { x: at.x * matrix.a + matrix.e, y: at.y * matrix.d + matrix.f };
  });
  await page.mouse.move(point.x, point.y);
  const tip = page.getByRole("tooltip");
  await expect(tip).toHaveText("Usage-based billing blocks Linear-ready engineering export");
  await expect(page.locator(".map-edges g.edge-blocks")).toHaveClass(/is-hovered/);
  await page.mouse.move(point.x, point.y - 200);
  await expect(tip).toBeHidden();

  // The legend hides a type, and the edges that touch it.
  await page.locator('.type-filter[data-type="feature"]').click();
  await expect(page.locator(".map-card-slot")).toHaveCount(8);
  await expect(page.locator(".map-edges g.edge")).toHaveCount(4);
});

test("selecting cards and edges on the map", async ({ page }) => {
  await page.goto("/app/?example=q3-product-strategy");
  await page.getByRole("button", { name: "Fit the plan on screen" }).click();
  await page.waitForTimeout(350);
  const polls = page.getByRole("button", { name: /^Feature: Inline spec polls/ });
  const inspectorTitle = page.locator(".inspector-panel .panel-title");

  // A click selects the card: outline and halo on the map, its details in the inspector, its id in the link.
  await polls.click();
  await expect(polls).toHaveAttribute("aria-pressed", "true");
  await expect(polls).toHaveClass(/is-selected/);
  await expect(inspectorTitle).toHaveText("Inline spec polls");
  await expect(page).toHaveURL(/card=F2$/);

  // Selection stays across lenses.
  await page.getByRole("tab", { name: /Fields/ }).click();
  await expect(inspectorTitle).toHaveText("Inline spec polls");
  await page.getByRole("tab", { name: /Map/ }).click();
  await expect(page.getByRole("button", { name: /^Feature: Inline spec polls/ })).toHaveAttribute("aria-pressed", "true");

  // Escape clears it; Enter on a focused card selects it and keeps focus there.
  await page.getByRole("button", { name: /^Feature: Inline spec polls/ }).focus();
  await page.keyboard.press("Escape");
  await expect(page.locator(".inspector-empty")).toBeVisible();
  const billing = page.getByRole("button", { name: /^Feature: Usage-based billing/ });
  await billing.focus();
  await page.keyboard.press("Enter");
  await expect(billing).toHaveAttribute("aria-pressed", "true");
  await expect(billing).toBeFocused();
  await expect(inspectorTitle).toHaveText("Usage-based billing");

  // Clicking an edge raises its ends, dims the rest and pins its sentence above it.
  const point = await page.locator(".map-edges g.edge-blocks .edge-hit").evaluate((path) => {
    const line = path as SVGPathElement;
    const at = line.getPointAtLength(line.getTotalLength() / 2);
    const matrix = line.getScreenCTM() as DOMMatrix;
    return { x: at.x * matrix.a + matrix.e, y: at.y * matrix.d + matrix.f };
  });
  await page.mouse.click(point.x, point.y);
  await expect(page.locator(".map-canvas")).toHaveClass(/has-edge-selection/);
  await expect(page.locator('[data-card-slot="F1"]')).toHaveClass(/is-raised/);
  await expect(page.locator('[data-card-slot="F4"]')).toHaveClass(/is-raised/);
  await expect(page.locator('[data-card-slot="G1"]')).not.toHaveClass(/is-raised/);
  await expect(page.getByRole("tooltip")).toHaveText("Usage-based billing blocks Linear-ready engineering export");

  // A click on the empty map clears everything.
  const box = (await page.locator(".map-canvas").boundingBox()) as { x: number; y: number };
  await page.mouse.click(box.x + 10, box.y + 10);
  await expect(page.locator(".map-canvas")).not.toHaveClass(/has-edge-selection/);
  await expect(page.getByRole("tooltip")).toBeHidden();
  await expect(page.locator(".inspector-empty")).toBeVisible();
  await expect(page).toHaveURL(/\?example=q3-product-strategy$/);
});
