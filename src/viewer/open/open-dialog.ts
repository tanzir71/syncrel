// Open a plan (screen 10): open your repo folder, load from GitHub, start a plan in a repo,
// the example plans, and the hint that a folder, PLAN.md or Mermaid file can be dropped anywhere.

import { type GitHubRef, parseGitHubInput } from "../../sources/github";
import { attrs, cx, esc } from "../ui/html";
import { icon } from "../ui/icons";

export interface RecentFolder {
  id: string;
  name: string;
}

export interface OpenDialogOptions {
  recent: readonly RecentFolder[];
  /** The browser can open a folder for editing (File System Access). */
  canEdit: boolean;
  /** Why the last attempt to open a plan failed. */
  error?: string;
}

export interface OpenHandlers {
  chooseFolder(): void;
  openRecent(id: string): void;
  loadGitHub(ref: GitHubRef): void;
  openExample(name: string): void;
}

export const EXAMPLES: ReadonlyArray<{ name: string; label: string }> = [
  { name: "q3-product-strategy", label: "Q3 product strategy" },
  { name: "trailmark", label: "Trailmark" },
];

export const INIT_COMMAND = "npx syncrel init";

/** Where the `.syncrel` format is described. */
export const FORMAT_URL = "https://github.com/tanzir71/syncrel/blob/redesign/handoff/ARCHITECTURE.md#4-the-syncrel-file-format";

const step = (number: string, title: string, body: string, aside = ""): string =>
  `<section class="open-step" aria-labelledby="open-step-${number}">
      <div class="open-step-head">
        <span class="open-step-number" aria-hidden="true">${number}</span>
        <h3 class="open-step-title" id="open-step-${number}">${esc(title)}</h3>
        ${aside ? `<span class="open-step-aside">${esc(aside)}</span>` : ""}
      </div>
      ${body}
    </section>`;

export const openDialogHtml = (options: OpenDialogOptions): string => {
  const recent = options.recent.slice(0, 3);
  const folderNote = options.canEdit
    ? ""
    : `<p class="open-note">${icon("lock", { size: 14 })}<span>This browser opens folders read-only. Open Syncrel in Chrome or Edge to edit.</span></p>`;
  return `<div class="open-header">
      <h2 class="open-title" id="open-title">Open a plan</h2>
      <p class="open-lead">A plan is a .syncrel folder of plain files in your repo. Point Syncrel at it; nothing is uploaded anywhere.</p>
      <button${attrs({ type: "button", class: "btn btn-ghost btn-icon open-close", "data-open": "close", "aria-label": "Close", title: "Close" })}>${icon("close", { size: 16 })}</button>
    </div>
    ${options.error ? `<p class="open-alert" role="alert">${icon("blocked", { size: 14 })}<span>${esc(options.error)}</span></p>` : ""}
    ${step(
      "01",
      "Open your repo folder",
      `<p class="open-text">Syncrel watches the folder and updates the moment your agent writes. Your approvals and notes are written back to .syncrel/review.md. Works in Chrome and Edge; other browsers can open it read-only.</p>
      ${folderNote}
      <div class="open-actions">
        <button type="button" class="btn btn-primary btn-text" data-open="folder" autofocus><span>Choose folder</span></button>
        ${
          recent.length
            ? `<span class="open-recent"><span class="open-recent-label">Recent:</span>${recent
                .map((folder) => `<button type="button" class="open-link" data-open="recent" data-id="${esc(folder.id)}">${esc(folder.name)}</button>`)
                .join(`<span aria-hidden="true">·</span>`)}</span>`
            : ""
        }
      </div>`,
      "Recommended",
    )}
    ${step(
      "02",
      "Load from GitHub",
      `<p class="open-text">A read-only view of a public repo, with a link you can share. Good for people who follow the work but do not run the agent.</p>
      <form class="open-field" data-open="github" novalidate>
        <label class="sr-only" for="open-github">GitHub repository</label>
        <input id="open-github" class="open-input" name="repo" type="text" placeholder="github.com/acme/acme-app" autocomplete="off" spellcheck="false" aria-describedby="open-github-error" />
        <button type="submit" class="btn btn-secondary btn-text"><span>Load</span></button>
      </form>
      <p class="open-error" id="open-github-error" role="alert" hidden></p>`,
    )}
    ${step(
      "03",
      "Start a plan in a repo",
      `<p class="open-text">Run this once in your repo, then ask your agent to plan. It adds .syncrel/ and a short section to AGENTS.md telling the agent how to keep the plan.</p>
      <div class="open-field">
        <label class="sr-only" for="open-init">Command to run in your repo</label>
        <input id="open-init" class="open-input" type="text" value="${esc(INIT_COMMAND)}" readonly />
        <button type="button" class="btn btn-secondary btn-text" data-open="copy"><span>Copy</span></button>
      </div>`,
    )}
    <section class="open-examples" aria-labelledby="open-examples-title">
      <h3 class="open-examples-title" id="open-examples-title">Just looking? Open an example:</h3>
      ${EXAMPLES.map(
        (example) => `<a class="open-link" href="?example=${esc(example.name)}" data-open="example" data-name="${esc(example.name)}">${esc(example.label)}</a>`,
      ).join(`<span aria-hidden="true">·</span>`)}
    </section>
    <div class="open-footer">
      ${icon("download", { size: 14 })}
      <span>Or drop a .syncrel folder, a PLAN.md or a Mermaid file anywhere on this page</span>
      <a class="open-link open-format" href="${FORMAT_URL}" target="_blank" rel="noopener">File format</a>
    </div>`;
};

let current: HTMLDialogElement | null = null;

export const closeOpenDialog = (): void => {
  current?.close();
};

/** Shows the dialog as a modal. Escape and the close button dismiss it. */
export const showOpenDialog = (options: OpenDialogOptions, handlers: OpenHandlers): HTMLDialogElement => {
  current?.remove();
  const dialog = document.createElement("dialog");
  dialog.className = cx("open-dialog");
  dialog.setAttribute("aria-labelledby", "open-title");
  dialog.innerHTML = openDialogHtml(options);
  document.body.append(dialog);
  current = dialog;

  const error = dialog.querySelector<HTMLElement>("#open-github-error") as HTMLElement;
  const input = dialog.querySelector<HTMLInputElement>("#open-github") as HTMLInputElement;
  const showError = (message: string) => {
    error.textContent = message;
    error.hidden = !message;
    input.setAttribute("aria-invalid", String(Boolean(message)));
  };

  dialog.addEventListener("click", (event) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>("[data-open]");
    if (!target) {
      // A click on the backdrop lands on the dialog element itself.
      if (event.target === dialog) dialog.close();
      return;
    }
    const action = target.dataset.open;
    if (action === "close") dialog.close();
    else if (action === "folder") handlers.chooseFolder();
    else if (action === "recent" && target.dataset.id) handlers.openRecent(target.dataset.id);
    else if (action === "example" && target.dataset.name) {
      event.preventDefault();
      handlers.openExample(target.dataset.name);
    } else if (action === "copy") {
      const label = target.querySelector("span") as HTMLElement;
      void navigator.clipboard?.writeText(INIT_COMMAND).then(
        () => {
          label.textContent = "Copied";
          window.setTimeout(() => (label.textContent = "Copy"), 2000);
        },
        () => (dialog.querySelector<HTMLInputElement>("#open-init") as HTMLInputElement).select(),
      );
    }
  });

  dialog.querySelector("form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const ref = parseGitHubInput(input.value);
    if (!ref) {
      showError(input.value.trim() ? "That doesn't look like a GitHub repo. Try owner/repo." : "Enter a public repo as owner/repo.");
      input.focus();
      return;
    }
    showError("");
    handlers.loadGitHub(ref);
  });
  input.addEventListener("input", () => showError(""));
  dialog.addEventListener("close", () => {
    if (current === dialog) current = null;
    dialog.remove();
  });

  dialog.showModal();
  return dialog;
};
