import { readFileSync } from "node:fs";
import { type Page, expect, test } from "@playwright/test";
import { installFakeFolder } from "./support/fake-folder";

const read = (path: string): string => readFileSync(`public/examples/q3-product-strategy/.syncrel/${path}`, "utf8");
const PLAN = read("plan.md");

type Folder = { __folder: { read(path: string): string | null } };
const planText = (page: Page) => page.evaluate(() => (window as unknown as Folder).__folder.read(".syncrel/plan.md") as string);
const lensTab = (page: Page, name: string) => page.getByRole("tablist", { name: "Views of the plan" }).getByRole("tab", { name: new RegExp(`^${name}`) });
const rows = (page: Page) => page.locator(".fields-row");

const openFolder = async (page: Page) => {
  await installFakeFolder(page, "acme-app", { ".syncrel/plan.md": PLAN, ".syncrel/log.md": read("log.md") });
  await page.goto("/app/");
  await page.getByRole("button", { name: "Choose folder" }).click();
  await lensTab(page, "Fields").click();
};

test("Fields lists features by impact, best value first, and says why each ranks there", async ({ page }) => {
  await page.goto("/app/?example=q3-product-strategy&lens=fields");
  const sheet = page.getByRole("table", { name: "Features" });
  await expect(sheet).toBeVisible();
  await expect(page.locator(".fields-group-toggle")).toHaveText([/Faster self-serve upgrades\s*3 features/, /Predictable invoices\s*1 feature/]);
  await expect(rows(page).locator(".fields-name")).toHaveText(["Usage-based billing", "Inline spec polls", "SSO for enterprise admins", "Linear-ready engineering export"]);
  await expect(rows(page).locator(".fields-why")).toHaveText([
    "Reaches many people and helps a lot, for 24 weeks of work",
    "Reaches some people and helps a fair amount, for 12 weeks of work",
    "Not ranked yet: reach, impact and effort are unanswered",
    "Helps a great deal for 12 weeks, but waits on #1",
  ]);
  await expect(page.locator(".fields-footer")).toContainText("4 features · 1 needs scoring · best value first within each impact");
  // The framework bar's map controls stay on the map.
  await expect(page.locator(".layout-menu")).toHaveCount(0);

  // Hovering a score explains it; Show the math adds the sum.
  await page.getByRole("button", { name: "Rank #2, 731 (score, 2 of 3). Why #2?" }).hover();
  const tip = page.getByRole("group", { name: "Why #2?" });
  await expect(tip).toContainText("It helps a great deal for 12 weeks of work. It waits until Usage-based billing ships.");
  await tip.getByRole("button", { name: "Show the math" }).click();
  await expect(tip.locator(".fields-tip-math")).toHaveText("3,900 × 3 × 75% ÷ 12 = 731");
  await page.keyboard.press("Escape");
  await expect(tip).toBeHidden();

  // A row selects its card.
  await rows(page).nth(1).locator(".fields-why").click();
  await expect(page.locator(".inspector-panel .panel-title")).toHaveText("Inline spec polls");
  await expect(page).toHaveURL(/card=F2/);
});

test("cells write to plan.md, and the ranks move with them", async ({ page }) => {
  await openFolder(page);
  await page.getByRole("button", { name: "All inputs" }).click();
  await expect(page.locator("thead th")).toHaveText(["Card", "Status", "People reached", "Helps each", "How sure", "Work", /Score/, "Why it ranks here"]);

  // Half the work for F2 lifts it above F4.
  await page.getByRole("button", { name: "Work for Inline spec polls: 12 weeks. Edit" }).click();
  const work = page.getByRole("textbox", { name: "Work for Inline spec polls" });
  await expect(work).toBeFocused();
  await work.fill("6");
  await work.press("Enter");
  await expect(rows(page).locator(".fields-name")).toHaveText(["Usage-based billing", "Inline spec polls", "SSO for enterprise admins", "Linear-ready engineering export"]);
  await expect(page.locator('[data-card-row="F2"] .fields-rank')).toHaveText("#2");
  await expect(page.locator('[data-card-row="F4"] .fields-rank')).toHaveText("#3");
  expect(await planText(page)).toBe(PLAN.replace("| 5500 | 1 | 80% | 12 |", "| 5500 | 1 | 80% | 6 |"));

  // Status from its menu.
  await page.getByRole("button", { name: "Status: Planned. Change the status of SSO for enterprise admins" }).click();
  await page.getByRole("menuitemradio", { name: "Active" }).click();
  await expect(page.locator('[data-card-row="F3"] .fields-status .status')).toHaveText("Active");
  expect(await planText(page)).toContain("| F3 | SSO for enterprise admins | active |");

  // Rename with F2.
  await page.locator('[data-select-card="F2"]').focus();
  await page.keyboard.press("F2");
  const name = page.getByRole("textbox", { name: "Card name" });
  await name.fill("Reader polls");
  await name.press("Enter");
  await expect(page.locator('[data-select-card="F2"]')).toHaveText("Reader polls");
  await expect(page.locator('[data-select-card="F2"]')).toBeFocused();

  // A new field becomes a column.
  await page.getByRole("button", { name: "Add field" }).click();
  await page.getByRole("textbox", { name: "Field name" }).fill("Team");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.locator("thead th").filter({ hasText: "Team" })).toBeVisible();
  expect((await planText(page)).split("\n").find((line) => line.startsWith("| id |"))).toMatch(/\| spec \| Team \|$/);
});

test("Score it asks the first question; group, sort and filter from the toolbar", async ({ page }) => {
  await page.goto("/app/?example=q3-product-strategy&lens=fields");
  await page.getByRole("button", { name: /^1 unscored/ }).click();
  await expect(page.locator(".inspector-panel .panel-title")).toHaveText("SSO for enterprise admins");
  await expect(page.locator(".inspector-panel").getByRole("tab", { name: "Score" })).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(".inspector-panel [data-answer-input]")).toBeFocused();

  await page.getByRole("button", { name: "Group: Impact" }).click();
  await page.getByRole("menuitemradio", { name: "Status" }).click();
  await expect(page.locator(".fields-group-name")).toHaveText(["Active", "Planned"]);
  await page.getByRole("button", { name: "Status: any", exact: true }).click();
  await page.getByRole("menuitemradio", { name: "Planned" }).click();
  await expect(page.locator(".fields-count")).toHaveText("3 of 4 features");
  await expect(rows(page)).toHaveCount(3);
  await page.getByRole("button", { name: "Sort: best value first" }).click();
  await page.getByRole("menuitemradio", { name: "Name, A to Z" }).click();
  await expect(rows(page).locator(".fields-name")).toHaveText(["Inline spec polls", "Linear-ready engineering export", "SSO for enterprise admins"]);

  // New feature adds one and opens its name in the inspector.
  await page.getByRole("button", { name: "Status: planned", exact: true }).click();
  await page.getByRole("menuitemradio", { name: "Any status" }).click();
  await page.getByRole("button", { name: "New feature" }).click();
  await expect(page.locator(".inspector-title-input")).toBeFocused();
  await expect(rows(page)).toHaveCount(5);
});
