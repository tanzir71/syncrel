// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { graphFromFolder } from "../../src/model/graph";
import { MissingPlanError, fetchPlanFolder, specPaths } from "../../src/sources/fetch-folder";
import { type SourceInfo, createStore, initialState } from "../../src/store/app-state";
import { frameworkWords } from "../../src/viewer/shell/framework-bar";
import { mountShell } from "../../src/viewer/shell/shell";
import { lensCounts, planPeople, timeAgo, typeCounts } from "../../src/viewer/shell/summary";
import { sourceLabel, syncDetail, syncSentence } from "../../src/viewer/shell/topbar";

const DIR = "public/examples/q3-product-strategy/.syncrel";
const read = (path: string): string => readFileSync(`${DIR}/${path}`, "utf8");
const Q3_FILES = {
  "plan.md": read("plan.md"),
  "log.md": read("log.md"),
  "review.md": read("review.md"),
  "rules.md": read("rules.md"),
  "specs/SR-14-usage-billing.md": read("specs/SR-14-usage-billing.md"),
};
const Q3 = graphFromFolder(Q3_FILES);

describe("shell summary", () => {
  it("counts cards, features, horizons, specs and tasks done for the lens tabs", () => {
    expect(lensCounts(Q3)).toEqual({ map: "12", fields: "4", roadmap: "5", spec: "1", progress: "47%" });
    const empty = graphFromFolder({ "plan.md": "---\nplan: Empty\nframework: rice\n---\n" });
    expect(lensCounts(empty)).toEqual({ map: "0", fields: "0", roadmap: "0", spec: "0", progress: "" });
  });

  it("counts each type for the legend and finds the people on the plan", () => {
    expect(typeCounts(Q3)).toEqual({ goal: 1, actor: 2, impact: 2, feature: 4, deliverable: 1, feedback: 1, note: 1 });
    expect(planPeople(Q3)).toEqual(["TZ"]);
  });

  it("says how long ago in short words", () => {
    const now = 1_000_000_000;
    expect(timeAgo(now, now)).toBe("just now");
    expect(timeAgo(now - 4_000, now)).toBe("4s ago");
    expect(timeAgo(now - 3 * 60_000, now)).toBe("3m ago");
    expect(timeAgo(now - 2 * 3_600_000, now)).toBe("2h ago");
    expect(timeAgo(now - 5 * 86_400_000, now)).toBe("5d ago");
    expect(timeAgo(now + 10_000, now)).toBe("just now");
  });

  it("words the sync pill and the source", () => {
    const now = 1_000_000_000;
    expect(syncSentence({ status: "watching", updatedAt: now - 4_000 }, now)).toBe("Watching .syncrel/ · updated 4s ago");
    expect(syncDetail({ status: "writing", updatedAt: now }, now)).toBe("");
    expect(syncSentence({ status: "writing", updatedAt: now }, now)).toBe("Your agent is writing…");
    expect(syncSentence({ status: "read-only", updatedAt: null }, now)).toBe("Read-only");
    expect(syncSentence({ status: "offline", updatedAt: now }, now)).toBe("Can't reach the folder");
    expect(syncSentence({ status: "example", updatedAt: null }, now)).toBe("Example plan · changes stay in this tab");
    expect(sourceLabel({ kind: "folder", repo: "acme-app", branch: "main", readOnly: false })).toBe("acme-app · main");
    expect(sourceLabel({ kind: "example", readOnly: true }, "acme-app")).toBe("acme-app");
    expect(sourceLabel(null)).toBe("");
  });

  it("names the framework in plain words", () => {
    expect(frameworkWords("rice")).toEqual({ name: "RICE", does: "ranks features by value for the effort" });
    expect(frameworkWords(null)).toEqual({ name: "None yet", does: "A framework adds scoring fields and a layout. Your cards stay when you switch." });
    expect(frameworkWords("none").name).toBe("None yet");
  });
});

describe("fetchPlanFolder", () => {
  const BASE = "https://example.test/examples/q3/.syncrel/";
  const served = (files: Record<string, string>, html = false) => {
    const asked: string[] = [];
    const fetcher = async (url: string) => {
      asked.push(url.slice(BASE.length));
      const text = files[url.slice(BASE.length)];
      if (text !== undefined) return new Response(text, { headers: { "content-type": "text/markdown" } });
      return html
        ? new Response("<!doctype html><title>App</title>", { headers: { "content-type": "text/html" } })
        : new Response("Not found", { status: 404 });
    };
    return { fetcher, asked };
  };

  it("reads plan.md, the specs it names, and the log, review and rules files", async () => {
    const { fetcher, asked } = served(Q3_FILES);
    expect(await fetchPlanFolder(BASE, fetcher)).toEqual(Q3_FILES);
    expect(asked[0]).toBe("plan.md");
    expect(asked).toContain("specs/SR-14-usage-billing.md");
  });

  it("skips missing files, including a host's HTML fallback page", async () => {
    for (const html of [false, true]) {
      const { fetcher } = served({ "plan.md": Q3_FILES["plan.md"] }, html);
      expect(await fetchPlanFolder(BASE, fetcher)).toEqual({ "plan.md": Q3_FILES["plan.md"] });
    }
  });

  it("fails clearly when there is no plan.md", async () => {
    const { fetcher } = served({}, true);
    await expect(fetchPlanFolder(BASE, fetcher)).rejects.toBeInstanceOf(MissingPlanError);
  });

  it("only follows spec paths inside specs/", () => {
    const plan = Q3_FILES["plan.md"]
      .replace("| $45k | | | | |", "| $45k | | | | ../secrets.md |")
      .replace("| $60k | | | | |", "| $60k | | | | specs/../x.md |");
    expect(plan).toContain("../secrets.md");
    expect(plan).toContain("specs/../x.md");
    expect(specPaths(Q3_FILES["plan.md"])).toEqual(["specs/SR-14-usage-billing.md"]);
    expect(specPaths(plan)).toEqual(["specs/SR-14-usage-billing.md"]);
  });
});

describe("shell", () => {
  let unmount: (() => void) | null = null;
  afterEach(() => {
    unmount?.();
    unmount = null;
    document.body.innerHTML = "";
  });

  const mount = () => {
    const root = document.createElement("div");
    document.body.append(root);
    const store = createStore(
      initialState({ graph: Q3, source: { kind: "example", readOnly: true }, sync: { status: "read-only", updatedAt: null } }),
    );
    unmount = mountShell(root, store);
    return { root, store };
  };

  it("shows the plan name, lens tabs with counts, the framework sentence and the legend", () => {
    const { root } = mount();
    expect(root.querySelector(".plan-name")?.textContent).toBe("Q3 product strategy");
    expect(root.querySelector(".plan-source")?.textContent).toBe("acme-app");
    const tabs = [...root.querySelectorAll('[role="tab"]')].map((tab) => tab.textContent?.replace(/\s+/g, " ").trim());
    expect(tabs).toEqual(["Map 12", "Fields 4", "Roadmap 5", "Spec 1", "Progress 47%"]);
    expect(root.querySelector(".framework-name")?.textContent).toBe("RICE");
    expect(root.querySelector(".framework-does")?.textContent).toBe("ranks features by value for the effort");
    expect(root.querySelectorAll(".legend .type-filter")).toHaveLength(7);
    expect(root.querySelector(".sync-state")?.textContent).toBe("Read-only");
    expect(document.title).toBe("Q3 product strategy · Syncrel");
  });

  it("offers a view link in the Share menu only for a plan that opens from a link", () => {
    const { root, store } = mount();
    const items = () => [...root.querySelectorAll("#share-menu .menu-item")].map((item) => item.textContent?.trim());
    expect(root.querySelector('[data-action="share-menu"]')?.getAttribute("aria-haspopup")).toBe("menu");
    expect(items()).toEqual(["Copy view link", "Copy Mermaid", "Export…"]);
    store.set({ source: { kind: "folder", readOnly: false } });
    expect(items()).toEqual(["Copy Mermaid", "Export…"]);
    expect(root.querySelector("#share-menu .menu-note")?.textContent).toBe(
      "View links need the plan on GitHub: push .syncrel/ to a public repo and open it from there. Until then, send an export.",
    );
    // Once copied, the button says so for a moment, out loud too.
    store.set({ copied: "mermaid" });
    expect(root.querySelector('[data-action="share-menu"]')?.textContent?.trim()).toBe("Mermaid copied");
    expect(root.querySelector('.share-menu [role="status"]')?.textContent).toBe("Mermaid copied.");
  });

  it("switches lenses by click and by arrow keys, and hides the outline off the map", () => {
    const { root, store } = mount();
    root.querySelector<HTMLElement>('[data-lens="fields"]')?.click();
    expect(store.get().lens).toBe("fields");
    expect(root.querySelector('[data-lens="fields"]')?.getAttribute("aria-selected")).toBe("true");
    expect(root.querySelector<HTMLElement>(".outline-panel")?.hidden).toBe(true);
    expect(root.querySelector("[data-lens-view]")?.getAttribute("data-lens-view")).toBe("fields");

    const tab = root.querySelector<HTMLElement>('[data-lens="fields"]') as HTMLElement;
    tab.focus();
    tab.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(store.get().lens).toBe("roadmap");
    expect(document.activeElement?.getAttribute("data-lens")).toBe("roadmap");
    (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
    expect(store.get().lens).toBe("map");
    expect(root.querySelector<HTMLElement>(".outline-panel")?.hidden).toBe(false);
  });

  it("toggles a type in the legend", () => {
    const { root, store } = mount();
    root.querySelector<HTMLElement>('.type-filter[data-type="note"]')?.click();
    expect(store.get().hidden).toEqual(["note"]);
    expect(root.querySelector('.type-filter[data-type="note"]')?.getAttribute("aria-pressed")).toBe("false");
    root.querySelector<HTMLElement>('.type-filter[data-type="note"]')?.click();
    expect(store.get().hidden).toEqual([]);
  });

  it("opens the layout menu and picks a layout", () => {
    const { root, store } = mount();
    const button = root.querySelector<HTMLElement>('[data-action="layout-menu"]') as HTMLElement;
    button.click();
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(root.querySelector<HTMLElement>("#layout-menu")?.hidden).toBe(false);
    root.querySelector<HTMLElement>('[data-layout="matrix"]')?.click();
    expect(store.get().layout).toBe("matrix");
    expect(root.querySelector("#layout-value")?.textContent).toBe("Score matrix");
    expect(root.querySelector<HTMLElement>("#layout-menu")?.hidden).toBe(true);
  });

  it("opens the plan menu and closes it with Escape", () => {
    const { root } = mount();
    const button = root.querySelector<HTMLElement>('[data-action="plan-menu"]') as HTMLElement;
    button.click();
    expect(root.querySelector<HTMLElement>("#plan-menu")?.hidden).toBe(false);
    expect(root.querySelector("#plan-menu")?.textContent).toContain("Open another plan");
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(root.querySelector<HTMLElement>("#plan-menu")?.hidden).toBe(true);
    expect(button.getAttribute("aria-expanded")).toBe("false");
  });
});

describe("read-only mode", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  const mountWith = (source: SourceInfo, canEditFolders: boolean) => {
    const root = document.createElement("div");
    document.body.append(root);
    const store = createStore(initialState({ graph: Q3, source, sync: { status: "read-only", updatedAt: null } }));
    const unmount = mountShell(root, store, { openPlan: () => {}, canEditFolders });
    return { root, unmount };
  };

  it("explains a GitHub plan and offers to open a folder in browsers that can edit", () => {
    const { root, unmount } = mountWith(
      { kind: "github", repo: "acme/acme-app", readOnly: true, readOnlyReason: "This plan is loaded from GitHub, so changes can't be saved here." },
      true,
    );
    const banner = root.querySelector<HTMLElement>(".read-only-banner") as HTMLElement;
    expect(banner.hidden).toBe(false);
    expect(banner.textContent?.replace(/\s+/g, " ").trim()).toBe(
      "Read-only This plan is loaded from GitHub, so changes can't be saved here. Open a folder to edit",
    );
    expect(root.querySelector(".shell")?.getAttribute("data-editable")).toBe("false");
    unmount();
  });

  it("says to open Chrome or Edge where the browser can only read", () => {
    const { root, unmount } = mountWith({ kind: "folder", repo: "acme-app", readOnly: true, readOnlyReason: "This browser can only read folders." }, false);
    expect(root.querySelector(".banner-hint")?.textContent).toBe("Open in Chrome or Edge to edit.");
    expect(root.querySelector(".banner-action")).toBeNull();
    unmount();
  });

  it("shows no banner for a folder that can be edited, or for an example", () => {
    for (const source of [
      { kind: "folder" as const, repo: "acme-app", readOnly: false },
      { kind: "example" as const, readOnly: false },
    ]) {
      const { root, unmount } = mountWith(source, true);
      expect(root.querySelector<HTMLElement>(".read-only-banner")?.hidden).toBe(true);
      expect(root.querySelector(".shell")?.getAttribute("data-editable")).toBe("true");
      unmount();
      document.body.innerHTML = "";
    }
  });
});
