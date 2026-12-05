import { expect, test, type Page } from "@playwright/test";

const collectErrors = (page: Page): (() => void) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return () => expect(errors).toEqual([]);
};

test("the example route opens the Q3 plan in the shell", async ({ page }) => {
  const assertNoErrors = collectErrors(page);
  await page.goto("/app/?example=q3-product-strategy");

  await expect(page.locator(".plan-name")).toHaveText("Q3 product strategy");
  await expect(page).toHaveTitle("Q3 product strategy · Syncrel");
  const tabs = page.getByRole("tablist", { name: "Views of the plan" }).getByRole("tab");
  await expect(tabs).toHaveText(["Map 12", "Fields 4", "Roadmap 5", "Spec 1", "Progress 47%"]);
  await expect(page.getByRole("tab", { name: /Map/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(".framework-bar")).toContainText("Planning with");
  await expect(page.locator(".framework-name")).toHaveText("RICE");
  await expect(page.locator(".framework-does")).toHaveText("ranks features by value for the effort");
  await expect(page.locator(".legend .type-filter")).toHaveCount(7);

  // Panels: outline 232px | workspace | inspector 328px.
  const outline = await page.locator(".outline-panel").boundingBox();
  const inspector = await page.locator(".inspector-panel").boundingBox();
  expect(outline?.width).toBe(232);
  expect(inspector?.width).toBe(328);

  // Lenses switch by keyboard; the outline belongs to the map.
  await page.getByRole("tab", { name: /Map/ }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: /Fields/ })).toBeFocused();
  await expect(page.getByRole("tab", { name: /Fields/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(".outline-panel")).toBeHidden();

  // The legend doubles as the filter.
  const notes = page.locator('.type-filter[data-type="note"]');
  await notes.click();
  await expect(notes).toHaveAttribute("aria-pressed", "false");
  assertNoErrors();
});
