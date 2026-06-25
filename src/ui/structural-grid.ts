import type { FieldType, SchemaField, SyncrelState } from "../domain/types";
import { escapeHtml, readField } from "./render-utils";

const baseColumns: SchemaField[] = [
  { key: "name", label: "Entity", type: "text" },
  { key: "status", label: "Status", type: "select", options: ["active", "planned", "done", "archived"] },
  { key: "type", label: "Type", type: "select", options: ["goal", "actor", "impact", "feature", "deliverable", "feedback"] },
];

const fieldTypeOptions: FieldType[] = [
  "text",
  "number",
  "currency",
  "percent",
  "select",
  "multi-select",
  "boolean",
  "computed",
];

export const renderStructuralGrid = (state: SyncrelState): string => {
  const fields = [...baseColumns, ...state.schema.fields].filter((field, index, all) => (
    all.findIndex((item) => item.key === field.key) === index
  ));
  return `
    <section class="panel panel--grid">
      <div class="panel-head">
        <div>
          <h2>Fields</h2>
          <span>${state.workspace.activeFramework ?? "base"} schema + entity rows</span>
        </div>
        <div class="grid-panel-actions" aria-label="Entity row actions">
          <button type="button" data-add-entity title="Create entity">New entity</button>
          <button type="button" data-delete-checked-entities title="Delete checked rows">Delete checked</button>
        </div>
      </div>
      <div class="schema-workbench">
        ${renderSchemaBuilder(state)}
        <div class="grid-scroll">
          <table class="strategy-grid">
            <thead>
              <tr>
                <th class="grid-check">
                  <label class="grid-check__box" title="Select all rows for exports, surveys, Linear, or delete">
                    <input type="checkbox" data-export-check-all aria-label="Select all rows for row actions" />
                  </label>
                </th>
                ${fields.map((field) => `<th>${escapeHtml(field.label)}</th>`).join("")}
                <th class="grid-row-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${state.entities.length === 0 ? `
                <tr>
                  <td colspan="${fields.length + 2}">
                    <div class="grid-empty">
                      <strong>No rows yet</strong>
                      <span>Create an entity here or on the canvas; the same item appears everywhere.</span>
                      <button type="button" data-add-entity title="Create entity" aria-label="Create entity">+</button>
                    </div>
                  </td>
                </tr>
              ` : state.entities.map((entity) => `
                <tr data-row-id="${escapeHtml(entity.id)}" class="${entity.id === state.workspace.selectedEntityId ? "is-selected" : ""}">
                  <td class="grid-check">
                    <label class="grid-check__box" title="Select row for exports, surveys, Linear, or delete">
                      <input type="checkbox" data-export-check value="${escapeHtml(entity.id)}" aria-label="Select ${escapeHtml(entity.name)} for row actions" />
                    </label>
                  </td>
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
                  <td class="grid-row-actions">
                    <button type="button" data-delete-entity="${escapeHtml(entity.id)}" title="Delete ${escapeHtml(entity.name)}" aria-label="Delete ${escapeHtml(entity.name)}">Delete</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  `;
};

const renderSchemaBuilder = (state: SyncrelState): string => `
  <form class="schema-builder" data-schema-form>
    <div class="schema-builder__head">
      <strong>Schema builder</strong>
      <span>Add fields once; every canvas card and grid row gets the field.</span>
    </div>
    <label>
      <span>Label</span>
      <input name="label" data-schema-label placeholder="Confidence" autocomplete="off" />
    </label>
    <label>
      <span>Type</span>
      <select name="type" data-schema-type>
        ${fieldTypeOptions.map((type) => `<option value="${escapeHtml(type)}">${escapeHtml(type)}</option>`).join("")}
      </select>
    </label>
    <label>
      <span>Options</span>
      <input name="options" data-schema-options placeholder="High, Medium, Low" autocomplete="off" />
    </label>
    <label>
      <span>Default</span>
      <input name="defaultValue" data-schema-default placeholder="Optional" autocomplete="off" />
    </label>
    <label class="schema-check">
      <input type="checkbox" name="required" data-schema-required />
      <span>Required</span>
    </label>
    <label class="schema-check">
      <input type="checkbox" name="readonly" data-schema-readonly />
      <span>Read-only</span>
    </label>
    <button type="submit" data-add-field>Add field</button>
    <div class="schema-field-list">
      ${state.schema.fields.length === 0
        ? `<span>No custom fields yet</span>`
        : state.schema.fields.map((field) => `
          <span title="${escapeHtml(field.description ?? "")}">
            ${escapeHtml(field.label)}
            <small>${escapeHtml(field.type)}${field.required ? " *" : ""}</small>
          </span>
        `).join("")}
    </div>
  </form>
`;

const selectCell = (entityId: string, key: string, value: string, options: string[]): string => `
  <select data-field-key="${escapeHtml(key)}" data-field-entity="${escapeHtml(entityId)}">
    ${options.map((option) => `<option value="${escapeHtml(option)}" ${option === value ? "selected" : ""}>${escapeHtml(option)}</option>`).join("")}
  </select>
`;
