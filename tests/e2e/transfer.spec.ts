import { readFileSync } from "node:fs";
import { type Page, expect, test } from "@playwright/test";
import { installFakeFolder } from "./support/fake-folder";

const read = (path: string): string => readFileSync(`public/examples/q3-product-strategy/.syncrel/${path}`, "utf8");
const PLAN = read("plan.md");
const FILES = {
  ".syncrel/plan.md": PLAN,
  ".syncrel/log.md": read("log.md"),
  ".syncrel/review.md": read("review.md"),
  ".syncrel/specs/SR-14-usage-billing.md": read("specs/SR-14-usage-billing.md"),
};
const MERMAID = 'flowchart TD\n  X["Usage-based billing"] ==> Y{{"Usage preview in admin console"}}\n  Y --> Z["Seat-based add-on"]\n  %% Y status=active\n';

type Folder = { __folder: { read(path: string): string | null } };
const readFile = (page: Page, path: string) => page.evaluate((path) => (window as unknown as Folder).__folder.read(path), path);
const dialog = (page: Page) => page.getByRole("dialog", { name: "Import and export" });
const banner = (page: Page) => page.getByRole("region", { name: "Bringing in" });

const openFolder = async (page: Page) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await installFakeFolder(page, "acme-app", FILES);
  await page.goto("/app/");
  await page.getByRole("button", { name: "Choose folder" }).click();
  await expect(page.getByRole("tab", { name: /^Map/ })).toHaveText("Map 12");
};

const openDialog = async (page: Page) => {
  await page.locator('[data-action="plan-menu"]').click();
  await page.getByRole("menuitem", { name: "Import and export…" }).click();
  await expect(dialog(page)).toBeVisible();
};

test("Mermaid pasted in is reviewed on the map, then saved as one change", async ({ page }) => {
  await openFolder(page);
  await openDialog(page);
  await expect(dialog(page).getByRole("heading", { name: "Bring in" })).toBeVisible();
  await expect(dialog(page).getByRole("heading", { name: "Take out" })).toBeVisible();
  await expect(dialog(page)).toContainText("Every import is kept as a version, so you can undo it from History.");

  await dialog(page).getByRole("button", { name: "Paste" }).click();
  const box = dialog(page).getByRole("textbox", { name: "Mermaid to bring in" });
  await expect(box).toBeFocused();
  await box.fill(MERMAID);
  await dialog(page).getByRole("button", { name: "Bring in" }).click();

  // The dialog closes; the map shows what would change, and nothing is written yet.
  await expect(dialog(page)).toHaveCount(0);
  await expect(banner(page)).toContainText("Bringing in Pasted Mermaid 4 changes, not saved yet");
  await expect(page.locator('[data-card-slot="D2"]')).toHaveClass(/is-added/);
  await expect(page.locator('[data-card-slot="F5"] .compare-tag')).toHaveText("+ Added");
  // The view makes room for what is brought in.
  await expect(page.locator('[data-card-slot="F5"]')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('[data-card-slot="D2"]')).toBeInViewport({ ratio: 1 });
  expect(await readFile(page, ".syncrel/plan.md")).toBe(PLAN);

  await banner(page).getByRole("button", { name: "Save to plan" }).click();
  await expect(banner(page)).toHaveCount(0);
  await expect(page.getByRole("tab", { name: /^Map/ })).toHaveText("Map 14");
  const plan = (await readFile(page, ".syncrel/plan.md")) ?? "";
  expect(plan).toContain('D2@{ shape: hex, label: "Usage preview in admin console" }');
  expect(plan).toContain("  F1 ==> D2");
  expect(plan).toMatch(/\| D2 \| Usage preview in admin console \| active \|/);

  // One version in History, and one step for Undo.
  await page.locator('button[data-action="history"]').click();
  await expect(page.getByRole("complementary", { name: "History" }).locator(".history-row").first()).toContainText("Imported Pasted Mermaid");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect.poll(() => readFile(page, ".syncrel/plan.md")).toBe(PLAN);
});

test("a spreadsheet can be cancelled, and a dropped file is brought in", async ({ page }) => {
  await openFolder(page);
  await openDialog(page);
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), dialog(page).getByRole("button", { name: "Choose file" }).nth(1).click()]);
  await chooser.setFiles({ name: "ideas.csv", mimeType: "text/csv", buffer: Buffer.from("Name,Type,Reach\nPartner portal,feature,300\n") });
  await expect(banner(page)).toContainText("Bringing in ideas.csv 1 change, not saved yet");
  // Esc cancels, and nothing was written.
  await page.keyboard.press("Escape");
  await expect(banner(page)).toHaveCount(0);
  expect(await readFile(page, ".syncrel/plan.md")).toBe(PLAN);

  // A markdown file dropped on the plan goes straight to review.
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.items.add(new File(["## Pricing page\n- [ ] Draft copy\n- [x] Pick tiers\n"], "TODO.md", { type: "text/markdown" }));
    window.dispatchEvent(new DragEvent("drop", { dataTransfer: data, bubbles: true, cancelable: true }));
  });
  await expect(banner(page)).toContainText("Bringing in TODO.md 1 change, not saved yet");
  await banner(page).getByRole("button", { name: "Save to plan" }).click();
  await expect.poll(async () => (await readFile(page, ".syncrel/plan.md")) ?? "").toContain("### 5 Pricing page\n- [ ] 5.1 Draft copy\n- [x] 5.2 Pick tiers");
});

test("a file that can't be read says why in the dialog", async ({ page }) => {
  await openFolder(page);
  await openDialog(page);
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), dialog(page).getByRole("button", { name: "Choose file" }).first().click()]);
  await chooser.setFiles({ name: "notes.md", mimeType: "text/markdown", buffer: Buffer.from("# Notes\n\nJust prose.\n") });
  await expect(dialog(page).getByRole("status")).toHaveText("notes.md has no checklists or tables, so there was nothing to bring in.");
});

test("exports are written straight to disk", async ({ page }) => {
  await page.goto("/app/?example=q3-product-strategy");
  await openDialog(page);
  for (const [button, file] of [
    [0, "q3-product-strategy-syncrel.zip"],
    [1, "q3-product-strategy.csv"],
    [2, "q3-product-strategy.graph.json"],
  ] as const) {
    const [download] = await Promise.all([page.waitForEvent("download"), dialog(page).getByRole("button", { name: "Download" }).nth(button).click()]);
    expect(download.suggestedFilename()).toBe(file);
  }
  const [svg] = await Promise.all([page.waitForEvent("download"), dialog(page).getByRole("button", { name: "SVG" }).click()]);
  expect(svg.suggestedFilename()).toBe("q3-product-strategy-map.svg");
  const text = readFileSync(await svg.path(), "utf8");
  expect(text.startsWith("<svg")).toBe(true);
  expect(text).toContain("Expand enterprise revenue");

  // The image is of the lens on screen.
  await dialog(page).getByRole("button", { name: "Done" }).click();
  await page.getByRole("tab", { name: /^Fields/ }).click();
  await openDialog(page);
  const [fields] = await Promise.all([page.waitForEvent("download"), dialog(page).getByRole("button", { name: "SVG" }).click()]);
  expect(fields.suggestedFilename()).toBe("q3-product-strategy-fields.svg");
  const table = readFileSync(await fields.path(), "utf8");
  expect(table).toContain("Why it ranks here");
  expect(table).toContain("Linear-ready engineering export");

  await page.evaluate(() => {
    (window as unknown as { copied: string }).copied = "";
    Object.defineProperty(navigator, "clipboard", { value: { writeText: async (value: string) => void ((window as unknown as { copied: string }).copied = value) } });
  });
  await dialog(page).getByRole("button", { name: "Copy" }).click();
  await expect(dialog(page).getByRole("status")).toHaveText("Copied the map as Mermaid, with each card's fields as comments.");
  expect(await page.evaluate(() => (window as unknown as { copied: string }).copied)).toContain("%% F1 status=active horizon=now");
});

test("a read-only plan can still be taken out, but nothing can be brought in", async ({ page }) => {
  await page.goto("/app/");
  await expect(page.getByRole("dialog", { name: "Open a plan" })).toBeVisible();
  await page.evaluate((text) => {
    const data = new DataTransfer();
    data.items.add(new File([text], "plan.md"));
    for (const type of ["dragenter", "dragover", "drop"]) window.dispatchEvent(new DragEvent(type, { dataTransfer: data, bubbles: true, cancelable: true }));
  }, PLAN);
  await expect(page.locator(".sync-state")).toHaveText("Read-only");
  await openDialog(page);
  await expect(dialog(page).getByRole("button", { name: "Paste" })).toBeDisabled();
  await expect(dialog(page).getByRole("button", { name: "Enter URL" })).toBeDisabled();
  await expect(dialog(page)).toContainText("This plan is read-only here, so nothing can be brought in. Exports still work.");
  await expect(dialog(page).getByRole("button", { name: "Download" }).first()).toBeEnabled();
  await dialog(page).getByRole("button", { name: "Done" }).click();
  await expect(dialog(page)).toHaveCount(0);
});

test("the Share menu copies a view link or the map as Mermaid, and opens the exports", async ({ page }) => {
  await page.goto("/app/?example=q3-product-strategy&lens=roadmap");
  await page.evaluate(() => {
    (window as unknown as { copied: string }).copied = "";
    Object.defineProperty(navigator, "clipboard", { value: { writeText: async (value: string) => void ((window as unknown as { copied: string }).copied = value) } });
  });
  const copied = () => page.evaluate(() => (window as unknown as { copied: string }).copied);
  const shareButton = page.locator('[data-action="share-menu"]');
  const menu = page.getByRole("menu", { name: "Share" });

  await shareButton.click();
  await menu.getByRole("menuitem", { name: "Copy view link" }).click();
  await expect(shareButton).toHaveText("Link copied");
  await expect(shareButton).toBeFocused();
  expect(await copied()).toMatch(/\/app\/\?example=q3-product-strategy&lens=roadmap/);
  await expect(shareButton).toHaveText("Share");

  // From the keyboard: the menu opens on its first item.
  await shareButton.press("Enter");
  await expect(menu.getByRole("menuitem").first()).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(shareButton).toHaveText("Mermaid copied");
  expect(await copied()).toContain("%% F1 status=active horizon=now");

  await shareButton.click();
  await menu.getByRole("menuitem", { name: "Export…" }).click();
  await expect(dialog(page)).toBeVisible();
});

test("a local folder's Share menu says how to get a view link", async ({ page }) => {
  await openFolder(page);
  await page.locator('[data-action="share-menu"]').click();
  const menu = page.getByRole("menu", { name: "Share" });
  await expect(menu).toContainText("View links need the plan on GitHub");
  await expect(menu.getByRole("menuitem")).toHaveText(["Copy Mermaid", "Export…"]);
});
