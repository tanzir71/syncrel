// A stand-in for the File System Access API, installed before the page loads. The folder
// lives in memory; tests change files with `window.__folder.write(path, text)`.

import type { Page } from "@playwright/test";

export type FolderTree = Record<string, string>;

/** Installs `showDirectoryPicker` resolving to a folder named `name` holding `files` (path → text). */
export const installFakeFolder = async (page: Page, name: string, files: FolderTree): Promise<void> => {
  await page.addInitScript(
    ({ name, files }) => {
      const contents = new Map<string, { text: string; modified: number }>();
      let clock = 1_000_000;
      for (const [path, text] of Object.entries(files)) contents.set(path, { text, modified: (clock += 1000) });
      const notFound = () => new DOMException("Not found", "NotFoundError");
      const childNames = (prefix: string) =>
        [...new Set([...contents.keys()].filter((path) => path.startsWith(prefix)).map((path) => path.slice(prefix.length).split("/")[0]))];

      const fileHandle = (path: string, fileName: string) => ({
        kind: "file",
        name: fileName,
        async getFile() {
          const entry = contents.get(path);
          if (!entry) throw notFound();
          return new File([entry.text], fileName, { lastModified: entry.modified });
        },
        async createWritable() {
          let text = "";
          return {
            async write(data: string) {
              text += data;
            },
            async close() {
              contents.set(path, { text, modified: (clock += 1000) });
            },
          };
        },
        async isSameEntry(other: { path?: string }) {
          return other?.path === path;
        },
        path,
      });

      const dirHandle = (prefix: string, dirName: string): unknown => ({
        kind: "directory",
        name: dirName,
        path: prefix,
        async getDirectoryHandle(child: string, options?: { create?: boolean }) {
          if (contents.has(`${prefix}${child}`)) throw notFound();
          // A folder exists while it holds a file; one made with create stays empty until written to.
          if (!childNames(prefix).includes(child) && !options?.create) throw notFound();
          return dirHandle(`${prefix}${child}/`, child);
        },
        async getFileHandle(child: string, options?: { create?: boolean }) {
          if (!contents.has(`${prefix}${child}`)) {
            if (!options?.create) throw notFound();
            contents.set(`${prefix}${child}`, { text: "", modified: (clock += 1000) });
          }
          return fileHandle(`${prefix}${child}`, child);
        },
        async *values() {
          for (const child of childNames(prefix)) {
            yield contents.has(`${prefix}${child}`) ? fileHandle(`${prefix}${child}`, child) : dirHandle(`${prefix}${child}/`, child);
          }
        },
        async isSameEntry(other: { path?: string }) {
          return other?.path === prefix;
        },
        async queryPermission() {
          return "granted";
        },
        async requestPermission() {
          return "granted";
        },
      });

      const root = dirHandle("", name);
      Object.assign(window, {
        showDirectoryPicker: async () => root,
        __folder: {
          write(path: string, text: string) {
            contents.set(path, { text, modified: (clock += 1000) });
          },
          read(path: string) {
            return contents.get(path)?.text ?? null;
          },
          remove(path: string) {
            contents.delete(path);
          },
        },
      });
    },
    { name, files },
  );
};
