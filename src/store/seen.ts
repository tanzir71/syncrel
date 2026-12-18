// "Last seen": the plan as the person last acknowledged it, kept per plan in IndexedDB so the
// changes since then are marked the next time they open it. Loaded only when a plan opens.

import type { SeenPlan } from "../model/review";
import { db } from "./db";

/** The snapshot for a plan, or null when there is none (or IndexedDB is unavailable). */
export const loadSeen = async (key: string): Promise<SeenPlan | null> => {
  try {
    const row = await db().seen.get(key);
    return row ? { cards: row.cards, links: row.links, at: row.at } : null;
  } catch {
    return null;
  }
};

/** Keeps the snapshot. Without IndexedDB it lasts only while the tab is open. */
export const saveSeen = async (key: string, seen: SeenPlan): Promise<void> => {
  try {
    await db().seen.put({ key, cards: seen.cards, links: seen.links, at: seen.at });
  } catch {
    // The marks still work in this tab.
  }
};
