// FolderSource: a folder on this computer through the File System Access API (Chrome, Edge).
// If the chosen folder contains `.syncrel/`, that is the plan; if it is `.syncrel/`, it is
// used as is. The repo's `.git/HEAD` gives the branch when the repo root was chosen.

import { NO_PLAN_HERE, type PlanFiles, type PlanSource, PlanSourceError } from "./types";

type Mode = { mode: "read" | "readwrite" };

/** The parts of the File System Access API that TypeScript's DOM types leave out. */
interface PermissionHandle {
  queryPermission?(options: Mode): Promise<PermissionState>;
  requestPermission?(options: Mode): Promise<PermissionState>;
}

interface IterableDirectory {
  values(): AsyncIterable<FileSystemHandle>;
}

interface PickerWindow {
  showDirectoryPicker(options?: Mode & { id?: string }): Promise<FileSystemDirectoryHandle>;
}

export const canPickFolders = (): boolean => typeof window !== "undefined" && "showDirectoryPicker" in window;

/** Asks for a folder. Resolves null when the person cancels. */
export const pickFolder = async (): Promise<FileSystemDirectoryHandle | null> => {
  try {
    return await (window as unknown as PickerWindow).showDirectoryPicker({ mode: "readwrite", id: "syncrel-plan" });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return null;
    throw error;
  }
};

/** Makes sure we may read and write the folder. Must run from a click when asking again. */
export const ensurePermission = async (handle: FileSystemDirectoryHandle): Promise<boolean> => {
  const permission = handle as unknown as PermissionHandle;
  const mode: Mode = { mode: "readwrite" };
  if ((await permission.queryPermission?.(mode)) === "granted") return true;
  return (await permission.requestPermission?.(mode)) === "granted";
};

const childDirectory = async (dir: FileSystemDirectoryHandle, name: string): Promise<FileSystemDirectoryHandle | null> => {
  try {
    return await dir.getDirectoryHandle(name);
  } catch {
    return null;
  }
};

const readFile = async (dir: FileSystemDirectoryHandle, name: string): Promise<File | null> => {
  try {
    return await (await dir.getFileHandle(name)).getFile();
  } catch {
    return null;
  }
};

/** The branch named in `.git/HEAD` ("ref: refs/heads/main"), if any. */
export const branchFromHead = (head: string): string | undefined => /^ref:\s*refs\/heads\/(.+?)\s*$/m.exec(head)?.[1];

export interface PlanDirectory {
  /** The folder holding plan.md. */
  plan: FileSystemDirectoryHandle;
  /** The repo root, when the person chose it (not `.syncrel` itself). */
  root: FileSystemDirectoryHandle | null;
}

/** Finds the plan folder in what the person chose. */
export const resolvePlanDirectory = async (chosen: FileSystemDirectoryHandle): Promise<PlanDirectory> => {
  if (chosen.name === ".syncrel") return { plan: chosen, root: null };
  const inner = await childDirectory(chosen, ".syncrel");
  if (inner && (await readFile(inner, "plan.md"))) return { plan: inner, root: chosen };
  if (await readFile(chosen, "plan.md")) return { plan: chosen, root: null };
  throw new PlanSourceError(NO_PLAN_HERE);
};

const OPTIONAL = ["log.md", "review.md", "rules.md"];

/** Reads plan.md, log.md, review.md, rules.md and specs/*.md, with each file's last change time. */
export const readPlanDirectory = async (
  dir: FileSystemDirectoryHandle,
): Promise<{ files: PlanFiles; modified: Record<string, number> }> => {
  const files: PlanFiles = {};
  const modified: Record<string, number> = {};
  const take = async (path: string, file: File | null) => {
    if (!file) return;
    files[path] = await file.text();
    modified[path] = file.lastModified;
  };
  const plan = await readFile(dir, "plan.md");
  if (!plan) throw new PlanSourceError(NO_PLAN_HERE);
  await take("plan.md", plan);
  await Promise.all(OPTIONAL.map(async (name) => take(name, await readFile(dir, name))));
  const specs = await childDirectory(dir, "specs");
  if (specs) {
    for await (const entry of (specs as unknown as IterableDirectory).values()) {
      if (entry.kind === "file" && /\.md$/i.test(entry.name)) {
        await take(`specs/${entry.name}`, await (entry as FileSystemFileHandle).getFile());
      }
    }
  }
  return { files, modified };
};

export interface FolderSource extends PlanSource {
  readonly handle: FileSystemDirectoryHandle;
  /** Last change time of each file at the last read, for watching. */
  readonly modified: Record<string, number>;
}

export const folderSource = async (chosen: FileSystemDirectoryHandle): Promise<FolderSource> => {
  const { plan, root } = await resolvePlanDirectory(chosen);
  let branch: string | undefined;
  if (root) {
    const git = await childDirectory(root, ".git");
    const head = git ? await readFile(git, "HEAD") : null;
    if (head) branch = branchFromHead(await head.text());
  }
  const modified: Record<string, number> = {};
  return {
    handle: plan,
    modified,
    info: {
      kind: "folder",
      ...(root ? { repo: root.name } : {}),
      ...(branch ? { branch } : {}),
      readOnly: false,
    },
    async read() {
      const result = await readPlanDirectory(plan);
      for (const key of Object.keys(modified)) delete modified[key];
      Object.assign(modified, result.modified);
      return result.files;
    },
  };
};
