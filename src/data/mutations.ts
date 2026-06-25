import { cloneState, numberField, type SyncrelFeedback, type SyncrelRelation, type SyncrelState } from "../domain/types";

export interface EntityPatch {
  name?: string;
  doc?: string;
  fields?: Record<string, unknown>;
}

export interface RelationInput {
  fromId: string;
  toId: string;
  type: string;
  label: string;
}

export interface FeedbackInput {
  entityId: string;
  client: string;
  source: string;
  text: string;
  weight: number;
}

export const selectEntity = (state: SyncrelState, entityId: string | null, now = Date.now()): SyncrelState => {
  const next = cloneState(state);
  next.workspace.selectedEntityId = entityId;
  next.workspace.updatedAt = now;
  return next;
};

export const patchEntity = (
  state: SyncrelState,
  entityId: string,
  patch: EntityPatch,
  now = Date.now(),
): SyncrelState => {
  const next = cloneState(state);
  next.entities = next.entities.map((entity) => {
    if (entity.id !== entityId) return entity;
    return {
      ...entity,
      name: patch.name ?? entity.name,
      doc: patch.doc ?? entity.doc,
      fields: {
        ...entity.fields,
        ...(patch.fields ?? {}),
      },
      updatedAt: now,
    };
  });
  next.workspace.updatedAt = now;
  return next;
};

export const moveEntity = (
  state: SyncrelState,
  entityId: string,
  position: { x: number; y: number },
  now = Date.now(),
): SyncrelState => {
  const next = cloneState(state);
  next.entities = next.entities.map((entity) => (
    entity.id === entityId
      ? { ...entity, position: { x: position.x, y: position.y }, updatedAt: now }
      : entity
  ));
  next.workspace.updatedAt = now;
  return next;
};

export const linkEntities = (state: SyncrelState, input: RelationInput, now = Date.now()): SyncrelState => {
  const next = cloneState(state);
  const id = `rel-${input.fromId}-${input.toId}-${input.type}`;
  const relation: SyncrelRelation = {
    id,
    fromId: input.fromId,
    toId: input.toId,
    type: input.type,
    label: input.label,
    createdAt: now,
  };
  next.relations = [
    ...next.relations.filter((item) => item.id !== id),
    relation,
  ];
  next.workspace.updatedAt = now;
  return next;
};

export const addFeedback = (state: SyncrelState, input: FeedbackInput, now = Date.now()): SyncrelState => {
  const next = cloneState(state);
  const feedback: SyncrelFeedback = {
    id: `fb-${input.entityId}-${now}`,
    entityId: input.entityId,
    client: input.client,
    source: input.source,
    text: input.text,
    status: "linked",
    weight: Math.max(1, Math.min(5, Math.round(input.weight))),
    createdAt: now,
  };
  next.feedback = [feedback, ...next.feedback];
  next.entities = next.entities.map((entity) => {
    if (entity.id !== input.entityId) return entity;
    return {
      ...entity,
      fields: {
        ...entity.fields,
        impactScore: numberField(entity.fields, "impactScore") + feedback.weight,
      },
      updatedAt: now,
    };
  });
  next.workspace.updatedAt = now;
  return next;
};
