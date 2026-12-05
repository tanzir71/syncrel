// log.md: one `## <date time> · <author>` entry per agent session, newest first, each with
// `- Did:`, `- Next:` and `- Asked:` lines. See ARCHITECTURE.md §4.4.

import { insertLines, issue, lineAt, toSource } from "./source";
import type { FormatIssue, LogEntry, LogFile, LogItem, SourceText } from "./types";
import { PART_SEPARATOR } from "./vocab";

const ENTRY = /^##\s+(.*?)\s*$/;
const ITEM = /^\s*[-*+]\s+(.*)$/;

export const LOG_TITLE = "# Session log";

export const parseLog = (text: string, file = "log.md"): LogFile => parseLogSource(toSource(text), file);

export const parseLogSource = (source: SourceText, file = "log.md"): LogFile => {
  const issues: FormatIssue[] = [];
  const entries: LogEntry[] = [];
  let entry: LogEntry | null = null;
  for (let line = 1; line <= source.lines.length; line += 1) {
    const text = lineAt(source, line);
    const heading = ENTRY.exec(text);
    if (heading) {
      const parts = heading[1].split(PART_SEPARATOR);
      if (parts.length < 2) issues.push(issue(file, line, 'A log entry heading reads "## <date time> · <who>".', "warning"));
      entry = {
        date: parts[0].trim(),
        author: parts.slice(1).join(PART_SEPARATOR).trim(),
        items: [],
        line,
      };
      entries.push(entry);
      continue;
    }
    const item = ITEM.exec(text);
    if (!entry || !item) continue;
    const labelled = /^([A-Za-z][\w ]{0,23}):\s*(.*)$/.exec(item[1]);
    const logItem: LogItem = labelled
      ? { label: labelled[1], text: labelled[2].trim(), line }
      : { label: "", text: item[1].trim(), line };
    entry.items.push(logItem);
  }
  return { source, entries, issues };
};

export interface NewLogEntry {
  date: string;
  author: string;
  items: ReadonlyArray<{ label: string; text: string }>;
}

const entryLines = (entry: NewLogEntry): string[] => [
  `## ${entry.date}${PART_SEPARATOR}${entry.author}`,
  ...entry.items.map((item) => `- ${item.label ? `${item.label}: ` : ""}${item.text.replace(/[\r\n]+/g, " ")}`),
];

/** Adds an entry at the top, newest first. Existing lines do not change. */
export const addLogEntry = (log: Pick<LogFile, "source" | "entries">, entry: NewLogEntry): SourceText => {
  const lines = entryLines(entry);
  const first = log.entries[0];
  if (first) return insertLines(log.source, first.line - 1, [...lines, ""]);
  // No entries yet: after the title (and a blank line), or at the top of an empty file.
  const titleLine = log.source.lines.findIndex((line) => line.text.trim().startsWith("# ")) + 1;
  if (titleLine > 0) return insertLines(log.source, titleLine, ["", ...lines]);
  return insertLines(log.source, 0, [LOG_TITLE, "", ...lines]);
};

/** The text of a new log. */
export const writeNewLog = (): string => `${LOG_TITLE}\n`;
