import { readFileSync } from "node:fs";
import { type Page, expect, test } from "@playwright/test";
import { installFakeFolder } from "./support/fake-folder";

const read = (path: string): string => readFileSync(`public/examples/q3-product-strategy/.syncrel/${path}`, "utf8");
const PLAN = read("plan.md");

type Folder = { __folder: { read(path: string): string | null } };
const planText = (page: Page) => page.evaluate(() => (window as unknown as Folder).__folder.read(".syncrel/plan.md") as string);
const lensTab = (page: Page, name: string) => page.getByRole("tablist", { name: "Views of the plan" }).getByRole("tab", { name: new RegExp(`^${name}`) });
const cell = (page: Page, lane: string, horizon: string) => page.locator(`[data-lane-row="${lane}"] [data-horizon="${horizon}"]`);
const card = (page: Page, id: string) => page.locator(`.roadmap-card[data-card-id="${id}"]`);

const openFolder = async (page: Page) => {
  await installFakeFolder(page, "acme-app", { ".syncrel/plan.md": PLAN, ".syncrel/log.md": read("log.md") });
  await page.goto("/app/");
  await page.getByRole("button", { name: "Choose folder" }).click();
  await lensTab(page, "Roadmap").click();
};

test("the roadmap shows Now, Next and Later by impact, with loads and the blocker check", async ({ page }) => {
  await page.goto("/app/?example=q3-product-strategy&lens=roadmap");
  const board = page.getByRole("table", { name: "Roadmap" });
  await expect(board).toBeVisible();
  // The board uses the whole width until a card is chosen.
  await expect(page.locator(".inspector-panel")).toBeHidden();
  await expect(page.locator(".roadmap-horizon-name")).toHaveText(["Now", "Next", "Later"]);
  await expect(page.locator(".roadmap-load > [aria-hidden]")).toHaveText(["24 / 40 pw", "12 / 40 pw", "12 / 40 pw"]);
  await expect(page.locator(".roadmap-lane-name")).toHaveText(["Faster self-serve upgrades", "Predictable invoices"]);
  await expect(cell(page, "impact:I1", "now").locator(".roadmap-card")).toHaveCount(2);
  await expect(cell(page, "impact:I1", "next")).toHaveText("Drag a card here to plan it for next");
  await expect(page.locator(".roadmap-link")).toHaveCount(1);
  await expect(page.locator(".roadmap-link-label")).toHaveText("Blocks");
  await expect(page.locator(".roadmap-check")).toHaveText(/Sequenced after its blocker/);

  // Choosing a card opens the inspector beside the board.
  await card(page, "F4").click();
  await expect(page.locator(".inspector-panel .panel-title")).toHaveText("Linear-ready engineering export");
  await page.keyboard.press("Escape");
  await expect(page.locator(".inspector-panel")).toBeHidden();
});

test("dragging a card to another horizon writes its horizon, and the check follows", async ({ page }) => {
  await openFolder(page);
  // F4 dragged into Now, beside its blocker: the check turns into a warning.
  await card(page, "F4").dragTo(cell(page, "impact:I2", "now"));
  await expect(cell(page, "impact:I2", "now").locator(".roadmap-card")).toHaveCount(1);
  expect(await planText(page)).toBe(PLAN.replace("| F4 | Linear-ready engineering export | planned | next |", "| F4 | Linear-ready engineering export | planned | now |"));
  await expect(page.locator(".roadmap-check")).toHaveText(/Same horizon as its blocker/);
  await expect(page.locator(".roadmap-load > [aria-hidden]").first()).toHaveText("36 / 40 pw");

  // Alt and the right arrow move it back to Next from the keyboard.
  await card(page, "F4").focus();
  await page.keyboard.press("Alt+ArrowRight");
  await expect(cell(page, "impact:I2", "next").locator(".roadmap-card")).toHaveCount(1);
  await expect(card(page, "F4")).toBeFocused();
  await expect(page.locator(".roadmap-check")).toHaveText(/Sequenced after its blocker/);

  // Capacity is one line in the frontmatter.
  const capacity = page.getByRole("spinbutton");
  await capacity.fill("20");
  await capacity.press("Enter");
  await expect(page.locator('.roadmap-horizon[data-horizon="now"]')).toHaveClass(/is-over/);
  expect(await planText(page)).toContain("\ncapacity: 20\n");
});
