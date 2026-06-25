import type { SyncrelState } from "../domain/types";
import { escapeHtml, selectedEntity } from "./render-utils";

export const renderFeedbackPanel = (state: SyncrelState): string => {
  const entity = selectedEntity(state);
  const selectedFeedback = state.feedback.filter((item) => item.entityId === entity?.id);
  return `
    <aside class="feedback-drawer">
      <div class="panel-head">
        <div>
          <h2>Feedback</h2>
          <span>${escapeHtml(entity?.name ?? "No selection")}</span>
        </div>
      </div>
      <form class="feedback-form" data-feedback-form>
        <input name="client" placeholder="Client" value="Aramco" />
        <select name="source" aria-label="Feedback source">
          <option>Meeting</option>
          <option>QBR</option>
          <option>Email</option>
          <option>WhatsApp</option>
        </select>
        <textarea name="text" placeholder="Feedback note"></textarea>
        <label class="weight-control">
          <span>Weight</span>
          <input name="weight" type="range" min="1" max="5" value="3" />
        </label>
        <button type="submit" ${entity ? "" : "disabled"}>Link feedback</button>
      </form>
      <div class="feedback-list">
        ${selectedFeedback.map((item) => `
          <article>
            <div><strong>${escapeHtml(item.client)}</strong><span>${escapeHtml(item.source)} · W${item.weight}</span></div>
            <p>${escapeHtml(item.text)}</p>
          </article>
        `).join("") || `<div class="empty-state">No linked feedback</div>`}
      </div>
    </aside>
  `;
};
