// GitHub addresses: what people paste ("acme/acme-app", "github.com/acme/acme-app",
// a /tree/ link) and the `?src=gh:<owner>/<repo>[@<ref>][:<path>]` parameter (ARCHITECTURE.md §2).

import { type Fetcher, MissingPlanError, fetchPlanFolder } from "./fetch-folder";
import { poll } from "./poll";
import { type PlanSource, PlanSourceError, type PlanTexts, type WatchHandlers } from "./types";

export interface GitHubRef {
  owner: string;
  repo: string;
  /** Branch, tag or commit. HEAD when left out. */
  ref?: string;
  /** The plan folder inside the repo. `.syncrel` when left out. */
  path?: string;
}

export const DEFAULT_PLAN_PATH = ".syncrel";

const OWNER = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const REPO = /^[A-Za-z0-9._-]{1,100}$/;
const REF = /^[A-Za-z0-9._/-]{1,200}$/;

const cleanPath = (path: string | undefined): string | undefined => {
  const trimmed = (path ?? "").replace(/^\/+|\/+$/g, "");
  if (!trimmed || trimmed === DEFAULT_PLAN_PATH) return undefined;
  if (trimmed.split("/").some((part) => part === ".." || part === "")) return undefined;
  return trimmed;
};

const make = (owner: string, repo: string, ref?: string, path?: string): GitHubRef | null => {
  const name = repo.replace(/\.git$/i, "");
  if (!OWNER.test(owner) || !REPO.test(name) || name === "." || name === "..") return null;
  if (ref !== undefined && (!REF.test(ref) || ref.includes(".."))) return null;
  const folder = cleanPath(path);
  return { owner, repo: name, ...(ref ? { ref } : {}), ...(folder ? { path: folder } : {}) };
};

/** Reads the `src` parameter: `gh:owner/repo`, `gh:owner/repo@main`, `gh:owner/repo@main:plans/.syncrel`. */
export const parseSrc = (src: string | null | undefined): GitHubRef | null => {
  const match = /^gh:([^/@:]+)\/([^/@:]+)(?:@([^:]+))?(?::(.+))?$/.exec((src ?? "").trim());
  return match ? make(match[1], match[2], match[3], match[4]) : null;
};

/** Writes the `src` parameter. */
export const formatSrc = (ref: GitHubRef): string =>
  `gh:${ref.owner}/${ref.repo}${ref.ref ? `@${ref.ref}` : ""}${ref.path ? `:${ref.path}` : ""}`;

/** Reads what someone typed or pasted into "Load from GitHub". */
export const parseGitHubInput = (input: string): GitHubRef | null => {
  const text = input.trim();
  if (!text) return null;
  if (text.startsWith("gh:")) return parseSrc(text);
  const bare = text
    .replace(/^https?:\/\//i, "")
    .replace(/^(www\.)?github\.com\//i, "")
    .replace(/[?#].*$/, "")
    .replace(/\/+$/, "");
  // owner/repo/tree/<ref>/<path…>
  const tree = /^([^/]+)\/([^/]+)\/tree\/([^/]+)(?:\/(.+))?$/.exec(bare);
  if (tree) return make(tree[1], tree[2], tree[3], tree[4]);
  // owner/repo, owner/repo@ref, owner/repo@ref:path
  const short = /^([^/@:]+)\/([^/@:]+)(?:@([^:]+))?(?::(.+))?$/.exec(bare);
  return short ? make(short[1], short[2], short[3], short[4]) : null;
};

/** The raw file base for a repo's plan folder, ending in `/`. Never the GitHub API. */
export const rawBase = (ref: GitHubRef): string =>
  `https://raw.githubusercontent.com/${ref.owner}/${ref.repo}/${ref.ref ?? "HEAD"}/${ref.path ?? DEFAULT_PLAN_PATH}/`;

/** "acme/acme-app", for the plan name line. */
export const repoName = (ref: GitHubRef): string => `${ref.owner}/${ref.repo}`;

/** Re-fetch every 30 seconds while the tab is visible; not at all while hidden. */
export const GITHUB_POLL = { visible: 30_000, hidden: null };

/** The paths whose text differs between two reads, including added and removed files. */
export const changedPaths = (before: PlanTexts, after: PlanTexts): string[] =>
  [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((path) => before[path] !== after[path]).sort();

/** GitHubSource: reads a public repo's plan from raw.githubusercontent.com. Always read-only. */
export const githubSource = (ref: GitHubRef, fetcher?: Fetcher): PlanSource => {
  let texts: PlanTexts = {};
  const read = async (): Promise<PlanTexts> => {
    try {
      texts = await fetchPlanFolder(rawBase(ref), fetcher);
      return { ...texts };
    } catch (error) {
      if (error instanceof MissingPlanError) {
        throw new PlanSourceError(
          `Couldn't find ${ref.path ?? DEFAULT_PLAN_PATH}/plan.md in ${repoName(ref)}${ref.ref ? ` at ${ref.ref}` : ""}. Check that the repo is public and has a plan.`,
        );
      }
      throw error;
    }
  };
  return {
    info: {
      kind: "github",
      repo: repoName(ref),
      ...(ref.ref ? { branch: ref.ref } : {}),
      readOnly: true,
      readOnlyReason: "This plan is loaded from GitHub, so changes can't be saved here.",
    },
    read,
    watch(handlers: WatchHandlers) {
      const timer = poll(async () => {
        const before = texts;
        try {
          const after = await read();
          handlers.ok();
          const changed = changedPaths(before, after);
          if (changed.length > 0) handlers.changed(after, changed);
        } catch (error) {
          handlers.failed(error);
        }
      }, GITHUB_POLL);
      return () => timer.stop();
    },
  };
};
