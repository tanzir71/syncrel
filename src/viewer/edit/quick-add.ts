// Typed quick-add (Interaction details, "Typed quick-add"): the + handle on a card offers only
// the card types that come next in the plan's structure, each with the link it will write.

import type { EntityType } from "../../domain/types";
import { capitalise, listWords } from "../../model/framework-copy";
import type { NewLink } from "../../model/edits";
import type { RelationKind } from "../../format/types";
import type { Card } from "../../model/types";
import { kbd } from "../ui/controls";
import { ENTITY_META } from "../ui/entity";
import { glyph } from "../ui/glyph";
import { attrs, esc } from "../ui/html";

export interface QuickAddOption {
  type: EntityType;
  /** The link the new card gets, or null for a note, which sits beside the card. */
  link: NewLink | null;
  /** The relation in words, read from the selected card: "hands off to". */
  words: string;
  /** The key that picks it while the menu is open. */
  key: string;
}

/** The chain the map is built on: goal, then actors, impacts, features and deliverables. */
const CHAIN: readonly EntityType[] = ["goal", "actor", "impact", "feature", "deliverable"];

const option = (type: EntityType, link: NewLink | null, words: string): QuickAddOption => ({
  type,
  link,
  words,
  key: ENTITY_META[type].label[0].toUpperCase(),
});

/** What can be added next from a card, in the order the menu lists them. */
export const quickAddOptions = (card: Pick<Card, "id" | "type">): QuickAddOption[] => {
  const drives = (type: EntityType) => option(type, { other: card.id, relation: "drives", outgoing: false }, "drives");
  const signal = option("feedback", { other: card.id, relation: "signal", outgoing: true }, "signal from");
  const note = option("note", null, "annotates");
  switch (card.type) {
    case "goal":
      return [drives("actor"), note];
    case "actor":
      return [drives("impact"), note];
    case "impact":
      return [drives("feature"), note];
    case "feature":
      return [option("deliverable", { other: card.id, relation: "handoff", outgoing: false }, "hands off to"), signal, note];
    case "deliverable":
      return [signal, note];
    case "feedback":
      return [note];
    default:
      return [];
  }
};

/** "Impact Mapping allows these next. Goals and actors are added from above." */
export const quickAddNote = (type: EntityType): string => {
  const index = CHAIN.indexOf(type);
  const above = index > 1 ? CHAIN.slice(0, index - 1).map((entry) => ENTITY_META[entry].plural.toLowerCase()) : [];
  return ["Impact Mapping allows these next.", above.length ? `${capitalise(listWords(above))} are added from above.` : ""].filter(Boolean).join(" ");
};

/** The name a new card starts with, ready to be typed over. */
export const newCardLabel = (type: EntityType): string => `New ${ENTITY_META[type].label.toLowerCase()}`;

/** The "Add linked card" menu. `id` names the menu for the button's aria-controls. */
export const quickAddMenuHtml = (card: Pick<Card, "id" | "type">, id: string): string => {
  const options = quickAddOptions(card);
  return `<div${attrs({ class: "menu quick-add-menu", id, role: "menu", "aria-label": "Add linked card", hidden: true })}>
      <div class="quick-add-title" aria-hidden="true">Add linked card</div>
      ${options
        .map(
          (entry) =>
            `<button${attrs({
              type: "button",
              class: "menu-item quick-add-item",
              role: "menuitem",
              "data-quick-add": entry.type,
              "data-key": entry.key,
              "aria-keyshortcuts": entry.key,
            })}>${glyph(entry.type)}<span class="quick-add-type">${esc(ENTITY_META[entry.type].label)}</span><span class="quick-add-words">${esc(entry.words)}</span>${kbd(entry.key)}</button>`,
        )
        .join("")}
      <p class="quick-add-note">${esc(quickAddNote(card.type))}</p>
    </div>`;
};

/** The option a key picks in an open quick-add menu, if any. */
export const quickAddForKey = (menu: HTMLElement, key: string): HTMLElement | null =>
  key.length === 1 ? menu.querySelector<HTMLElement>(`[data-key="${CSS.escape(key.toUpperCase())}"]`) : null;

/**
 * The link the connect tool draws from one card to another: feedback is a signal, a feature
 * hands off to a deliverable, and anything else drives. Blocks is chosen in the Links tab.
 */
export const relationBetween = (from: Pick<Card, "type">, to: Pick<Card, "type">): RelationKind =>
  from.type === "feedback" ? "signal" : from.type === "feature" && to.type === "deliverable" ? "handoff" : "drives";
