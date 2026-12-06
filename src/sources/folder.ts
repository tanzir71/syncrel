// FolderSource: a folder on this computer through the File System Access API (Chrome, Edge).
// If the chosen folder contains `.syncrel/`, that is the plan; if it is `.syncrel/`, it is
// used as is. The repo's `.git/HEAD` gives the branch when the repo root was chosen.

import { poll } from "./poll";
import { NO_PLAN_HERE, type PlanSource, PlanSourceError, type PlanTexts, type WatchHandlers } from "./types";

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

/** The handle for a plan file such as "plan.md" or "specs/SR-14.md", inside the plan folder. With `create`, makes it. */
const fileHandleAt = async (dir: FileSystemDirectoryHandle, path: string, create = false): Promise<FileSystemFileHandle> => {
  const parts = path.split("/");
  let folder = dir;
  for (const part of parts.slice(0, -1)) folder = await folder.getDirectoryHandle(part, { create });
  return folder.getFileHandle(parts[parts.length - 1], { create });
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

/** The plan files in the folder right now, as path → File (not read yet). plan.md is required. */
export const listPlanDirectory = async (dir: FileSystemDirectoryHandle): Promise<Map<string, File>> => {
  const found = new Map<string, File>();
  const plan = await readFile(dir, "plan.md");
  if (!plan) throw new PlanSourceError("plan.md is missing from the folder.");
  found.set("plan.md", plan);
  for (const name of OPTIONAL) {
    const file = await readFile(dir, name);
    if (file) found.set(name, file);
  }
  const specs = await childDirectory(dir, "specs");
  if (specs) {
    for await (const entry of (specs as unknown as IterableDirectory).values()) {
      if (entry.kind === "file" && /\.md$/i.test(entry.name)) {
        found.set(`specs/${entry.name}`, await (entry as FileSystemFileHandle).getFile());
      }
    }
  }
  return found;
};

/** Reads plan.md, log.md, review.md, rules.md and specs/*.md, with each file's last change time. */
export const readPlanDirectory = async (
  dir: FileSystemDirectoryHandle,
): Promise<{ files: PlanTexts; modified: Record<string, number> }> => {
  const files: PlanTexts = {};
  const modified: Record<string, number> = {};
  for (const [path, file] of await listPlanDirectory(dir)) {
    files[path] = await file.text();
    modified[path] = file.lastModified;
  }
  return { files, modified };
};

/** FileSystemObserver, where the browser has it (Chrome 133 and later). */
interface ObserverConstructor {
  new (callback: () => void): { observe(handle: FileSystemHandle, options?: { recursive?: boolean }): Promise<void>; disconnect(): void };
}

/** Polling while a FileSystemObserver is not available: every second, every 10 seconds when hidden. */
export const FOLDER_POLL = { visible: 1000, hidden: 10_000 };
/** A safety net next to a FileSystemObserver, which can miss changes. */
const FOLDER_POLL_OBSERVED = { visible: 10_000, hidden: 10_000 };

export interface FolderSource extends PlanSource {
  readonly handle: FileSystemDirectoryHandle;
  /** Re-reads the files whose change time moved; returns the paths whose text changed, was added or removed. */
  refresh(): Promise<string[]>;
}

export const folderSource = async (chosen: FileSystemDirectoryHandle): Promise<FolderSource> => {
  const { plan, root } = await resolvePlanDirectory(chosen);
  let branch: string | undefined;
  if (root) {
    const git = await childDirectory(root, ".git");
    const head = git ? await readFile(git, "HEAD") : null;
    if (head) branch = branchFromHead(await head.text());
  }
  let texts: PlanTexts = {};
  let modified: Record<string, number> = {};

  const refresh = async (): Promise<string[]> => {
    const now = await listPlanDirectory(plan);
    const changed: string[] = [];
    const next: PlanTexts = {};
    const nextModified: Record<string, number> = {};
    for (const [path, file] of now) {
      nextModified[path] = file.lastModified;
      if (path in texts && modified[path] === file.lastModified) {
        next[path] = texts[path];
        continue;
      }
      next[path] = await file.text();
      if (next[path] !== texts[path]) changed.push(path);
    }
    for (const path of Object.keys(texts)) if (!now.has(path)) changed.push(path);
    texts = next;
    modified = nextModified;
    return changed;
  };

  return {
    handle: plan,
    info: {
      kind: "folder",
      ...(root ? { repo: root.name } : {}),
      ...(branch ? { branch } : {}),
      readOnly: false,
    },
    async read() {
      const result = await readPlanDirectory(plan);
      texts = result.files;
      modified = result.modified;
      return { ...texts };
    },
    refresh,
    async readFile(path) {
      try {
        return await (await (await fileHandleAt(plan, path)).getFile()).text();
      } catch {
        return null;
      }
    },
    async gitLog() {
      if (!root) return null;
      try {
        const git = await childDirectory(root, ".git");
        const logs = git ? await childDirectory(git, "logs") : null;
        const head = logs ? await readFile(logs, "HEAD") : null;
        if (!git || !head) return null;
        const config = await readFile(git, "config");
        return { log: await head.text(), config: config ? await config.text() : null };
      } catch {
        return null;
      }
    },
    async writeFile(path, text) {
      const handle = await fileHandleAt(plan, path, true);
      const writable = await handle.createWritable();
      await writable.write(text);
      await writable.close();
      // Our own write is not news: remember it, so the next check skips it.
      texts[path] = text;
      modified[path] = (await handle.getFile()).lastModified;
    },
    watch(handlers: WatchHandlers) {
      const check = async () => {
        try {
          const changed = await refresh();
          handlers.ok();
          if (changed.length > 0) handlers.changed({ ...texts }, changed);
        } catch (error) {
          handlers.failed(error);
        }
      };
      let timer = poll(check, FOLDER_POLL);
      let observer: InstanceType<ObserverConstructor> | null = null;
      const Observer = (globalThis as { FileSystemObserver?: ObserverConstructor }).FileSystemObserver;
      if (Observer) {
        try {
          observer = new Observer(() => timer.now());
          observer.observe(plan, { recursive: true }).then(
            () => {
              timer.stop();
              timer = poll(check, FOLDER_POLL_OBSERVED);
            },
            () => {
              observer?.disconnect();
              observer = null;
            },
          );
        } catch {
          observer = null;
        }
      }
      return () => {
        timer.stop();
        observer?.disconnect();
      };
    },
  };
};
