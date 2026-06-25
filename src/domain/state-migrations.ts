import { cloneState, type SyncrelState } from "./types";

const legacyFieldAliases: Record<string, string> = {
  saudiEnterprise: "enterpriseAccount",
};

const legacyFieldKeys = new Set(Object.keys(legacyFieldAliases));

export const migrateLegacyFieldReferences = (state: SyncrelState): SyncrelState => {
  const hasLegacySchemaField = state.schema.fields.some((field) => legacyFieldKeys.has(field.key));
  const hasLegacyEntityField = state.entities.some((entity) => (
    Object.keys(entity.fields).some((key) => legacyFieldKeys.has(key))
  ));
  if (!hasLegacySchemaField && !hasLegacyEntityField) return state;

  const next = cloneState(state);
  next.schema.fields = next.schema.fields.filter((field) => !legacyFieldKeys.has(field.key));
  next.entities = next.entities.map((entity) => {
    const fields = { ...entity.fields };
    for (const [legacyKey, nextKey] of Object.entries(legacyFieldAliases)) {
      if (legacyKey in fields) {
        if (!(nextKey in fields)) fields[nextKey] = fields[legacyKey];
        delete fields[legacyKey];
      }
    }
    return { ...entity, fields };
  });
  return next;
};
