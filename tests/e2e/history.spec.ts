import { readFileSync } from "node:fs";
import { type Page, expect, test } from "@playwright/test";
import { agentChange, agentLogEntry } from "../support/agent-change";
import { installFakeFolder } from "./support/fake-folder";

const read = (path: string): string => readFileSync(`public/examples/q3-product-strategy/.syncrel/${path}`, "utf8");
const PLAN = read("plan.md");
const LOG = read("log.md");
const HASH = "7be4100".padEnd(40, "a");
const GIT_LOG = `${"0".repeat(40)} ${HASH} Claude Code <agent@example.com> 1764950520 +0000\tcommit (initial): Marked Metered events API done\n`;
const GIT_CONFIG = '[core]\n\tbare = false\n[remote "origin"]\n\turl = git@github.com:acme/app.git\n';
const FILES = {
  ".syncrel/plan.md": PLAN,
  ".syncrel/log.md": LOG,
  ".syncrel/review.md": read("review.md"),
  ".git/logs/HEAD": GIT_LOG,
  ".git/config": GIT_CONFIG,
};

type Folder = { __folder: { read(path: string): string | null; write(path: string, text: string): void } };
const readFile = (page: Page, path: string) => page.evaluate((path) => (window as unknown as Folder).__folder.read(path), path);
const agentWrites = (page: Page) =>
  page.evaluate(
    ([plan, log]) => {
      (window as unknown as Folder).__folder.write(".syncrel/plan.md", plan);
      (window as unknown as Folder).__folder.write(".syncrel/log.md", log);
    },
    [agentChange(PLAN), agentLogEntry(LOG)],
  );

const panel = (page: Page) => page.getByRole("complementary", { name: "History" });
const banner = (page: Page) => page.getByRole("region", { name: "Comparing versions" });

test("history compares the plan with an earlier version and restores it", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await installFakeFolder(page, "acme-app", FILES);
  await page.goto("/app/");
  await page.getByRole("button", { name: "Choose folder" }).click();
  await expect(page.getByRole("tab", { name: /^Map/ })).toHaveText("Map 12");

  await agentWrites(page);
  await expect(page.getByRole("tab", { name: /^Map/ })).toHaveText("Map 13");

  // The sync pill opens the history in the inspector's place.
  const pill = page.locator('button[data-action="history"]');
  await pill.click();
  await expect(pill).toHaveAttribute("aria-expanded", "true");
  await expect(panel(page).getByRole("heading", { name: "History" })).toBeVisible();
  const rows = panel(page).locator(".history-row");
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(0)).toContainText("Claude Code");
  await expect(rows.nth(0)).toContainText("Viewing");
  await expect(rows.nth(0)).toContainText("Added a deliverable and a link, re-scored Linear-ready engineering export");
  await expect(rows.nth(1)).toContainText("The plan as Syncrel first saw it");
  // The commit links to GitHub.
  const commit = panel(page).getByRole("link", { name: "Commit 7be4100 on GitHub" });
  await expect(commit).toHaveAttribute("href", `https://github.com/acme/app/commit/${HASH}`);

  // Compare with the first version: the banner names both, the map marks what changed.
  await panel(page).getByRole("button", { name: /^Compare with .*The plan as Syncrel first saw it/ }).click();
  await expect(banner(page)).toContainText(/Comparing \d\d:\d\d with \d\d:\d\d 3 changes/);
  await expect(rows.nth(1)).toContainText("Compared with");
  await expect(page.locator('[data-card-slot="D2"]')).toHaveClass(/is-added/);
  await expect(page.locator('[data-card-slot="D2"] .compare-tag')).toHaveText("+ Added");
  await expect(page.locator('[data-card-slot="D2"] [data-card-id]')).toHaveAttribute("aria-label", /, added since \d\d:\d\d$/);
  await expect(page.locator('[data-card-slot="F4"] .compare-chip')).toHaveText(/Score\s*731\s*→ 488/);
  await expect(page.locator('[data-card-slot="G1"]')).toHaveClass(/is-same/);

  // Esc closes the panel and keeps the comparison; a second Esc goes back to now.
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  await expect(pill).toBeFocused();
  await expect(banner(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(banner(page)).toHaveCount(0);
  await expect(page.locator('[data-card-slot="G1"]')).not.toHaveClass(/is-same/);

  // Restore writes the first version back as a new change, and keeps the session log.
  await pill.click();
  await panel(page).getByRole("button", { name: /^Compare with .*The plan as Syncrel first saw it/ }).click();
  await banner(page).getByRole("button", { name: /^Restore/ }).click();
  await expect(banner(page)).toHaveCount(0);
  await expect.poll(() => readFile(page, ".syncrel/plan.md")).toBe(PLAN);
  expect(await readFile(page, ".syncrel/log.md")).toContain("## 2026-12-05 19:58 · Claude Code");
  await expect(page.getByRole("tab", { name: /^Map/ })).toHaveText("Map 12");
  await expect(rows).toHaveCount(4);
  await expect(rows.nth(0)).toContainText("You");
  await expect(rows.nth(0)).toContainText(/Restored \d\d:\d\d/);
  await expect(panel(page).locator(".history-status")).toHaveText(/Restored \d\d:\d\d\. It is now the newest version\./);
});

test("an example keeps its history in the tab", async ({ page }) => {
  await page.goto("/app/?example=q3-product-strategy");
  await page.locator('button[data-action="history"]').click();
  await expect(panel(page).locator(".history-row")).toHaveCount(1);
  await expect(panel(page).locator(".history-note")).toHaveText("Restoring puts the old version back as a new change. Changes to an example stay in this tab.");
});
