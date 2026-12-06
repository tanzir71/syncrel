import { expect, test } from "@playwright/test";

const outline = (page: import("@playwright/test").Page) => page.getByRole("navigation", { name: "Spec outline" });

test("the spec lens shows the card's spec as a document, with why it exists and its files", async ({ page }) => {
  await page.goto("/app/?example=q3-product-strategy&lens=spec&card=F1");
  const sheet = page.getByRole("article", { name: "Usage-based billing" });
  await expect(sheet).toBeVisible();
  await expect(page.locator(".inspector-panel")).toBeHidden();
  await expect(sheet.getByRole("heading", { level: 2 })).toHaveText([
    "Problem",
    "Proposal",
    "How a usage event becomes an invoice line",
    "What gets stored",
    "Done when",
    "Success metrics",
    "Out of scope",
  ]);
  const poll = sheet.getByRole("region", { name: "Which billing unit should ship first?" });
  await expect(poll).toContainText("12 votes");
  await expect(poll).toContainText("Medium agreement");

  // The outline jumps to a section and marks it.
  await outline(page).getByRole("button", { name: "Done when" }).click();
  const heading = sheet.getByRole("heading", { name: "Done when" });
  await expect(heading).toBeFocused();
  await expect(heading).toBeInViewport();
  await expect(outline(page).getByRole("button", { name: "Done when" })).toHaveAttribute("aria-current", "location");

  const about = page.getByRole("complementary", { name: "About this spec" });
  await expect(about.locator(".spec-chain-step")).toHaveText([/Goal\s*Expand enterprise revenue/, /Actor\s*Enterprise admins/, /Impact\s*Faster self-serve upgrades/, /This spec\s*Usage-based billing/]);
  await expect(about).toContainText("This spec is a file in your repo");
  await expect(about.locator(".spec-files-list")).toContainText("specs/SR-14-usage-billing.md");
});

test("other specs open from the outline and the links, and S opens the selected card's spec", async ({ page }) => {
  await page.goto("/app/?example=q3-product-strategy&card=F4");
  await page.locator(".map-canvas").focus();
  await page.keyboard.press("s");
  const sheet = page.locator(".spec-sheet");
  await expect(sheet.locator(".spec-title")).toHaveText("Linear-ready engineering export");
  await expect(sheet).toContainText("No spec yet");
  await expect(page).toHaveURL(/lens=spec/);

  // Back to the blocker's spec from the Linked list, by keyboard.
  const linked = page.getByRole("complementary", { name: "About this spec" }).getByRole("button", { name: /Usage-based billing\s*Blocked by/ });
  await linked.focus();
  await page.keyboard.press("Enter");
  await expect(sheet.locator(".spec-title")).toHaveText("Usage-based billing");
  await expect(page).toHaveURL(/card=F1/);

  await outline(page).getByRole("button", { name: /Inline spec polls/ }).click();
  await expect(sheet.locator(".spec-title")).toHaveText("Inline spec polls");
});

test("diagrams keep their size with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/app/?example=q3-product-strategy&lens=spec&card=F1");
  const drawings = page.locator(".spec-diagram [data-diagram-canvas] svg");
  await expect(drawings).toHaveCount(2, { timeout: 20_000 });
  // The entity diagram is about 385 × 273; the motion reset once spread it ten times wider.
  const width = await drawings.nth(1).evaluate((svg) => Number(svg.getAttribute("viewBox")?.split(" ")[2]));
  expect(width).toBeGreaterThan(200);
  expect(width).toBeLessThan(600);
});

test("diagrams load Mermaid only when a spec shows one, switch to their text, and can be added", async ({ page }) => {
  const mermaidRequests: string[] = [];
  page.on("request", (request) => {
    if (/mermaid/i.test(request.url())) mermaidRequests.push(request.url());
  });
  await page.goto("/app/?example=q3-product-strategy&card=F1");
  await expect(page.locator(".map-canvas")).toBeVisible();
  expect(mermaidRequests).toEqual([]);

  await page.getByRole("tablist", { name: "Views of the plan" }).getByRole("tab", { name: /^Spec/ }).click();
  const diagrams = page.locator(".spec-diagram");
  await expect(diagrams).toHaveCount(2);
  await expect(diagrams.locator("[data-diagram-canvas] svg")).toHaveCount(2, { timeout: 20_000 });
  expect(mermaidRequests.length).toBeGreaterThan(0);
  await expect(diagrams.first().getByRole("img", { name: "Sequence diagram: How a usage event becomes an invoice line" })).toContainText("Sends each billable event");

  const stored = diagrams.nth(1);
  await stored.getByRole("button", { name: "Mermaid" }).click();
  await expect(stored.getByRole("button", { name: "Mermaid" })).toHaveAttribute("aria-pressed", "true");
  await expect(stored.locator("pre")).toContainText("WORKSPACE ||--o{ USAGE_EVENT : records");
  await expect(stored).toContainText("Your agent edits this text.");

  // The example plan can be changed in this tab: add a flow diagram from the keyboard.
  await page.getByRole("button", { name: "Add a diagram" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menu", { name: "Add a diagram" })).toBeVisible();
  await page.getByRole("menuitem", { name: /^Flow/ }).click();
  await expect(diagrams).toHaveCount(3);
  const added = diagrams.nth(2);
  await expect(added.locator(".spec-diagram-kind")).toHaveText("Flow");
  await expect(added.getByRole("heading", { name: "Steps and decisions" })).toBeFocused();
  await expect(added.locator("[data-diagram-canvas] svg")).toHaveCount(1, { timeout: 20_000 });
  await expect(page.getByRole("navigation", { name: "Spec outline" }).getByRole("button", { name: "Steps and decisions" })).toHaveAttribute("aria-current", "location");
});
