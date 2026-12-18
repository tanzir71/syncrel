// Markdown checkboxes (`- [ ] …`), shared by plan.md, specs, review.md and rules.md.

import { lineAt, replaceLine } from "./source";
import type { SourceText } from "./types";

/** A list item line with a box: indentation, bullet, mark and the text after it. */
export const CHECKBOX_LINE = /^(\s*)[-*+]\s+\[([ xX~!])\]\s*(.*)$/;

const MARK = /^(\s*[-*+]\s+\[)([ xX~!])(\])/;

/** Sets the mark inside a line's box. Returns the same source when nothing changes. */
export const setCheckboxMark = (source: SourceText, line: number, mark: string): SourceText => {
  const text = lineAt(source, line);
  if (!MARK.test(text)) throw new Error(`Line ${line} has no checkbox.`);
  const next = text.replace(MARK, `$1${mark}$3`);
  return next === text ? source : replaceLine(source, line, next);
};

/** Ticks or clears a box. */
export const setChecked = (source: SourceText, line: number, checked: boolean): SourceText =>
  setCheckboxMark(source, line, checked ? "x" : " ");

export const isChecked = (mark: string): boolean => mark === "x" || mark === "X";
