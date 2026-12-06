import { readFileSync } from "node:fs";
import { type Page, expect, test } from "@playwright/test";
import { installFakeFolder } from "./support/fake-folder";

const read = (path: string): string => readFileSync(`public/examples/q3-product-strategy/.syncrel/${path}`, "utf8");

type Folder = { __folder: { read(path: string): string | null } };
const fileText = (page: Page, path: string) => page.evaluate((name) => (window as unknown as Folder).__folder.read(name), path);
const lensTab = (page: Page, name: string) => page.getByRole("tablist", { name: "Views of the plan" }).getByRole("tab", { name: new RegExp(`^${name}`) });

test("the progress lens shows phases, the task under way, what comes next and the session log", async ({ page }) => {
  await page.goto("/app/?example=q3-product-strategy&lens=progress");
  await expect(page.locator(".progress-toolbar")).toContainText("7 of 15 tasks");
  await expect(page.locator(".progress-toolbar")).toContainText("Checks: 6 passed, 1 warning");
  await expect(page.locator(".inspector-panel")).toBeHidden();
  await expect(page.locator(".progress-task.is-current")).toContainText("2.4 Invoice line items");
  await expect(page.getByRole("region", { name: "Working on now" })).toContainText("Tiers prorate when a plan changes mid-cycle");
  await expect(page.getByRole("region", { name: "Up next" }).locator(".progress-row")).toHaveText([/2\.5\s*Admin usage preview/, /3\.1\s*Export schema\s*after phase 2/]);
  await expect(page.getByRole("region", { name: "Session log" }).locator(".progress-entry-author")).toHaveText(["Claude Code", "Claude Code", "Codex", "You"]);

  // Phases open from the keyboard.
  const first = page.getByRole("button", { name: /Metering foundation/ });
  await first.focus();
  await page.keyboard.press("Enter");
  await expect(first).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#progress-phase-1 .progress-task")).toHaveCount(4);

  // The spec link opens the card's spec.
  await page.getByRole("button", { name: "Spec SR-14" }).click();
  await expect(page.locator(".spec-title")).toHaveText("Usage-based billing");
  await expect(page).toHaveURL(/lens=spec/);
  await expect(page).toHaveURL(/card=F1/);
});

test("answering a question adds a note to review.md for the agent", async ({ page }) => {
  await installFakeFolder(page, "acme-app", {
    ".syncrel/plan.md": read("plan.md"),
    ".syncrel/log.md": read("log.md"),
    ".syncrel/rules.md": read("rules.md"),
  });
  await page.goto("/app/");
  await page.getByRole("button", { name: "Choose folder" }).click();
  await lensTab(page, "Progress").click();

  const question = page.getByRole("region", { name: "Round partial units up or down?" });
  await expect(question).toContainText("Waiting on you");
  // There is no review.md yet: answering makes it.
  expect(await fileText(page, ".syncrel/review.md")).toBeNull();
  await question.getByRole("button", { name: "Answer in your own words" }).click();
  const answer = question.getByLabel("Your answer");
  await expect(answer).toBeFocused();
  await answer.fill("Round up, and show the exact usage on the invoice");
  await page.keyboard.press("Control+Enter");
  await expect(question).toContainText(`You answered "Round up, and show the exact usage on the invoice". It's in review.md for your agent's next step.`);

  const review = (await fileText(page, ".syncrel/review.md")) as string;
  expect(review).toMatch(/^# Review notes\n/);
  expect(review).toMatch(/\n- \[ \] \d{4}-\d{2}-\d{2} \d{2}:\d{2} · Question 2\.4 · Answer: Round up, and show the exact usage on the invoice\.\n$/);
  // The plan itself doesn't change: the agent marks the question answered.
  expect(await fileText(page, ".syncrel/plan.md")).toBe(read("plan.md"));
});

test("checks open in the log's place, and asking about one adds a note to review.md", async ({ page }) => {
  await installFakeFolder(page, "acme-app", {
    ".syncrel/plan.md": read("plan.md"),
    ".syncrel/log.md": read("log.md"),
    ".syncrel/rules.md": read("rules.md"),
    ".syncrel/review.md": read("review.md"),
    ".syncrel/specs/SR-14-usage-billing.md": read("specs/SR-14-usage-billing.md"),
  });
  await page.goto("/app/");
  await page.getByRole("button", { name: "Choose folder" }).click();
  await lensTab(page, "Progress").click();

  const toggle = page.getByRole("button", { name: "Checks: 6 passed, 1 warning" });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  const checks = page.getByRole("region", { name: "Checks", exact: true });
  await expect(checks).toContainText(/Last run \d\d:\d\d, when the plan opened/);
  await expect(checks.locator(".checks-counts")).toHaveText("6 passed 1 warning 0 failing");
  const problem = checks.getByRole("list", { name: "To fix" }).getByRole("listitem").first();
  await expect(problem.getByRole("heading")).toHaveText("Warning: Every feature has a score");
  await expect(checks.getByRole("region", { name: "Passed" }).getByRole("listitem")).toHaveCount(6);
  await expect(checks.getByRole("region", { name: "Where checks run" })).toContainText("Rules live in .syncrel/rules.md");

  await problem.getByRole("button", { name: "Ask the agent" }).click();
  await expect(problem.locator(".checks-asked")).toHaveText("Asked. The note is in review.md for the next session.");
  await expect(problem.locator(".checks-asked")).toBeFocused();
  await expect(checks).toContainText(/when review\.md changed/);
  const review = (await fileText(page, ".syncrel/review.md")) as string;
  expect(review).toMatch(/\n- \[ \] \d{4}-\d{2}-\d{2} \d{2}:\d{2} · F3 SSO for enterprise admins · Check: Every feature has a score\. SSO for enterprise admins/);

  // Esc goes back to the session log; Open card shows the card on the map.
  await page.keyboard.press("Escape");
  await expect(toggle).toBeFocused();
  await expect(page.getByRole("region", { name: "Session log" })).toBeVisible();
  await toggle.click();
  await checks.getByRole("button", { name: "Open card" }).click();
  await expect(lensTab(page, "Map")).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveURL(/card=F3/);
});
