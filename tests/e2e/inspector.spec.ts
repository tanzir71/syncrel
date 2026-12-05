import { expect, test } from "@playwright/test";

test("the inspector explains the selected card: header, score in plain words and evidence", async ({ page }) => {
  await page.goto("/app/?example=q3-product-strategy&card=F1");
  const inspector = page.locator(".inspector-panel");
  await expect(inspector.locator(".type-chip")).toHaveText("Feature");
  await expect(inspector.locator(".inspector-id")).toHaveText("F1");
  await expect(inspector.locator(".panel-title")).toHaveText("Usage-based billing");
  await expect(inspector.locator(".inspector-props")).toContainText("Active");
  await expect(inspector.locator(".inspector-props")).toContainText("Now");
  await expect(inspector.locator(".inspector-source")).toContainText("plan.md:19 · by Claude Code,");

  // The Score tab opens first for a scored card.
  await expect(inspector.getByRole("tab", { name: "Score" })).toHaveAttribute("aria-selected", "true");
  const panel = inspector.getByRole("tabpanel");
  await expect(panel.locator(".score-big")).toHaveText("800");
  await expect(panel.locator(".score-rank")).toContainText("Rank 1 of 3");
  await expect(panel.locator(".score-sentence")).toHaveText(
    "Reaches about 12,000 people a quarter and helps each of them a lot. We are fairly sure of that, and it takes about 24 weeks of work.",
  );
  await expect(panel.locator(".score-question")).toHaveCount(4);

  // Show the math opens, and stays open when the plan re-renders.
  await panel.getByText("Show the math").click();
  await expect(panel.locator(".score-math-text")).toHaveText("12,000 × 2 × 80% ÷ 24 = 800");

  // The signal count leads to the evidence; the signal itself opens the feedback card.
  await panel.getByRole("link", { name: "1 signal" }).click();
  await expect(panel.locator("#inspector-evidence")).toBeFocused();
  await panel.getByRole("button", { name: /We can't renew without metered billing/ }).click();
  await expect(inspector.locator(".panel-title")).toHaveText("“We can't renew without metered billing.”");
  await expect(page).toHaveURL(/card=R1$/);
  // Feedback isn't scored, so it opens on Overview.
  await expect(inspector.getByRole("tab")).toHaveText(["Overview", "Spec", "Links1"]);
  await expect(inspector.getByRole("tab", { name: "Overview" })).toHaveAttribute("aria-selected", "true");
  await expect(panel).toContainText("Acme Corp · Intercom · weight +3");
});

test("inspector tabs work by keyboard, links lead to other cards, and close clears the selection", async ({ page }) => {
  await page.goto("/app/?example=q3-product-strategy&card=F1");
  const inspector = page.locator(".inspector-panel");
  const panel = inspector.getByRole("tabpanel");

  await inspector.getByRole("tab", { name: "Score" }).focus();
  await page.keyboard.press("ArrowRight");
  const spec = inspector.getByRole("tab", { name: "Spec" });
  await expect(spec).toBeFocused();
  await expect(spec).toHaveAttribute("aria-selected", "true");
  await expect(panel).toContainText("specs/SR-14-usage-billing.md");
  await page.keyboard.press("End");
  await expect(inspector.getByRole("tab", { name: /Links/ })).toHaveAttribute("aria-selected", "true");
  await expect(panel.locator(".link-row")).toHaveText([
    "Hands off toMetered events API",
    "BlocksLinear-ready engineering export",
    "Driven byFaster self-serve upgrades",
    "Signal from“We can't renew without metered billing.”",
  ]);

  // Following a link selects that card and keeps the Links tab.
  await panel.getByRole("button", { name: "Hands off to Deliverable: Metered events API" }).click();
  await expect(inspector.locator(".panel-title")).toHaveText("Metered events API");
  await expect(inspector.getByRole("tab", { name: /Links/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tree", { name: "Plan" }).getByRole("treeitem", { name: /Metered events API/ })).toHaveAttribute("aria-selected", "true");

  // Open spec goes to the Spec lens with the card still selected.
  await page.goto("/app/?example=q3-product-strategy&card=F1");
  await inspector.getByRole("button", { name: "Open spec" }).click();
  await expect(page.getByRole("tablist", { name: "Views of the plan" }).getByRole("tab", { name: /Spec/ })).toHaveAttribute("aria-selected", "true");
  // The Spec lens has its own context panel in the inspector's place (screen 04).
  await expect(page.locator(".spec-title")).toHaveText("Usage-based billing");
  await expect(inspector).toBeHidden();
  await expect(page).toHaveURL(/card=F1/);

  // Close clears the selection.
  await page.goto("/app/?example=q3-product-strategy&card=F1");
  await inspector.getByRole("button", { name: "Close the card details" }).click();
  await expect(page.locator(".inspector-empty")).toBeVisible();
  await expect(page).not.toHaveURL(/card=/);
});
