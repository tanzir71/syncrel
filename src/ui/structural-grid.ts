import type { SchemaField, SyncrelState } from "../domain/types";
import { escapeHtml, readField } from "./render-utils";

const baseColumns: SchemaField[] = [
  { key: "name", label: "Entity", type: "text" },
  { key: "status", label: "Status", type: "select", options: ["active", "planned", "done", "archived"] },
  { key: "type", label: "Type", type: "select", options: ["goal", "feature", "deliverable", "impact"] },
];

export const renderStructuralGrid = (state: SyncrelState): string => {
  const fields = [...baseColumns, ...state.schema.fields].filter((field, index, all) => (
    all.findIndex((item) => item.key === field.key) === index
  ));
  return `
    <section class="panel panel--grid">
      <div class="panel-head">
        <div>
          <h2>Structural Grid</h2>
          <span>${state.workspace.activeFramework ?? "base"} schema · editable cells</span>
        </div>
      </div>
      <div class="grid-scroll">
        <table class="strategy-grid">
          <thead>
            <tr>
              <th class="grid-check"></th>
              ${fields.map((field) => `<th>${escapeHtml(field.label)}</th>`).join("")}
            </tr>
          </thead>
          <tbody>
            ${state.entities.map((entity) => `
              <tr data-row-id="${escapeHtml(entity.id)}" class="${entity.id === state.workspace.selectedEntityId ? "is-selected" : ""}">
                <td class="grid-check"><input type="checkbox" data-export-check value="${escapeHtml(entity.id)}" aria-label="Select ${escapeHtml(entity.name)}" /></td>
                ${fields.map((field) => {
                  if (field.key === "name") {
                    return `<td><input data-grid-name="${escapeHtml(entity.id)}" value="${escapeHtml(entity.name)}" /></td>`;
                  }
                  if (field.key === "status") {
                    return `<td>${selectCell(entity.id, "status", entity.status, ["active", "planned", "done", "archived"])}</td>`;
                  }
                  if (field.key === "type") {
                    return `<td><span class="type-mark">${escapeHtml(entity.type)}</span></td>`;
                  }
                  if (field.readonly || field.type === "computed") {
                    return `<td class="readonly-cell">${escapeHtml(readField(entity, field.key))}</td>`;
                  }
                  if (field.type === "boolean") {
                    return `<td><input type="checkbox" data-field-key="${escapeHtml(field.key)}" data-field-entity="${escapeHtml(entity.id)}" ${readField(entity, field.key) === true ? "checked" : ""} /></td>`;
                  }
                  if (field.options) {
                    return `<td>${selectCell(entity.id, field.key, String(readField(entity, field.key)), field.options)}</td>`;
                  }
                  return `<td><input data-field-key="${escapeHtml(field.key)}" data-field-entity="${escapeHtml(entity.id)}" value="${escapeHtml(readField(entity, field.key))}" /></td>`;
                }).join("")}
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </section>
  `;
};

const selectCell = (entityId: string, key: string, value: string, options: string[]): string => `
  <select data-field-key="${escapeHtml(key)}" data-field-entity="${escapeHtml(entityId)}">
    ${options.map((option) => `<option value="${escapeHtml(option)}" ${option === value ? "selected" : ""}>${escapeHtml(option)}</option>`).join("")}
  </select>
`;
