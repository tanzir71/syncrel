import { readFileSync } from "node:fs";
import { type Page, expect, test } from "@playwright/test";
import { installFakeFolder } from "./support/fake-folder";

const read = (path: string): string => readFileSync(`public/examples/q3-product-strategy/.syncrel/${path}`, "utf8");
const PLAN = read("plan.md");

type Folder = { __folder: { read(path: string): string | null; write(path: string, text: string): void } };
const planText = (page: Page) => page.evaluate(() => (window as unknown as Folder).__folder.read(".syncrel/plan.md") as string);
const writePlan = (page: Page, text: string) => page.evaluate((text) => (window as unknown as Folder).__folder.write(".syncrel/plan.md", text), text);
const mapCount = (page: Page) => page.getByRole("tablist", { name: "Views of the plan" }).getByRole("tab", { name: /Map/ });
const lensTab = (page: Page, name: string) => page.getByRole("tablist", { name: "Views of the plan" }).getByRole("tab", { name: new RegExp(`^${name}`) });

test("the dock adds cards by type; undo and redo put plan.md back exactly", async ({ page }) => {
  await installFakeFolder(page, "acme-app", { ".syncrel/plan.md": PLAN, ".syncrel/log.md": read("log.md") });
  await page.goto("/app/");
  await page.getByRole("button", { name: "Choose folder" }).click();
  await page.getByRole("tree", { name: "Plan" }).getByRole("treeitem", { name: /Usage-based billing/ }).click();

  const dock = page.getByRole("toolbar", { name: "Tools" });
  await expect(dock.getByRole("button", { name: "Select" })).toHaveAttribute("aria-pressed", "true");
  await expect(dock.getByRole("button", { name: "Undo" })).toBeDisabled();

  // A deliverable comes next for a feature, so it arrives linked, ready to name.
  await dock.getByRole("button", { name: "Add a deliverable" }).click();
  const inspector = page.locator(".inspector-panel");
  await expect(inspector.getByRole("textbox", { name: "Card name" })).toBeFocused();
  await page.keyboard.type("Export bundle");
  await page.keyboard.press("Enter");
  await expect(mapCount(page)).toHaveText("Map 13");
  let plan = await planText(page);
  expect(plan).toContain('D2@{ shape: hex, label: "Export bundle" }');
  expect(plan).toContain("F1 ==> D2");

  // Undo takes back the name, then the card; redo brings the card back.
  await dock.getByRole("button", { name: "Undo" }).click();
  await expect(inspector.locator(".panel-title")).toHaveText("New deliverable");
  await page.keyboard.press("Control+z");
  await expect(mapCount(page)).toHaveText("Map 12");
  await expect(page.locator(".inspector-empty")).toBeVisible();
  expect(await planText(page)).toBe(PLAN);
  await page.keyboard.press("Control+Shift+z");
  await expect(mapCount(page)).toHaveText("Map 13");
  await expect(dock.getByRole("button", { name: "Redo" })).toBeEnabled();

  // N adds the type used last; with nothing selected it stands on its own.
  await page.locator(".map-canvas").focus();
  await page.keyboard.press("n");
  const name = inspector.getByRole("textbox", { name: "Card name" });
  await expect(name).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(mapCount(page)).toHaveText("Map 14");
  expect(await planText(page)).toContain('D3@{ shape: hex, label: "New deliverable" }');
  expect(await planText(page)).not.toContain("==> D3");

  // Undo never overwrites what the agent wrote since: it says so instead.
  plan = await planText(page);
  await writePlan(page, plan.replace("| F2 | Inline spec polls | planned |", "| F2 | Inline spec polls | active |"));
  await page.locator(".map-canvas").focus();
  await page.keyboard.press("Control+z");
  await expect(page.getByRole("alert")).toContainText("plan.md changed since your last edit, so Undo would overwrite those changes. Nothing was changed.");
  await expect(page.getByRole("alert").getByRole("button", { name: "Retry" })).toHaveCount(0);
  expect(await planText(page)).toContain("| F2 | Inline spec polls | active |");
});

test("connect links two cards; L, the hand, Esc and the lens keys work from the keyboard", async ({ page }) => {
  await page.goto("/app/?example=q3-product-strategy&card=F2");
  const dock = page.getByRole("toolbar", { name: "Tools" });
  const hint = page.locator(".map-hint");
  await page.locator(".map-canvas").focus();

  // L starts a link from the selected card; Enter on another card finishes it.
  await page.keyboard.press("l");
  await expect(dock.getByRole("button", { name: "Connect two cards" })).toHaveAttribute("aria-pressed", "true");
  await expect(hint).toHaveText("Choose the card to link Inline spec polls to. Esc stops.");
  await page.locator('.entity-card[data-card-id="F4"]').focus();
  await page.keyboard.press("Enter");
  await expect(hint).toBeHidden();
  await expect(dock.getByRole("button", { name: "Select" })).toHaveAttribute("aria-pressed", "true");
  const inspector = page.locator(".inspector-panel");
  await inspector.getByRole("tab", { name: /Links/ }).click();
  await expect(inspector.locator(".link-row")).toContainText(["DrivesLinear-ready engineering export"]);

  // Esc leaves a tool; the hand moves the map and does not select.
  await page.locator(".map-canvas").focus();
  await page.keyboard.press("l");
  await expect(hint).toHaveText("Choose the card to link Inline spec polls to. Esc stops.");
  await page.keyboard.press("Escape");
  await expect(hint).toBeHidden();
  await dock.getByRole("button", { name: "Hand" }).click();
  await expect(page.locator(".map-canvas")).toHaveClass(/is-hand/);
  await page.locator('.entity-card[data-card-id="F2"]').click();
  await expect(page).toHaveURL(/card=F2/);
  await page.keyboard.press("Escape");
  await expect(dock.getByRole("button", { name: "Select" })).toHaveAttribute("aria-pressed", "true");

  // The toolbar is one tab stop; arrows move along it.
  await dock.getByRole("button", { name: "Select" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(dock.getByRole("button", { name: "Hand" })).toBeFocused();

  // 1 to 5 switch lenses; S opens the selected card's spec; Esc clears the selection.
  await page.locator(".map-canvas").focus();
  await page.keyboard.press("2");
  await expect(lensTab(page, "Fields")).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("1");
  await expect(lensTab(page, "Map")).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("s");
  await expect(lensTab(page, "Spec")).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Escape");
  await expect(page).not.toHaveURL(/card=/);
});

test("Ctrl+K finds a card or a command", async ({ page }) => {
  await page.goto("/app/?example=q3-product-strategy");
  await expect(mapCount(page)).toHaveText("Map 12");
  await page.keyboard.press("Control+k");
  const search = page.getByRole("dialog", { name: "Search" });
  const input = search.getByRole("combobox", { name: "Find a card or a command" });
  await expect(input).toBeFocused();
  await input.fill("metered");
  await expect(search.getByRole("option").first()).toHaveAccessibleName("Deliverable: Metered events API, D1");
  await page.keyboard.press("Enter");
  await expect(search).toBeHidden();
  await expect(page).toHaveURL(/card=D1/);

  // Commands: the top bar's Search button opens it too.
  await page.getByRole("button", { name: /^Search/ }).click();
  await input.fill("roadmap");
  await expect(search.getByRole("option")).toHaveText(["Go to Roadmap"]);
  await page.keyboard.press("Enter");
  await expect(lensTab(page, "Roadmap")).toHaveAttribute("aria-selected", "true");

  await page.keyboard.press("Control+k");
  await input.fill("zzz");
  await expect(search).toContainText("Nothing matches “zzz”.");
  await page.keyboard.press("Escape");
  await expect(search).toBeHidden();
});
