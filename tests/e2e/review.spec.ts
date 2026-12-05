import { readFileSync } from "node:fs";
import { type Page, expect, test } from "@playwright/test";
import { agentChange, agentLogEntry } from "../support/agent-change";
import { installFakeFolder } from "./support/fake-folder";

const read = (path: string): string => readFileSync(`public/examples/q3-product-strategy/.syncrel/${path}`, "utf8");
const PLAN = read("plan.md");
const LOG = read("log.md");
const FILES = { ".syncrel/plan.md": PLAN, ".syncrel/log.md": LOG, ".syncrel/review.md": read("review.md") };

type Folder = { __folder: { read(path: string): string | null; write(path: string, text: string): void } };
const readFile = (page: Page, path: string) => page.evaluate((path) => (window as unknown as Folder).__folder.read(path), path);
/** The agent's change from screen 09: a new deliverable, its link, and a lower impact for the export. */
const agentWrites = (page: Page) =>
  page.evaluate(
    ([plan, log]) => {
      (window as unknown as Folder).__folder.write(".syncrel/plan.md", plan);
      (window as unknown as Folder).__folder.write(".syncrel/log.md", log);
    },
    [agentChange(PLAN), agentLogEntry(LOG)],
  );

const openFolder = async (page: Page) => {
  await page.goto("/app/");
  await page.getByRole("button", { name: "Choose folder" }).click();
  await expect(page.getByRole("tab", { name: /^Map/ })).toHaveText("Map 12");
};

const agentButton = (page: Page) => page.locator('[data-action="agent"]');
const panel = (page: Page) => page.getByRole("complementary", { name: "Your agent" });
const row = (page: Page, title: RegExp) => panel(page).getByRole("listitem").filter({ hasText: title });

test("the agent's changes are marked until the person looks at them", async ({ page }) => {
  await installFakeFolder(page, "acme-app", FILES);
  await openFolder(page);
  await expect(agentButton(page)).toHaveAttribute("aria-label", "Claude Code: nothing new since you looked");

  await agentWrites(page);
  await expect(agentButton(page)).toHaveAttribute("aria-label", "Claude Code: 3 changes since you looked");
  // The panel opens by itself for the first change, in the inspector's place.
  await expect(panel(page).getByRole("heading", { name: "Claude Code" })).toBeVisible();
  await expect(panel(page)).toContainText("You asked · 19:58");
  await expect(panel(page).locator(".agent-writes")).toContainText("plan.md · added a deliverable and a link, re-scored Linear-ready engineering export");
  await expect(panel(page).locator("#agent-changes-label")).toHaveText("Changed since you looked 3");
  await expect(page.getByRole("button", { name: /^Deliverable: Usage preview in admin console.*new from your agent/ })).toBeVisible();
  await expect(page.locator('[data-card-slot="F4"] .review-chip')).toHaveText("731488");
  await expect(page.locator('g.edge.is-new[data-link-id^="F1"]')).toHaveCount(1);

  // Looks good on the new deliverable: its marks go, the row says Approved.
  await row(page, /New deliverable/).getByRole("button", { name: /^Looks good/ }).click();
  await expect(row(page, /New deliverable/)).toContainText("Approved");
  await expect(page.locator('[data-card-slot="D2"]')).not.toHaveClass(/is-new/);
  await expect(page.locator('[data-card-slot="D2"] [data-card-id]')).not.toHaveAttribute("aria-label", /new from your agent/);
  await expect(agentButton(page)).toHaveAttribute("aria-label", "Claude Code: 2 changes since you looked");

  // Send back the re-score with a note: it goes to review.md for the agent.
  await row(page, /Score: Linear-ready/).getByRole("button", { name: /^Send back/ }).click();
  const note = panel(page).getByRole("textbox", { name: "Your note to the agent" });
  await expect(note).toBeFocused();
  await note.fill("Keep impact at 3 for finance teams");
  await note.press("Control+Enter");
  await expect(row(page, /Score: Linear-ready/)).toContainText("Sent back · in review.md");
  const review = (await readFile(page, ".syncrel/review.md")) as string;
  expect(review.split("\n")[3]).toMatch(/^- \[ \] \d{4}-\d\d-\d\d \d\d:\d\d · F4 Linear-ready engineering export · Send back: Keep impact at 3 for finance teams\.$/);
  expect(review.split("\n").slice(4).join("\n")).toBe(read("review.md").split("\n").slice(3).join("\n"));
  await expect(page.locator('[data-card-slot="F4"] .review-chip')).toHaveCount(0);

  // Approve all takes the last one.
  await panel(page).getByRole("button", { name: "Approve all 1" }).click();
  await expect(panel(page).locator("#agent-changes-label")).toHaveText("All caught up");
  await expect(panel(page).locator("#agent-changes-label")).toBeFocused();
  await expect(agentButton(page)).toHaveAttribute("aria-label", "Claude Code: nothing new since you looked");
  await expect(page.locator(".review-mark")).toHaveCount(0);

  // Choosing a card on the map shows it in the inspector; the agent button brings the panel back.
  await page.getByRole("tree", { name: "Plan" }).getByRole("treeitem", { name: /Inline spec polls/ }).click();
  await expect(panel(page)).toHaveCount(0);
  await expect(agentButton(page)).toHaveAttribute("aria-pressed", "false");
  await agentButton(page).click();
  await expect(panel(page).locator("#agent-changes-label")).toHaveText("All caught up");
});

test("the last-seen snapshot outlives a reload, and the person's own edits are not listed", async ({ page }) => {
  await installFakeFolder(page, "acme-app", FILES);
  await openFolder(page);
  // The person's own card is theirs: nothing to look at.
  await page.getByRole("toolbar", { name: "Tools" }).getByRole("button", { name: "Add a note" }).click();
  await expect(page.getByRole("textbox", { name: "Card name" })).toBeFocused();
  await page.keyboard.type("Check the export pricing");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("tab", { name: /^Map/ })).toHaveText("Map 13");
  await expect(agentButton(page)).toHaveAttribute("aria-label", "Claude Code: nothing new since you looked");
  // The note is added as "New note" and renamed in a second write: wait for the rename to be saved,
  // in plan.md and in the last-seen snapshot, before the reload.
  await expect.poll(async () => (await readFile(page, ".syncrel/plan.md")) ?? "").toContain("Check the export pricing");
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          new Promise<string>((resolve) => {
            const open = indexedDB.open("syncrel-viewer");
            open.onerror = () => resolve("");
            open.onsuccess = () => {
              const request = open.result.transaction("seen").objectStore("seen").getAll();
              request.onsuccess = () => resolve(JSON.stringify(request.result));
              request.onerror = () => resolve("");
            };
          }),
      ),
    )
    .toContain("Check the export pricing");

  // The page reloads with the folder as it first was: the note the person added is gone.
  await page.reload();
  await page.getByRole("button", { name: "Choose folder" }).click();
  await expect(agentButton(page)).toHaveAttribute("aria-label", "Claude Code: 1 change since you looked");
  // The panel opens by itself when the plan opens with changes.
  await expect(agentButton(page)).toHaveAttribute("aria-pressed", "true");
  await expect(panel(page).getByRole("listitem")).toHaveText([/Removed note: Check the export pricing/]);
});
