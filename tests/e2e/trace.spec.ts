import { type Page, expect, test } from "@playwright/test";

const bar = (page: Page) => page.getByRole("group", { name: "Trace playback" });
const title = (page: Page) => page.locator(".inspector-panel .panel-title");

test("T traces a card's path from its goal to what ships, step by step", async ({ page }) => {
  await page.goto("/app/?example=q3-product-strategy&card=F1");
  await page.locator(".map-canvas").focus();
  await page.keyboard.press("t");

  // The trace starts at the goal and plays; the playback bar takes the dock's place.
  const playback = bar(page);
  await expect(playback).toBeVisible();
  await expect(playback.locator(".trace-step")).toHaveText("Step 1 of 5 · Goal");
  await expect(page.getByRole("toolbar", { name: "Tools" })).toBeHidden();
  await expect(page.locator("[data-card-slot].is-traced")).toHaveCount(5);
  await expect(page.locator(".trace-badge")).toHaveText(["1", "2", "3", "4", "5"]);
  await expect(page.locator(".trace-why")).toContainText("Why this card exists");
  await expect(page.locator(".trace-why .trace-why-name.tone-goal")).toBeVisible();

  // Playing moves on by itself, and the inspector follows the step.
  await expect(playback.locator(".trace-step")).toHaveText("Step 2 of 5 · Actor", { timeout: 6000 });
  await expect(title(page)).toHaveText("Enterprise admins");
  await playback.getByRole("button", { name: "Pause" }).click();
  await expect(playback.getByRole("button", { name: "Play" })).toBeVisible();

  // Next and Back step through the path.
  await playback.getByRole("button", { name: "Next" }).click();
  await expect(playback.locator(".trace-step")).toHaveText("Step 3 of 5 · Impact");
  await expect(title(page)).toHaveText("Faster self-serve upgrades");
  await expect(page.locator(".trace-badge.is-current")).toHaveText("3");
  await playback.getByRole("button", { name: "Back" }).click();
  await expect(playback.locator(".trace-step")).toHaveText("Step 2 of 5 · Actor");
  await expect(playback.locator(".trace-segment.is-done")).toHaveCount(2);

  // Esc leaves the trace and brings the dock back; the card stays selected.
  await page.keyboard.press("Escape");
  await expect(playback).toBeHidden();
  await expect(page.locator(".trace-badge")).toHaveCount(0);
  await expect(page.locator("[data-card-slot].is-traced")).toHaveCount(0);
  await expect(page.getByRole("toolbar", { name: "Tools" })).toBeVisible();
  await expect(title(page)).toHaveText("Enterprise admins");
});

test("choosing a card off the path ends the trace, and the inspector menu starts one", async ({ page }) => {
  await page.goto("/app/?example=q3-product-strategy&card=D1");
  const inspector = page.locator(".inspector-panel");
  await inspector.getByRole("button", { name: "More" }).click();
  await page.getByRole("menuitem", { name: /Trace its path/ }).click();

  const playback = bar(page);
  await expect(playback.locator(".trace-step")).toHaveText("Step 1 of 5 · Goal");
  await playback.getByRole("button", { name: "Pause" }).click();
  await expect(playback.locator(".trace-sentence")).toHaveText("It starts with the goal: expand enterprise revenue.");

  // The last step disables Next; Play from there starts again at the goal.
  for (let step = 0; step < 4; step += 1) await playback.getByRole("button", { name: "Next" }).click();
  await expect(playback.locator(".trace-step")).toHaveText("Step 5 of 5 · Deliverable");
  await expect(playback.getByRole("button", { name: "Next" })).toBeDisabled();
  await playback.getByRole("button", { name: "Play" }).click();
  await expect(playback.locator(".trace-step")).toHaveText("Step 1 of 5 · Goal");
  await playback.getByRole("button", { name: "Pause" }).click();

  // F4 is off this path: choosing it ends the trace.
  await page.locator('.map-card[data-card-id="F4"]').click();
  await expect(playback).toBeHidden();
  await expect(title(page)).toHaveText("Linear-ready engineering export");
});
