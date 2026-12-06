// What `syncrel init` writes outside .syncrel/: the "Keeping the plan" section of AGENTS.md
// (ARCHITECTURE.md §10) and, with --ci, a GitHub workflow that runs the plan checks.

/**
 * How a repo runs this command line. syncrel is not on npm, so the commands name the GitHub
 * package. Once the owner publishes it, this becomes "npx syncrel".
 */
export const SYNCREL = "npx github:tanzir71/syncrel";

export const AGENTS_FILE = "AGENTS.md";
export const AGENTS_HEADING = "## Keeping the plan";
export const WORKFLOW_FILE = ".github/workflows/syncrel-check.yml";
export const VIEWER_URL = "https://tanzir71.github.io/syncrel/app/";

export const AGENTS_SECTION = [
  AGENTS_HEADING,
  "",
  `This repo keeps its plan in \`.syncrel/\` as plain Markdown. People read it and leave review notes in Syncrel (${VIEWER_URL}). Keep it up to date as you work:`,
  "",
  "1. Start every session by reading `.syncrel/review.md`. Deal with the open notes first. When a note is done, change `[ ]` to `[x]` and say what you did after `done:`.",
  `2. Run \`${SYNCREL} next\` to see the task to work on, with its card, spec and done-when list.`,
  "3. Keep `.syncrel/plan.md` in its format: the map, the cards table, phases with tasks such as `- [ ] 2.4 Invoice line items`, decisions and questions. Change only the lines you mean to, and put a feature's details in its spec under `.syncrel/specs/`.",
  `4. When a task is done, tick it: \`${SYNCREL} done 2.4\`.`,
  `5. Write one entry per session at the top of \`.syncrel/log.md\`: \`${SYNCREL} log --by "Your name" --did "What you did" --next "What comes next"\`. Add \`--asked "…"\` for a question you need answered.`,
  `6. Run \`${SYNCREL} check\` before you end the session, and fix anything that fails.`,
  "",
].join("\n");

/** Whether AGENTS.md text already has the section, under any capitalisation. */
export const hasAgentsSection = (text: string): boolean =>
  text.split(/\r?\n/).some((line) => line.trim().toLowerCase() === AGENTS_HEADING.toLowerCase());

/**
 * AGENTS.md with the section added at the end, or null when it is there already. `text` is the
 * file as it is, or null when there is none yet.
 */
export const withAgentsSection = (text: string | null): string | null => {
  if (text === null || text.trim() === "") return `# Agent instructions\n\n${AGENTS_SECTION}`;
  if (hasAgentsSection(text)) return null;
  const newline = text.includes("\r\n") ? "\r\n" : "\n";
  const body = text.replace(/\s+$/, "");
  return `${body}${newline}${newline}${AGENTS_SECTION.split("\n").join(newline)}`;
};

export const WORKFLOW = [
  "# Runs the plan checks in .syncrel/rules.md when the plan changes. Written by syncrel init --ci.",
  "name: Plan checks",
  "",
  "on:",
  "  push:",
  '    paths: [".syncrel/**"]',
  "  pull_request:",
  '    paths: [".syncrel/**"]',
  "",
  "permissions:",
  "  contents: read",
  "",
  "jobs:",
  "  check:",
  "    runs-on: ubuntu-latest",
  "    steps:",
  "      - uses: actions/checkout@v4",
  "      - uses: actions/setup-node@v4",
  "        with:",
  "          node-version: 20",
  `      - run: ${SYNCREL.replace("npx ", "npx --yes ")} check`,
  "",
].join("\n");
