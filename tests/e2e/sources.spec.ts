import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { installFakeFolder } from "./support/fake-folder";

const EXAMPLES = "public/examples";
const read = (path: string): string => readFileSync(`${EXAMPLES}/${path}`, "utf8");
const Q3 = {
  "plan.md": read("q3-product-strategy/.syncrel/plan.md"),
  "log.md": read("q3-product-strategy/.syncrel/log.md"),
  "specs/SR-14-usage-billing.md": read("q3-product-strategy/.syncrel/specs/SR-14-usage-billing.md"),
};

test("a public GitHub repo loads read-only from raw files", async ({ page }) => {
  const asked: string[] = [];
  await page.route("https://raw.githubusercontent.com/**", (route) => {
    const url = route.request().url();
    asked.push(url);
    const path = Object.keys(Q3).find((name) => url.endsWith(`/acme/acme-app/main/.syncrel/${name}`));
    return path ? route.fulfill({ body: Q3[path as keyof typeof Q3], contentType: "text/plain" }) : route.fulfill({ status: 404, body: "" });
  });
  await page.goto("/app/?src=gh:acme/acme-app@main");
  await expect(page.locator(".plan-name")).toHaveText("Q3 product strategy");
  await expect(page.locator(".plan-source")).toHaveText("acme/acme-app · main");
  await expect(page.locator(".sync-state")).toHaveText("Read-only");
  await expect(page.getByRole("tab", { name: /Spec/ })).toHaveText("Spec 1");
  const banner = page.getByRole("note", { name: "Read-only" });
  await expect(banner).toContainText("This plan is loaded from GitHub, so changes can't be saved here.");
  await banner.getByRole("button", { name: "Open a folder to edit" }).click();
  await expect(page.getByRole("dialog", { name: "Open a plan" })).toBeVisible();
  expect(asked.every((url) => url.startsWith("https://raw.githubusercontent.com/acme/acme-app/main/.syncrel/"))).toBe(true);
});

test("a bad source in the link says so in plain words", async ({ page }) => {
  await page.goto("/app/?src=gh:not-a-repo");
  await expect(page.getByRole("heading", { name: "Couldn't open the plan" })).toBeVisible();
  await expect(page.locator(".workspace")).toContainText("That GitHub address isn't valid. Use gh:owner/repo.");
  await page.goto("/app/?example=missing");
  await expect(page.locator(".workspace")).toContainText("There is no example plan called missing.");
});

test("dropping a PLAN.md or a Mermaid file opens it read-only", async ({ page }) => {
  await page.goto("/app/");
  await expect(page.getByRole("dialog", { name: "Open a plan" })).toBeVisible();
  const drop = (name: string, text: string) =>
    page.evaluate(
      ({ name, text }) => {
        const data = new DataTransfer();
        data.items.add(new File([text], name));
        for (const type of ["dragenter", "dragover", "drop"]) {
          window.dispatchEvent(new DragEvent(type, { dataTransfer: data, bubbles: true, cancelable: true }));
        }
      },
      { name, text },
    );

  await drop("PLAN.md", read("trailmark/.syncrel/plan.md"));
  await expect(page.getByRole("dialog", { name: "Open a plan" })).toBeHidden();
  await expect(page.locator(".plan-name")).toHaveText("Trailmark v2");
  await expect(page.locator(".sync-state")).toHaveText("Read-only");
  await expect(page.getByRole("note", { name: "Read-only" })).toContainText("Dropped files are a copy, so changes can't be saved.");

  await drop("billing-flow.mmd", "flowchart TD\n  G1@{ shape: circle, label: \"Grow revenue\" }\n  F1[Meter usage]\n  G1 --> F1\n");
  await expect(page.locator(".plan-name")).toHaveText("billing-flow");
  await expect(page.getByRole("tab", { name: /Map/ })).toHaveText("Map 2");
});

test("choosing a repo folder opens its .syncrel plan for editing", async ({ page }) => {
  await installFakeFolder(page, "acme-app", {
    ".git/HEAD": "ref: refs/heads/main\n",
    ".syncrel/plan.md": Q3["plan.md"],
    ".syncrel/log.md": Q3["log.md"],
    ".syncrel/specs/SR-14-usage-billing.md": Q3["specs/SR-14-usage-billing.md"],
    "README.md": "# acme-app\n",
  });
  await page.goto("/app/");
  await page.getByRole("button", { name: "Choose folder" }).click();
  await expect(page.locator(".plan-name")).toHaveText("Q3 product strategy");
  await expect(page.locator(".plan-source")).toHaveText("acme-app · main");
  await expect(page.locator(".sync-state")).toHaveText("Watching");
  await expect(page.getByRole("note", { name: "Read-only" })).toBeHidden();
  await expect(page).toHaveURL(/\/app\/$/);
});

test("a local folder keeps up with the agent's writes", async ({ page }) => {
  await installFakeFolder(page, "acme-app", { ".syncrel/plan.md": Q3["plan.md"], ".syncrel/log.md": Q3["log.md"] });
  await page.goto("/app/");
  await page.getByRole("button", { name: "Choose folder" }).click();
  await expect(page.getByRole("tab", { name: /Map/ })).toHaveText("Map 12");
  const write = (path: string, text: string) =>
    page.evaluate(({ path, text }) => (window as unknown as { __folder: { write(p: string, t: string): void } }).__folder.write(path, text), {
      path,
      text,
    });
  const remove = (path: string) =>
    page.evaluate((path) => (window as unknown as { __folder: { remove(p: string): void } }).__folder.remove(path), path);

  // One edit shows within 2 seconds.
  const withF5 = Q3["plan.md"].replace("  F1 --x F4\n", '  F5@{ shape: rect, label: "Seat caps" }\n  F1 --x F4\n');
  await write(".syncrel/plan.md", withF5);
  await expect(page.getByRole("tab", { name: /Map/ })).toHaveText("Map 13", { timeout: 2000 });
  await expect(page.locator(".sync-state")).toHaveText("Watching");

  // Several writes close together: the agent is writing, until things settle.
  await write(".syncrel/log.md", `${Q3["log.md"]}\n## 2026-12-05 20:10 · Claude Code\n- Added seat caps\n`);
  await expect(page.locator(".sync-state")).toHaveText("Your agent is writing…", { timeout: 2000 });
  await expect(page.locator(".sync-state")).toHaveText("Watching", { timeout: 5000 });

  // The folder goes away and comes back.
  await remove(".syncrel/plan.md");
  await expect(page.locator(".sync-state")).toHaveText("Can't reach the folder", { timeout: 2000 });
  await expect(page.getByRole("tab", { name: /Map/ })).toHaveText("Map 13");
  await write(".syncrel/plan.md", Q3["plan.md"]);
  await expect(page.getByRole("tab", { name: /Map/ })).toHaveText("Map 12", { timeout: 2000 });
  await expect(page.locator(".sync-state")).not.toHaveText("Can't reach the folder");
});
