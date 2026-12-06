import { readFileSync } from "node:fs";
import { type Page, expect, test } from "@playwright/test";
import { installFakeFolder } from "./support/fake-folder";

const read = (path: string): string => readFileSync(`public/examples/q3-product-strategy/.syncrel/${path}`, "utf8");
const PLAN = read("plan.md");

type Folder = { __folder: { read(path: string): string | null; write(path: string, text: string): void } };
const planText = (page: Page) => page.evaluate(() => (window as unknown as Folder).__folder.read(".syncrel/plan.md") as string);
const writePlan = (page: Page, text: string) => page.evaluate((text) => (window as unknown as Folder).__folder.write(".syncrel/plan.md", text), text);

/** The lines an edit changed, when it kept the line count: "-old", "+new". */
const changedLines = (before: string, after: string): string[] => {
  const a = before.split("\n");
  const b = after.split("\n");
  expect(b).toHaveLength(a.length);
  return a.flatMap((line, index) => (line === b[index] ? [] : [`-${line}`, `+${b[index]}`]));
};

const openFolder = async (page: Page) => {
  await installFakeFolder(page, "acme-app", { ".syncrel/plan.md": PLAN, ".syncrel/log.md": read("log.md") });
  await page.goto("/app/");
  await page.getByRole("button", { name: "Choose folder" }).click();
  await expect(page.getByRole("tab", { name: /Map/ })).toHaveText("Map 12");
};

const selectInOutline = (page: Page, name: RegExp) => page.getByRole("tree", { name: "Plan" }).getByRole("treeitem", { name }).click();

test("editing a card in a folder writes one-line changes to plan.md", async ({ page }) => {
  await openFolder(page);
  await selectInOutline(page, /Inline spec polls/);
  const inspector = page.locator(".inspector-panel");
  await expect(inspector.locator(".panel-title")).toHaveText("Inline spec polls");

  // Status, by keyboard: the button opens its menu, arrows move, Enter picks.
  let before = await planText(page);
  await inspector.getByRole("button", { name: "Status: Planned. Change the status" }).focus();
  await page.keyboard.press("Enter");
  await expect(inspector.getByRole("menuitemradio", { name: "Planned" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(inspector.getByRole("button", { name: "Status: Active. Change the status" })).toBeVisible();
  expect(changedLines(before, await planText(page))).toEqual([
    "-| F2 | Inline spec polls | planned | later | | 5500 | 1 | 80% | 12 | $45k | | | | |",
    "+| F2 | Inline spec polls | active | later | | 5500 | 1 | 80% | 12 | $45k | | | | |",
  ]);
  await expect(inspector.locator(".inspector-source")).toContainText("by You, just now");

  // When.
  before = await planText(page);
  await inspector.getByRole("button", { name: "When: Later. Change when" }).click();
  await inspector.getByRole("menuitemradio", { name: "Next" }).click();
  await expect(inspector.getByRole("button", { name: "When: Next. Change when" })).toBeVisible();
  expect(changedLines(before, await planText(page))).toHaveLength(2);

  // An answer on the Score tab: Enter saves, and the score moves.
  before = await planText(page);
  await inspector.getByRole("button", { name: /^How many people will it reach\? .*Change the answer$/ }).click();
  const reach = inspector.getByRole("textbox", { name: "How many people will it reach?" });
  await expect(reach).toBeFocused();
  await expect(reach).toHaveValue("5500");
  await reach.fill("11000");
  await reach.press("Enter");
  await expect(inspector.locator(".score-big")).toHaveText("733");
  expect(changedLines(before, await planText(page))).toEqual([
    "-| F2 | Inline spec polls | active | next | | 5500 | 1 | 80% | 12 | $45k | | | | |",
    "+| F2 | Inline spec polls | active | next | | 11000 | 1 | 80% | 12 | $45k | | | | |",
  ]);

  // Escape leaves an answer as it was.
  await inspector.getByRole("button", { name: /^How much work is it\? .*Change the answer$/ }).click();
  await inspector.getByRole("textbox", { name: "How much work is it?" }).fill("1");
  await page.keyboard.press("Escape");
  await expect(inspector.getByRole("button", { name: /^How much work is it\? .*Change the answer$/ })).toBeFocused();
  expect(await planText(page)).toContain("| 11000 | 1 | 80% | 12 |");

  // Rename from the … menu: the map line and the table cell, nothing else.
  before = await planText(page);
  await inspector.getByRole("button", { name: "More actions for this card" }).click();
  await inspector.getByRole("menuitem", { name: "Rename" }).click();
  const name = inspector.getByRole("textbox", { name: "Card name" });
  await expect(name).toBeFocused();
  await name.fill("Inline polls");
  await name.press("Enter");
  await expect(inspector.locator(".panel-title")).toHaveText("Inline polls");
  await expect(page.locator('.entity-card[data-card-id="F2"]')).toContainText("Inline polls");
  expect(changedLines(before, await planText(page))).toEqual([
    '-  F2@{ shape: rect, label: "Inline spec polls" }',
    '+  F2@{ shape: rect, label: "Inline polls" }',
    "-| F2 | Inline spec polls | active | next | | 11000 | 1 | 80% | 12 | $45k | | | | |",
    "+| F2 | Inline polls | active | next | | 11000 | 1 | 80% | 12 | $45k | | | | |",
  ]);
});

test("the + handle adds a linked card ready to name; links and remove write through too", async ({ page }) => {
  await openFolder(page);
  await selectInOutline(page, /Usage-based billing/);
  const inspector = page.locator(".inspector-panel");

  // The handle offers what comes next for a feature; its letter picks one.
  const handle = page.getByRole("button", { name: "Add a card linked to Usage-based billing" });
  await handle.focus();
  await page.keyboard.press("Enter");
  const menu = page.getByRole("menu", { name: "Add linked card" });
  await expect(menu.getByRole("menuitem")).toHaveText(["Deliverablehands off toD", "Feedbacksignal fromF", "NoteannotatesN"]);
  await expect(menu).toContainText("Impact Mapping allows these next. Goals and actors are added from above.");
  await page.keyboard.press("d");

  const name = inspector.getByRole("textbox", { name: "Card name" });
  await expect(name).toBeFocused();
  await expect(name).toHaveValue("New deliverable");
  await page.keyboard.type("Usage export");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/card=D2/);
  await expect(page.getByRole("tab", { name: /Map/ })).toHaveText("Map 13");
  let plan = await planText(page);
  expect(plan).toContain('  D2@{ shape: hex, label: "Usage export" }');
  expect(plan).toContain("  F1 ==> D2");
  expect(plan).toContain("| D2 | Usage export | planned |");

  // Links: remove one, then link another from the form.
  await inspector.getByRole("tab", { name: /Links/ }).click();
  await inspector.getByRole("button", { name: "Remove the link: Handed off from Usage-based billing" }).click();
  await expect(inspector.getByRole("tabpanel")).toContainText("Not linked to anything yet.");
  expect(await planText(page)).not.toContain("F1 ==> D2");
  await inspector.getByRole("combobox", { name: "How this card connects" }).selectOption("Driven by");
  await inspector.getByRole("combobox", { name: "Card to link" }).selectOption("F4");
  await inspector.getByRole("button", { name: "Link", exact: true }).click();
  await expect(inspector.locator(".link-row")).toHaveText(["Driven byLinear-ready engineering export"]);
  expect(await planText(page)).toContain("  F4 --> D2");

  // Remove asks first, then takes the card, its links and its row out.
  await inspector.getByRole("button", { name: "More actions for this card" }).click();
  await inspector.getByRole("menuitem", { name: "Remove" }).click();
  await expect(inspector.getByRole("group")).toContainText("Remove D2 from plan.md? Its link goes with it.");
  await expect(inspector.getByRole("button", { name: "Cancel" })).toBeFocused();
  await inspector.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(page.locator(".inspector-empty")).toBeVisible();
  plan = await planText(page);
  expect(plan).toBe(PLAN);
});

test("a change made while the file changed underneath says it was not saved, and Retry saves it", async ({ page }) => {
  await openFolder(page);
  await selectInOutline(page, /Inline spec polls/);
  const inspector = page.locator(".inspector-panel");
  await inspector.getByRole("button", { name: "Status: Planned. Change the status" }).click();

  // The agent removes F2 while the menu is open.
  const withoutF2 = PLAN.split("\n")
    .filter((line) => !line.startsWith("  F2@") && !line.startsWith("| F2 |"))
    .map((line) => line.replace(" & F2", ""))
    .join("\n");
  await writePlan(page, withoutF2);
  await inspector.getByRole("menuitemradio", { name: "Done" }).click();
  const notice = page.getByRole("alert");
  await expect(notice).toContainText("plan.md changed while you were editing. Your change was not saved.");
  expect(await planText(page)).toBe(withoutF2);

  // The agent puts it back; Retry saves the change.
  await writePlan(page, PLAN);
  await notice.getByRole("button", { name: "Retry" }).click();
  await expect(notice).toBeHidden();
  expect(await planText(page)).toContain("| F2 | Inline spec polls | done |");
});
