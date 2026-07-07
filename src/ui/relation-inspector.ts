import type { SyncrelRelation, SyncrelState } from "../domain/types";
import { frameworkViewState } from "../domain/framework-scope";
import { escapeHtml } from "./render-utils";

export const renderRelationInspector = (state: SyncrelState): string => {
  const view = frameworkViewState(state);
  const relation = view.relations.find((item) => item.id === view.workspace.selectedRelationId);
  if (!relation) return "";

  const from = view.entities.find((entity) => entity.id === relation.fromId);
  const to = view.entities.find((entity) => entity.id === relation.toId);

  return `
    <form class="relation-inspector" data-relation-form data-relation-id="${escapeHtml(relation.id)}">
      <div class="relation-inspector__summary">
        <span>Selected relation</span>
        <strong>${escapeHtml(from?.name ?? relation.fromId)} -> ${escapeHtml(to?.name ?? relation.toId)}</strong>
      </div>
      <label>
        <span>Type</span>
        <select data-relation-type="${escapeHtml(relation.id)}" aria-label="Relation type">
          ${relationTypeOptions(view, relation.type)}
        </select>
      </label>
      <label>
        <span>Label</span>
        <input data-relation-label="${escapeHtml(relation.id)}" aria-label="Relation label" value="${escapeHtml(relation.label)}" />
      </label>
      <div class="relation-inspector__actions">
        <button type="button" data-delete-relation="${escapeHtml(relation.id)}" data-confirm-text="Confirm delete">Delete relation</button>
      </div>
    </form>
  `;
};

const relationTypeOptions = (state: SyncrelState, selected: SyncrelRelation["type"]): string => {
  const types = state.schema.relationTypes.length > 0
    ? state.schema.relationTypes.map((relationType) => ({ key: relationType.key, label: relationType.label }))
    : [
      { key: "drives", label: "drives" },
      { key: "blocked-by", label: "blocked by" },
      { key: "signal-origin", label: "signal origin" },
    ];
  if (!types.some((type) => type.key === selected)) types.push({ key: selected, label: selected });
  return types.map((type) => (
    `<option value="${escapeHtml(type.key)}" ${type.key === selected ? "selected" : ""}>${escapeHtml(type.label)}</option>`
  )).join("");
};
