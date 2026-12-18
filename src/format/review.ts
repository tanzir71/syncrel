// review.md: notes from the person to the agent, newest first. Syncrel only adds notes;
// the agent ticks them and writes what it did after "done:". See ARCHITECTURE.md §4.5.

import { CHECKBOX_LINE, isChecked } from "./checkbox";
import { fromSource, insertLines, issue, lineAt, replaceLine, toSource } from "./source";
import type { FormatIssue, ReviewFile, ReviewNote, SourceText } from "./types";
import { PART_SEPARATOR } from "./vocab";

export const REVIEW_INTRO = [
  "# Review notes",
  'Read these before your next step. When you have dealt with a note, change [ ] to [x] and say what you did after "done:".',
];

const DONE = /\s+done:\s*/i;

export const parseReview = (text: string, file = "review.md"): ReviewFile => parseReviewSource(toSource(text), file);

export const parseReviewSource = (source: SourceText, file = "review.md"): ReviewFile => {
  const issues: FormatIssue[] = [];
  const notes: ReviewNote[] = [];
  for (let line = 1; line <= source.lines.length; line += 1) {
    const text = lineAt(source, line);
    const box = CHECKBOX_LINE.exec(text);
    if (!box || box[1].length >= 2) continue;
    const parts = box[3].split(PART_SEPARATOR);
    if (parts.length < 3) {
      issues.push(issue(file, line, 'A review note reads "- [ ] <date time> · <what it is about> · <note>".', "warning"));
    }
    const date = parts.length >= 3 ? parts[0].trim() : "";
    const subject = parts.length >= 3 ? parts[1].trim() : parts.length === 2 ? parts[0].trim() : "";
    let rest = parts.slice(parts.length >= 3 ? 2 : parts.length === 2 ? 1 : 0).join(PART_SEPARATOR);
    let reply: string | undefined;
    const done = [...rest.matchAll(new RegExp(DONE.source, "gi"))].at(-1);
    if (done?.index !== undefined) {
      reply = rest.slice(done.index + done[0].length).trim();
      rest = rest.slice(0, done.index);
    }
    notes.push({ done: isChecked(box[2]), date, subject, text: rest.trim(), ...(reply !== undefined ? { reply } : {}), line });
  }
  return { source, notes, issues };
};

export interface NewReviewNote {
  date: string;
  subject: string;
  text: string;
}

export const reviewNoteLine = (note: NewReviewNote): string =>
  `- [ ] ${note.date}${PART_SEPARATOR}${note.subject}${PART_SEPARATOR}${note.text.replace(/[\r\n]+/g, " ").trim()}`;

/** Adds a note at the top of the list, newest first. Existing lines do not change. */
export const addReviewNote = (review: Pick<ReviewFile, "source" | "notes">, note: NewReviewNote): SourceText => {
  const line = reviewNoteLine(note);
  const first = review.notes[0];
  if (first) return insertLines(review.source, first.line - 1, [line]);
  // No notes yet: after the intro, with a blank line between.
  let last = review.source.lines.length;
  while (last > 0 && lineAt(review.source, last).trim() === "") last -= 1;
  if (last === 0) return insertLines(review.source, 0, [...REVIEW_INTRO, "", line]);
  return insertLines(review.source, last, ["", line]);
};

/** The text of a new review file. */
export const writeNewReview = (): string => `${REVIEW_INTRO.join("\n")}\n`;

/** Adds a note to review.md's text, making the file when there is none yet ("" or missing). */
export const appendReviewNote = (text: string, note: NewReviewNote): string =>
  fromSource(addReviewNote(parseReview(text.trim() === "" ? writeNewReview() : text), note));

/** "2026-12-06 09:05": the local time, as review.md and log.md write it. */
export const noteDate = (date: Date = new Date()): string => {
  const two = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())} ${two(date.getHours())}:${two(date.getMinutes())}`;
};

/** The subject of a note that answers the question holding up a task: "Question 2.4". */
export const questionSubject = (taskId: string | undefined, text: string): string => (taskId ? `Question ${taskId}` : `Question: ${text}`);

/** A note's text on one line, ending in a full stop unless it ends in one already: "Round up." */
export const noteSentence = (text: string): string => {
  const line = text.replace(/\s+/g, " ").trim();
  return /[.!?]$/.test(line) ? line : `${line}.`;
};

/**
 * Marks a note done and writes what was done after "done:", replacing an earlier reply. Only the
 * note's line changes. The agent does this; Syncrel itself only adds notes.
 */
export const resolveReviewNote = (source: SourceText, note: Pick<ReviewNote, "line">, reply: string): SourceText => {
  const text = lineAt(source, note.line);
  const box = CHECKBOX_LINE.exec(text);
  if (!box) throw new Error(`Line ${note.line} of review.md is not a note.`);
  const head = text.slice(0, text.length - box[3].length).replace(/\[[ xX~!]\]/, "[x]");
  let body = box[3];
  const done = [...body.matchAll(new RegExp(DONE.source, "gi"))].at(-1);
  if (done?.index !== undefined) body = body.slice(0, done.index);
  const said = reply.replace(/[\r\n]+/g, " ").trim();
  return replaceLine(source, note.line, `${head}${body.trimEnd()}${said ? ` done: ${said}` : ""}`);
};
