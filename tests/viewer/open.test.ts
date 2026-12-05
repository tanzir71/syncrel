// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { formatSrc, parseGitHubInput, parseSrc, rawBase, repoName } from "../../src/sources/github";
import { EXAMPLES, INIT_COMMAND, openDialogHtml } from "../../src/viewer/open/open-dialog";

describe("GitHub addresses", () => {
  it("reads what people paste", () => {
    const acme = { owner: "acme", repo: "acme-app" };
    for (const input of [
      "acme/acme-app",
      " github.com/acme/acme-app ",
      "https://github.com/acme/acme-app",
      "https://github.com/acme/acme-app/",
      "https://www.github.com/acme/acme-app.git",
      "http://github.com/acme/acme-app?tab=readme#top",
      "gh:acme/acme-app",
    ]) {
      expect(parseGitHubInput(input), input).toEqual(acme);
    }
    expect(parseGitHubInput("https://github.com/acme/acme-app/tree/main")).toEqual({ ...acme, ref: "main" });
    expect(parseGitHubInput("https://github.com/acme/acme-app/tree/v2/plans/.syncrel")).toEqual({ ...acme, ref: "v2", path: "plans/.syncrel" });
    expect(parseGitHubInput("acme/acme-app@main:docs/plan")).toEqual({ ...acme, ref: "main", path: "docs/plan" });
    expect(parseGitHubInput("https://github.com/acme/acme-app/tree/main/.syncrel")).toEqual({ ...acme, ref: "main" });
  });

  it("turns away things that are not a repo", () => {
    for (const input of ["", "acme", "not a repo", "acme/acme app", "-acme/app", "acme/..", "acme/app@../x", "https://gitlab.com/acme/app/x"]) {
      expect(parseGitHubInput(input), input).toBeNull();
    }
    expect(parseGitHubInput("acme/app:../../etc")).toEqual({ owner: "acme", repo: "app" });
  });

  it("reads and writes the src parameter", () => {
    expect(parseSrc("gh:acme/acme-app")).toEqual({ owner: "acme", repo: "acme-app" });
    expect(parseSrc("gh:acme/acme-app@release/2:plans/.syncrel")).toEqual({
      owner: "acme",
      repo: "acme-app",
      ref: "release/2",
      path: "plans/.syncrel",
    });
    expect(parseSrc("acme/acme-app")).toBeNull();
    expect(parseSrc(null)).toBeNull();
    for (const src of ["gh:acme/acme-app", "gh:acme/acme-app@main", "gh:acme/acme-app@main:plans/.syncrel", "gh:acme/acme-app:plans"]) {
      expect(formatSrc(parseSrc(src)!)).toBe(src);
    }
  });

  it("reads raw files, never the API", () => {
    expect(rawBase({ owner: "acme", repo: "acme-app" })).toBe("https://raw.githubusercontent.com/acme/acme-app/HEAD/.syncrel/");
    expect(rawBase({ owner: "acme", repo: "acme-app", ref: "main", path: "plans/.syncrel" })).toBe(
      "https://raw.githubusercontent.com/acme/acme-app/main/plans/.syncrel/",
    );
    expect(repoName({ owner: "acme", repo: "acme-app" })).toBe("acme/acme-app");
  });
});

describe("Open a plan", () => {
  const render = (html: string): HTMLElement => {
    const element = document.createElement("div");
    element.innerHTML = html;
    return element;
  };

  it("offers the folder, GitHub, the init command, examples and the drop hint", () => {
    const dialog = render(openDialogHtml({ recent: [], canEdit: true }));
    const steps = [...dialog.querySelectorAll(".open-step-title")].map((title) => title.textContent);
    expect(steps).toEqual(["Open your repo folder", "Load from GitHub", "Start a plan in a repo"]);
    expect(dialog.querySelector('[data-open="folder"]')?.textContent).toBe("Choose folder");
    expect(dialog.querySelector<HTMLInputElement>("#open-init")?.value).toBe(INIT_COMMAND);
    expect([...dialog.querySelectorAll('[data-open="example"]')].map((link) => link.getAttribute("href"))).toEqual(
      EXAMPLES.map((example) => `?example=${example.name}`),
    );
    expect(dialog.querySelector(".open-footer")?.textContent).toContain("Or drop a .syncrel folder, a PLAN.md or a Mermaid file anywhere on this page");
    expect(dialog.querySelector(".open-recent")).toBeNull();
    expect(dialog.querySelector(".open-note")).toBeNull();
  });

  it("lists recent folders and says when the browser can only read", () => {
    const dialog = render(
      openDialogHtml({
        recent: [
          { id: "1", name: "acme-app" },
          { id: "2", name: "trailmark" },
        ],
        canEdit: false,
      }),
    );
    expect([...dialog.querySelectorAll('[data-open="recent"]')].map((button) => button.textContent)).toEqual(["acme-app", "trailmark"]);
    expect(dialog.querySelector(".open-note")?.textContent).toBe("This browser opens folders read-only. Open Syncrel in Chrome or Edge to edit.");
  });
});
