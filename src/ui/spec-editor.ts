import type { SyncrelState } from "../domain/types";
import { escapeHtml, selectedEntity } from "./render-utils";

export const renderSpecEditor = (state: SyncrelState): string => {
  const entity = selectedEntity(state);
  if (!entity) {
    return `
      <section class="panel panel--spec">
        <div class="panel-head"><h2>Spec Document</h2></div>
        <div class="empty-state">No entity selected</div>
      </section>
    `;
  }
  return `
    <section class="panel panel--spec">
      <div class="panel-head">
        <div>
          <h2>Spec Document</h2>
          <span>${escapeHtml(entity.id)}</span>
        </div>
        <div class="status-chip">${escapeHtml(entity.status)}</div>
      </div>
      <div class="spec-fields">
        <label>
          <span>Name</span>
          <input data-spec-title="${escapeHtml(entity.id)}" value="${escapeHtml(entity.name)}" />
        </label>
        <label>
          <span>Document</span>
          <textarea data-spec-doc="${escapeHtml(entity.id)}" spellcheck="true">${escapeHtml(entity.doc)}</textarea>
        </label>
      </div>
    </section>
  `;
};
