import type { SyncrelState } from "../domain/types";

export const renderSettingsPanel = (_state: SyncrelState): string => `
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
