// The markdown subset specs are written in (ARCHITECTURE.md §4.3): headings, paragraphs,
// lists, checkboxes, tables, fenced code, links and bold. It turns text into blocks, each with
// the line it starts on, and inline text into runs. No DOM: the viewer renders the blocks, and
// the CLI can read them too. Anything outside the subset reads as plain text.

import { CHECKBOX_LINE, isChecked } from "./checkbox";
import { cellValue, isDividerRow, isTableLine, splitRow } from "./table";

export type TableAlign = "left" | "center" | "right" | null;

export interface ListItem {
  /** The item's text, continuation lines joined with a space. */
  text: string;
  /** true or false for a checkbox item, null for a plain one. */
  checked: boolean | null;
  /** 0 for a top-level item, 1 for one nested under it, and so on. */
  depth: number;
  line: number;
}

export type MarkdownBlock =
  | { kind: "heading"; level: number; text: string; line: number }
  | { kind: "paragraph"; text: string; line: number }
  | { kind: "list"; ordered: boolean; items: ListItem[]; line: number }
  | { kind: "table"; header: string[]; align: TableAlign[]; rows: string[][]; line: number }
  | { kind: "code"; lang: string; text: string; line: number; endLine: number; closed: boolean }
  | { kind: "quote"; text: string; line: number }
  | { kind: "rule"; line: number };

export type Inline =
  | { kind: "text"; text: string }
  | { kind: "strong"; children: Inline[] }
  | { kind: "code"; text: string }
  | { kind: "link"; href: string; children: Inline[] };

const FENCE = /^(\s{0,3})(`{3,}|~{3,})\s*([^`\s]*)[^`]*$/;
const HEADING = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
const BULLET = /^(\s*)([-*+])\s+(.*)$/;
const NUMBERED = /^(\s*)(\d{1,9})[.)]\s+(.*)$/;
const RULE = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/;
const QUOTE = /^\s{0,3}>\s?(.*)$/;

const isBlank = (text: string): boolean => text.trim() === "";

/** How deep a list line sits: every two spaces (or a tab) of indent is one level. */
const depthOf = (indent: string): number => Math.floor(indent.replace(/\t/g, "  ").length / 2);

const alignOf = (segment: string): TableAlign => {
  const cell = segment.trim();
  const left = cell.startsWith(":");
  const right = cell.endsWith(":");
  return left && right ? "center" : right ? "right" : left ? "left" : null;
};

/** A line that starts a block of its own, so it ends a paragraph. */
const startsBlock = (text: string, next: string | undefined): boolean =>
  FENCE.test(text) ||
  HEADING.test(text) ||
  BULLET.test(text) ||
  NUMBERED.test(text) ||
  QUOTE.test(text) ||
  RULE.test(text) ||
  (isTableLine(text) && next !== undefined && isTableLine(next) && isDividerRow(splitRow(next.trim())));

/**
 * Splits markdown into blocks. `firstLine` is the file line the text starts on, so each block
 * carries its line in the file.
 */
export const parseMarkdown = (text: string, firstLine = 1): MarkdownBlock[] => {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  const lineNo = (index: number) => index + firstLine;
  let index = 0;
  while (index < lines.length) {
    const line = lines[index];
    if (isBlank(line)) {
      index += 1;
      continue;
    }

    const fence = FENCE.exec(line);
    if (fence) {
      const marker = fence[2];
      const body: string[] = [];
      let end = index + 1;
      let closed = false;
      for (; end < lines.length; end += 1) {
        const closer = lines[end].trim();
        if (closer.length >= marker.length && closer === closer[0].repeat(closer.length) && closer[0] === marker[0]) {
          closed = true;
          break;
        }
        body.push(lines[end]);
      }
      blocks.push({ kind: "code", lang: fence[3].toLowerCase(), text: body.join("\n"), line: lineNo(index), endLine: lineNo(Math.min(end, lines.length - 1)), closed });
      index = end + 1;
      continue;
    }

    const heading = HEADING.exec(line);
    if (heading) {
      blocks.push({ kind: "heading", level: heading[1].length, text: heading[2], line: lineNo(index) });
      index += 1;
      continue;
    }

    // "---" and "* * *" are rules, not list items.
    if (RULE.test(line)) {
      blocks.push({ kind: "rule", line: lineNo(index) });
      index += 1;
      continue;
    }

    if (isTableLine(line) && index + 1 < lines.length && isTableLine(lines[index + 1]) && isDividerRow(splitRow(lines[index + 1].trim()))) {
      const head = splitRow(line.trim());
      const header = head.segments.map(cellValue);
      const align = splitRow(lines[index + 1].trim()).segments.map(alignOf);
      const rows: string[][] = [];
      let next = index + 2;
      for (; next < lines.length && isTableLine(lines[next]); next += 1) {
        const cells = splitRow(lines[next].trim()).segments.map(cellValue);
        rows.push(header.map((_, column) => cells[column] ?? ""));
      }
      blocks.push({ kind: "table", header, align: header.map((_, column) => align[column] ?? null), rows, line: lineNo(index) });
      index = next;
      continue;
    }

    if (QUOTE.test(line)) {
      const start = index;
      const parts: string[] = [];
      for (; index < lines.length; index += 1) {
        const quoted = QUOTE.exec(lines[index]);
        if (!quoted) break;
        parts.push(quoted[1].trim());
      }
      blocks.push({ kind: "quote", text: parts.filter(Boolean).join(" "), line: lineNo(start) });
      continue;
    }

    const bullet = BULLET.exec(line);
    const numbered = NUMBERED.exec(line);
    if (bullet || numbered) {
      const ordered = !bullet;
      const start = index;
      const items: ListItem[] = [];
      while (index < lines.length) {
        const current = lines[index];
        const item = BULLET.exec(current) ?? NUMBERED.exec(current);
        if (item) {
          const box = CHECKBOX_LINE.exec(current);
          items.push({
            text: (box ? box[3] : item[3]).trim(),
            checked: box ? isChecked(box[2]) : null,
            depth: depthOf(item[1]),
            line: lineNo(index),
          });
          index += 1;
          continue;
        }
        // An indented line under an item carries on its text; a blank line or anything else ends the list.
        if (!isBlank(current) && /^\s+/.test(current) && items.length > 0 && !startsBlock(current.trim(), lines[index + 1])) {
          const last = items[items.length - 1];
          last.text = `${last.text} ${current.trim()}`.trim();
          index += 1;
          continue;
        }
        if (isBlank(current) && index + 1 < lines.length && (BULLET.test(lines[index + 1]) || NUMBERED.test(lines[index + 1])) && /^\s+/.test(lines[index + 1])) {
          index += 1;
          continue;
        }
        break;
      }
      blocks.push({ kind: "list", ordered, items, line: lineNo(start) });
      continue;
    }

    const start = index;
    const parts: string[] = [];
    for (; index < lines.length; index += 1) {
      const current = lines[index];
      if (isBlank(current) || (index > start && startsBlock(current, lines[index + 1]))) break;
      parts.push(current.trim());
    }
    blocks.push({ kind: "paragraph", text: parts.join(" "), line: lineNo(start) });
  }
  return blocks;
};

const pushText = (runs: Inline[], text: string): void => {
  if (!text) return;
  const last = runs[runs.length - 1];
  if (last?.kind === "text") last.text += text;
  else runs.push({ kind: "text", text });
};

/**
 * Reads bold (`**` or `__`), inline code and `[links](https://…)`. Italics are not part of the
 * design, so single `*` and `_` stay as written. A backslash keeps the next mark literal.
 */
export const parseInline = (text: string): Inline[] => {
  const runs: Inline[] = [];
  let index = 0;
  let plain = "";
  const flush = () => {
    pushText(runs, plain);
    plain = "";
  };
  while (index < text.length) {
    const char = text[index];
    if (char === "\\" && index + 1 < text.length && /[\\`*_[\]()#|>-]/.test(text[index + 1])) {
      plain += text[index + 1];
      index += 2;
      continue;
    }
    if (char === "`") {
      let ticks = 1;
      while (text[index + ticks] === "`") ticks += 1;
      const marker = "`".repeat(ticks);
      const end = text.indexOf(marker, index + ticks);
      if (end > index) {
        flush();
        const inner = text.slice(index + ticks, end);
        runs.push({ kind: "code", text: inner.length > 2 && inner.startsWith(" ") && inner.endsWith(" ") ? inner.slice(1, -1) : inner });
        index = end + ticks;
        continue;
      }
      plain += marker;
      index += ticks;
      continue;
    }
    if ((char === "*" || char === "_") && text[index + 1] === char) {
      const marker = char + char;
      const end = text.indexOf(marker, index + 2);
      if (end > index + 2 && text[index + 2] !== " " && text[end - 1] !== " ") {
        flush();
        runs.push({ kind: "strong", children: parseInline(text.slice(index + 2, end)) });
        index = end + 2;
        continue;
      }
    }
    if (char === "[") {
      const link = /^\[([^\]]+)\]\(\s*<?([^\s)>]+)>?(?:\s+"[^"]*")?\s*\)/.exec(text.slice(index));
      if (link) {
        flush();
        runs.push({ kind: "link", href: link[2], children: parseInline(link[1]) });
        index += link[0].length;
        continue;
      }
    }
    plain += char;
    index += 1;
  }
  flush();
  return runs;
};

/** The words of inline markdown, marks dropped: for outlines, titles and search. */
export const inlineText = (text: string): string => {
  const words = (runs: Inline[]): string =>
    runs.map((run) => (run.kind === "text" || run.kind === "code" ? run.text : words(run.children))).join("");
  return words(parseInline(text));
};

// ---------- Polls ----------

export interface PollOption {
  label: string;
  votes: number;
}

/** A reader poll as the agent wrote its results. Syncrel shows it; nobody votes here. */
export interface Poll {
  question: string;
  options: PollOption[];
  total: number;
}

const POLL_OPTION = /^\s*[-*+]\s+(.*?)\s*(?::\s*(\d+)\s*(?:votes?)?)?\s*$/i;

/**
 * Reads a ```poll block:
 *
 *     Which billing unit should ship first?
 *     - API calls: 7
 *     - Active seat-hours: 3
 *
 * The first line that isn't an option is the question. An option with no count has 0 votes.
 */
export const parsePoll = (text: string): Poll | null => {
  let question = "";
  const options: PollOption[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (isBlank(line)) continue;
    const option = /^\s*[-*+]\s+/.test(line) ? POLL_OPTION.exec(line) : null;
    if (option && option[1]) options.push({ label: option[1], votes: option[2] ? Number(option[2]) : 0 });
    else if (!question) question = line.trim().replace(/^question:\s*/i, "");
  }
  if (!question && options.length === 0) return null;
  return { question, options, total: options.reduce((sum, option) => sum + option.votes, 0) };
};

/** "Strong", "Medium" or "Low" agreement, from the leading option's share of the votes. */
export const pollAgreement = (poll: Poll): "Strong" | "Medium" | "Low" | null => {
  if (poll.total === 0) return null;
  const top = Math.max(...poll.options.map((option) => option.votes)) / poll.total;
  return top >= 0.7 ? "Strong" : top >= 0.5 ? "Medium" : "Low";
};
