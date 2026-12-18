import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { graphFromFolder } from "../../src/model/graph";
import { changedPaths, clockLabel, compareGraphs, countsText, dayLabel, githubRemote, parseGitLog, versionCounts, versionLabel, versionWords } from "../../src/model/history";
import { appendReviewNote } from "../../src/format/review";
import { describeFileChange } from "../../src/model/review";
import { memoryVersions } from "../../src/store/history";
import { agentChange, agentLogEntry } from "../support/agent-change";

const DIR = "handoff/examples/q3-product-strategy/.syncrel";
const PLAN = readFileSync(`${DIR}/plan.md`, "utf8");
const LOG = readFileSync(`${DIR}/log.md`, "utf8");
const REVIEW = readFileSync(`${DIR}/review.md`, "utf8");
const BEFORE_FILES = { "plan.md": PLAN, "log.md": LOG, "review.md": REVIEW };
const AFTER_FILES = { "plan.md": agentChange(PLAN), "log.md": agentLogEntry(LOG), "review.md": REVIEW };
const BEFORE = graphFromFolder(BEFORE_FILES);
const AFTER = graphFromFolder(AFTER_FILES);

const HASH_A = "a91c2e0".padEnd(40, "0");
const HASH_B = "7be4100".padEnd(40, "1");
const HASH_C = "3f9d020".padEnd(40, "2");
const ZERO = "0".repeat(40);

describe("what a version changed", () => {
  it("names the first version and then each file's change", () => {
    expect(versionWords(null, BEFORE, Object.keys(BEFORE_FILES))).toBe("The plan as Syncrel first saw it");
    const paths = changedPaths(BEFORE_FILES, AFTER_FILES);
    expect(paths).toEqual(["log.md", "plan.md"]);
    const words = versionWords(BEFORE, AFTER, paths);
    expect(words.startsWith(describeFileChange("plan.md", BEFORE, AFTER).replace(/^./, (first) => first.toUpperCase()))).toBe(true);
    expect(words).toContain("; ");
    expect(versionWords(BEFORE, BEFORE, [])).toBe("No changes to the plan");
  });

  it("counts cards added, changed and removed", () => {
    expect(versionCounts(null, BEFORE)).toEqual({ added: 0, changed: 0, removed: 0 });
    expect(versionCounts(BEFORE, AFTER)).toEqual({ added: 1, changed: 1, removed: 0 });
    expect(versionCounts(AFTER, BEFORE)).toEqual({ added: 0, changed: 1, removed: 1 });
    expect(countsText({ added: 1, changed: 2, removed: 1 })).toBe("+1  ~2  −1");
    expect(countsText({ added: 0, changed: 0, removed: 0 })).toBe("");
  });

  it("says what the review notes gained", () => {
    const sentBack = appendReviewNote(REVIEW, { date: "2026-12-05 20:04", subject: "D2 Usage preview in admin console", text: "Send back: Keep it to admins only." });
    const answered = appendReviewNote(sentBack, { date: "2026-12-05 20:05", subject: "Question 2.4", text: "Answer: Round up." });
    const graph = graphFromFolder({ ...AFTER_FILES, "review.md": sentBack });
    expect(describeFileChange("review.md", AFTER, graph)).toBe("sent back a change");
    expect(describeFileChange("review.md", graph, graphFromFolder({ ...AFTER_FILES, "review.md": answered }))).toBe("answered a question");
    expect(describeFileChange("review.md", AFTER, AFTER)).toBe("edited the review notes");
  });
});

describe("commits from the git log", () => {
  const log = [
    `${ZERO} ${HASH_C} Codex <codex@example.com> 1764886200 +0000\tcommit (initial): Event schema; spec SR-14, sections 1 to 3`,
    `${HASH_C} ${HASH_B} Claude Code <agent@example.com> 1764950520 +0000\tcommit: Marked Metered events API done`,
    `${HASH_B} ${HASH_B} Tanzir <me@example.com> 1764950600 +0000\tcheckout: moving from main to redesign`,
    `${HASH_B} ${HASH_A} Tanzir <me@example.com> 1764963660 +0000\tcommit: Approved the plan changes`,
    `${HASH_A} ${HASH_B} Tanzir <me@example.com> 1764963700 +0000\treset: moving to HEAD~1`,
    `${HASH_B} ${HASH_A} Tanzir <me@example.com> 1764963760 +0000\tcommit (amend): Approved the plan changes`,
    "",
  ].join("\n");

  it("keeps commits only, each once, newest first, without emails", () => {
    const commits = parseGitLog(log, "https://github.com/acme/app");
    expect(commits.map((commit) => [commit.hash.slice(0, 7), commit.author, commit.message])).toEqual([
      ["a91c2e0", "Tanzir", "Approved the plan changes"],
      ["7be4100", "Claude Code", "Marked Metered events API done"],
      ["3f9d020", "Codex", "Event schema; spec SR-14, sections 1 to 3"],
    ]);
    expect(commits[0].ts).toBe(1764963760_000);
    expect(commits[0].url).toBe(`https://github.com/acme/app/commit/${HASH_A}`);
    expect(JSON.stringify(commits)).not.toContain("@");
    expect(parseGitLog(log.replaceAll("\n", "\r\n"))).toHaveLength(3);
    expect(parseGitLog(log)[0].url).toBeUndefined();
  });

  it("finds the GitHub repository from the origin remote", () => {
    expect(githubRemote('[core]\n\tbare = false\n[remote "origin"]\n\turl = https://github.com/acme/app.git\n\tfetch = +refs/heads/*:refs/remotes/origin/*\n')).toBe("https://github.com/acme/app");
    expect(githubRemote('[remote "origin"]\n\turl = git@github.com:acme/app.git\n')).toBe("https://github.com/acme/app");
    expect(githubRemote('[remote "upstream"]\n\turl = https://github.com/other/app.git\n[remote "origin"]\n\turl = https://gitlab.com/acme/app.git\n')).toBeNull();
    expect(githubRemote(null)).toBeNull();
  });
});

describe("two versions compared", () => {
  it("marks added and changed cards, the new link, and the score that moved", () => {
    const diff = compareGraphs(BEFORE, AFTER);
    expect([...diff.added]).toEqual(["D2"]);
    expect([...diff.removed]).toEqual([]);
    expect([...diff.changed.keys()]).toEqual(["F4"]);
    expect(diff.changed.get("F4")?.score).toEqual({ label: "Score", before: "731", after: "488" });
    expect(diff.linksAdded.size).toBe(1);
    const link = AFTER.links.find((entry) => diff.linksAdded.has(entry.id));
    expect([link?.from, link?.to]).toEqual(["F1", "D2"]);
    expect(diff.count).toBe(3);
  });

  it("keeps removed cards and links on the map so they can be shown", () => {
    const diff = compareGraphs(AFTER, BEFORE);
    expect([...diff.removed]).toEqual(["D2"]);
    expect(diff.graph.cards.some((card) => card.id === "D2")).toBe(true);
    expect([...diff.linksRemoved].every((id) => id.startsWith("removed-"))).toBe(true);
    expect(diff.graph.links.filter((link) => diff.linksRemoved.has(link.id)).map((link) => [link.from, link.to])).toEqual([["F1", "D2"]]);
  });

  it("names a changed status by its words", () => {
    const done = PLAN.replace("| D1 | Metered events API | planned |", "| D1 | Metered events API | done |");
    const diff = compareGraphs(BEFORE, graphFromFolder({ ...BEFORE_FILES, "plan.md": done }));
    expect(diff.changed.get("D1")?.other).toEqual({ label: "Status", before: "Planned", after: "Done" });
  });
});

describe("when a version was saved", () => {
  const now = new Date(2026, 11, 5, 20, 0).getTime();

  it("names the day and the time", () => {
    expect(clockLabel(new Date(2026, 11, 5, 9, 4).getTime())).toBe("09:04");
    expect(dayLabel(new Date(2026, 11, 5, 0, 1).getTime(), now)).toBe("Today");
    expect(dayLabel(new Date(2026, 11, 4, 23, 59).getTime(), now)).toBe("Yesterday");
    expect(dayLabel(new Date(2026, 11, 1, 12, 0).getTime(), now)).toBe("1 Dec");
    expect(dayLabel(new Date(2025, 11, 28, 12, 0).getTime(), now)).toBe("28 Dec 2025");
    expect(versionLabel(new Date(2026, 11, 5, 19, 41).getTime(), now)).toBe("19:41");
    expect(versionLabel(new Date(2026, 11, 4, 22, 10).getTime(), now)).toBe("Yesterday 22:10");
  });
});

describe("versions kept in the tab", () => {
  it("lists newest first and returns each version's files", async () => {
    const store = memoryVersions();
    expect(await store.newest()).toBeNull();
    await store.add({ ts: 1, author: "Codex", words: "The plan as Syncrel first saw it", counts: { added: 0, changed: 0, removed: 0 } }, BEFORE_FILES);
    await store.add({ ts: 2, author: "Claude Code", words: "Added a deliverable", counts: { added: 1, changed: 1, removed: 0 } }, AFTER_FILES);
    const list = await store.list();
    expect(list.map((entry) => entry.author)).toEqual(["Claude Code", "Codex"]);
    expect(list[0]).not.toHaveProperty("files");
    expect(await store.files(list[1].id)).toEqual(BEFORE_FILES);
    expect((await store.newest())?.snapshot.author).toBe("Claude Code");
  });
});
