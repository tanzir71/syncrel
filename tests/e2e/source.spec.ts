import { readFileSync } from "node:fs";
import { type Page, expect, test } from "@playwright/test";
import { installFakeFolder } from "./support/fake-folder";

const read = (path: string): string => readFileSync(`public/examples/q3-product-strategy/.syncrel/${path}`, "utf8");
const PLAN = read("plan.md");

type Folder = { __folder: { read(path: string): string | null } };
const planText = (page: Page) => page.evaluate(() => (window as unknown as Folder).__folder.read(".syncrel/plan.md") as string);

const openFolder = async (page: Page) => {
  await installFakeFolder(page, "acme-app", { ".syncrel/plan.md": PLAN, ".syncrel/log.md": read("log.md") });
  await page.goto("/app/");
  await page.getByRole("button", { name: "Choose folder" }).click();
};

test("Source splits the map with its Mermaid, and each side updates the other", async ({ page }) => {
  await openFolder(page);
  const toggle = page.getByRole("button", { name: "Source" });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(toggle).toBeFocused();

  // The panel takes the outline's and inspector's place.
  const panel = page.getByRole("complementary", { name: "Map source" });
  await expect(panel).toBeVisible();
  await expect(page.locator(".outline-panel")).toBeHidden();
  await expect(page.locator(".inspector-panel")).toBeHidden();
  const text = panel.getByRole("textbox", { name: "Source" });
  await expect(text).toHaveValue(/^flowchart TD\n  G1@\{ shape: circle/);
  await expect(panel.locator(".src-shape.tone-goal").first()).toHaveText("circle");
  await expect(panel.locator(".source-status")).toContainText("In sync with the map");
  await expect(panel.locator(".source-counts")).toHaveText("12 cards · 11 links · 0 errors");

  // Typing renames a card on the map; plan.md changes only that line.
  const value = await text.inputValue();
  await text.fill(value.replace("Metered events API", "Metered usage API"));
  await expect(page.locator(".map-card", { hasText: "Metered usage API" })).toBeVisible();
  await expect(panel.locator(".source-status")).toContainText("In sync with the map");
  expect(await planText(page)).toBe(PLAN.replace("Metered events API", "Metered usage API"));

  // A card added on the map shows up in the text.
  await page.getByRole("toolbar", { name: "Tools" }).getByRole("button", { name: "Add a note" }).click();
  await expect(text).toHaveValue(/N2@\{ shape: doc, label: "New note" \}/);
  await expect(panel.locator(".source-counts")).toHaveText("13 cards · 11 links · 0 errors");

  // Selecting a card marks its line.
  await page.locator('.map-card[data-card-id="F2"]').click();
  await expect(panel.locator(".source-row.is-current .source-line")).toHaveText('  F2@{ shape: rect, label: "Inline spec polls" }');

  // Closing the split brings the outline and inspector back.
  await toggle.click();
  await expect(panel).toBeHidden();
  await expect(page.locator(".outline-panel")).toBeVisible();
  await expect(page.locator(".inspector-panel .panel-title")).toHaveText("Inline spec polls");
});

test("a line the map can't read shows inline with its line number", async ({ page }) => {
  await openFolder(page);
  await page.getByRole("button", { name: "Source" }).click();
  const panel = page.getByRole("complementary", { name: "Map source" });
  const text = panel.getByRole("textbox", { name: "Source" });
  const value = await text.inputValue();
  await text.fill(value.replace('  D1@{ shape: hex, label: "Metered events API" }', "  D1 is the metered API"));

  const problems = panel.getByRole("list", { name: "Problems in the map text" });
  await expect(problems.getByRole("button", { name: /Line 11 .*D1 is the metered API/ })).toBeVisible();
  await expect(problems.getByRole("button", { name: /Line 20 .*D1 is linked in the map but has no node of its own/ })).toBeVisible();
  await expect(panel.locator(".source-row.has-warning .source-num")).toHaveText(["11", "20"]);
  await expect(panel.locator(".source-counts")).toHaveText("11 cards · 11 links · 2 errors");
  // The line is kept in plan.md as typed.
  expect(await planText(page)).toContain("  D1 is the metered API\n");

  // Choosing a problem puts the caret on its line.
  await problems.getByRole("button", { name: /Line 11/ }).click();
  await expect(text).toBeFocused();
  const caret = await text.evaluate((element: HTMLTextAreaElement) => element.value.slice(0, element.selectionStart).split("\n").length);
  expect(caret).toBe(11);

  // A ``` line would end the block early, so it is not saved.
  await text.fill(`${value}\n\`\`\``);
  await expect(panel.locator(".source-status")).toContainText("Not saved");
  await expect(problems.getByRole("button", { name: /Line 23 .*would end the map block early/ })).toBeVisible();
  expect(await planText(page)).toContain("  D1 is the metered API\n");
});

test("Copy puts the map's Mermaid on the clipboard", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/app/?example=q3-product-strategy");
  await page.getByRole("button", { name: "Source" }).click();
  const panel = page.getByRole("complementary", { name: "Map source" });
  await panel.getByRole("button", { name: "Copy" }).click();
  await expect(panel.getByRole("button", { name: "Copied" })).toBeVisible();
  // The system clipboard may turn line breaks into Windows ones.
  const copied = (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, "\n");
  expect(copied).toBe(await panel.getByRole("textbox", { name: "Source" }).inputValue());
  expect(copied.split("\n")[0]).toBe("flowchart TD");
});
