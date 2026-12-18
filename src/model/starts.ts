// The first run's three starts (screen 05, "What are you deciding?"). Each sets a framework and
// writes a short chain of cards named with the question each one answers, so the person fills
// them in instead of facing a blank canvas. A card still named with its question is a ghost.

import type { EntityType, FrameworkId } from "../domain/types";
import type { RelationKind } from "../format/types";
import { EditConflict, type PlanEdit, addCard, setFramework } from "./edits";
import { parsePlan } from "../format/plan";

export interface GhostStep {
  type: EntityType;
  /** The question the card answers; it is the card's name until the person writes one. */
  question: string;
  /** How the card links to the one before it, and the arrow's words in the preview. */
  link?: { relation: RelationKind; words: string; /** The new card points at the one before. */ outgoing?: boolean };
}

export interface Start {
  id: "rice" | "impact-mapping" | "story-map";
  framework: FrameworkId;
  /** What the person is deciding, in their words. */
  title: string;
  /** The framework's name, as the preview labels it: "Impact Mapping". */
  name: string;
  /** What the framework does, after its name: "scores reach, impact, confidence and effort". */
  does: string;
  steps: readonly GhostStep[];
}

export const STARTS: readonly Start[] = [
  {
    id: "rice",
    framework: "rice",
    title: "Which features to build next",
    name: "RICE",
    does: "scores reach, impact, confidence and effort",
    steps: [
      { type: "goal", question: "What outcome are we after?" },
      { type: "feature", question: "What could we build to get there?", link: { relation: "drives", words: "which features could move it" } },
      { type: "feedback", question: "What have users asked for?", link: { relation: "signal", words: "backed by what users say", outgoing: true } },
    ],
  },
  {
    id: "impact-mapping",
    framework: "impact-mapping",
    title: "How our work connects to a goal",
    name: "Impact Mapping",
    does: "goal → who → what changes → what we ship",
    steps: [
      { type: "goal", question: "What outcome are we after?" },
      { type: "actor", question: "Who has to change their behavior?", link: { relation: "drives", words: "who can make it happen" } },
      { type: "impact", question: "How will their behavior change?", link: { relation: "drives", words: "by doing what differently" } },
      { type: "deliverable", question: "What will we ship to cause it?", link: { relation: "drives", words: "helped by what we ship" } },
    ],
  },
  {
    id: "story-map",
    framework: "story-map",
    title: "What to release, in what order",
    name: "Story Map",
    does: "user steps across, release slices down",
    steps: [
      { type: "actor", question: "Who is the user?" },
      { type: "feature", question: "What is the first thing they do?", link: { relation: "drives", words: "takes these steps" } },
      { type: "deliverable", question: "What ships in the first release?", link: { relation: "handoff", words: "released in slices" } },
    ],
  },
];

/** The start the canvas previews before the person points at another. */
export const DEFAULT_START: Start = STARTS[1];

export const startById = (id: string | undefined): Start | undefined => STARTS.find((start) => start.id === id);

const QUESTIONS = new Set(STARTS.flatMap((start) => start.steps.map((step) => `${step.type}\u0000${step.question}`)));

/** A card still named with the question its start gave it: not filled in yet. */
export const isGhostLabel = (type: EntityType, label: string): boolean => QUESTIONS.has(`${type}\u0000${label.trim()}`);

export interface StartedPlan {
  edit: PlanEdit;
  /** The new cards' IDs in the start's order, known once the edit has run. */
  ids(): string[];
}

/**
 * Writes a start into an empty plan: the `framework:` line, then each card and its link to the
 * card before it. A plan that has cards by the time it runs (the agent wrote some) is left alone.
 */
export const startPlan = (start: Start): StartedPlan => {
  let ids: string[] = [];
  const run: PlanEdit = (text) => {
    const plan = parsePlan(text);
    if ((plan.map?.nodes.length ?? 0) > 0 || (plan.cards?.rows.length ?? 0) > 0) throw new EditConflict("plan.md has cards now.");
    let next = setFramework(start.framework)(text);
    ids = [];
    for (const step of start.steps) {
      const before = ids.at(-1);
      const added = addCard(
        step.type,
        step.question,
        before && step.link ? { other: before, relation: step.link.relation, outgoing: step.link.outgoing ?? false } : undefined,
      );
      next = added.edit(next);
      ids.push(added.id());
    }
    return next;
  };
  return { edit: run, ids: () => [...ids] };
};
