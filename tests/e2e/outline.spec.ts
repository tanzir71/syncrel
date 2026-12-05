import { expect, test } from "@playwright/test";

test("the outline shows the plan as a tree, what is not linked yet, and how far along it is", async ({ page }) => {
  await page.goto("/app/?example=q3-product-strategy");
  const outline = page.locator(".outline-panel");
  await expect(outline.locator(".outline-count")).toHaveText("12 cards");
  const tree = outline.getByRole("tree", { name: "Plan" });
  await expect(tree.getByRole("treeitem")).toHaveText([
    "Expand enterprise revenue",
    "Enterprise admins",
    "Faster self-serve upgrades",
    "Usage-based billing800",
    "Metered events API",
    "Inline spec polls367",
    "SSO for enterprise admins—",
    "Finance teams",
    "Predictable invoices",
    "Linear-ready engineering export731",
  ]);
  await expect(tree.getByRole("treeitem", { name: /^Feature: Linear-ready engineering export, blocked, score 731$/ })).toBeVisible();
  const loose = outline.getByRole("tree", { name: "Not linked yet" });
  await expect(loose.getByRole("treeitem")).toHaveText(["“We can't renew without metered billing.”", "Ask Priya about tiered usage caps before the pricing review"]);

  // Getting started: 3 of 5, folded; it opens on a click.
  const start = outline.getByRole("button", { name: /Getting started/ });
  await expect(start).toHaveAttribute("aria-expanded", "false");
  await expect(start).toContainText("3 / 5");
  await start.click();
  await expect(outline.locator(".getting-started-step.is-current")).toHaveText(/Score your features/);
  await expect(outline.locator(".getting-started-step.is-done")).toHaveCount(3);
});

test("selecting from the outline and the map, by mouse and keyboard", async ({ page }) => {
  await page.goto("/app/?example=q3-product-strategy");
  const tree = page.getByRole("tree", { name: "Plan" });
  const inspectorTitle = page.locator(".inspector-panel .panel-title");

  // A click selects the card everywhere.
  await tree.getByRole("treeitem", { name: /^Feature: Inline spec polls/ }).click();
  await expect(inspectorTitle).toHaveText("Inline spec polls");
  await expect(page).toHaveURL(/card=F2$/);
  await expect(page.getByRole("button", { name: /^Feature: Inline spec polls/ })).toHaveAttribute("aria-pressed", "true");
  await expect(tree.getByRole("treeitem", { name: /^Feature: Inline spec polls/ })).toHaveAttribute("aria-selected", "true");

  // Keys: one tab stop, arrows move, Left folds and climbs, Right opens, Enter selects.
  const polls = tree.getByRole("treeitem", { name: /^Feature: Inline spec polls/ });
  await expect(polls).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(tree.getByRole("treeitem", { name: /^Deliverable: Metered events API/ })).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  const billing = tree.getByRole("treeitem", { name: /^Feature: Usage-based billing/ });
  await expect(billing).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(billing).toHaveAttribute("aria-expanded", "false");
  await expect(tree.getByRole("treeitem", { name: /Metered events API/ })).toHaveCount(0);
  await page.keyboard.press("ArrowRight");
  await expect(billing).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Enter");
  await expect(inspectorTitle).toHaveText("Usage-based billing");
  await expect(billing).toBeFocused();

  // A card selected on the map opens its folded branch here.
  const upgrades = tree.getByRole("treeitem", { name: /^Impact: Faster self-serve upgrades/ });
  await upgrades.locator("[data-outline-toggle]").click();
  await expect(upgrades).toHaveAttribute("aria-expanded", "false");
  await page.getByRole("button", { name: "Fit the plan on screen" }).click();
  await page.waitForTimeout(350);
  await page.getByRole("button", { name: /^Feature: SSO for enterprise admins/ }).click();
  await expect(upgrades).toHaveAttribute("aria-expanded", "true");
  await expect(tree.getByRole("treeitem", { name: /^Feature: SSO for enterprise admins/ })).toHaveAttribute("aria-selected", "true");
});

test("finding a card and choosing which cards show", async ({ page }) => {
  await page.goto("/app/?example=q3-product-strategy");
  const outline = page.locator(".outline-panel");
  const tree = outline.getByRole("tree", { name: "Plan" });

  // Find: matches keep the cards above them; Escape clears, then closes.
  await outline.getByRole("button", { name: "Find a card" }).click();
  const field = outline.getByRole("searchbox", { name: "Find a card" });
  await expect(field).toBeFocused();
  await field.fill("metered");
  await expect(tree.getByRole("treeitem")).toHaveText([
    "Expand enterprise revenue",
    "Enterprise admins",
    "Faster self-serve upgrades",
    "Usage-based billing800",
    "Metered events API",
  ]);
  await expect(outline.getByRole("tree", { name: "Not linked yet" }).getByRole("treeitem")).toHaveCount(1);
  await field.fill("nothing like this");
  await expect(outline.getByRole("status")).toHaveText("No cards match “nothing like this”.");
  await field.press("Escape");
  await expect(field).toHaveValue("");
  await expect(tree.getByRole("treeitem")).toHaveCount(10);
  await field.press("Escape");
  await expect(field).toBeHidden();
  await expect(outline.getByRole("button", { name: "Find a card" })).toBeFocused();

  // The filter menu hides types, like the legend, and stays open while you choose.
  const filter = outline.getByRole("button", { name: "Choose which cards show" });
  await filter.click();
  const features = page.getByRole("menuitemcheckbox", { name: "Features" });
  await expect(features).toHaveAttribute("aria-checked", "true");
  await features.click();
  await expect(features).toHaveAttribute("aria-checked", "false");
  await expect(features).toBeVisible();
  await expect(tree.getByRole("treeitem")).toHaveText(["Expand enterprise revenue", "Enterprise admins", "Faster self-serve upgrades", "Metered events API", "Finance teams", "Predictable invoices"]);
  await expect(page.locator('.type-filter[data-type="feature"]')).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".map-card-slot")).toHaveCount(8);
  // Arrow keys move through the menu's items; Escape closes it.
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitemcheckbox").nth(4)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(features).toBeHidden();
  await expect(filter).toBeFocused();
});
