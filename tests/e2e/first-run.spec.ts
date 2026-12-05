import { readFileSync } from "node:fs";
import { type Page, expect, test } from "@playwright/test";
import { installFakeFolder } from "./support/fake-folder";

const EMPTY = readFileSync("public/examples/empty/.syncrel/plan.md", "utf8");

type Folder = { __folder: { read(path: string): string | null } };
const planText = (page: Page) => page.evaluate(() => (window as unknown as Folder).__folder.read(".syncrel/plan.md") as string);
const mapCount = (page: Page) => page.getByRole("tablist", { name: "Views of the plan" }).getByRole("tab", { name: /Map/ });

test("an empty plan asks what you are deciding, previews a start and writes it", async ({ page }) => {
  await installFakeFolder(page, "acme-app", { ".syncrel/plan.md": EMPTY });
  await page.goto("/app/");
  await page.getByRole("button", { name: "Choose folder" }).click();

  const picker = page.locator(".start-card");
  await expect(picker.getByRole("heading", { name: "What are you deciding?" })).toBeVisible();
  await expect(page.locator(".framework-name")).toHaveText("None yet");
  await expect(page.locator(".inspector-empty")).toContainText("Keys worth knowing");

  // Impact Mapping is previewed first; pointing at another start previews it instead.
  const connects = picker.getByRole("button", { name: /How our work connects to a goal/ });
  await expect(connects).toHaveAttribute("aria-current", "true");
  await expect(connects).toContainText("Previewing on the canvas");
  const preview = page.locator(".start-preview");
  await expect(preview.locator(".start-preview-label")).toHaveText("Preview · Impact Mapping");
  await expect(preview.locator(".ghost-arrow-words")).toHaveText(["who can make it happen", "by doing what differently", "helped by what we ship"]);
  await picker.getByRole("button", { name: /Which features to build next/ }).hover();
  await expect(preview.locator(".start-preview-label")).toHaveText("Preview · RICE");
  await expect(connects).not.toHaveAttribute("aria-current", "true");

  // From the keyboard: arrows move between the starts and preview each.
  await connects.focus();
  await page.keyboard.press("ArrowDown");
  await expect(picker.getByRole("button", { name: /What to release, in what order/ })).toBeFocused();
  await expect(preview.locator(".start-preview-label")).toHaveText("Preview · Story Map");
  await page.keyboard.press("ArrowUp");

  // Choosing writes the framework line and the ghost cards, and opens the goal for naming.
  await page.keyboard.press("Enter");
  await expect(picker).toBeHidden();
  await expect(mapCount(page)).toHaveText("Map 4");
  const name = page.locator(".inspector-panel").getByRole("textbox", { name: "Card name" });
  await expect(name).toBeFocused();
  await expect(name).toHaveValue("What outcome are we after?");
  await page.keyboard.type("Grow paid teams");
  await page.keyboard.press("Enter");
  await expect(page.locator(".map-card.is-ghost")).toHaveCount(3);
  const plan = await planText(page);
  expect(plan).toContain("framework: impact-mapping\n");
  expect(plan).toContain('G1@{ shape: circle, label: "Grow paid teams" }');
  expect(plan).toContain('A1@{ shape: stadium, label: "Who has to change their behavior?" }');
  expect(plan).toContain("G1 --> A1");
  await expect(page.getByRole("button", { name: /Getting started/ })).toContainText("2 / 5");

  // Undo takes back the name, then the whole start: the picker comes back.
  await page.locator(".map-canvas").focus();
  await page.keyboard.press("Control+z");
  await page.keyboard.press("Control+z");
  await expect(picker).toBeVisible();
  expect(await planText(page)).toBe(EMPTY);
});

test("Start blank and Esc keep an empty canvas; a ghost card fills in its own start", async ({ page }) => {
  await page.goto("/app/?example=empty");
  const picker = page.locator(".start-card");
  await expect(picker).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(picker).toBeHidden();
  await expect(page.locator(".first-run")).toHaveCount(0);

  await page.reload();
  await picker.getByRole("button", { name: "Start blank" }).click();
  await expect(picker).toBeHidden();
  await expect(page.locator(".map-canvas")).toBeFocused();

  await page.reload();
  await expect(picker.getByRole("link", { name: "Open an example" })).toHaveAttribute("href", "?example=q3-product-strategy");
  await picker.getByRole("button", { name: /What to release, in what order/ }).hover();
  await page.getByRole("button", { name: "Fill in the feature: What is the first thing they do?" }).click();
  await expect(mapCount(page)).toHaveText("Map 3");
  await expect(page.locator(".framework-name")).toHaveText("Story map");
  await expect(page.locator(".inspector-panel")).toContainText("F1");
  await expect(page.locator(".inspector-panel").getByRole("textbox", { name: "Card name" })).toHaveValue("What is the first thing they do?");
});
