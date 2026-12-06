import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { type Page, expect, test } from "@playwright/test";
import { agentChange, agentLogEntry } from "../support/agent-change";
import { installFakeFolder } from "./support/fake-folder";

// Accessibility pass (M12.2): every lens, panel and dialog is checked with axe against
// WCAG 2.1 A and AA, which includes 4.5:1 contrast for text on the workspace.

const read = (path: string): string => readFileSync(`public/examples/q3-product-strategy/.syncrel/${path}`, "utf8");
const PLAN = read("plan.md");
const LOG = read("log.md");
const GIT_LOG = `${"0".repeat(40)} ${"7be4100".padEnd(40, "a")} Claude Code <agent@example.com> 1764950520 +0000\tcommit (initial): Marked Metered events API done\n`;
const FILES = {
  ".syncrel/plan.md": PLAN,
  ".syncrel/log.md": LOG,
  ".syncrel/review.md": read("review.md"),
  ".git/logs/HEAD": GIT_LOG,
  ".git/config": '[core]\n\tbare = false\n[remote "origin"]\n\turl = git@github.com:acme/app.git\n',
};
const EMPTY = readFileSync("public/examples/empty/.syncrel/plan.md", "utf8");
const EXAMPLE = "/app/?example=q3-product-strategy";

type Folder = { __folder: { write(path: string, text: string): void } };
const agentWrites = (page: Page) =>
  page.evaluate(
    ([plan, log]) => {
      (window as unknown as Folder).__folder.write(".syncrel/plan.md", plan);
      (window as unknown as Folder).__folder.write(".syncrel/log.md", log);
    },
    [agentChange(PLAN), agentLogEntry(LOG)],
  );

const openFolder = async (page: Page, files: Record<string, string> = FILES) => {
  await installFakeFolder(page, "acme-app", files);
  await page.goto("/app/");
  await page.getByRole("button", { name: "Choose folder" }).click();
};

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const LABEL_IN_NAME = "label-content-name-mismatch";
// A card, and its row in the outline or its point in the score matrix, is named as a spoken summary: type, title,
// status, score. Its visible label is the title, which the name contains; the rest of what the
// card shows (field values, the score) is content, so these are left out of the label-in-name rule.
const CARD_SUMMARIES = [".entity-card", "[role=treeitem]", ".matrix-point", ".matrix-tray-item"];

/** One line per failing node, so a failure names the rule, the element and, for contrast, the colours. */
const audit = async (page: Page): Promise<string[]> => {
  const everything = await new AxeBuilder({ page }).withTags(TAGS).disableRules([LABEL_IN_NAME]).analyze();
  let labels = new AxeBuilder({ page }).withRules([LABEL_IN_NAME]);
  for (const selector of CARD_SUMMARIES) labels = labels.exclude(selector);
  const violations = [...everything.violations, ...(await labels.analyze()).violations];
  return violations.flatMap((violation) =>
    violation.nodes.map((node) => {
      const data = node.any.find((check) => check.data && typeof check.data === "object")?.data as
        | { fgColor?: string; bgColor?: string; contrastRatio?: number }
        | undefined;
      const colours = data?.contrastRatio ? ` ${data.fgColor} on ${data.bgColor} = ${data.contrastRatio}` : "";
      return `${violation.id}: ${node.target.join(" ")}${colours}`;
    }),
  );
};

const STATES: { name: string; open(page: Page): Promise<void> }[] = [
  { name: "the landing page", open: async (page) => void (await page.goto("/")) },
  {
    name: "the open dialog",
    open: async (page) => {
      await page.goto("/app/");
      await expect(page.getByRole("dialog", { name: "Open a plan" })).toBeVisible();
    },
  },
  {
    name: "the map with a card selected",
    open: async (page) => {
      await page.goto(`${EXAMPLE}&card=F1`);
      await expect(page.locator(".inspector-panel")).toContainText("Usage-based billing");
    },
  },
  {
    name: "the score matrix",
    open: async (page) => {
      await page.goto(EXAMPLE);
      await page.locator('[data-action="layout-menu"]').click();
      await page.getByRole("menuitemradio", { name: "Score matrix" }).click();
      await expect(page.getByRole("group", { name: /^Score matrix/ })).toBeVisible();
    },
  },
  {
    name: "a trace",
    open: async (page) => {
      await page.goto(`${EXAMPLE}&card=F1`);
      await page.locator(".map-canvas").focus();
      await page.keyboard.press("t");
      await page.getByRole("button", { name: "Pause" }).click();
    },
  },
  { name: "the fields lens", open: async (page) => void (await page.goto(`${EXAMPLE}&lens=fields`)) },
  { name: "the roadmap lens", open: async (page) => void (await page.goto(`${EXAMPLE}&lens=roadmap`)) },
  { name: "the spec lens", open: async (page) => void (await page.goto(`${EXAMPLE}&lens=spec&card=F1`)) },
  { name: "the progress lens", open: async (page) => void (await page.goto(`${EXAMPLE}&lens=progress`)) },
  {
    name: "search",
    open: async (page) => {
      await page.goto(EXAMPLE);
      await expect(page.getByRole("tab", { name: /^Map/ })).toHaveText("Map 12");
      await page.keyboard.press("Control+k");
      await page.getByRole("combobox", { name: "Find a card or a command" }).fill("bill");
    },
  },
  {
    name: "the framework guide",
    open: async (page) => {
      await page.goto(EXAMPLE);
      await page.locator(".framework-button").click();
      await expect(page.getByRole("dialog", { name: /Framework guide/ })).toBeVisible();
    },
  },
  {
    name: "the plan menu",
    open: async (page) => {
      await page.goto(EXAMPLE);
      await page.locator('[data-action="plan-menu"]').click();
      await expect(page.getByRole("menu", { name: "Plan" })).toBeVisible();
    },
  },
  {
    name: "the import and export dialog",
    open: async (page) => {
      await openFolder(page);
      await page.locator('[data-action="plan-menu"]').click();
      await page.getByRole("menuitem", { name: "Import and export…" }).click();
      await expect(page.getByRole("dialog", { name: "Import and export" })).toBeVisible();
    },
  },
  {
    name: "the agent's changes",
    open: async (page) => {
      await openFolder(page);
      await expect(page.getByRole("tab", { name: /^Map/ })).toHaveText("Map 12");
      await agentWrites(page);
      await expect(page.getByRole("complementary", { name: "Your agent" }).getByRole("heading", { name: "Claude Code" })).toBeVisible();
    },
  },
  {
    name: "the history",
    open: async (page) => {
      await openFolder(page);
      await expect(page.getByRole("tab", { name: /^Map/ })).toHaveText("Map 12");
      await agentWrites(page);
      await expect(page.getByRole("tab", { name: /^Map/ })).toHaveText("Map 13");
      await page.locator('button[data-action="history"]').click();
      await expect(page.getByRole("complementary", { name: "History" }).locator(".history-row")).toHaveCount(3);
    },
  },
  {
    name: "a comparison with an earlier version",
    open: async (page) => {
      await openFolder(page);
      await expect(page.getByRole("tab", { name: /^Map/ })).toHaveText("Map 12");
      await agentWrites(page);
      await expect(page.getByRole("tab", { name: /^Map/ })).toHaveText("Map 13");
      await page.locator('button[data-action="history"]').click();
      await page
        .getByRole("complementary", { name: "History" })
        .getByRole("button", { name: /^Compare with .*The plan as Syncrel first saw it/ })
        .click();
      await expect(page.getByRole("region", { name: "Comparing versions" })).toBeVisible();
    },
  },
  {
    name: "the checks",
    open: async (page) => {
      await page.goto(`${EXAMPLE}&lens=progress`);
      await page.getByRole("button", { name: /^Checks:/ }).click();
      await expect(page.getByRole("region", { name: "Checks", exact: true })).toBeVisible();
    },
  },
  {
    name: "the share menu",
    open: async (page) => {
      await page.goto(EXAMPLE);
      await page.locator('[data-action="share-menu"]').click();
      await expect(page.getByRole("menu", { name: "Share" })).toBeVisible();
    },
  },
  {
    name: "the second example",
    open: async (page) => {
      await page.goto("/app/?example=trailmark&card=F1");
      await expect(page.locator(".plan-name")).not.toBeEmpty();
    },
  },
  { name: "the component gallery", open: async (page) => void (await page.goto("/gallery/")) },
  {
    name: "the source view",
    open: async (page) => {
      await openFolder(page);
      await page.getByRole("button", { name: "Source" }).click();
      await expect(page.locator("#source-title")).toBeVisible();
    },
  },
  {
    name: "an empty plan",
    open: async (page) => {
      await openFolder(page, { ".syncrel/plan.md": EMPTY });
      await expect(page.locator(".start-card").getByRole("heading", { name: "What are you deciding?" })).toBeVisible();
    },
  },
];

for (const state of STATES) {
  test(`axe finds nothing in ${state.name}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await state.open(page);
    await page.waitForTimeout(200);
    expect(await audit(page)).toEqual([]);
  });
}

// ---------- Keyboard paths ----------

/** The focused element's accessible label or text, for readable failures. */
const focused = (page: Page) =>
  page.evaluate(() => {
    const element = document.activeElement as HTMLElement | null;
    return (element?.getAttribute("aria-label") ?? element?.textContent ?? "").replace(/\s+/g, " ").trim();
  });

test("the skip link is the first stop and moves focus past the bars to the plan", async ({ page }) => {
  await page.goto(EXAMPLE);
  await expect(page.getByRole("tab", { name: /^Map/ })).toHaveText("Map 12");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to the plan" });
  await expect(skip).toBeFocused();
  expect((await skip.boundingBox())?.width).toBeGreaterThan(40);
  await page.keyboard.press("Enter");
  await expect(page.locator("#workspace")).toBeFocused();
  await expect(page).toHaveURL(/example=q3-product-strategy$/);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("group", { name: "Map" })).toBeFocused();
});

test("Tab moves along the map row by row and brings each card into view", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(EXAMPLE);
  const canvas = page.locator(".map-canvas");
  await canvas.focus();
  for (let i = 0; i < 6; i += 1) await page.keyboard.press("=");
  const seen: { y: number; x: number }[] = [];
  for (let i = 0; i < 11; i += 1) {
    await page.keyboard.press("Tab");
    const card = page.locator(".entity-card:focus");
    await expect(card).toBeInViewport({ ratio: 1 });
    const box = await page.evaluate(() => {
      const card = document.activeElement?.closest("[data-card-slot]") as HTMLElement;
      const frame = document.querySelector(".map-canvas") as HTMLElement;
      const rect = card.getBoundingClientRect();
      const area = frame.getBoundingClientRect();
      return { x: Number.parseFloat(card.style.left), y: Number.parseFloat(card.style.top), inside: rect.left >= area.left && rect.right <= area.right && rect.top >= area.top && rect.bottom <= area.bottom, scrolled: frame.scrollLeft + frame.scrollTop };
    });
    expect(box.inside, await focused(page)).toBe(true);
    expect(box.scrolled).toBe(0);
    seen.push(box);
  }
  const inOrder = seen.every((at, i) => i === 0 || at.y > seen[i - 1].y || (at.y === seen[i - 1].y && at.x > seen[i - 1].x));
  expect(inOrder).toBe(true);
});

test("dialogs keep focus inside and give it back to what opened them", async ({ page }) => {
  await page.goto(EXAMPLE);
  // The framework guide: Tab cycles inside it, Escape returns to "How it works".
  const howItWorks = page.getByRole("button", { name: "How it works" });
  await howItWorks.focus();
  await page.keyboard.press("Enter");
  const guide = page.getByRole("dialog", { name: /Framework guide/ });
  await expect(guide).toBeVisible();
  for (let i = 0; i < 25; i += 1) {
    await page.keyboard.press(i % 5 === 4 ? "Shift+Tab" : "Tab");
    expect(await guide.evaluate((element) => element.contains(document.activeElement)), await focused(page)).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(guide).toBeHidden();
  await expect(howItWorks).toBeFocused();

  // A dialog opened from the plan menu gives focus back to the menu's button.
  const planButton = page.locator('[data-action="plan-menu"]');
  await planButton.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Open another plan" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Import and export" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Import and export" })).toBeHidden();
  await expect(planButton).toBeFocused();
});

for (const [name, path] of [
  ["map", `${EXAMPLE}&card=F1`],
  ["fields", `${EXAMPLE}&lens=fields`],
  ["roadmap", `${EXAMPLE}&lens=roadmap`],
  ["spec", `${EXAMPLE}&lens=spec&card=F1`],
  ["progress", `${EXAMPLE}&lens=progress`],
]) {
  test(`every Tab stop in the ${name} lens shows the focus ring`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("tab", { name: /^Map/ })).toHaveText("Map 12");
    const seen = new Set<string>();
    for (let i = 0; i < 80; i += 1) {
      await page.keyboard.press("Tab");
      const stop = await page.evaluate(() => {
        const element = document.activeElement as HTMLElement;
        if (!element || element === document.body) return null;
        const ringed = (node: Element | null): boolean => {
          if (!node) return false;
          const style = getComputedStyle(node);
          return (style.outlineStyle !== "none" && Number.parseFloat(style.outlineWidth) > 0) || style.boxShadow !== "none";
        };
        // A field without a ring of its own lends it to the box around it.
        const box = element.closest(".roadmap-capacity-box");
        const key = `${element.tagName}#${element.id}.${element.className}|${element.getAttribute("aria-label") ?? element.textContent?.trim().slice(0, 40)}`;
        return { key, ringed: ringed(element) || ringed(box) };
      });
      if (!stop) continue;
      if (seen.has(stop.key)) break;
      seen.add(stop.key);
      expect(stop.ringed, stop.key).toBe(true);
    }
    expect(seen.size).toBeGreaterThan(15);
  });
}
