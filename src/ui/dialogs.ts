import type { SyncrelState } from "../domain/types";
import { escapeHtml } from "./render-utils";

export const renderUtilityDock = (state: SyncrelState): string => `
  <section class="utility-dock">
    <div class="utility-actions">
      <button type="button" data-generate-survey>Generate Survey</button>
      <button type="button" data-export-linear>Export Linear</button>
    </div>
    <div class="utility-body">
      <p class="dock-hint">Acts on <b>checked grid rows</b> (or the current selection).</p>
      <label>
        <span>Audience</span>
        <input data-survey-audience value="Saudi enterprise council" />
      </label>
      <label>
        <span>Survey / Linear output</span>
        <textarea data-utility-output readonly></textarea>
      </label>
      <label>
        <span>Import votes JSON</span>
        <textarea data-vote-import placeholder='{"respondent":"Aramco PMO","receivedAt":1719300000000,"votes":[{"entityId":"${escapeHtml(state.workspace.selectedEntityId ?? "")}","score":5,"note":"Critical"}]}'></textarea>
      </label>
      <button type="button" data-import-votes>Import Votes</button>
    </div>
  </section>
`;
