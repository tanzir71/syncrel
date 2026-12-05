// The change screen 09 shows, made to the example plan the way an agent would write it: a new
// deliverable under usage-based billing, the link to it, and a lower impact for the export.
// The screenshot script makes the same change (scripts/shots.mjs).

const replaceOnce = (text: string, find: string, replace: string): string => {
  if (!text.includes(find)) throw new Error(`The example plan no longer has: ${find}`);
  return text.replace(find, replace);
};

export const agentChange = (plan: string): string => {
  const newline = plan.includes("\r\n") ? "\r\n" : "\n";
  let next = plan;
  next = replaceOnce(next, `  D1@{ shape: hex, label: "Metered events API" }`, `  D1@{ shape: hex, label: "Metered events API" }${newline}  D2@{ shape: hex, label: "Usage preview in admin console" }`);
  next = replaceOnce(next, "  F1 ==> D1", `  F1 ==> D1${newline}  F1 ==> D2`);
  next = replaceOnce(next, "| F4 | Linear-ready engineering export | planned | next | | 3900 | 3 |", "| F4 | Linear-ready engineering export | planned | next | | 3900 | 2 |");
  next = replaceOnce(
    next,
    "| D1 | Metered events API | planned | now | | | | | | | Sprint 42 | | | |",
    `| D1 | Metered events API | planned | now | | | | | | | Sprint 42 | | | |${newline}| D2 | Usage preview in admin console | planned | now | | | | | | | | | | |`,
  );
  return next;
};

/** The session entry the agent adds to log.md with the change. */
export const agentLogEntry = (log: string): string =>
  replaceOnce(
    log,
    "# Session log\n",
    "# Session log\n\n## 2026-12-05 19:58 · Claude Code\n- Request: Find gaps under our enterprise goal and draft what we should ship next.\n- Did: Drafted a usage preview for admins and re-scored the export.\n- Next: Wait for review.\n",
  );
