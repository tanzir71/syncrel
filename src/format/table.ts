// Markdown pipe tables, read and written a row at a time. A changed cell rewrites only
// its own segment of its own line; every other cell keeps its exact spacing.

/** One table line split on unescaped pipes. */
export interface TableRow {
  /** The text between pipes, spacing included. */
  segments: string[];
  /** Whether the line starts / ends with a pipe. */
  lead: boolean;
  trail: boolean;
  /** Text before the first pipe (indentation) and after the last one. */
  before: string;
  after: string;
}

export const isTableLine = (text: string): boolean => text.trimStart().startsWith("|");

export const isDividerRow = (row: TableRow): boolean =>
  row.segments.length > 0 && row.segments.every((segment) => /^\s*:?-{1,}:?\s*$/.test(segment));

/** Splits a table line. `\|` stays inside its cell. */
export const splitRow = (text: string): TableRow => {
  const parts: string[] = [];
  let current = "";
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char === "\\" && text[index + 1] === "|") {
      current += "\\|";
      index += 1;
    } else if (char === "|") {
      parts.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  parts.push(current);
  const lead = parts.length > 1 && parts[0].trim() === "";
  const trail = parts.length > 1 && parts[parts.length - 1].trim() === "";
  const before = lead ? parts[0] : "";
  const after = trail ? parts[parts.length - 1] : "";
  const segments = parts.slice(lead ? 1 : 0, trail ? parts.length - 1 : parts.length);
  return { segments, lead, trail, before, after };
};

export const joinRow = (row: TableRow): string =>
  `${row.lead ? `${row.before}|` : ""}${row.segments.join("|")}${row.trail ? `|${row.after}` : ""}`;

/** A cell's value: trimmed, with `\|` read as a pipe. */
export const cellValue = (segment: string): string => segment.trim().replace(/\\\|/g, "|");

/** A segment for a value: one space either side, pipes escaped. Empty reads as unanswered. */
export const cellSegment = (value: string): string => {
  const clean = value.replace(/[\r\n]+/g, " ").trim().replace(/\|/g, "\\|");
  return clean === "" ? " " : ` ${clean} `;
};

/** Sets one cell of a row line, padding with empty cells when the row is short. */
export const setCell = (text: string, index: number, value: string): string => {
  const row = splitRow(text);
  const segments = row.segments.slice();
  while (segments.length <= index) segments.push(" ");
  segments[index] = cellSegment(value);
  return joinRow({ ...row, segments });
};

/** Inserts a cell at `index` (the end when it is past the last cell). */
export const insertCell = (text: string, index: number, segment: string): string => {
  const row = splitRow(text);
  const segments = row.segments.slice();
  segments.splice(Math.min(index, segments.length), 0, segment);
  return joinRow({ ...row, segments });
};

/** A whole row line from values. */
export const writeRow = (values: readonly string[]): string => `|${values.map(cellSegment).join("|")}|`;

/** The divider line for column names, sized like `|----|------|`. */
export const writeDivider = (names: readonly string[]): string =>
  `|${names.map((name) => "-".repeat(Math.max(3, name.length + 2))).join("|")}|`;
