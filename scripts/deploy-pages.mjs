// Builds the site and publishes dist/ to the gh-pages branch, which GitHub Pages serves.
// No GitHub Actions: each deploy is one new commit on top of gh-pages, never a force push.
//
//   npm run deploy                 build, check the budget, publish
//   npm run deploy -- --dry        build and make the commit, but don't push
//   npm run deploy -- --allow-dirty   publish even with uncommitted changes to tracked files

import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const BRANCH = "gh-pages";
const args = process.argv.slice(2);
const dry = args.includes("--dry");
const allowDirty = args.includes("--allow-dirty");

const git = (gitArgs, options = {}) =>
  execFileSync("git", gitArgs, { encoding: "utf8", ...options, env: { ...process.env, ...options.env } }).trim();
const run = (command, env = {}) => execFileSync(command, { stdio: "inherit", shell: true, env: { ...process.env, ...env } });

const root = git(["rev-parse", "--show-toplevel"]);
const dist = resolve(root, "dist");

// The site should match a commit, so its build stamp tells the truth.
const dirty = git(["status", "--porcelain", "--untracked-files=no"]);
if (dirty && !allowDirty) {
  console.error(`Commit these first, or pass --allow-dirty:\n${dirty}`);
  process.exit(1);
}

const sha = git(["rev-parse", "HEAD"]);
const ref = git(["rev-parse", "--abbrev-ref", "HEAD"]);
const subject = git(["log", "-1", "--pretty=%s"]);
const milestone = /^M\d+/.exec(subject)?.[0] ?? "dev";

run("npm run build", { SYNCREL_BUILD_SHA: sha, SYNCREL_BUILD_REF: ref, SYNCREL_MILESTONE: milestone });
run("npm run check:bundle");
// Without this, Pages runs Jekyll, which drops the examples' .syncrel folders.
writeFileSync(join(dist, ".nojekyll"), "");

// Build on the published branch, so the deploy is a fast-forward.
let parent = null;
if (git(["ls-remote", "--heads", "origin", BRANCH])) {
  git(["fetch", "--quiet", "origin", `+refs/heads/${BRANCH}:refs/remotes/origin/${BRANCH}`]);
  parent = git(["rev-parse", `refs/remotes/origin/${BRANCH}`]);
}

// Stage dist/ into a throwaway index, so the working tree and the real index stay untouched.
const scratch = mkdtempSync(join(tmpdir(), "syncrel-deploy-"));
const env = { GIT_DIR: resolve(root, git(["rev-parse", "--git-dir"])), GIT_WORK_TREE: dist, GIT_INDEX_FILE: join(scratch, "index") };
let commit;
try {
  // Source maps stay out: they change on every build and would bloat the branch.
  git(["-c", "core.autocrlf=false", "-c", "core.safecrlf=false", "add", "--all", "--force", "--", ".", ":(exclude,glob)**/*.map"], { cwd: dist, env });
  const tree = git(["write-tree"], { cwd: dist, env });
  if (parent && git(["rev-parse", `${parent}^{tree}`]) === tree) {
    console.log(`Nothing new to publish: ${BRANCH} already has this build.`);
    process.exit(0);
  }
  const message = `Deploy ${sha.slice(0, 7)}: ${subject}`;
  commit = git(["commit-tree", tree, ...(parent ? ["-p", parent] : []), "-m", message], { cwd: dist, env: { GIT_DIR: env.GIT_DIR } });
} finally {
  rmSync(scratch, { recursive: true, force: true });
}

if (dry) {
  console.log(`Made ${commit.slice(0, 7)} for ${BRANCH}; not pushed (--dry).`);
  process.exit(0);
}

git(["push", "--quiet", "origin", `${commit}:refs/heads/${BRANCH}`]);

const remote = git(["remote", "get-url", "origin"]);
const match = /github\.com[:/]([^/]+)\/([^/.]+)/.exec(remote);
const site = match ? `https://${match[1]}.github.io/${match[2]}/` : "your GitHub Pages site";
console.log(`Published ${sha.slice(0, 7)} (${milestone}) to ${BRANCH} as ${commit.slice(0, 7)}. Live in a minute or two at ${site}`);
