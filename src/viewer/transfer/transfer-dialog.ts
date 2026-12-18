// Import and export (screen 13, Figma 43:4141). Two columns: Bring in and Take out, each a list
// of formats with a one-line description and an action. Everything happens in the browser.
// Bringing something in closes the dialog and shows the change on the map to review before it
// is saved. A lazy chunk: it loads the first time the dialog opens.

import { zipTexts } from "../../format/zip";
import { compareGraphs, type VersionDiff } from "../../model/history";
import { graphFromFolder } from "../../model/graph";
import type { PlanEdit } from "../../model/edits";
import {
  type Imported,
  ImportError,
  exportCsv,
  exportGraphJson,
  exportMermaid,
  fileSlug,
  importEdit,
  importFile,
  importMermaid,
  importPlanFiles,
  syncrelFiles,
} from "../../model/transfer";
import { githubSource, parseGitHubInput, repoName } from "../../sources/github";
import { describeSourceError } from "../../sources/types";
import type { AppState } from "../../store/app-state";
import { isEditable } from "../shell/banner";
import { button } from "../ui/controls";
import { attrs, esc } from "../ui/html";
import { icon } from "../ui/icons";
import { lensSvg, svgToPng } from "./map-image";
import { printSpecsAndRoadmap } from "./print";

/** An import shown on the map, waiting for Save. */
export interface PendingImport {
  name: string;
  mode: Imported["mode"];
  /** The edit to plan.md, run on the file as it is when saved. */
  edit: PlanEdit;
  /** Other files it writes: a whole plan's specs. */
  files: Record<string, string>;
  diff: VersionDiff;
  /** Phases it adds: the map doesn't show them, so the banner counts them. */
  phases: number;
}

export interface TransferHandlers {
  state(): AppState;
  /** The plan's files as Syncrel read them. */
  files(): Record<string, string>;
  /** Shows an import on the map to review. */
  review(pending: PendingImport): void;
}

export interface TransferOptions {
  /** A file dropped on the page: brought in straight away. */
  file?: File;
}

interface Row {
  chip: string;
  title: string;
  text: string;
  actions: string;
}

const rowHtml = (row: Row): string => `<li class="transfer-row">
    <span class="transfer-chip">${esc(row.chip)}</span>
    <div class="transfer-text"><p class="transfer-title">${esc(row.title)}</p><p class="transfer-desc">${esc(row.text)}</p></div>
    <div class="transfer-actions">${row.actions}</div>
  </li>`;

const action = (key: string, words: string, extra: Record<string, string | boolean | undefined> = {}): string =>
  `<button${attrs({ type: "button", class: "transfer-action", "data-transfer": key, ...extra })}>${esc(words)}</button>`;

const BRING_IN = (canImport: boolean): string => {
  const off = !canImport;
  const rows: Row[] = [
    { chip: ".mmd", title: "Mermaid", text: "Paste text or drop a file. Shapes become cards, arrows become links.", actions: action("paste", "Paste", { disabled: off, "aria-expanded": "false", "aria-controls": "transfer-paste" }) },
    { chip: ".md", title: "Markdown plan", text: "PLAN.md, TODO.md or a handoff file. Headings become phases, checklists become tasks, tables become fields.", actions: action("file-md", "Choose file", { disabled: off }) },
    { chip: ".csv", title: "Spreadsheet", text: "One row per card; each column becomes a field.", actions: action("file-csv", "Choose file", { disabled: off }) },
    { chip: ".json", title: "Another plan", text: "A Syncrel export or a backup of this plan.", actions: action("file-json", "Choose file", { disabled: off }) },
    { chip: "git", title: "Public repo", text: "Read the .syncrel folder from a GitHub repo.", actions: action("repo", "Enter URL", { disabled: off, "aria-expanded": "false", "aria-controls": "transfer-repo" }) },
  ];
  return `<ul class="transfer-list">${rows.map(rowHtml).join("")}</ul>
    <form class="transfer-form" id="transfer-paste" data-form="paste" hidden>
      <label class="transfer-label" for="transfer-paste-text">Mermaid to bring in</label>
      <textarea class="transfer-input transfer-textarea" id="transfer-paste-text" rows="5" spellcheck="false" placeholder="flowchart TD&#10;  A[Usage pricing] --> B[Meter API]"></textarea>
      <div class="transfer-form-actions">${button({ label: "Bring in", kind: "primary", attrs: { type: "submit" } })}${button({ label: "Cancel", kind: "ghost", attrs: { "data-transfer": "cancel-form" } })}</div>
    </form>
    <form class="transfer-form" id="transfer-repo" data-form="repo" hidden>
      <label class="transfer-label" for="transfer-repo-url">GitHub repo</label>
      <input class="transfer-input" id="transfer-repo-url" type="text" autocomplete="off" spellcheck="false" placeholder="owner/repo or a GitHub URL" />
      <div class="transfer-form-actions">${button({ label: "Bring in", kind: "primary", attrs: { type: "submit" } })}${button({ label: "Cancel", kind: "ghost", attrs: { "data-transfer": "cancel-form" } })}</div>
    </form>
    ${off ? `<p class="transfer-note">This plan is read-only here, so nothing can be brought in. Exports still work.</p>` : ""}`;
};

const TAKE_OUT = (): string => {
  const rows: Row[] = [
    { chip: ".md", title: "Markdown and Mermaid", text: "The plan files themselves. They render on GitHub as they are.", actions: action("zip", "Download") },
    { chip: ".mmd", title: "Mermaid only", text: "Just the map, for docs, slides and chat.", actions: action("mermaid", "Copy") },
    { chip: ".csv", title: "Fields and scores", text: "For a spreadsheet or a quick chart.", actions: action("csv", "Download") },
    { chip: ".json", title: "graph.json", text: "Stable IDs, typed links and scores, for scripts and agents.", actions: action("json", "Download") },
    { chip: ".svg", title: "Image of this lens", text: "SVG or PNG of what you are looking at.", actions: `${action("svg", "SVG")}${action("png", "PNG")}` },
    { chip: ".pdf", title: "Specs and roadmap", text: "Ready to print or attach.", actions: action("print", "Print") },
  ];
  return `<ul class="transfer-list">${rows.map(rowHtml).join("")}</ul>`;
};

export const transferDialogHtml = (state: AppState): string => `<div class="transfer-head">
    <div>
      <h2 class="transfer-heading" id="transfer-title">Import and export</h2>
      <p class="transfer-sub">Everything happens in your browser. Imports become cards you can review before they are saved; exports are written straight to your disk.</p>
    </div>
    <button${attrs({ type: "button", class: "btn btn-ghost btn-icon transfer-close", "data-transfer": "close", "aria-label": "Close", title: "Close" })}>${icon("close", { size: 16 })}</button>
  </div>
  <div class="transfer-columns">
    <section class="transfer-column" aria-labelledby="transfer-in"><h3 class="transfer-column-title" id="transfer-in">Bring in</h3>${BRING_IN(isEditable(state))}</section>
    <section class="transfer-column" aria-labelledby="transfer-out"><h3 class="transfer-column-title" id="transfer-out">Take out</h3>${TAKE_OUT()}</section>
  </div>
  <div class="transfer-foot">
    ${icon("history", { size: 14 })}
    <p class="transfer-foot-text">Every import is kept as a version, so you can undo it from History.</p>
    <p class="transfer-status" role="status" aria-live="polite"></p>
    ${button({ label: "Done", kind: "primary", attrs: { "data-transfer": "close" } })}
  </div>`;

const download = (name: string, data: Blob): void => {
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const ACCEPT: Record<string, string> = {
  "file-md": ".md,.markdown,.txt,text/markdown,text/plain",
  "file-csv": ".csv,text/csv",
  "file-json": ".json,application/json",
};

/** Asks for one file. Resolves null when the person cancels. */
const chooseFile = (accept: string): Promise<File | null> =>
  new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.addEventListener("change", () => resolve(input.files?.[0] ?? null), { once: true });
    input.addEventListener("cancel", () => resolve(null), { once: true });
    input.click();
  });

let current: HTMLDialogElement | null = null;

/** Shows the dialog as a modal; with a dropped file, brings that file in. */
export const showTransferDialog = (handlers: TransferHandlers, options: TransferOptions = {}): HTMLDialogElement => {
  current?.close();
  const dialog = document.createElement("dialog");
  dialog.className = "transfer-dialog";
  dialog.setAttribute("aria-labelledby", "transfer-title");
  dialog.innerHTML = transferDialogHtml(handlers.state());
  document.body.append(dialog);
  current = dialog;
  const status = dialog.querySelector<HTMLElement>(".transfer-status") as HTMLElement;
  const say = (message: string, problem = false) => {
    status.textContent = message;
    status.classList.toggle("is-problem", problem);
  };

  const graph = () => handlers.state().graph;

  /** Shows an import on the map, or says why it can't be brought in. */
  const bringIn = (make: () => Imported | Promise<Imported>): Promise<void> =>
    Promise.resolve()
      .then(make)
      .then((imported) => {
        const live = graph();
        if (!live) return;
        const files = handlers.files();
        const edit = importEdit(imported);
        const plan = edit(files["plan.md"] ?? "");
        const extra = imported.mode === "replace" ? Object.fromEntries(Object.entries(imported.files).filter(([path]) => path !== "plan.md")) : {};
        const preview = graphFromFolder({ ...files, ...extra, "plan.md": plan });
        const diff = compareGraphs(live, preview);
        const named = new Set(live.phases.map((phase) => phase.name.trim().toLowerCase()));
        const phases = preview.phases.filter((phase) => !named.has(phase.name.trim().toLowerCase())).length;
        if (diff.count + phases === 0) {
          say(`Nothing new: this plan already has everything in ${imported.name}.`);
          return;
        }
        dialog.close();
        handlers.review({ name: imported.name, mode: imported.mode, edit, files: extra, diff, phases });
      })
      .catch((error: unknown) => {
        if (!dialog.open) dialog.showModal();
        say(error instanceof ImportError ? error.message : describeSourceError(error), true);
      });

  const forms = [...dialog.querySelectorAll<HTMLFormElement>("[data-form]")];
  const openForm = (name: string | null) => {
    for (const form of forms) {
      const open = form.dataset.form === name;
      form.hidden = !open;
      dialog.querySelector(`[aria-controls="${form.id}"]`)?.setAttribute("aria-expanded", String(open));
    }
    const form = forms.find((entry) => entry.dataset.form === name);
    form?.querySelector<HTMLElement>("textarea, input")?.focus();
  };

  const run = async (key: string, trigger: HTMLElement) => {
    const live = graph();
    if (!live) return;
    const name = fileSlug(live.meta.name);
    try {
      if (key === "close") dialog.close();
      else if (key === "paste") openForm(trigger.getAttribute("aria-expanded") === "true" ? null : "paste");
      else if (key === "repo") openForm(trigger.getAttribute("aria-expanded") === "true" ? null : "repo");
      else if (key === "cancel-form") {
        const form = trigger.closest<HTMLElement>("[data-form]");
        openForm(null);
        if (form) dialog.querySelector<HTMLElement>(`[aria-controls="${form.id}"]`)?.focus();
      } else if (key in ACCEPT) {
        const file = await chooseFile(ACCEPT[key]);
        if (file) await bringIn(async () => importFile(file.name, await file.text()));
      } else if (key === "zip") {
        download(`${name}-syncrel.zip`, new Blob([zipTexts(syncrelFiles(handlers.files())) as Uint8Array<ArrayBuffer>], { type: "application/zip" }));
        say(`Saved ${name}-syncrel.zip. Unzip it into your repo to get .syncrel/.`);
      } else if (key === "mermaid") {
        await navigator.clipboard.writeText(exportMermaid(live));
        say("Copied the map as Mermaid, with each card's fields as comments.");
      } else if (key === "csv") {
        download(`${name}.csv`, new Blob([exportCsv(live)], { type: "text/csv" }));
        say(`Saved ${name}.csv.`);
      } else if (key === "json") {
        download(`${name}.graph.json`, new Blob([exportGraphJson(live, handlers.files())], { type: "application/json" }));
        say(`Saved ${name}.graph.json.`);
      } else if (key === "svg" || key === "png") {
        const file = `${name}-${handlers.state().lens}.${key}`;
        const svg = await lensSvg();
        if (!svg) {
          say("This lens has nothing to draw yet.", true);
          return;
        }
        if (key === "svg") download(file, new Blob([svg], { type: "image/svg+xml" }));
        else download(file, await svgToPng(svg));
        say(`Saved ${file}.`);
      } else if (key === "print") {
        dialog.close();
        printSpecsAndRoadmap(live);
      }
    } catch (error) {
      say(error instanceof Error ? error.message : String(error), true);
    }
  };

  dialog.addEventListener("click", (event) => {
    // A click on the backdrop lands on the dialog element itself.
    if (event.target === dialog) {
      dialog.close();
      return;
    }
    const trigger = (event.target as HTMLElement).closest<HTMLElement>("[data-transfer]");
    if (trigger && !trigger.hasAttribute("disabled")) void run(trigger.dataset.transfer as string, trigger);
  });

  dialog.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    if (form.dataset.form === "paste") {
      const text = (form.querySelector("textarea") as HTMLTextAreaElement).value;
      if (!text.trim()) {
        say("Paste a Mermaid flowchart first.", true);
        return;
      }
      void bringIn(() => importMermaid("Pasted Mermaid", text));
    } else if (form.dataset.form === "repo") {
      const input = form.querySelector("input") as HTMLInputElement;
      const ref = parseGitHubInput(input.value);
      if (!ref) {
        say(input.value.trim() ? "That doesn't look like a GitHub repo. Try owner/repo." : "Enter a public repo as owner/repo.", true);
        input.focus();
        return;
      }
      say(`Reading ${repoName(ref)}…`);
      void bringIn(async () => importPlanFiles(repoName(ref), await githubSource(ref).read()));
    }
  });

  dialog.addEventListener("close", () => {
    if (current === dialog) current = null;
    dialog.remove();
  });

  dialog.showModal();
  if (options.file) {
    const file = options.file;
    say(`Reading ${file.name}…`);
    void bringIn(async () => importFile(file.name, await file.text()));
  }
  return dialog;
};
