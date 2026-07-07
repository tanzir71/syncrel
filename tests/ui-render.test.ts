import { describe, expect, it } from "vitest";
// @ts-expect-error This browser app does not ship Node types; Vitest still runs this contract in Node.
import { readFileSync } from "node:fs";
import {
  renderBottomToolbar,
  renderCommandBar,
  renderFrameworkWelcome,
  renderShell,
  accessModeFromUrl,
  emptyCanvasClickEffect,
  shouldKeepToolPanelOnCanvasClick,
  tutorialCardPosition,
  workspaceUrlForRoom,
  workspaceShareLink,
} from "../src/ui/app";
import { renderFrameworkLibrary } from "../src/ui/framework-library";
import {
  bindBootErrorActions,
  bootRoomNameFromHref,
  freshWorkspaceHref,
  renderBootError,
  renderBootScreen,
} from "../src/ui/boot";
import { landingSnapshotUrl, landingWorkspaceUrl, renderLandingPage } from "../src/ui/landing";
import { renderSettingsPanel } from "../src/ui/dialogs";
import { layoutMapEntities, renderSpatialMap } from "../src/ui/spatial-map";
import { renderRelationInspector } from "../src/ui/relation-inspector";
import { renderRoadmapLens } from "../src/ui/roadmap-lens";
import { renderStructuralGrid, sortGridEntities } from "../src/ui/structural-grid";
import { renderSpecEditor } from "../src/ui/spec-editor";
import { createSeedState } from "../src/data/seed";
import type { SyncrelState } from "../src/domain/types";

const sourceText = (path: string): string =>
  readFileSync(new URL(path, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const styles = (): string => sourceText("../src/styles.css");
const appSource = (): string => sourceText("../src/ui/app.ts");
const landingSource = (): string => sourceText("../src/ui/landing.ts");
const indexSource = (): string => sourceText("../index.html");
const packageSource = (): { version: string } => JSON.parse(sourceText("../package.json")) as { version: string };
const viteSource = (): string => sourceText("../vite.config.ts");
const vitestSource = (): string => sourceText("../vitest.config.ts");
const faviconSource = (): string => sourceText("../public/favicon.svg");
const visibleWords = (html: string): string[] =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&[a-z0-9#]+;/gi, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
const pngDimensions = (path: string): { width: number; height: number } => {
  const bytes = readFileSync(new URL(path, import.meta.url));
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20),
  };
};
const faviconBrandParts = (): string[] => Array.from(
  faviconSource().matchAll(/<(?:rect|path)[^>]+>/g),
  (match) => match[0],
);
const mainSource = (): string => sourceText("../src/main.ts");
const storeSource = (): string => sourceText("../src/data/syncrel-store.ts");
const websocketSyncSource = (): string => sourceText("../src/data/websocket-sync.ts");
const toastSource = (): string => sourceText("../src/ui/toast.ts");
const cssRule = (css: string, selector: string): string => {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return css.match(new RegExp(`${escaped}\\s*\\{[\\s\\S]*?\\n\\}`))?.[0] ?? "";
};
const cssWithoutRoot = (css: string): string => css
  .replace(/:root\s*\{[\s\S]*?\n\}/, "")
  .replace(/\/\*[\s\S]*?\*\//g, "");

const state = (): SyncrelState => ({
  version: 1,
  workspace: {
    id: "workspace-1",
    name: "Acme",
    room: "room-1",
    activeFramework: "rice",
    enabledFrameworks: ["rice", "story-map"],
    selectedEntityId: "feature-1",
    selectedRelationId: null,
    updatedAt: 1,
  },
  entities: [
    {
      id: "feature-1",
      type: "feature",
      name: "Usage billing",
      status: "planned",
      fields: { reach: 1200 },
      doc: "# Usage billing",
      position: { x: 120, y: 160 },
      createdAt: 1,
      updatedAt: 1,
    },
  ],
  relations: [],
  schema: {
    fields: [],
    relationTypes: [],
  },
});

describe("UI render contracts", () => {
  it("renders a landing access point while keeping app room links explicit", () => {
    const html = renderLandingPage();
    const primaryRoomLinks = Array.from(
      html.matchAll(/href="\?room=(syncrel-[A-Za-z0-9]{22})" data-landing-app-link/g),
      (match) => match[1],
    );

    expect(html).toContain('class="landing-shell"');
    expect(html).toContain('class="landing-brand__mark"');
    expect(faviconSource()).toContain('data-brand-shape="triangle"');
    expect(faviconBrandParts()).toHaveLength(2);
    expect(faviconBrandParts().every((part) => html.includes(part))).toBe(true);
    expect(html).toContain('<h1 id="landing-title">Product strategy that stays connected.</h1>');
    expect(html).toContain("One graph keeps your map, prioritization fields, specs, and polls in sync.");
    expect(html).toContain("Local-first &middot; No account &middot; Free &middot; Your data stays in your browser.");
    const lede = html.match(/<p class="landing-hero__lede">([^<]+)<\/p>/)?.[1] ?? "";
    expect(lede.split(/\s+/)).toHaveLength(12);
    expect(html).toContain('data-landing-app-link');
    expect(primaryRoomLinks).toHaveLength(3);
    expect(new Set(primaryRoomLinks)).toHaveLength(1);
    expect(html).not.toContain('href="?room=syncrel-start" data-landing-app-link');
    expect(html).not.toContain(landingWorkspaceUrl("syncrel-start", "view"));
    expect(html).toContain(landingSnapshotUrl());
    expect(html).toContain("p2p=0");
    expect(html).toContain("browser-based workspace");
    expect(html).toContain(">Try it now &mdash; no signup</a>");
    expect(html).toContain(">Open clean snapshot</a>");
    expect(html).not.toMatch(/demo/i);
    expect(html).toContain('class="landing-product-preview"');
    expect(html).toContain('class="landing-product-preview__media"');
    expect(html).toContain('srcset="/screenshots/workspace.webp"');
    expect(html).toContain('src="/screenshots/workspace.png"');
    expect(html).toContain("Actual Syncrel workspace");
    expect(html).not.toContain("RICE 367.5");
    expect(html).not.toContain("57 votes");
    expect(html).not.toContain("landing-preview-card");
    expect(landingSource()).not.toContain("landing-preview-");
    expect(readFileSync(new URL("../public/screenshots/workspace.png", import.meta.url)).byteLength).toBeLessThan(300_000);
    expect(html.indexOf('class="landing-product-preview"')).toBeLessThan(html.indexOf('id="system"'));
    expect(html).toContain("Framework Library");
    expect(html).toContain("Spec document");
    expect(html).toContain("Inline polls");
    expect(html).toContain("Fields table");
    expect(html).toContain("Starter notes");
    expect(html).toContain('data-landing-template="feature-prioritization"');
    expect(html).toContain('data-landing-template="story-map"');
    expect(html).toContain('data-landing-template="revenue-expansion"');
    expect(html).toContain("Feature prioritization");
    expect(html).toContain("Story map");
    expect(html).toContain("Revenue-expansion review");
    expect(landingSource()).toContain("workspaceTemplateUrl");
  });

  it("renders comparison sections around Syncrel's differentiated workflow without mentioning content plumbing", () => {
    const html = renderLandingPage();
    const compareBodies = Array.from(html.matchAll(/<div class="landing-comparison">([\s\S]*?)<\/div>/g))[0]?.[1] ?? "";
    const compareSentences = Array.from(
      compareBodies.matchAll(/<p>([\s\S]*?)<\/p>/g),
      (match) => (match[1].match(/[.!?]+/g) ?? []).length,
    );

    expect(html).toContain('id="compare"');
    expect(html).toContain("Syncrel vs Miro and FigJam");
    expect(html).toContain("Syncrel vs Eraser");
    expect(html).toContain("Syncrel vs Fibery and Notion");
    expect(html).toContain("Syncrel vs spreadsheets and forms");
    expect(html).toContain("What Syncrel is not");
    expect(html).toContain("not another generic whiteboard");
    expect(html).toContain("not a survey product");
    expect(html).toContain("technical product thinking");
    expect(html).not.toMatch(/\bseo\b/i);
    expect(html).not.toMatch(/SYS\s+\d+/);
    expect(compareSentences.every((count) => count <= 2)).toBe(true);
    expect(visibleWords(html).length).toBeLessThanOrEqual(420);
  });

  it("renders creator support links in the landing footer", () => {
    const html = renderLandingPage();
    const version = packageSource().version;

    expect(html).toContain("built by");
    expect(html).toContain(`<footer class="landing-footer" id="changelog">`);
    expect(html).toContain(`<small>v${version}</small>`);
    expect(html).toContain('<a href="#changelog">changelog</a>');
    expect(html).toContain('<a href="https://tanziro.com/"');
    expect(html).toContain(">tanziro.com</a>");
    expect(html).toContain('<a href="https://buymeacoffee.com/tanzir"');
    expect(html).toContain(">buy me a coffee</a>");
    expect(styles()).toContain(".landing-footer small");
    expect(viteSource()).toContain('import packageJson from "./package.json";');
    expect(viteSource()).toContain("__APP_VERSION__: JSON.stringify(packageJson.version)");
    expect(vitestSource()).toContain("__APP_VERSION__: JSON.stringify(packageJson.version)");
  });

  it("demonstrates the product workflow immediately after the landing hero", () => {
    const html = renderLandingPage();
    const heroIndex = html.indexOf('class="landing-hero"');
    const workflowIndex = html.indexOf('class="landing-section landing-workflow"');
    const systemIndex = html.indexOf('id="system"');

    expect(workflowIndex).toBeGreaterThan(heroIndex);
    expect(workflowIndex).toBeLessThan(systemIndex);
    expect(html).toContain('href="#workflow"');
    expect(html).toContain("Select framework");
    expect(html).toContain("Customise nodes");
    expect(html).toContain("Add spec docs + polls");
    expect(html).toContain("Share edit and view links");
    expect(html).toContain("teammates can read, vote, and respond in context");
  });

  it("routes the root URL to landing and room URLs to the workspace app", () => {
    const source = mainSource();

    expect(source).toContain('import { renderLandingPage } from "./ui/landing"');
    expect(source).toContain('import { renderVoteLandingPage, shouldRenderVoteLanding } from "./ui/vote-landing"');
    expect(source).toContain('import { bindBootErrorActions, bootRoomNameFromHref, renderBootError, renderBootScreen } from "./ui/boot"');
    expect(source).toContain('document.body.dataset.route = "vote"');
    expect(source).toContain("root.innerHTML = renderVoteLandingPage()");
    expect(source).toContain("const shouldRenderLandingPage");
    expect(source).toContain('!url.searchParams.has("room")');
    expect(source).toContain('document.body.dataset.route = "landing"');
    expect(source).toContain('document.body.dataset.route = "app"');
    expect(source).toContain('root.innerHTML = renderLandingPage()');
    expect(source).toContain("root.innerHTML = renderBootScreen(bootRoomNameFromHref())");
    expect(source).toContain("root.innerHTML = renderBootError(error)");
    expect(source).toContain("bindBootErrorActions(root, startWorkspace)");
    expect(source).toContain("SyncrelStore.create");
    expect(source).not.toContain("initializing workspace");
    expect(source).not.toContain("Unknown startup error");
  });

  it("renders a branded boot screen and friendly startup error actions", () => {
    const loading = renderBootScreen("strategy-room");
    const error = renderBootError(new Error("IndexedDB <blocked>"), "syncrel-fresh-room");
    const css = styles();

    expect(loading).toContain('class="boot-screen"');
    expect(loading).toContain('class="boot-screen__mark"');
    expect(loading).toContain("Opening strategy-room");
    expect(loading).toContain('class="boot-screen__progress"');
    expect(error).toContain("Couldn't open this workspace");
    expect(error).toContain("Try again, or start a fresh local workspace.");
    expect(error).toContain("<details>");
    expect(error).toContain("<summary>Technical detail</summary>");
    expect(error).toContain("IndexedDB &lt;blocked&gt;");
    expect(error).toContain("data-boot-retry");
    expect(error).toContain('<a href="?room=syncrel-fresh-room">Start a fresh workspace</a>');
    expect(freshWorkspaceHref("syncrel-next")).toBe("?room=syncrel-next");
    expect(bootRoomNameFromHref("https://example.test/?room=syncrel-room")).toBe("syncrel-room");
    expect(css).toContain(".boot-screen__card");
    expect(css).toContain(".boot-screen details");
    expect(css).toContain("@keyframes boot-progress");
  });

  it("binds the boot retry action to a real callback", () => {
    let retried = false;
    const fakeRoot = {
      querySelector: (selector: string) => selector === "[data-boot-retry]"
        ? {
            addEventListener: (event: string, callback: () => void) => {
              if (event === "click") callback();
            },
          }
        : null,
    } as ParentNode;

    bindBootErrorActions(fakeRoot, () => {
      retried = true;
    });

    expect(retried).toBe(true);
  });

  it("renders a mobile gate for small app viewports with copy and landing actions", () => {
    const html = renderShell();
    const css = styles();
    const source = appSource();

    expect(html).toContain('class="mobile-gate"');
    expect(html).toContain("Syncrel is built for desktop browsers");
    expect(html).toContain("Open this room on a laptop or desktop");
    expect(html).toContain("data-copy-current-link");
    expect(html).toContain('<a href="/">Landing page</a>');
    expect(css).toContain("@media (max-width: 767px)");
    expect(css).toContain('body[data-route="app"] .mobile-gate');
    expect(css).toContain("position: fixed;");
    expect(css).toContain("z-index: 100;");
    expect(css).toContain('body[data-route="app"] {\n    overflow: hidden;');
    expect(source).toContain('target.closest("[data-copy-current-link]")');
    expect(source).toContain("copyCurrentWorkspaceLink(root)");
    expect(source).toContain("Workspace link copied");
  });

  it("styles and describes the landing page as a crawlable product entry point", () => {
    const css = styles();
    const landingBodyRule = cssRule(css, 'body[data-route="landing"]');
    const landingShellRule = cssRule(css, ".landing-shell");
    const landingSectionRule = cssRule(css, ".landing-section,\n.landing-start,\n.landing-footer");
    const headerRule = cssRule(css, ".landing-header");
    const heroRule = cssRule(css, ".landing-hero");
    const heroHeadingRule = cssRule(css, ".landing-hero h1");
    const heroLedeRule = cssRule(css, ".landing-hero__lede");
    const index = indexSource();

    expect(landingBodyRule).toContain("overflow: auto;");
    expect(landingShellRule).toContain("radial-gradient(circle");
    expect(landingShellRule).toContain("var(");
    expect(landingShellRule).toContain("1.45px");
    expect(landingShellRule).toContain("transparent 2.2px");
    expect(landingShellRule).toContain("background-size: 34px 34px;");
    expect(landingSectionRule).toContain("radial-gradient(circle at 1px 1px, var(");
    expect(landingSectionRule).toContain("1.25px, transparent 2px)");
    expect(landingSectionRule).toContain("background-size: 34px 34px;");
    expect(landingShellRule).not.toContain("linear-gradient");
    expect(headerRule).toContain("padding: 0 clamp(52px, 9vw, 176px);");
    expect(heroRule).toContain("grid-template-columns:");
    expect(heroRule).toContain("padding: clamp(24px, 3vw, 38px) clamp(52px, 9vw, 176px) 28px;");
    expect(heroHeadingRule).toContain("font-size: clamp(40px, 4.4vw, 60px);");
    expect(heroLedeRule).toContain("font-size: clamp(18px, 1.8vw, 24px);");
    expect(css).toContain("padding: clamp(20px, 2.2vw, 28px) clamp(52px, 9vw, 176px);");
    expect(css).toContain(".landing-product-preview");
    expect(css).toContain(".landing-workflow");
    expect(css).toContain(".landing-workflow__steps");
    expect(css).toContain(".landing-workflow__share");
    expect(css).toContain("grid-template-columns: repeat(auto-fit, minmax(112px, 1fr));");
    expect(css).toContain("transform: translateX(-50%) rotate(90deg);");
    expect(css).toContain(".landing-comparison");
    expect(css).toContain(".landing-shell .landing-button--primary");
    expect(css).toContain(".landing-shell .landing-header__cta");
    expect(css).toContain(".landing-footer a");
    expect(css).toContain("@media (max-width: 760px)");
    expect(index).toContain("<title>Syncrel - Canvas ideation linked to structured product frameworks</title>");
    expect(index).toContain('name="description"');
    expect(index).toContain("canvas-first product strategy workspace");
    expect(index).toContain('property="og:title"');
    expect(index).toContain('property="og:image" content="/og-image.png"');
    expect(index).toContain('property="og:url"');
    expect(index).toContain('name="twitter:card"');
    expect(index).toContain('name="twitter:image" content="/og-image.png"');
    expect(index).toContain('<link rel="icon" href="/favicon.svg?v=syncrel-triangle" />');
    expect(pngDimensions("../public/og-image.png")).toEqual({ width: 1200, height: 630 });
  });

  it("renders the canvas as the persistent workspace and moves tools into bottom panels", () => {
    const html = renderShell();
    const frameworkIndex = html.indexOf('data-tool-panel="frameworks"');
    const stackIndex = html.indexOf('data-tool-panel-stack');

    expect(html).toContain('data-region="map"');
    expect(html).toContain('data-region="bottomToolbar"');
    expect(html).toContain('data-tool-panel="frameworks"');
    expect(html).toContain('class="framework-popover"');
    expect(html).toContain('data-sync-status-popover hidden');
    expect(frameworkIndex).toBeLessThan(stackIndex);
    expect(html).toContain('data-tool-panel="grid"');
    expect(html).toContain('data-tool-panel="roadmap"');
    expect(html).toContain('data-tool-panel="spec"');
    expect(html).not.toContain('data-tool-panel="survey"');
    expect(html).not.toContain('data-tool-panel="feedback"');
    expect(html).toContain('data-tool-panel="settings"');
    expect(html).toContain('data-chat-panel');
    expect(html).toContain('data-region="chat"');
    expect(html).toContain('data-chat-form');
    expect(html).toContain('data-tutorial-layer');
  });

  it("renders primary onboarding actions in the command bar and bottom toolbar", () => {
    const top = renderCommandBar(state(), [
      { room: "room-1", name: "Acme", savedAt: 20 },
      { room: "discovery-room", name: "Discovery", savedAt: 10 },
    ], 3);
    const bottom = renderBottomToolbar(state(), "node");

    expect(top).toContain("Sync Rel");
    expect(top).toContain('class="workspace-brand__mark"');
    expect(faviconBrandParts().every((part) => top.includes(part))).toBe(true);
    expect(top).toContain('class="room-switcher"');
    expect(top).toContain('data-room-switch');
    expect(top).toContain('data-rename-workspace');
    expect(top).toContain('data-new-workspace');
    expect(top).toContain('data-delete-workspace');
    expect(top).toContain('data-confirm-text="Confirm delete"');
    expect(top).toContain('value="room-1" selected');
    expect(top).toContain("Acme · room-1");
    expect(top).toContain('value="discovery-room"');
    expect(top).toContain("Discovery · discovery-room");
    expect(top).not.toContain("?room=");
    expect(top).not.toContain("New workspace</button>");
    expect(top).toContain('data-new-workspace');
    expect(top).toContain("RICE scoring");
    expect(top).toContain('data-framework-bar');
    expect(top).toContain('data-framework="rice"');
    expect(top).toContain('data-framework="story-map"');
    expect(top).toContain('data-tool-toggle="frameworks"');
    expect(top).toContain('data-active-users="3"');
    expect(top).toContain('data-toggle-sync-status');
    expect(top).toContain('data-sync-kind="local"');
    expect(top).toContain("Local only");
    expect(top).toContain("3 active");
    expect(top).toContain('title="Room chat - 3 active"');
    expect(top).toContain('data-toggle-chat');
    expect(top).toContain('data-share-workspace');
    expect(top).toContain('aria-label="Share workspace"');
    expect(top).toContain("<span>Share</span>");
    expect(top).toContain('data-start-tutorial');
    expect(top).toContain('data-open-command');
    expect(top).not.toContain('data-open-settings');
    expect(top).not.toContain('data-undo');
    expect(top).not.toContain('data-redo');
    expect(bottom).toContain('data-tool-mode="select"');
    expect(bottom).toContain('data-tool-mode="hand"');
    expect(bottom).toContain('data-tool-mode="node"');
    expect(bottom).toContain('data-tool-mode="connector"');
    expect(bottom).toContain('data-tool-mode="note"');
    expect(bottom).toContain('data-tool-icon="select"');
    expect(bottom).toContain('data-tool-icon="node"');
    expect(bottom).toContain('class="sr-only"');
    expect(bottom).toContain('aria-pressed="true"');
    expect(bottom).toContain('data-add-entity');
    expect(bottom).toContain('data-tool-toggle="grid"');
    expect(bottom).toContain('data-tool-toggle="roadmap"');
    expect(bottom).toContain('data-tool-toggle="spec"');
    expect(bottom).not.toContain('data-tool-toggle="survey"');
    expect(bottom).not.toContain('data-tool-toggle="feedback"');
    expect(bottom).toContain('data-tool-toggle="settings"');
    expect(bottom).toContain('data-zoom-out');
    expect(bottom).toContain('data-zoom-reset');
    expect(bottom).toContain('data-zoom-in');
    expect(bottom).toContain('data-undo');
    expect(bottom).toContain('data-redo');
    expect(bottom).not.toContain('data-new-workspace');
    expect(bottom).not.toContain('data-share-workspace');
    expect(bottom).not.toContain('data-start-tutorial');
    expect(bottom).not.toContain('data-open-command');
  });

  it("renders live sync status as an explanatory command-bar chip", () => {
    const top = renderCommandBar(state(), [], 3, "edit", {
      kind: "live",
      label: "Live · 3 online",
      title: "Live sync active",
      description: "Changes are saved locally first, then shared with connected peers for this room.",
      activeUserCount: 3,
    });

    expect(top).toContain('class="sync-status-chip sync-status-chip--live"');
    expect(top).toContain('data-sync-kind="live"');
    expect(top).toContain("Live · 3 online");
    expect(top).toContain('data-sync-title="Live sync active"');
    expect(top).toContain("connected peers");
    expect(top).toContain('aria-expanded="false"');
  });

  it("renders websocket presence chips and remote card editing outlines", () => {
    const presenceUsers = [
      {
        id: "peer-a",
        name: "Ada Lovelace",
        color: "#2563eb",
        selectedEntityId: "feature-1",
        updatedAt: 10,
      },
    ];
    const syncStatus = {
      kind: "live" as const,
      label: "Live Â· 2 online",
      title: "Live sync active",
      description: "Changes are saved locally first, then shared with connected peers for this room.",
      activeUserCount: 2,
    };
    const top = renderCommandBar(state(), [], 2, "edit", syncStatus, presenceUsers);
    const map = renderSpatialMap(state(), "manual", presenceUsers);
    const css = styles();
    const store = storeSource();
    const websocket = websocketSyncSource();

    expect(top).toContain('data-presence-chips');
    expect(top).toContain("Ada Lovelace");
    expect(top).toContain("AL");
    expect(map).toContain("is-remote-active");
    expect(map).toContain("Ada Lovelace is editing");
    expect(map).toContain('class="map-card__presence"');
    expect(css).toContain(".presence-chips");
    expect(css).toContain(".map-card.is-remote-active");
    expect(store).toContain("subscribePresenceUsers");
    expect(store).toContain("createLocalPresence");
    expect(websocket).toContain("syncrel-awareness-v1");
    expect(websocket).toContain("subscribePresence");
  });

  it("renders a dedicated share dialog with separate edit and view links", () => {
    const html = renderShell();
    const source = appSource();
    const css = styles();

    expect(html).toContain('data-share-modal');
    expect(html).toContain('aria-label="Share workspace"');
    expect(html).toContain('data-share-edit-link');
    expect(html).toContain('data-share-view-link');
    expect(html).toContain('data-copy-share-link="edit"');
    expect(html).toContain('data-copy-share-link="view"');
    expect(html).toContain('data-share-toast');
    expect(html).toContain("Edit link");
    expect(html).toContain("View-only link");
    expect(source).toContain('import { showToast } from "./toast"');
    expect(source).toContain('showToast(root, "Card deleted", "success")');
    expect(source).toContain('showToast(root, "Card added", "success")');
    expect(source).toContain('showToast(root, "Cards linked", "success")');
    expect(source).toContain('entityId ? "Poll added" : "Select a card first"');
    expect(source).toContain("showToast(root, `${frameworkTemplate(frameworkId)?.label ?? \"Framework\"} added`, \"success\")");
    expect(source).not.toContain("showShareToast");
    expect(toastSource()).toContain("export const showToast");
    expect(css).toContain('.share-toast[data-toast-tone="success"]');
    expect(css).toContain('.share-toast[data-toast-tone="warning"]');
    expect(css).toContain('.share-toast[data-toast-tone="danger"]');
  });

  it("renders a whole-workspace file import modal with append and new-room choices", () => {
    const html = renderShell();
    const source = appSource();
    const css = styles();

    expect(html).toContain('data-workspace-import-modal');
    expect(html).toContain('aria-label="Import workspace file"');
    expect(html).toContain('data-workspace-import-summary');
    expect(html).toContain('data-workspace-import-action="append"');
    expect(html).toContain('data-workspace-import-action="new"');
    expect(html).toContain('data-confirm-text="Create room"');
    expect(html).toContain('data-close-workspace-import');
    expect(html).toContain("Append to current workspace");
    expect(html).toContain("Create new workspace");
    expect(source).toContain('from "./inline-confirm"');
    expect(source).toContain("!requireInlineConfirm(root, workspaceImportAction)");
    expect(source).not.toContain("window.confirm");
    expect(css).toContain('[data-confirm-pending="true"]');
  });

  it("renders keyboard shortcuts and visible focus outlines", () => {
    const html = renderShell();
    const source = appSource();
    const css = styles();

    expect(html).toContain('data-shortcuts-modal');
    expect(html).toContain('aria-label="Keyboard shortcuts"');
    expect(html).toContain('data-close-shortcuts');
    expect((html.match(/data-shortcut-key=/g) ?? []).length).toBeGreaterThanOrEqual(5);
    expect(html).toContain("Command palette");
    expect(html).toContain("Close topmost panel");
    expect(source).toContain('event.key === "?"');
    expect(source).toContain("closeTopmostSurface");
    expect(source).toContain("closeShortcutsOverlay(root)");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("outline: 2px solid var(--blue);");
    expect(css).toContain("outline-offset: 1px;");
  });

  it("builds explicit edit and view share links for the current room", () => {
    const href = "https://example.com/app?room=old-room&p2p=1&access=view";
    const keys = { editKey: "edit_secret_123", viewKey: "view_secret_456" };
    const shareState = state();
    shareState.workspace.share = keys;

    const editLink = workspaceShareLink("room-1", "edit", href, keys);
    const viewLink = workspaceShareLink("room-1", "view", href, keys);

    expect(editLink).toBe("https://example.com/app?room=room-1&p2p=1&access=edit&share=edit_secret_123");
    expect(viewLink).toBe("https://example.com/app?room=room-1&p2p=1&access=view&share=view_secret_456");
    expect(editLink).not.toContain("view_secret_456");
    expect(viewLink).not.toContain("edit_secret_123");
    expect(accessModeFromUrl(editLink, shareState)).toBe("edit");
    expect(accessModeFromUrl(viewLink.replace("access=view", "access=edit"), shareState)).toBe("view");
    expect(workspaceShareLink("room-1", "edit", href)).toBe("https://example.com/app?room=room-1&p2p=1&access=edit");
    expect(workspaceShareLink("room-1", "view", href)).toBe("https://example.com/app?room=room-1&p2p=1&access=view");
  });

  it("clears share access params when opening a normal workspace room", () => {
    const href = "https://example.com/app?room=old-room&p2p=1&access=view&share=view_secret";

    expect(workspaceUrlForRoom("room-2", href))
      .toBe("https://example.com/app?room=room-2&p2p=1");
  });

  it("hides edit share controls when the workspace is view-only", () => {
    const source = appSource();

    expect(renderShell()).toContain('data-share-edit-row hidden');
    expect(styles()).toContain(".share-link-row[hidden]");
    expect(styles()).toContain("display: none;");
    expect(source).toContain('editRow.hidden = accessMode === "view"');
    expect(source).toContain('if (accessMode === "view") editInput.value = ""');
  });

  it("creates fresh workspaces with unguessable room ids instead of timestamp slugs", () => {
    const source = appSource();

    expect(source).toContain("createWorkspaceRoomId()");
    expect(source).toContain("workspace-template:");
    expect(source).toContain("createWorkspaceFromTemplate");
    expect(source).toContain("workspaceTemplateUrl");
    expect(source).not.toContain("Date.now().toString(36)");
  });

  it("renders view access as read-only in the command bar", () => {
    const source = appSource();
    const css = styles();
    const top = renderCommandBar(state(), [], 1, "view");

    expect(top).toContain('data-access-mode="view"');
    expect(top).toContain("Viewing");
    expect(top).toContain("Request edit link");
    expect(top).toContain('data-view-only-badge');
    expect(top).toContain('data-request-edit-hint');
    expect(top).toContain('data-rename-workspace');
    expect(top).toContain('data-new-workspace');
    expect(top).toContain('data-delete-workspace');
    expect(top).toContain('data-view-only-disabled="true"');
    expect(top).toContain("disabled");
    expect(source).toContain("applyReadOnlyControls(root)");
    expect(source).toContain("guardReadOnlyAction(root)");
    expect(css).toContain('[data-view-only-disabled="true"]');
  });

  it("initializes view share links with a read-only store", () => {
    expect(mainSource()).toContain("readOnly: shouldStartReadOnlyFromUrl()");
    expect(mainSource()).toContain("store.setReadOnly(accessModeFromUrl(window.location.href, store.getState()) === \"view\")");
    expect(storeSource()).toContain("private readOnly");
    expect(storeSource()).toContain("allowReadOnlyWrite");
    expect(storeSource()).toContain("if (this.readOnly && !options.allowReadOnlyWrite) return;");
    expect(storeSource()).toContain("allowReadOnlyWrite: true");
  });

  it("derives sync status from provider and browser events", () => {
    const source = storeSource();

    expect(source).toContain("deriveSyncStatus");
    expect(source).toContain("subscribeSyncStatus");
    expect(source).toContain("asWebrtcEventSource");
    expect(source).toContain('eventedWebrtc?.on("status", this.onWebrtcStatus)');
    expect(source).toContain('eventedWebrtc?.on("peers", this.onWebrtcPeers)');
    expect(source).toContain('window.addEventListener("online", this.onOnlineChange)');
    expect(source).toContain('window.addEventListener("offline", this.onOnlineChange)');
    expect(source).toContain("this.websocket?.subscribeStatus");
    expect(websocketSyncSource()).toContain("subscribeStatus");
    expect(websocketSyncSource()).toContain('this.setStatus("open")');
  });

  it("uses a starter workspace instead of demo language for first-run defaults", () => {
    const seed = createSeedState();
    const source = storeSource();

    expect(seed.workspace.id).toBe("workspace-syncrel-start");
    expect(seed.workspace.room).toBe("syncrel-start");
    expect(source).toContain('const room = "syncrel-start"');
    expect(source).toContain("workspaceTemplateIdFromUrl");
    expect(source).toContain("createWorkspaceTemplateState");
    expect(source).not.toContain("syncrel-demo");
  });

  it("keeps top-left room and delete controls visually aligned", () => {
    const css = styles();
    const selectRule = cssRule(css, ".room-switcher select");
    const chevronRule = cssRule(css, ".room-switcher::after");
    const dangerRule = cssRule(css, ".workspace-icon-command--danger");
    const dangerIconRule = cssRule(css, ".workspace-icon-command--danger svg");

    expect(selectRule).toContain("appearance: none;");
    expect(selectRule).toContain("padding-right: 32px;");
    expect(selectRule).not.toContain("text-transform: lowercase;");
    expect(chevronRule).toContain("right: 10px;");
    expect(chevronRule).toContain("pointer-events: none;");
    expect(dangerRule).toContain("border-color: var(");
    expect(dangerIconRule).toContain("display: block;");
    expect(dangerIconRule).toContain("width: 18px;");
    expect(dangerIconRule).toContain("height: 18px;");
    expect(dangerIconRule).toContain("stroke-width: 2.2;");
  });

  it("styles the bottom toolbar as an immersive overlay without reserving a grey layout row", () => {
    const css = styles();

    expect(css).toContain(".bottom-toolbar {\n  position: fixed;");
    expect(css).toContain("background: transparent;");
    expect(css).toContain("grid-template-rows: var(--topbar-h) minmax(0, 1fr);");
    expect(css).toContain("grid-template-rows: auto minmax(520px, 1fr);");
    expect(css).not.toContain("grid-template-rows: var(--topbar-h) minmax(0, 1fr) var(--toolbar-h);");
    expect(css).not.toContain("grid-template-rows: auto minmax(520px, 1fr) auto;");
  });

  it("limits top framework tabs to a three-tab window with paging and a full list control", () => {
    const manyFrameworks = state();
    manyFrameworks.workspace.enabledFrameworks = ["rice", "story-map", "revenue", "kano", "okrs"];
    manyFrameworks.workspace.activeFramework = "revenue";

    const top = renderCommandBar(manyFrameworks);

    expect(top).toContain('data-visible-framework-count="3"');
    expect(top).toContain('data-total-framework-count="5"');
    expect((top.match(/data-framework="/g) ?? []).length).toBe(3);
    expect(top).not.toContain('data-framework="rice"');
    expect(top).toContain('data-framework="story-map"');
    expect(top).toContain('data-framework="revenue"');
    expect(top).toContain('data-framework="kano"');
    expect(top).not.toContain('data-framework="okrs"');
    expect(top).toContain('data-framework-nav="prev"');
    expect(top).toContain('data-framework-nav="next"');
    expect(top).toContain('aria-label="Show all frameworks"');
    expect(top).toContain('data-tool-toggle="frameworks"');
  });

  it("renders the top-left framework welcome only for the pending first-add framework", () => {
    expect(renderShell()).toContain('data-region="frameworkWelcome"');

    expect(renderFrameworkWelcome(state(), null)).toBe("");

    const rice = renderFrameworkWelcome(state(), "rice");
    expect(rice).toContain('class="framework-welcome"');
    expect(rice).toContain('data-framework-welcome="rice"');
    expect(rice).toContain('aria-label="RICE scoring welcome"');
    expect(rice).toContain("RICE scoring");
    expect(rice).toContain("Reach");
    expect(rice).toContain("Confidence");
    expect(rice).toContain('data-close-framework-welcome');

    expect(renderFrameworkWelcome(state(), "story-map")).toBe("");

    const storyMapState = state();
    storyMapState.workspace.activeFramework = "story-map";
    expect(renderFrameworkWelcome(storyMapState, "rice")).toBe("");

    const storyMap = renderFrameworkWelcome(storyMapState, "story-map");
    expect(storyMap).toContain('data-framework-welcome="story-map"');
    expect(storyMap).toContain("User Story Map");

    const css = styles();
    expect(css).toContain(".region--framework-welcome");
    expect(css).toContain(".region--map,\n.region--tool,\n.region--framework-welcome");
  });

  it("renders selected card editing and quick-create affordances on the canvas", () => {
    const html = renderSpatialMap(state());
    const css = styles();
    const inspectorHeadRule = cssRule(css, ".entity-inspector__head");
    const inspectorCloseRule = cssRule(css, ".entity-inspector__close");

    expect(html).toContain('data-entity-inspector="feature-1"');
    expect(html).toContain('data-close-inspector');
    expect(html).toContain('class="map-card__delete" data-delete-entity="feature-1"');
    expect(html).toContain('data-confirm-text="Confirm delete"');
    expect(html).toContain('title="Delete Usage billing"');
    expect(html).toContain('aria-label="Delete Usage billing"');
    expect(html).toContain('data-inspector-name="feature-1"');
    expect(html).toContain('data-inline-title="feature-1"');
    expect(html).toContain('class="map-card__spec"');
    expect(html).toContain('data-open-spec="feature-1"');
    expect(html).toContain('class="entity-inspector__doc-card"');
    expect(html).toContain("Write spec");
    expect(html).toContain('data-quick-create="right"');
    expect(html).toContain('data-quick-create="bottom"');
    expect(inspectorHeadRule).toContain("grid-template-columns: minmax(0, 1fr) 22px;");
    expect(inspectorCloseRule).toContain("margin-right: 0;");
    expect(inspectorCloseRule).not.toContain("margin-right: -");
  });

  it("renders active framework score badges and clamps long map-card titles", () => {
    const seededHtml = renderSpatialMap(createSeedState());
    const longTitleState = state();
    longTitleState.workspace.selectedEntityId = null;
    longTitleState.entities[0].name = "Usage billing workflow for enterprise finance teams with a title that keeps going";
    const longTitleHtml = renderSpatialMap(longTitleState);
    const css = styles();
    const selectedRule = cssRule(css, ".map-card.is-selected");
    const titleRule = cssRule(css, ".map-card__title");
    const titleInputRule = cssRule(css, ".map-card__title-input");

    expect(seededHtml).toContain('data-framework-score-badge="rice"');
    expect(seededHtml).toContain("<b>RICE</b><span>800</span>");
    expect(longTitleHtml).toContain('<h3 class="map-card__title"');
    expect(longTitleHtml).toContain("Usage billing workflow for enterprise finance teams");
    expect(selectedRule).toContain("outline: 2px solid var(--ink);");
    expect(titleRule).toContain("display: -webkit-box;");
    expect(titleRule).toContain("-webkit-line-clamp: 2;");
    expect(titleRule).toContain("overflow: hidden;");
    expect(titleRule).toContain("text-overflow: ellipsis;");
    expect(titleInputRule).toContain("text-overflow: ellipsis;");
  });

  it("keeps spec access visible for selected note cards", () => {
    const noteState = state();
    noteState.workspace.selectedEntityId = "note-1";
    noteState.entities = [
      {
        id: "note-1",
        type: "note",
        name: "Procurement blocker note",
        status: "active",
        fields: {},
        doc: "# Procurement blocker note\n\nA stakeholder note that needs follow-up.",
        position: { x: -240, y: 80 },
        createdAt: 1,
        updatedAt: 1,
      },
    ];

    const html = renderSpatialMap(noteState);

    expect(html).toContain('class="map-card map-card--note is-selected"');
    expect(html).toContain('data-open-spec="note-1"');
    expect(html).toContain("Open note spec");
    expect(html).not.toContain('data-tool-toggle="feedback"');
  });

  it("renders hover quick-create affordances on unselected note cards", () => {
    const noteState = state();
    noteState.entities = [
      ...noteState.entities,
      {
        id: "note-1",
        type: "note",
        name: "Procurement blocker note",
        status: "active",
        fields: {},
        doc: "# Procurement blocker note\n\nA stakeholder note that needs follow-up.",
        position: { x: -240, y: 80 },
        createdAt: 1,
        updatedAt: 1,
      },
    ];

    const html = renderSpatialMap(noteState);

    expect(html).toContain('class="map-card map-card--note "');
    expect(html).toContain('data-quick-source="note-1" data-quick-create="right"');
    expect(html).toContain('data-quick-source="note-1" data-quick-create="bottom"');
  });

  it("renders selected edge editing in the relation tool panel", () => {
    const relationState = state();
    relationState.workspace.selectedEntityId = null;
    relationState.workspace.selectedRelationId = "rel-goal-1-feature-1-drives";
    relationState.entities = [
      {
        id: "goal-1",
        type: "goal",
        name: "Enterprise growth",
        status: "active",
        fields: {},
        doc: "# Enterprise growth",
        position: { x: 20, y: 40 },
        createdAt: 1,
        updatedAt: 1,
      },
      ...relationState.entities,
    ];
    relationState.relations = [
      {
        id: "rel-goal-1-feature-1-drives",
        fromId: "goal-1",
        toId: "feature-1",
        type: "drives",
        label: "drives",
        createdAt: 1,
      },
    ];
    relationState.schema.relationTypes = [
      { key: "drives", label: "drives", inverseLabel: "driven by" },
      { key: "blocked-by", label: "blocked by", inverseLabel: "blocks" },
    ];

    const shell = renderShell();
    const map = renderSpatialMap(relationState);
    const inspector = renderRelationInspector(relationState);
    const css = styles();
    const relationInspectorRule = cssRule(css, ".relation-inspector");
    const source = appSource();

    expect(shell).toContain('data-tool-panel="relation"');
    expect(shell).toContain('data-region="relation"');
    expect(map).toContain('class="map-link is-selected"');
    expect(map).not.toContain('class="relation-inspector"');
    expect(inspector).toContain('class="relation-inspector"');
    expect(inspector).toContain('data-relation-form');
    expect(inspector).toContain('data-relation-id="rel-goal-1-feature-1-drives"');
    expect(inspector).toContain("Enterprise growth");
    expect(inspector).toContain("Usage billing");
    expect(inspector).toContain('data-relation-type="rel-goal-1-feature-1-drives"');
    expect(inspector).toContain('value="blocked-by"');
    expect(inspector).toContain('data-relation-label="rel-goal-1-feature-1-drives"');
    expect(inspector).toContain('data-delete-relation="rel-goal-1-feature-1-drives"');
    expect(inspector).toContain('data-confirm-text="Confirm delete"');
    expect(relationInspectorRule).not.toContain("position: absolute;");
    expect(source).toContain('openToolPanel(root, "relation")');
    expect(source).toContain("target.dataset.relationLabel !== undefined");
  });

  it("renders only the active framework canvas in map, grid, and spec surfaces", () => {
    const mixedState = state();
    mixedState.workspace.activeFramework = "rice";
    mixedState.workspace.selectedEntityId = "rice-feature";
    mixedState.entities = [
      {
        ...mixedState.entities[0],
        id: "rice-feature",
        name: "RICE billing bet",
        fields: { frameworkCanvas: "rice", reach: 1200 },
      },
      {
        ...mixedState.entities[0],
        id: "kano-feature",
        name: "Kano delighter bet",
        fields: { frameworkCanvas: "kano", kanoCategory: "Delighter" },
      },
    ];
    mixedState.relations = [
      {
        id: "cross-framework-relation",
        fromId: "rice-feature",
        toId: "kano-feature",
        type: "drives",
        label: "should stay hidden",
        createdAt: 1,
      },
    ];

    const map = renderSpatialMap(mixedState);
    const grid = renderStructuralGrid(mixedState);
    const spec = renderSpecEditor(mixedState);

    expect(map).toContain("RICE billing bet");
    expect(map).not.toContain("Kano delighter bet");
    expect(map).not.toContain("should stay hidden");
    expect(grid).toContain("RICE billing bet");
    expect(grid).not.toContain("Kano delighter bet");
    expect(spec).toContain("RICE billing bet");
    expect(spec).not.toContain("Kano delighter bet");
  });

  it("shows active framework fields instead of fields from other framework tabs", () => {
    const mixedState = state();
    mixedState.workspace.activeFramework = "kano";
    mixedState.workspace.selectedEntityId = "kano-feature";
    mixedState.schema.fields = [
      { key: "reach", label: "Reach", type: "number" },
      { key: "impact", label: "Impact", type: "number" },
      { key: "kanoCategory", label: "Kano Category", type: "select", options: ["Must-have", "Performance", "Delighter"] },
      { key: "satisfaction", label: "Satisfaction", type: "number" },
    ];
    mixedState.entities = [
      {
        ...mixedState.entities[0],
        id: "rice-feature",
        name: "RICE billing bet",
        fields: { frameworkCanvas: "rice", reach: 1200 },
      },
      {
        ...mixedState.entities[0],
        id: "kano-feature",
        name: "Kano delighter bet",
        fields: { frameworkCanvas: "kano", kanoCategory: "Delighter", satisfaction: 5 },
      },
    ];

    const map = renderSpatialMap(mixedState);
    const grid = renderStructuralGrid(mixedState);

    expect(map).toContain("Kano Category");
    expect(map).toContain("Satisfaction");
    expect(map).not.toContain("<span>Reach</span>");
    expect(grid).toContain("Kano Category");
    expect(grid).toContain("Satisfaction");
    expect(grid).not.toContain(">Reach</span>");
  });

  it("does not render legacy Saudi revenue fields from persisted rooms", () => {
    const revenueState = state();
    revenueState.workspace.activeFramework = "revenue";
    revenueState.workspace.enabledFrameworks = ["revenue"];
    revenueState.schema.fields = [
      { key: "contractValue", label: "Contract Value", type: "currency" },
      { key: "saudiEnterprise", label: "Saudi Enterprise", type: "boolean" },
    ];
    revenueState.entities = [
      {
        ...revenueState.entities[0],
        fields: {
          frameworkCanvas: "revenue",
          contractValue: 120000,
          saudiEnterprise: true,
        },
      },
    ];

    const html = renderStructuralGrid(revenueState);

    expect(html).toContain("Enterprise Account");
    expect(html).not.toMatch(/saudi/i);
  });

  it("centers all checkbox controls in Fields grid cells", () => {
    const gridState = state();
    gridState.workspace.activeFramework = "revenue";
    gridState.workspace.enabledFrameworks = ["revenue"];
    gridState.schema.fields = [
      { key: "atRiskAccount", label: "At-Risk Account", type: "boolean" },
      { key: "enterpriseAccount", label: "Enterprise Account", type: "boolean" },
    ];
    gridState.entities = [
      {
        ...gridState.entities[0],
        fields: {
          frameworkCanvas: "revenue",
          atRiskAccount: true,
          enterpriseAccount: false,
        },
      },
    ];

    const html = renderStructuralGrid(gridState);
    const css = styles();
    const gridCheckRule = cssRule(css, ".grid-check");
    const gridCheckBoxRule = cssRule(css, ".grid-check__box");
    const booleanCellRule = cssRule(css, ".grid-boolean-cell");

    expect(html).toContain('class="grid-boolean-cell"');
    expect(html).toContain('data-field-key="atRiskAccount"');
    expect(html).toContain('data-field-key="enterpriseAccount"');
    expect(gridCheckRule).toContain("vertical-align: middle;");
    expect(gridCheckBoxRule).toContain("place-items: center;");
    expect(booleanCellRule).toContain("display: grid;");
    expect(booleanCellRule).toContain("place-items: center;");
    expect(booleanCellRule).toContain("height: 100%;");
  });

  it("keeps quick-create hover-only while the connector handle stays persistent", () => {
    const css = styles();
    const quickRule = cssRule(css, ".map-card__quick");
    const handleRule = cssRule(css, ".map-card__handle");

    expect(css).toContain(".map-card__delete::before");
    expect(css).toContain(".map-card__delete::after");
    expect(css).toContain(".entity-inspector__close::before");
    expect(css).toContain(".entity-inspector__close::after");
    expect(css).toContain("transform: translate(-50%, -50%) rotate(var(--button-x-angle));");
    expect(quickRule).toContain("opacity: 0;");
    expect(quickRule).toContain("pointer-events: none;");
    expect(css).toContain(".map-card:hover .map-card__quick");
    expect(css).not.toContain(".map-card.is-selected .map-card__quick");
    expect(css).not.toContain(".map-card:focus-within .map-card__quick");
    expect(css).toContain(".map-card__quick:focus-visible");
    expect(handleRule).toContain("opacity: 1;");
    expect(handleRule).toContain("pointer-events: auto;");
    expect(css).not.toContain(".map-card:hover .map-card__handle,\n.map-card.is-selected .map-card__handle");
    expect(css).toContain(".map-card__handle::before");
  });

  it("styles framework tab strips as compact controls without black filler", () => {
    const css = styles();
    const tabsRule = cssRule(css, ".framework-topbar__tabs");

    expect(css).toContain(".framework-topbar__tabs");
    expect(css).toContain("justify-content: stretch;");
    expect(css).toContain("flex: 1 1 auto;");
    expect(css).toContain("grid-template-columns: repeat(var(--visible-framework-count, 3), minmax(72px, 1fr));");
    expect(css).toContain("width: min(100%, 382px);");
    expect(tabsRule).toContain("border-right: 1px solid var(");
    expect(css).toContain(".framework-topbar__tab:last-child {\n  border-right: 0;\n}");
    expect(css).toContain(".framework-topbar > button:last-child {\n  border-right: 0;\n}");
    expect(css).not.toContain(".framework-topbar button:last-child {\n  border-right: 0;\n}");
    expect(css).toContain(".framework-tabs {");
    expect(css).toContain("display: inline-flex;");
    expect(css).toContain("background: #ffffff;");
    expect(css).not.toContain("background: #000000;\n  border: 1px solid #000000;\n}\n\n.framework-tab");
  });

  it("keeps axis labels in a fixed map overlay and marks the surface as draggable", () => {
    const html = renderSpatialMap(state());
    const css = styles();
    const yAxisRule = cssRule(css, ".axis--y");
    const worldIndex = html.indexOf('data-map-world');
    const overlayIndex = html.indexOf('data-map-overlay');

    expect(html).toContain('data-pan-surface="all-tools"');
    expect(html).toContain('data-pan-origin="centered"');
    expect(html).toContain('data-pan-margin');
    expect(html).toContain('data-map-overlay');
    expect(html).toContain('class="axis axis--x"');
    expect(html).toContain('class="axis axis--y"');
    expect(overlayIndex).toBeGreaterThan(worldIndex);
    expect(yAxisRule).toContain("top: 38px;");
  });

  it("lets the active framework score drive a deterministic map layout", () => {
    const seed = createSeedState();
    const manual = layoutMapEntities(seed, "manual");
    const byScore = layoutMapEntities(seed, "score");
    const html = renderSpatialMap(seed, "score");
    const css = styles();
    const source = appSource();

    expect(manual.find((entity) => entity.id === "feature-usage-billing")?.position).toEqual({ x: 430, y: 190 });
    expect(byScore.map((entity) => entity.id)).toEqual([
      "feature-usage-billing",
      "feature-linear-export",
      "feature-inline-polls",
      "goal-enterprise-growth",
    ]);
    expect(byScore.find((entity) => entity.id === "feature-usage-billing")?.position.x)
      .toBeLessThan(byScore.find((entity) => entity.id === "feature-linear-export")?.position.x ?? 0);
    expect(html).toContain('data-map-layout-mode');
    expect(html).toContain('<option value="manual">Manual</option>');
    expect(html).toContain('<option value="score" selected>RICE score</option>');
    expect(html).toContain('data-map-layout-active="score"');
    expect(css).toContain(".map-panel-actions");
    expect(css).toContain(".map-layout-control");
    expect(source).toContain("[data-map-layout-mode]");
    expect(source).toContain("root.dataset.mapLayoutMode");
  });

  it("keeps the map hint pinned to the surface top-left outside the transformed world", () => {
    const html = renderSpatialMap(state());
    const css = styles();
    const worldFrameIndex = html.indexOf('data-map-world-frame');
    const hintIndex = html.indexOf('data-map-hint');
    const surfaceClosePattern = '</div>\n      <div class="map-overlay"';

    expect(html).toContain('data-map-hint');
    expect(hintIndex).toBeGreaterThan(worldFrameIndex);
    expect(html.indexOf(surfaceClosePattern)).toBeGreaterThan(hintIndex);
    expect(css).toContain(".map-hint {\n  position: absolute;");
    expect(css).toContain("left: 10px;");
    expect(css).toContain("top: 8px;");
    expect(css).toContain("z-index: 6;");
    expect(css).toContain("max-width: min(620px, calc(100% - 20px));");
  });

  it("renders a three-action empty map guide only when the visible framework has no entities", () => {
    const emptyState = state();
    emptyState.entities = [];
    emptyState.relations = [];
    emptyState.workspace.selectedEntityId = null;
    const scopedAwayState = state();
    scopedAwayState.workspace.activeFramework = "kano";
    scopedAwayState.entities = scopedAwayState.entities.map((entity) => ({
      ...entity,
      fields: { ...entity.fields, frameworkCanvas: "rice" },
    }));
    scopedAwayState.relations = [];
    scopedAwayState.workspace.selectedEntityId = null;
    const html = renderSpatialMap(emptyState);
    const scopedAway = renderSpatialMap(scopedAwayState);
    const filled = renderSpatialMap(state());
    const css = styles();
    const emptyRule = cssRule(css, ".map-empty");

    expect(html).toContain('class="map-empty"');
    expect(html).toContain("Start with a card, framework, or import.");
    expect(html).toContain("The same graph will fill the map, fields, specs, and polls.");
    expect(html).toContain("Add a card");
    expect(html).toContain('data-tool-toggle="frameworks"');
    expect(html).toContain("Pick a framework");
    expect(html).toContain('data-open-settings');
    expect(html).toContain("Import CSV");
    expect(scopedAway).toContain('class="map-empty"');
    expect(filled).not.toContain('class="map-empty"');
    expect(emptyRule).toContain("width: min(380px, calc(100vw - 56px));");
    expect(css).toContain(".map-empty__actions");
    expect(css).not.toContain("width: min(340px, calc(100% - 48px));");
  });

  it("renders one-line empty hints for grid and spec panels", () => {
    const emptyState = state();
    emptyState.entities = [];
    emptyState.relations = [];
    emptyState.workspace.selectedEntityId = null;
    const grid = renderStructuralGrid(emptyState);
    const spec = renderSpecEditor(emptyState);

    expect(grid).toContain('class="grid-empty"');
    expect(grid).toContain("No rows yet; add a card on the map to fill this table.");
    expect(grid).not.toContain("No rows yet</strong>");
    expect(spec).toContain('class="spec-empty"');
    expect(spec).toContain("No spec yet; add or select a card to write beside the map.");
    expect(spec).not.toContain("No entity selected</strong>");
  });

  it("renders a Now Next Later roadmap lens from the same entity graph", () => {
    const roadmapState = createSeedState();
    roadmapState.entities = roadmapState.entities.map((entity, index) => ({
      ...entity,
      fields: {
        ...entity.fields,
        horizon: index === 0 ? "now" : index === 1 ? "next" : "later",
      },
    }));
    const html = renderRoadmapLens(roadmapState);
    const css = styles();
    const source = appSource();
    const seed = createSeedState();

    expect(seed.schema.fields).toContainEqual({
      key: "horizon",
      label: "Roadmap",
      type: "select",
      options: ["now", "next", "later"],
      defaultValue: "next",
    });
    expect(html).toContain('class="panel panel--roadmap"');
    expect(html).toContain('data-roadmap-board');
    expect(html).toContain('data-roadmap-column="now"');
    expect(html).toContain('data-roadmap-column="next"');
    expect(html).toContain('data-roadmap-column="later"');
    expect(html).toContain('data-roadmap-card="goal-enterprise-growth"');
    expect(html).toContain('draggable="true"');
    expect(html).toContain('data-roadmap-select="feature-usage-billing"');
    expect(html).toContain("Now");
    expect(html).toContain("Next");
    expect(html).toContain("Later");
    expect(html).toContain("Usage-based billing");
    expect(css).toContain(".roadmap-board");
    expect(css).toContain('[data-roadmap-drag-over="true"]');
    expect(css).toContain('#app[data-open-tool-panel="roadmap"] .tool-panel-stack');
    expect(source).toContain('root.addEventListener("dragstart"');
    expect(source).toContain("[data-roadmap-column]");
    expect(source).toContain("store.setEntityHorizon");
  });

  it("keeps tutorial cards inside the viewport for full-canvas targets", () => {
    const canvasPosition = tutorialCardPosition(
      { left: 0, top: 44, right: 390, bottom: 700, width: 390, height: 656 },
      { width: 366, height: 164 },
      { width: 390, height: 700 },
    );
    const toolbarPosition = tutorialCardPosition(
      { left: 182, top: 650, right: 218, bottom: 686, width: 36, height: 36 },
      { width: 320, height: 150 },
      { width: 390, height: 700 },
    );
    const css = styles();

    expect(canvasPosition.left).toBeGreaterThanOrEqual(12);
    expect(canvasPosition.left + 366).toBeLessThanOrEqual(378);
    expect(canvasPosition.top).toBeGreaterThanOrEqual(12);
    expect(canvasPosition.top + 164).toBeLessThanOrEqual(688);
    expect(toolbarPosition.top + 150).toBeLessThanOrEqual(688);
    expect(css).toContain("max-height: calc(100vh - 24px);");
    expect(css).toContain(".tutorial-card__actions {\n  display: flex;\n  flex-wrap: wrap;");
  });

  it("renders the spatial map as an infinite camera surface instead of a finite scroll frame", () => {
    const html = renderSpatialMap(state());
    const source = appSource();
    const css = styles();

    expect(html).toContain('data-infinite-canvas="true"');
    expect(html).toContain('data-camera-x');
    expect(html).toContain('data-camera-y');
    expect(html).toContain("<b>Scroll</b> to zoom");
    expect(html).toContain("drag empty canvas to pan forever");
    expect(html).not.toContain("Wheel / trackpad</b> to pan");
    expect(html).toContain('viewBox="-500000 -500000 1000000 1000000"');
    expect(html).not.toContain('viewBox="0 0 1100 780"');
    expect(css).toContain(".map-surface {\n  position: relative;\n  overflow: hidden;");
    expect(css).toContain(".map-world-frame {\n  position: absolute;\n  inset: 0;");
    expect(css).toContain("zoom: var(--map-zoom);");
    expect(css).toContain('.map-surface[data-active-tool="connector"]');
    expect(css).toContain("cursor: crosshair;");
    expect(source).toContain('import { createRafCoalescer } from "./raf-coalescer"');
    expect(source).toContain("createRafCoalescer<MapCamera>");
    expect(source).toContain("setMapZoom(root, next, { clientX: event.clientX, clientY: event.clientY })");
    expect(css).not.toContain("will-change: transform;");
    expect(css).not.toContain(".map-surface {\n  position: relative;\n  overflow: auto;");
    expect(css).not.toContain("width: 1100px;\n  height: 780px;");
  });

  it("uses layout zoom for sharper map cards instead of compositor scaling by default", () => {
    const source = appSource();

    expect(source).toContain("applyCrispWorldZoom");
    expect(source).toContain('world.style.setProperty("zoom", String(zoom))');
    expect(source).toContain('world.style.transform = "none"');
    expect(source).toContain("snapScreenPixel");
    expect(source).not.toContain("world.style.transform = `translate(${offsetX}px, ${offsetY}px) scale(${next})`");
  });

  it("renders a schema builder in the Fields panel instead of only row editing", () => {
    const html = renderStructuralGrid(state(), { key: "name", direction: "asc" });
    const css = styles();

    expect(html).toContain("Schema builder");
    expect(html).toContain('data-schema-form');
    expect(html).toContain('data-schema-label');
    expect(html).toContain('data-schema-type');
    expect(html).toContain('data-schema-options');
    expect(html).toContain('data-schema-default');
    expect(html).toContain('data-schema-required');
    expect(html).toContain('data-add-field');
    expect(html).toContain('class="grid-panel-actions"');
    expect(html).toContain('data-add-entity');
    expect(html).toContain('data-delete-checked-entities');
    expect(html).toContain('data-confirm-text="Confirm delete rows"');
    expect(html).toContain('data-export-check-all');
    expect(html).toContain('data-grid-sort-key="name"');
    expect(html).toContain('aria-sort="ascending"');
    expect(html).toContain('class="grid-sort-button is-active"');
    expect(html).toContain('data-grid-sort-key="status"');
    expect(html).toContain('aria-label="Select all rows for row actions"');
    expect(html).toContain('title="Select row for exports, Linear, or delete"');
    expect(html).toContain('data-delete-entity="feature-1"');
    expect(html).toContain('class="grid-row-actions"');
    expect(css).toContain(".grid-check__box {");
    expect(css).toContain(".strategy-grid input[type=\"checkbox\"]");
    expect(css).toContain(".grid-sort-button");
    expect(css).toContain(".grid-sort-indicator");
  });

  it("sorts Fields rows by base and framework columns", () => {
    const gridState = state();
    gridState.schema.fields = [{ key: "score", label: "Score", type: "number" }];
    gridState.entities = [
      { ...gridState.entities[0], id: "low", name: "Beta", fields: { score: 2 } },
      { ...gridState.entities[0], id: "high", name: "Alpha", fields: { score: 9 } },
      { ...gridState.entities[0], id: "mid", name: "Gamma", fields: { score: 5 } },
      { ...gridState.entities[0], id: "blank", name: "Delta", fields: {} },
    ];

    expect(sortGridEntities(gridState, { key: "name", direction: "asc" }).map((entity) => entity.id))
      .toEqual(["high", "low", "blank", "mid"]);
    expect(sortGridEntities(gridState, { key: "score", direction: "desc" }).map((entity) => entity.id))
      .toEqual(["high", "mid", "low", "blank"]);

    const html = renderStructuralGrid(gridState, { key: "score", direction: "desc" });
    expect(html.indexOf('data-row-id="high"')).toBeLessThan(html.indexOf('data-row-id="mid"'));
    expect(html.indexOf('data-row-id="mid"')).toBeLessThan(html.indexOf('data-row-id="low"'));
    expect(html.indexOf('data-row-id="low"')).toBeLessThan(html.indexOf('data-row-id="blank"'));

    gridState.entities = [
      { ...gridState.entities[0], id: "first-tie", name: "Zulu", fields: { score: 5 } },
      { ...gridState.entities[0], id: "second-tie", name: "Alpha", fields: { score: 5 } },
      { ...gridState.entities[0], id: "winner", name: "Bravo", fields: { score: 9 } },
    ];
    expect(sortGridEntities(gridState, { key: "score", direction: "desc" }).map((entity) => entity.id))
      .toEqual(["winner", "first-tie", "second-tie"]);
  });

  it("pins active framework score columns and windows large Fields tables", () => {
    const gridState = createSeedState();
    const html = renderStructuralGrid(gridState, { key: "riceScore", direction: "desc" });
    const css = styles();
    const scoreColumnRule = cssRule(css, ".grid-score-column");
    const rowHoverRule = cssRule(css, ".strategy-grid tbody tr:hover");
    const headerRule = cssRule(css, ".strategy-grid thead th");
    const scoreIndex = html.indexOf('data-grid-score-column="rice"');
    const nameIndex = html.indexOf('data-grid-sort-key="name"');

    expect(scoreIndex).toBeGreaterThan(-1);
    expect(scoreIndex).toBeLessThan(nameIndex);
    expect(html).toContain('<span class="grid-sort-indicator" aria-hidden="true">&darr;</span>');
    expect(headerRule).toContain("position: sticky;");
    expect(rowHoverRule).toContain("background: var(");
    expect(scoreColumnRule).toContain("position: sticky;");
    expect(scoreColumnRule).toContain("left: 34px;");

    const bulkState = createSeedState();
    bulkState.relations = [];
    bulkState.workspace.selectedEntityId = null;
    bulkState.entities = Array.from({ length: 500 }, (_, index) => ({
      ...bulkState.entities[index % bulkState.entities.length],
      id: `bulk-${index}`,
      name: `Bulk feature ${index}`,
      fields: {
        ...bulkState.entities[index % bulkState.entities.length].fields,
        frameworkCanvas: "rice",
        riceScore: index,
      },
      position: { x: 20 + (index % 20) * 16, y: 40 + Math.floor(index / 20) * 16 },
    }));

    const bulkHtml = renderStructuralGrid(bulkState, { key: "riceScore", direction: "desc" });
    expect(bulkHtml).toContain('data-grid-window-notice');
    expect(bulkHtml).toContain("Showing 250 of 500 rows");
    expect((bulkHtml.match(/data-row-id=/g) ?? []).length).toBe(250);
    expect(bulkHtml).toContain("Bulk feature 499");
    expect(bulkHtml).not.toContain("Bulk feature 0");
  });

  it("keeps Fields sort root state separate from sortable header buttons", () => {
    const source = appSource();

    expect(source).toContain('target.closest<HTMLElement>("button[data-grid-sort-key]")');
    expect(source).toContain("root.dataset.gridSortActiveKey");
    expect(source).toContain("root.dataset.gridSortActiveDirection");
    expect(source).not.toContain("root.dataset.gridSortKey");
    expect(source).not.toContain("root.dataset.gridSortDirection");
  });

  it("renders Fields as a pinned landscape workspace surface with close controls", () => {
    const html = renderShell();
    const css = styles();
    const gridStackRule = cssRule(css, '#app[data-open-tool-panel="grid"] .tool-panel-stack');
    const gridPanelRule = cssRule(css, '#app[data-open-tool-panel="grid"] .tool-panel--grid');

    expect(html).toContain('data-close-panel="frameworks"');
    expect(html).toContain('data-close-panel="grid"');
    expect(html).toContain('data-close-panel="spec"');
    expect(html).toContain('class="tool-panel tool-panel--grid"');
    expect(html).toContain('class="tool-panel tool-panel--spec"');
    expect(html).toContain('data-spec-dock');
    expect(html).toContain('class="tool-panel__chrome"');
    expect(gridStackRule).toContain("left: 0;");
    expect(gridStackRule).toContain("right: 0;");
    expect(gridStackRule).toContain("bottom: 0;");
    expect(gridStackRule).toContain("width: 100vw;");
    expect(gridStackRule).toContain("transform: none;");
    expect(gridPanelRule).toContain("width: 100%;");
    expect(gridPanelRule).toContain("height: min(48vh, calc(100vh - var(--topbar-h)));");
    expect(gridPanelRule).toContain("box-shadow: none;");
    expect(gridPanelRule).toContain("border-width: 1px 0 0;");
  });

  it("keeps workspace panels pinned when the empty canvas is clicked", () => {
    expect(shouldKeepToolPanelOnCanvasClick("spec")).toBe(true);
    expect(shouldKeepToolPanelOnCanvasClick("grid")).toBe(true);
    expect(shouldKeepToolPanelOnCanvasClick("settings")).toBe(false);
    expect(shouldKeepToolPanelOnCanvasClick("")).toBe(false);
    expect(emptyCanvasClickEffect("spec", false)).toEqual({ closePanels: false, clearSelection: true });
    expect(emptyCanvasClickEffect("grid", false)).toEqual({ closePanels: false, clearSelection: true });
    expect(emptyCanvasClickEffect("settings", false)).toEqual({ closePanels: true, clearSelection: true });
    expect(emptyCanvasClickEffect("", false)).toEqual({ closePanels: true, clearSelection: true });
    expect(emptyCanvasClickEffect("spec", true)).toEqual({ closePanels: false, clearSelection: false });
  });

  it("does not auto-select a framework card after the selection is cleared", () => {
    const cleanState = state();
    cleanState.workspace.selectedEntityId = null;

    const html = renderSpatialMap(cleanState);

    expect(html).not.toContain("is-selected");
    expect(html).not.toContain("data-entity-inspector");
    expect(html).not.toContain("data-close-inspector");
  });

  it("renders the spec as an Eraser-style technical doc editor", () => {
    const html = renderSpecEditor(state());
    const css = styles();

    expect(html).toContain('class="spec-workspace"');
    expect(html).toContain('class="spec-editor-pane"');
    expect(html).toContain('class="spec-writing-surface"');
    expect(html).toContain('data-spec-view="write"');
    expect(html).toContain('class="spec-toolbar"');
    expect(html).toContain('class="spec-page__actions"');
    expect(html).not.toContain('class="spec-reading-pane"');
    expect(html).not.toContain('class="spec-command-strip"');
    expect(html).not.toContain("Canvas-linked writing surface");
    expect(html).toContain('data-toggle-spec-outline');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('data-spec-view-toggle="write"');
    expect(html).toContain('data-spec-view-toggle="read"');
    expect(html).toContain('data-spec-insert="h1"');
    expect(html).toContain('data-spec-insert="h2"');
    expect(html).toContain('data-spec-insert="bullet"');
    expect(html).not.toContain('data-spec-insert="heading"');
    expect(html).toContain('data-add-spec-poll');
    expect(html).toContain('placeholder="Write the spec');
    expect(html).toContain('class="spec-title-inline"');
    expect(html).toContain('aria-label="Spec title"');
    expect(html).toContain('data-spec-title="feature-1"');
    expect(html).toContain('data-spec-word-count="feature-1"');
    expect(html).toContain('data-spec-word-count-value="');
    expect(html).toContain('rows="12"');
    expect(html).not.toContain("<span>Title</span>");
    expect(html).not.toContain("<strong>Usage billing</strong>");
    expect(html).toContain('data-spec-outline-collapsed="true"');
    expect(html).toContain('class="spec-outline"');
    expect(html).toContain('data-spec-outline-panel');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('class="spec-page"');
    expect(html).not.toContain('class="spec-preview"');
    expect(css).toContain(".tool-panel--spec {");
    expect(css).toContain("left: 50vw;");
    expect(css).toContain("right: 0;");
    expect(css).toContain("box-shadow: none;");
    expect(css).toContain("grid-template-columns: minmax(0, 1fr);");
    expect(css).toContain('.spec-workspace[data-spec-outline-expanded="true"]');
    expect(css).toContain("grid-template-columns: minmax(132px, 0.28fr) minmax(0, 1fr);");
    expect(css).toContain('.spec-workspace:not([data-spec-outline-expanded="true"]) .spec-outline');
    expect(css).toContain("display: none;");
    expect(css).toContain(".spec-title-inline");
    expect(css).toContain(".spec-page__actions");
    expect(css).toContain(".spec-toolbar");
    expect(css).toContain(".spec-mode-toggle");
    expect(css).toContain("grid-template-rows: auto auto;");
    expect(css).toContain("height: auto;");
    expect(css).toContain(".spec-writing-surface textarea");
    expect(appSource()).toContain("updateSpecWordCount(root, target)");
    expect(appSource()).toContain("setSpecViewMode(root, specViewToggle.dataset.specViewToggle");
    expect(appSource()).toContain('root.addEventListener("pointerdown"');
    expect(appSource()).toContain("handleSpecViewToggle(root, store, requestRender");
  });

  it("renders escaped markdown in spec read view", () => {
    const readState = state();
    readState.entities[0].doc = [
      "# Launch scope",
      "Plain paragraph with <script>alert(1)</script> inside.",
      "",
      "## Risks",
      "- <img src=x onerror=alert(1)>",
    ].join("\n");

    const html = renderSpecEditor(readState, false, "viewer-c", true, "read");
    const css = styles();

    expect(html).toContain('data-spec-view="read"');
    expect(html).toContain('class="spec-reading-pane"');
    expect(html).toContain('class="spec-rendered-doc"');
    expect(html).toContain("<h1>Launch scope</h1>");
    expect(html).toContain("<h2>Risks</h2>");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).toContain("<li>&lt;img src=x onerror=alert(1)&gt;</li>");
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<textarea");
    expect(html).not.toContain("data-spec-doc");
    expect(css).toContain(".spec-reading-pane");
    expect(css).toContain(".spec-rendered-doc");
  });

  it("renders inline spec polls for doc readers to vote after reading", () => {
    const pollState = state();
    (pollState.entities[0] as any).polls = [
      {
        id: "poll-1",
        question: "Which billing launch shape is clearer?",
        options: [
          { id: "option-1", label: "Meter events first" },
          { id: "option-2", label: "Invoice preview first" },
        ],
        votes: [
          { viewerId: "viewer-a", optionId: "option-1", votedAt: 10 },
          { viewerId: "viewer-b", optionId: "option-1", votedAt: 11 },
          { viewerId: "viewer-c", optionId: "option-2", votedAt: 12 },
        ],
        createdAt: 1,
        updatedAt: 12,
      },
    ];

    const html = renderSpecEditor(pollState, false, "viewer-c");
    const css = styles();

    expect(html).toContain('class="spec-poll spec-poll--voted"');
    expect(html).toContain('data-spec-poll="poll-1"');
    expect(html).toContain('data-spec-poll-voted="true"');
    expect(html).toContain('data-spec-poll-total-voters="3"');
    expect(html).toContain('data-spec-poll-question="poll-1"');
    expect(html).toContain('data-add-spec-poll-option="poll-1"');
    expect(html).toContain('data-spec-poll-vote="poll-1"');
    expect(html).toContain('data-spec-poll-share="poll-1"');
    expect(html).toContain("?vote=");
    expect(html).toContain('data-spec-poll-option="option-2"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain("Which billing launch shape is clearer?");
    expect(html).toContain("67%");
    expect(html).toContain('data-spec-poll-option-count="option-1"');
    expect(html).toContain('data-spec-poll-option-count="option-2"');
    expect(html).toContain(">2 votes<");
    expect(html).toContain(">1 vote<");
    expect(html).toContain("3 votes");
    expect(html).toContain("You voted");
    expect(css).toContain(".spec-poll");
    expect(css).toContain(".spec-poll--voted");
    expect(css).toContain(".spec-poll__voted-state");
    expect(css).toContain(".spec-poll__share");
    expect(css).toContain(".spec-poll-option__bar");
    expect(css).toContain(".spec-poll-option__meta");
    expect(appSource()).toContain("applyPollVoteReturn(root, store)");
    expect(appSource()).toContain("pollVoteReturnFromUrl");
    expect(appSource()).toContain("viewerAlreadyVotedSpecPoll(");
    expect(appSource()).toContain("You already voted in this poll");
  });

  it("keeps styles organized into tokenized single-file sections", () => {
    const css = styles();
    const sectionMarkers = [
      "/* == Tokens == */",
      "/* == Base == */",
      "/* == Landing == */",
      "/* == Shell == */",
      "/* == Map == */",
      "/* == Grid == */",
      "/* == Spec == */",
      "/* == Panels == */",
      "/* == Modals == */",
      "/* == Utilities == */",
    ];

    let previousIndex = -1;
    for (const marker of sectionMarkers) {
      const index = css.indexOf(marker);
      expect(index).toBeGreaterThan(previousIndex);
      previousIndex = index;
    }

    expect(cssWithoutRoot(css)).not.toMatch(/#[0-9a-fA-F]{3,8}|rgba?\(/);
    expect(css).not.toContain(".rail {");
    expect(css).not.toContain(".framework-switcher");
    expect(css).not.toContain(".text-command");
    expect(css).not.toContain(".active-users-indicator");
    expect(css).not.toContain(".utility-actions");
    expect(css).not.toContain(".utility-settings");
    expect(css).not.toContain(".utility-group--csv");
    expect(css).not.toContain(".utility-group--output");
  });

  it("renders view-only specs as vote-only documents", () => {
    const pollState = state();
    (pollState.entities[0] as any).polls = [
      {
        id: "poll-1",
        question: "Which billing launch shape is clearer?",
        options: [
          { id: "option-1", label: "Meter events first" },
          { id: "option-2", label: "Invoice preview first" },
        ],
        votes: [],
        createdAt: 1,
        updatedAt: 12,
      },
    ];

    const html = renderSpecEditor(pollState, false, "viewer-c", false);

    expect(html).toContain('data-spec-view="read"');
    expect(html).toContain('class="spec-reading-pane"');
    expect(html).toContain('data-spec-poll-vote="poll-1"');
    expect(html).not.toContain("<textarea");
    expect(html).not.toContain("data-spec-doc");
    expect(html).not.toContain('data-spec-insert="heading"');
    expect(html).not.toContain('data-spec-insert="h1"');
    expect(html).not.toContain('data-add-spec-poll');
    expect(html).not.toContain('data-remove-spec-poll');
    expect(html).not.toContain('data-add-spec-poll-option');
    expect(html).not.toContain('data-remove-spec-poll-option');
    expect(html).toContain('class="spec-poll-option spec-poll-option--vote-only"');
  });

  it("renders settings without legacy survey vote imports", () => {
    const settings = renderSettingsPanel(state());
    const css = styles();
    const source = appSource();

    expect(settings).toContain("Settings & data");
    expect(settings).toContain("Workspace file");
    expect(settings).toContain("Export the entire current room");
    expect(settings).toContain('class="utility-group utility-group--workspace-file"');
    expect(settings).toContain('data-export-workspace');
    expect(settings).toContain('data-import-workspace-file');
    expect(settings).toContain('type="file"');
    expect(settings).toContain('accept="application/json,.json,.syncrel.json"');
    expect(settings).toContain("Grid CSV round-trip");
    expect(settings).toContain("Export the current Fields view");
    expect(settings).toContain('class="utility-group utility-group--grid-csv"');
    expect(settings).toContain('data-export-grid-csv');
    expect(settings).toContain('data-import-grid-csv-file');
    expect(settings).toContain('accept="text/csv,.csv"');
    expect(settings).not.toContain('class="utility-group utility-group--votes"');
    expect(settings).not.toContain('data-vote-import');
    expect(settings).not.toContain('data-import-votes');
    expect(settings).not.toContain('class="utility-group utility-group--output"');
    expect(settings).not.toContain('data-utility-output');
    expect(settings).not.toContain('data-csv-import');
    expect(settings).not.toContain('data-import-csv');
    expect(settings).not.toContain('data-export-csv');
    expect(settings).not.toContain('data-export-linear');
    expect(css).toContain(".workspace-file-picker");
    expect(css).toContain(".utility-group--grid-csv");
    expect(css).toContain(".workspace-import-dialog");
    expect(source).toContain("[data-export-grid-csv]");
    expect(source).toContain("[data-import-grid-csv-file]");
    expect(source).toContain("exportCurrentGridCsv");
  });

  it("renders a tabbed framework library with active and predefined frameworks", () => {
    const html = renderFrameworkLibrary(state());

    expect(html).toContain('role="tablist"');
    expect(html).toContain('data-framework="rice"');
    expect(html).toContain('data-framework="story-map"');
    expect(html).toContain('data-add-framework="ice"');
    expect(html).toContain('data-add-framework="wsjf"');
    expect(html).toContain('data-add-framework="moscow"');
    expect(html).toContain('data-add-framework="okrs"');
    expect(html).toContain('data-add-framework="north-star"');
    expect(html).toContain('data-add-framework="now-next-later"');
    expect(html).toContain('data-add-framework="five-forces"');
    expect(html).toContain('data-add-framework="kano"');
    expect(html).toContain('data-add-framework="jobs-to-be-done"');
    expect(html).toContain('data-add-framework="opportunity-solution-tree"');
  });
});
