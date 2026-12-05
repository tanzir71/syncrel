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

test("/app/ with no plan asks how to open one, and an example opens from there", async ({ page }) => {
  const assertNoErrors = collectErrors(page);
  await page.goto("/app/");

  const dialog = page.getByRole("dialog", { name: "Open a plan" });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".open-step-title")).toHaveText(["Open your repo folder", "Load from GitHub", "Start a plan in a repo"]);
  await expect(dialog.getByRole("button", { name: "Choose folder" })).toBeFocused();

  // A bad repo address explains itself instead of navigating away.
  await dialog.getByLabel("GitHub repository").fill("not a repo");
  await dialog.getByRole("button", { name: "Load" }).click();
  await expect(dialog.getByRole("alert")).toHaveText("That doesn't look like a GitHub repo. Try owner/repo.");

  // Escape closes it; the empty workspace offers it again.
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("heading", { name: "No plan is open" })).toBeVisible();
  await page.locator(".workspace").getByRole("button", { name: "Open a plan" }).click();
  await expect(dialog).toBeVisible();

  await dialog.getByRole("link", { name: "Q3 product strategy" }).click();
  await expect(page).toHaveURL(/\?example=q3-product-strategy$/);
  await expect(page.locator(".plan-name")).toHaveText("Q3 product strategy");
  assertNoErrors();
});

test("the lens and the selected card live in the URL, and back goes back", async ({ page }) => {
  const assertNoErrors = collectErrors(page);
  const tab = (name: RegExp) => page.getByRole("tablist", { name: "Views of the plan" }).getByRole("tab", { name });

  // A link opens on its lens and card.
  await page.goto("/app/?example=q3-product-strategy&lens=roadmap&card=F1");
  await expect(tab(/Roadmap/)).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(".inspector-panel .panel-title")).toHaveText("Usage-based billing");

  // Each lens change is a step back can undo; the source stays readable.
  await tab(/Spec/).click();
  await expect(page).toHaveURL(/\?example=q3-product-strategy&lens=spec&card=F1$/);
  await tab(/Map/).click();
  await expect(page).toHaveURL(/\?example=q3-product-strategy&card=F1$/);
  await page.goBack();
  await expect(tab(/Spec/)).toHaveAttribute("aria-selected", "true");
  await page.goBack();
  await expect(tab(/Roadmap/)).toHaveAttribute("aria-selected", "true");
  await page.goForward();
  await expect(tab(/Spec/)).toHaveAttribute("aria-selected", "true");

  // A reload keeps the view; a card the plan doesn't have drops out of the link.
  await page.reload();
  await expect(tab(/Spec/)).toHaveAttribute("aria-selected", "true");
  await page.goto("/app/?example=q3-product-strategy&lens=nope&card=Z9");
  await expect(page.locator(".plan-name")).toHaveText("Q3 product strategy");
  await expect(page).toHaveURL(/\?example=q3-product-strategy$/);
  await expect(tab(/Map/)).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(".inspector-empty")).toHaveText("Select a card to see its details here.");
  assertNoErrors();
});
