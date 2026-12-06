// What the person is looking at, kept in the URL so a link or a reload shows the same view:
// `?lens=` picks the lens and `?card=` selects a card. The source parameters (`src`, `example`)
// stay exactly as they were written, so a GitHub link keeps its readable form.

import { type LensId, isLensId } from "../store/app-state";

export interface ViewState {
  lens: LensId;
  card: string | null;
}

/** The lens a link without `?lens=` opens on. */
export const DEFAULT_LENS: LensId = "map";

const VIEW_KEYS = new Set(["lens", "card"]);

/** Card ids are short and plain: F1, SR-14, risk_2. */
export const cardId = (value: string | null | undefined): string | null =>
  value && /^[\w.-]{1,64}$/.test(value) ? value : null;

/** The lens and card a search string asks for; null where it asks for none, or for something invalid. */
export const readViewState = (search: string): { lens: LensId | null; card: string | null } => {
  const params = new URLSearchParams(search);
  const lens = params.get("lens");
  return { lens: isLensId(lens) ? lens : null, card: cardId(params.get("card")) };
};

const keyOf = (part: string): string => {
  const key = part.split("=")[0].replace(/\+/g, " ");
  try {
    return decodeURIComponent(key);
  } catch {
    return key;
  }
};

/** The search string for a view, keeping every other parameter as written. The default lens is left out. */
export const viewSearch = (search: string, view: ViewState): string => {
  const kept = search
    .replace(/^\?/, "")
    .split("&")
    .filter((part) => part !== "" && !VIEW_KEYS.has(keyOf(part)));
  if (view.lens !== DEFAULT_LENS) kept.push(`lens=${view.lens}`);
  if (view.card) kept.push(`card=${encodeURIComponent(view.card)}`);
  return kept.length ? `?${kept.join("&")}` : "";
};

/** Which plan a search string loads: its `src` or `example`, or null when it names none. */
export const sourceKey = (search: string): string | null => {
  const params = new URLSearchParams(search);
  const src = params.get("src");
  if (src !== null) return `src:${src}`;
  const example = params.get("example");
  return example !== null ? `example:${example}` : null;
};
