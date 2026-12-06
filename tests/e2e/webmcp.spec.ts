import { readFileSync } from "node:fs";
import { type Page, expect, test } from "@playwright/test";
import { agentChange, agentLogEntry } from "../support/agent-change";
import { installFakeFolder } from "./support/fake-folder";

const read = (path: string): string => readFileSync(`public/examples/q3-product-strategy/.syncrel/${path}`, "utf8");
const PLAN = read("plan.md");
const LOG = read("log.md");
const FILES = { ".syncrel/plan.md": PLAN, ".syncrel/log.md": LOG, ".syncrel/review.md": read("review.md") };

type Folder = { __folder: { read(path: string): string | null; write(path: string, text: string): void } };
type Tools = { __tools: Record<string, { execute(input: Record<string, unknown>): Promise<{ content: { text: string }[]; isError?: boolean }> }> };

/** A browser with WebMCP: tools registered through navigator.modelContext land in window.__tools. */
const installModelContext = (page: Page) =>
  page.addInitScript(() => {
    const tools: Record<string, unknown> = {};
    (window as unknown as { __tools: typeof tools }).__tools = tools;
    Object.defineProperty(navigator, "modelContext", {
      value: { registerTool: (tool: { name: string }) => (tools[tool.name] = tool) },
      configurable: true,
    });
  });

const callTool = (page: Page, name: string, input: Record<string, unknown> = {}) =>
  page.evaluate(
    async ([name, input]) => {
      const result = await (window as unknown as Tools).__tools[name as string].execute(input as Record<string, unknown>);
      return { text: result.content[0].text, isError: result.isError === true };
    },
    [name, input] as const,
  );

const agentButton = (page: Page) => page.locator('[data-action="agent"]');

test("without navigator.modelContext the viewer registers nothing and loads no WebMCP code", async ({ page }) => {
  const chunks: string[] = [];
  page.on("request", (request) => chunks.push(request.url()));
  await page.goto("/app/?example=q3-product-strategy");
  await expect(page.getByRole("tab", { name: /^Map/ })).toHaveText("Map 12");
  expect(await page.evaluate(() => "modelContext" in navigator)).toBe(false);
  expect(chunks.filter((url) => /webmcp/i.test(url))).toEqual([]);
});

test("an agent in the browser reads the plan and reviews the changes through WebMCP", async ({ page }) => {
  await installModelContext(page);
  await installFakeFolder(page, "acme-app", FILES);
  await page.goto("/app/");
  await page.getByRole("button", { name: "Choose folder" }).click();
  await expect(page.getByRole("tab", { name: /^Map/ })).toHaveText("Map 12");
  await expect.poll(() => page.evaluate(() => Object.keys((window as unknown as Tools).__tools))).toEqual([
    "plan_read",
    "changes_list",
    "change_approve",
    "change_send_back",
  ]);

  const plan = await callTool(page, "plan_read");
  expect(plan.text).toContain("# Q3 product strategy");
  expect(plan.text).toContain("Other files: log.md, review.md");

  // The agent writes; the browser agent sees the same three changes the panel shows.
  await page.evaluate(
    ([plan, log]) => {
      (window as unknown as Folder).__folder.write(".syncrel/plan.md", plan);
      (window as unknown as Folder).__folder.write(".syncrel/log.md", log);
    },
    [agentChange(PLAN), agentLogEntry(LOG)],
  );
  await expect(agentButton(page)).toHaveAttribute("aria-label", "Claude Code: 3 changes since you looked");
  const changes = JSON.parse((await callTool(page, "changes_list")).text) as { key: string; title: string }[];
  expect(changes).toHaveLength(3);
  const deliverable = changes.find((change) => change.title === "New deliverable: Usage preview in admin console");
  const score = changes.find((change) => change.title.startsWith("Score: Linear-ready engineering export"));
  expect(deliverable && score).toBeTruthy();

  expect(await callTool(page, "change_approve", { keys: [deliverable?.key] })).toEqual({ text: "Approved 1 change.", isError: false });
  await expect(agentButton(page)).toHaveAttribute("aria-label", "Claude Code: 2 changes since you looked");

  expect(await callTool(page, "change_send_back", { keys: [score?.key], note: "Keep impact at 3 for finance teams" })).toEqual({
    text: "Sent back 1 change. The note is in review.md for the agent's next session.",
    isError: false,
  });
  const review = (await page.evaluate(() => (window as unknown as Folder).__folder.read(".syncrel/review.md"))) as string;
  expect(review.split("\n")[3]).toMatch(/ · F4 Linear-ready engineering export · Send back: Keep impact at 3 for finance teams\.$/);
  await expect(agentButton(page)).toHaveAttribute("aria-label", "Claude Code: 1 change since you looked");

  expect((await callTool(page, "change_approve")).text).toBe("Approved 1 change.");
  await expect(agentButton(page)).toHaveAttribute("aria-label", "Claude Code: nothing new since you looked");
});

test("on an example, WebMCP reads specs and finds nothing to review yet", async ({ page }) => {
  await installModelContext(page);
  await page.goto("/app/?example=q3-product-strategy");
  await expect(page.getByRole("tab", { name: /^Map/ })).toHaveText("Map 12");
  await expect.poll(() => page.evaluate(() => Object.keys((window as unknown as Tools).__tools).length)).toBe(4);
  expect((await callTool(page, "plan_read", { path: "specs/SR-14-usage-billing.md" })).text).toContain("Usage-based billing");
  expect(JSON.parse((await callTool(page, "changes_list")).text)).toEqual([]);
  expect(await callTool(page, "change_send_back", { note: "Why?" })).toEqual({ text: "Nothing to send back: there are no changes to review.", isError: false });
});
