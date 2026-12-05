// Files as lines, each with its own line ending, so an unchanged file writes back
// byte for byte and a changed value touches only its own line. Lines are 1-based.

import type { FormatIssue, IssueSeverity, SourceLine, SourceText } from "./types";

const LINE = /([^\r\n]*)(\r\n|\n|\r|$)/y;

/** Splits text into lines, keeping each line's ending (LF, CRLF or CR). */
export const toSource = (text: string): SourceText => {
  const lines: SourceLine[] = [];
  LINE.lastIndex = 0;
  while (LINE.lastIndex <= text.length) {
    const match = LINE.exec(text);
    if (!match) break;
    const eol = match[2] as SourceLine["eol"];
    lines.push({ text: match[1], eol });
    if (eol === "") break;
  }
  const first = lines.find((line) => line.eol !== "")?.eol;
  return { lines, eol: first || "\n" };
};

/** Joins the lines back into text. `fromSource(toSource(text)) === text` for any text. */
export const fromSource = (source: SourceText): string => source.lines.map((line) => line.text + line.eol).join("");

export const lineCount = (source: SourceText): number => source.lines.length;

/** The text of a 1-based line, without its ending, or "" past the end. */
export const lineAt = (source: SourceText, line: number): string => source.lines[line - 1]?.text ?? "";

const checkLine = (source: SourceText, line: number): void => {
  if (!Number.isInteger(line) || line < 1 || line > source.lines.length) {
    throw new RangeError(`Line ${line} is outside the file (1 to ${source.lines.length}).`);
  }
};

/** Replaces the text of one line and keeps its ending. */
export const replaceLine = (source: SourceText, line: number, text: string): SourceText => {
  checkLine(source, line);
  if (/[\r\n]/.test(text)) throw new Error("A replaced line cannot contain a line break.");
  const lines = source.lines.slice();
  lines[line - 1] = { text, eol: lines[line - 1].eol };
  return { ...source, lines };
};

/**
 * Inserts lines after a 1-based line (0 inserts at the top). New lines use the file's
 * line ending. Inserting after the last line, when it has no ending, gives it one.
 */
export const insertLines = (source: SourceText, after: number, texts: readonly string[]): SourceText => {
  if (texts.length === 0) return source;
  if (!Number.isInteger(after) || after < 0 || after > source.lines.length) {
    throw new RangeError(`Cannot insert after line ${after} of ${source.lines.length}.`);
  }
  for (const text of texts) if (/[\r\n]/.test(text)) throw new Error("An inserted line cannot contain a line break.");
  const lines = source.lines.slice();
  const added: SourceLine[] = texts.map((text) => ({ text, eol: source.eol }));
  const last = lines[after - 1];
  if (after === lines.length && last && last.eol === "") {
    // A file that ends without a line break keeps ending without one.
    lines[after - 1] = { text: last.text, eol: source.eol };
    added[added.length - 1] = { ...added[added.length - 1], eol: "" };
  }
  lines.splice(after, 0, ...added);
  return { ...source, lines };
};

/**
 * Adds lines at the end of the file. When the file ends with a line break they go before
 * the empty last line, so it still ends with one.
 */
export const appendLines = (source: SourceText, texts: readonly string[]): SourceText => {
  const count = source.lines.length;
  const last = source.lines[count - 1];
  const endsWithBreak = count > 1 && last.text === "" && last.eol === "";
  return insertLines(source, endsWithBreak ? count - 1 : count, texts);
};

/** Removes lines `from` to `to`, inclusive. */
export const removeLines = (source: SourceText, from: number, to: number = from): SourceText => {
  checkLine(source, from);
  checkLine(source, to);
  if (to < from) throw new RangeError(`Cannot remove lines ${from} to ${to}.`);
  const lines = source.lines.slice();
  const removedLast = to === lines.length;
  lines.splice(from - 1, to - from + 1);
  if (removedLast && lines.length > 0) {
    // Keep the file's last-line ending as it was.
    const tail = lines[lines.length - 1];
    lines[lines.length - 1] = { text: tail.text, eol: source.lines[to - 1].eol };
  }
  if (lines.length === 0) lines.push({ text: "", eol: "" });
  return { ...source, lines };
};

/** The text of every line from `from` to `to`, inclusive. */
export const linesBetween = (source: SourceText, from: number, to: number): string[] =>
  source.lines.slice(Math.max(0, from - 1), Math.max(0, to)).map((line) => line.text);

export const issue = (file: string, line: number, message: string, severity: IssueSeverity = "error"): FormatIssue => ({
  file,
  line,
  severity,
  message,
});

/** "plan.md line 14: …", as the viewer and the CLI show it. */
export const describeIssue = (found: FormatIssue): string => `${found.file} line ${found.line}: ${found.message}`;
