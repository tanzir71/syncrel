import { readFileSync } from "node:fs";
import { type Page, expect, test } from "@playwright/test";
import { installFakeFolder } from "./support/fake-folder";

const read = (path: string): string => readFileSync(`public/examples/q3-product-strategy/.syncrel/${path}`, "utf8");
const PLAN = read("plan.md");
const EMPTY = readFileSync("public/examples/empty/.syncrel/plan.md", "utf8");

type Folder = { __folder: { read(path: string): string | null } };
const planText = (page: Page) => page.evaluate(() => (window as unknown as Folder).__folder.read(".syncrel/plan.md") as string);
const lensTab = (page: Page, name: string) => page.getByRole("tablist", { name: "Views of the plan" }).getByRole("tab", { name: new RegExp(`^${name}`) });

test("the framework guide explains each method, from the mouse or the keyboard", async ({ page }) => {
  await page.goto("/app/?example=q3-product-strategy");
  const button = page.locator(".framework-button");
  await button.click();
  // The dialog is named for the method it shows.
  await expect(page.getByRole("dialog", { name: "Framework guide: RICE" })).toBeVisible();
  const guide = page.getByRole("dialog", { name: /Framework guide/ });
  await expect(button).toHaveAttribute("aria-expanded", "true");

  // RICE is in use and shown first, with its picture and the line the agent writes.
  const rice = guide.getByRole("button", { name: /^RICE/ });
  await expect(rice).toBeFocused();
  await expect(rice).toContainText("In use");
  await expect(guide).toContainText("Four questions make one score");
  await expect(guide.locator(".guide-line")).toHaveText("plan.md  framework: rice");
  await expect(guide.getByRole("button", { name: "Try Value vs effort" })).toBeVisible();
  await expect(guide.getByRole("button", { name: "Keep RICE" })).toBeVisible();

  // Arrows move along the methods; the lens keys stay quiet while the guide is open.
  await page.keyboard.press("ArrowDown");
  await expect(guide.getByRole("button", { name: /^ICE/ })).toBeFocused();
  await expect(guide.locator(".guide-name")).toHaveText("ICE");
  await expect(guide.locator(".guide-line")).toHaveText("plan.md  framework: ice");
  await page.keyboard.press("2");
  await expect(lensTab(page, "Map")).toHaveAttribute("aria-selected", "true");

  // See all lists the 31 methods by job.
  await guide.getByRole("button", { name: "See all 31 methods" }).click();
  await expect(guide.locator("[data-guide-method]")).toHaveCount(31);
  await expect(guide.locator(".guide-job")).toHaveText(["Rank what to build", "Explain why", "Decide what is in"]);

  // Esc closes and puts focus back; Keep closes too.
  await page.keyboard.press("Escape");
  await expect(guide).toBeHidden();
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await page.getByRole("button", { name: "How it works" }).click();
  await page.getByRole("dialog", { name: /Framework guide/ }).getByRole("button", { name: "Keep RICE" }).click();
  await expect(page.locator(".framework-guide")).toHaveCount(0);
});

test("Try writes the framework line and nothing else", async ({ page }) => {
  await installFakeFolder(page, "acme-app", { ".syncrel/plan.md": PLAN, ".syncrel/log.md": read("log.md") });
  await page.goto("/app/");
  await page.getByRole("button", { name: "Choose folder" }).click();
  await page.locator(".framework-button").click();
  const guide = page.getByRole("dialog", { name: /Framework guide/ });
  await guide.getByRole("button", { name: /^Impact mapping/ }).click();
  await expect(guide).toContainText("Read it left to right");
  await guide.getByRole("button", { name: "Try Impact mapping" }).click();
  await expect(guide).toBeHidden();
  await expect(page.locator(".framework-name")).toHaveText("Impact mapping");
  const plan = await planText(page);
  expect(plan).toBe(PLAN.replace("framework: rice", "framework: impact-mapping"));

  // It is one edit, so Undo puts RICE back.
  await page.locator(".map-canvas").focus();
  await page.keyboard.press("Control+z");
  await expect(page.locator(".framework-name")).toHaveText("RICE");
  expect(await planText(page)).toBe(PLAN);
});

test("the first run's Browse all 31 frameworks opens the whole guide", async ({ page }) => {
  await installFakeFolder(page, "acme-app", { ".syncrel/plan.md": EMPTY });
  await page.goto("/app/");
  await page.getByRole("button", { name: "Choose folder" }).click();
  await page.getByRole("button", { name: "Browse all 31 frameworks" }).click();
  const guide = page.getByRole("dialog", { name: /Framework guide/ });
  await expect(guide.locator("[data-guide-method]")).toHaveCount(31);
  await expect(guide.getByRole("button", { name: "Not now" })).toBeVisible();
  await guide.getByRole("button", { name: "Try RICE" }).click();
  await expect(page.locator(".framework-name")).toHaveText("RICE");
  expect(await planText(page)).toBe(EMPTY.replace("framework: none", "framework: rice"));
  await expect(page.getByRole("button", { name: /Getting started/ })).toContainText("1 / 5");
});
