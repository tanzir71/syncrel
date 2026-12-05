// DropSource: a .syncrel folder, a repo folder, a PLAN.md or a Mermaid file dropped on the page.
// Also the folder picker for browsers without File System Access, which hands over a list of
// files. Both are copies, so they are read-only.

import { planFromMermaid } from "../format/plan";
import type { SourceInfo } from "../store/app-state";
import { findPlanFolder, planFilesIn } from "./plan-files";
import { NO_PLAN_HERE, type PlanFiles, type PlanSource, PlanSourceError } from "./types";

export interface PathFile {
  path: string;
  file: File;
}

const DROP_INFO = {
  kind: "drop",
  readOnly: true,
  readOnlyReason: "Dropped files are a copy, so changes can't be saved. Open the folder to edit.",
} as const;

const stripExtension = (name: string): string => name.replace(/\.[^.]+$/, "");

/** Reads a set of files into a plan. Only the plan folder's files are read. */
export const planFromFiles = async (files: readonly PathFile[]): Promise<{ files: PlanFiles; folder: string }> => {
  if (files.length === 1 && /\.(mmd|mermaid)$/i.test(files[0].path)) {
    const name = stripExtension(files[0].path.split("/").pop() ?? "Plan");
    return { files: { "plan.md": planFromMermaid(name, await files[0].file.text()) }, folder: name };
  }
  if (files.length === 1 && /\.md$/i.test(files[0].path)) {
    return { files: { "plan.md": await files[0].file.text() }, folder: "" };
  }
  const paths = files.map((file) => file.path);
  const folder = findPlanFolder(paths);
  if (folder === null) throw new PlanSourceError(NO_PLAN_HERE);
  const byPath = new Map(files.map((file) => [file.path, file.file]));
  const wanted = planFilesIn(paths, folder);
  const texts = await Promise.all(Object.values(wanted).map((path) => (byPath.get(path) as File).text()));
  return { files: Object.fromEntries(Object.keys(wanted).map((name, index) => [name, texts[index]])), folder };
};

/** The repo or folder name to show: "acme-app" for "acme-app/.syncrel/". */
export const folderLabel = (folder: string): string | undefined => {
  const parts = folder.split("/").filter(Boolean);
  if (parts.at(-1) === ".syncrel") parts.pop();
  return parts.at(-1);
};

const memorySource = (files: readonly PathFile[], info: SourceInfo): PlanSource => {
  let cached: Promise<{ files: PlanFiles; folder: string }> | null = null;
  const load = () => (cached ??= planFromFiles(files));
  return {
    info,
    async read() {
      return { ...(await load()).files };
    },
  };
};

// ---------- Dropped items ----------

/** What a drop carries, taken while the drop event runs (the browser empties it afterwards). */
export interface DropItems {
  entries: FileSystemEntry[];
  files: File[];
}

export const captureDrop = (data: DataTransfer): DropItems => ({
  entries: [...data.items]
    .filter((item) => item.kind === "file")
    .map((item) => item.webkitGetAsEntry())
    .filter((entry): entry is FileSystemEntry => entry !== null),
  files: [...data.files],
});

const listDirectory = (dir: FileSystemDirectoryEntry): Promise<FileSystemEntry[]> =>
  new Promise((resolve, reject) => {
    const reader = dir.createReader();
    const all: FileSystemEntry[] = [];
    const next = () =>
      reader.readEntries((batch) => {
        if (batch.length === 0) resolve(all);
        else {
          all.push(...batch);
          next();
        }
      }, reject);
    next();
  });

const fileOf = (entry: FileSystemFileEntry): Promise<File> => new Promise((resolve, reject) => entry.file(resolve, reject));

const isDirectory = (entry: FileSystemEntry): entry is FileSystemDirectoryEntry => entry.isDirectory;
const isFile = (entry: FileSystemEntry): entry is FileSystemFileEntry => entry.isFile;

/** The files of a plan folder: its own files and those in specs/. */
const planFolderFiles = async (dir: FileSystemDirectoryEntry, prefix: string): Promise<PathFile[]> => {
  const result: PathFile[] = [];
  for (const entry of await listDirectory(dir)) {
    if (isFile(entry) && /\.md$/i.test(entry.name)) result.push({ path: `${prefix}${entry.name}`, file: await fileOf(entry) });
    if (isDirectory(entry) && entry.name === "specs") {
      for (const spec of await listDirectory(entry)) {
        if (isFile(spec) && /\.md$/i.test(spec.name)) result.push({ path: `${prefix}specs/${spec.name}`, file: await fileOf(spec) });
      }
    }
  }
  return result;
};

/** Reads a dropped folder without walking the whole repo: its `.syncrel/` if it has one, else its own plan files. */
const droppedFolderFiles = async (dir: FileSystemDirectoryEntry): Promise<PathFile[]> => {
  if (dir.name === ".syncrel") return planFolderFiles(dir, ".syncrel/");
  const inner = (await listDirectory(dir)).find((entry): entry is FileSystemDirectoryEntry => isDirectory(entry) && entry.name === ".syncrel");
  return inner ? planFolderFiles(inner, `${dir.name}/.syncrel/`) : planFolderFiles(dir, `${dir.name}/`);
};

export const dropSource = async (items: DropItems): Promise<PlanSource> => {
  const files: PathFile[] = [];
  if (items.entries.length > 0) {
    for (const entry of items.entries) {
      if (isDirectory(entry)) files.push(...(await droppedFolderFiles(entry)));
      else if (isFile(entry)) files.push({ path: entry.name, file: await fileOf(entry) });
    }
  } else {
    files.push(...items.files.map((file) => ({ path: file.name, file })));
  }
  if (files.length === 0) throw new PlanSourceError(NO_PLAN_HERE);
  const { folder } = await planFromFiles(files);
  const label = folderLabel(folder) ?? (files.length === 1 ? files[0].path : undefined);
  return memorySource(files, { ...DROP_INFO, ...(label ? { repo: label } : {}) });
};

// ---------- Folders in browsers without File System Access ----------

/** Opens the browser's folder picker as a list of files. Resolves null when cancelled. */
export const pickFolderAsFiles = (): Promise<File[] | null> =>
  new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    input.setAttribute("webkitdirectory", "");
    input.addEventListener("change", () => resolve(input.files ? [...input.files] : null), { once: true });
    input.addEventListener("cancel", () => resolve(null), { once: true });
    input.click();
  });

export const fileListSource = async (list: readonly File[]): Promise<PlanSource> => {
  const files = list.map((file) => ({ path: file.webkitRelativePath || file.name, file }));
  const { folder } = await planFromFiles(files);
  const label = folderLabel(folder);
  return memorySource(files, {
    kind: "folder",
    ...(label ? { repo: label } : {}),
    readOnly: true,
    readOnlyReason: "This browser can only read folders.",
  });
};
