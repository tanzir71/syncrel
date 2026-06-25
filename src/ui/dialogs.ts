import type { SyncrelState } from "../domain/types";
import { escapeHtml } from "./render-utils";

export const renderSurveyPanel = (state: SyncrelState): string => `
  <section class="utility-dock utility-dock--survey">
    <div class="utility-actions">
      <button type="button" data-generate-survey>Generate survey link</button>
      <button type="button" data-open-settings>Settings & data</button>
    </div>
    <div class="utility-body">
      <p class="dock-hint">Preview a simple scoring form for checked rows, or the current selection.</p>
      <div class="utility-group utility-group--audience">
        <label>
          <span>Audience</span>
          <input data-survey-audience value="Saudi enterprise council" />
        </label>
      </div>
      <div class="utility-group utility-group--survey-output">
        <label>
          <span>Generated survey link</span>
          <textarea data-survey-output readonly></textarea>
        </label>
      </div>
      <div class="survey-preview">
        <div class="survey-preview__head">
          <strong>Survey form preview</strong>
          <span>Stakeholders score each feature 0-5</span>
        </div>
        ${surveyPreviewEntities(state).map((entity) => `
          <article>
            <h3>${escapeHtml(entity.name)}</h3>
            <p>${escapeHtml(entity.doc.split("\n").find((line) => line.trim() && !line.trim().startsWith("#")) ?? "Add a short problem statement in the spec.")}</p>
            <div class="survey-scale" aria-hidden="true">
              ${[0, 1, 2, 3, 4, 5].map((score) => `<span>${score}</span>`).join("")}
            </div>
          </article>
        `).join("") || `<div class="empty-state">Create or select features to preview a survey.</div>`}
      </div>
    </div>
  </section>
`;

export const renderSettingsPanel = (state: SyncrelState): string => `
  <section class="utility-dock utility-dock--settings">
    <div class="panel-head">
      <div>
        <h2>Settings & data</h2>
        <span>Imports, exports, sharing output</span>
      </div>
    </div>
    <div class="utility-body">
      <div class="utility-group utility-group--output">
        <label>
          <span>Generated link / export output</span>
          <textarea data-utility-output readonly></textarea>
        </label>
      </div>
      <div class="utility-group utility-group--exports">
        <button type="button" data-export-linear>Export Linear JSON</button>
        <button type="button" data-export-csv>Export CSV</button>
      </div>
      <div class="utility-group utility-group--votes">
        <label>
          <span>Import votes JSON</span>
          <textarea data-vote-import placeholder='{"respondent":"Aramco PMO","receivedAt":1719300000000,"votes":[{"entityId":"${escapeHtml(state.workspace.selectedEntityId ?? "")}","score":5,"note":"Critical"}]}'></textarea>
        </label>
        <button type="button" data-import-votes>Import Votes</button>
      </div>
      <div class="utility-group utility-group--csv">
        <label>
          <span>Import CSV</span>
          <textarea data-csv-import placeholder="name,type,status,reach,doc"></textarea>
        </label>
        <button type="button" data-import-csv>Import CSV</button>
      </div>
    </div>
  </section>
`;

export const renderUtilityDock = (state: SyncrelState): string => `
  ${renderSurveyPanel(state)}
  ${renderSettingsPanel(state)}
`;

const surveyPreviewEntities = (state: SyncrelState) => {
  const selected = state.entities.find((entity) => entity.id === state.workspace.selectedEntityId);
  const rest = state.entities.filter((entity) => entity.id !== selected?.id);
  return (selected ? [selected, ...rest] : rest).slice(0, 3);
};
