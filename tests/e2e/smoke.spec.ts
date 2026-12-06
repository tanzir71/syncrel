import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

// The smoke suite: one quick pass over every route the site serves, then screenshot baselines of
// the main screens.
//
// Each route must load with no script errors and no missing files. The baselines live in
// tests/e2e/__screenshots__/, one set per platform. When a screen changes on purpose, look at the
// diff Playwright reports, then refresh them with `npx playwright test smoke --update-snapshots`.
// On a platform with no baselines yet, the first run writes them and fails once.

const EXAMPLE = "/app/?example=q3-product-strategy";

/** Collects script errors, console errors and failed or missing files while a page loads. */
const watch = (page: Page): (() => void) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("response", (response) => {
    if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
  });
  page.on("requestfailed", (request) => problems.push(`failed ${request.url()}`));
  return () => expect(problems).toEqual([]);
};

const tab = (page: Page, name: RegExp) => page.getByRole("tablist", { name: "Views of the plan" }).getByRole("tab", { name });

const ROUTES: { path: string; ready: (page: Page) => Promise<void> }[] = [
  {
    path: "/",
    ready: async (page) => {
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your agent plans. You watch and steer.");
    },
  },
  {
    path: "/app/",
    ready: async (page) => {
      await expect(page.getByRole("dialog", { name: "Open a plan" })).toBeVisible();
    },
  },
  {
    path: EXAMPLE,
    ready: async (page) => {
      await expect(page.locator(".plan-name")).toHaveText("Q3 product strategy");
      await expect(page.locator(".map-card")).toHaveCount(12);
    },
  },
  ...(["fields", "roadmap", "spec", "progress"] as const).map((lens) => ({
    path: `${EXAMPLE}&lens=${lens}`,
    ready: async (page: Page) => {
      await expect(tab(page, new RegExp(lens, "i"))).toHaveAttribute("aria-selected", "true");
    },
  })),
  {
    path: `${EXAMPLE}&card=F1`,
    ready: async (page) => {
      await expect(page.locator(".inspector-title")).toHaveText("Usage-based billing");
    },
  },
  {
    path: "/app/?example=trailmark",
    ready: async (page) => {
      await expect(page.locator(".plan-name")).toBeVisible();
      await expect(page.locator(".map-card").first()).toBeVisible();
    },
  },
  {
    path: "/app/?example=empty",
    ready: async (page) => {
      await expect(page.locator(".start-card")).toBeVisible();
    },
  },
  {
    path: "/gallery/",
    ready: async (page) => {
      await expect(page.getByRole("heading", { level: 1, name: "Foundations" })).toBeVisible();
    },
  },
];

for (const route of ROUTES) {
  test(`${route.path} loads with no errors and no missing files`, async ({ page }) => {
    const assertClean = watch(page);
    await page.goto(route.path);
    await route.ready(page);
    await page.waitForLoadState("networkidle");
    assertClean();
  });
}

test("the built pages link their files relatively, so they also work under /syncrel/ on Pages", () => {
  for (const file of ["dist/index.html", "dist/app/index.html", "dist/gallery/index.html"]) {
    const html = readFileSync(file, "utf8");
    const rooted = [...html.matchAll(/\s(?:src|href)="(\/[^"]*)"/g)].map((match) => `${file}: ${match[1]}`);
    expect(rooted).toEqual([]);
  }
});

test.describe("screenshot baselines", () => {
  // Fixed time, zone and motion, so "4h ago" and the hero never move between runs.
  test.use({ viewport: { width: 1440, height: 900 }, timezoneId: "UTC", locale: "en-US", contextOptions: { reducedMotion: "reduce" } });

  const SHOTS: { name: string; path: string; ready: (page: Page) => Promise<void> }[] = [
    { name: "landing", path: "/", ready: ROUTES[0].ready },
    { name: "open-a-plan", path: "/app/", ready: ROUTES[1].ready },
    {
      name: "map",
      path: `${EXAMPLE}&card=F1`,
      ready: async (page) => {
        await expect(page.locator(".map-card")).toHaveCount(12);
        await expect(page.locator(".inspector-title")).toHaveText("Usage-based billing");
      },
    },
    {
      name: "fields",
      path: `${EXAMPLE}&lens=fields`,
      ready: async (page) => {
        await expect(tab(page, /Fields/)).toHaveAttribute("aria-selected", "true");
      },
    },
    {
      name: "roadmap",
      path: `${EXAMPLE}&lens=roadmap`,
      ready: async (page) => {
        await expect(tab(page, /Roadmap/)).toHaveAttribute("aria-selected", "true");
      },
    },
    {
      name: "spec",
      path: `${EXAMPLE}&lens=spec&card=F1`,
      ready: async (page) => {
        await expect(tab(page, /Spec/)).toHaveAttribute("aria-selected", "true");
      },
    },
    {
      name: "progress",
      path: `${EXAMPLE}&lens=progress`,
      ready: async (page) => {
        await expect(tab(page, /Progress/)).toHaveAttribute("aria-selected", "true");
      },
    },
  ];

  for (const shot of SHOTS) {
    test(`${shot.name} matches its baseline`, async ({ page }) => {
      await page.clock.setFixedTime(new Date("2026-12-05T21:00:00Z"));
      await page.goto(shot.path);
      await shot.ready(page);
      await page.waitForLoadState("networkidle");
      await page.evaluate(() => document.fonts.ready);
      await expect(page).toHaveScreenshot(`${shot.name}.png`, {
        mask: [page.locator(".build-stamp")],
        maxDiffPixelRatio: 0.002,
      });
    });
  }
});
