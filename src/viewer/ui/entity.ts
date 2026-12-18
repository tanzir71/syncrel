import type { EntityStatus, EntityType } from "../../domain/types";

/** The seven card types, in map row order (goal at the top, notes last). */
export const ENTITY_TYPES: readonly EntityType[] = [
  "goal",
  "actor",
  "impact",
  "feature",
  "deliverable",
  "feedback",
  "note",
];

export interface EntityMeta {
  label: string;
  plural: string;
  /** What the type is about, as on the Foundations page. */
  family: string;
}

export const ENTITY_META: Record<EntityType, EntityMeta> = {
  goal: { label: "Goal", plural: "Goals", family: "Outcome" },
  actor: { label: "Actor", plural: "Actors", family: "People" },
  impact: { label: "Impact", plural: "Impacts", family: "Outcome" },
  feature: { label: "Feature", plural: "Features", family: "Delivery" },
  deliverable: { label: "Deliverable", plural: "Deliverables", family: "Delivery" },
  feedback: { label: "Feedback", plural: "Feedback", family: "Signal" },
  note: { label: "Note", plural: "Notes", family: "Annotation" },
};

export const ENTITY_STATUSES: readonly EntityStatus[] = ["planned", "active", "done", "archived"];

export const STATUS_LABELS: Record<EntityStatus, string> = {
  planned: "Planned",
  active: "Active",
  done: "Done",
  archived: "Archived",
};
