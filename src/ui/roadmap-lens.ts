import { groupRoadmapEntities } from "../domain/roadmap";
import type { RoadmapColumn } from "../domain/roadmap";
import type { SyncrelEntity, SyncrelState } from "../domain/types";
import { escapeHtml, readField } from "./render-utils";

export const renderRoadmapLens = (state: SyncrelState): string => {
  const columns = groupRoadmapEntities(state);
  const total = columns.reduce((sum, column) => sum + column.entities.length, 0);

  return `
    <section class="panel panel--roadmap">
      <div class="panel-head">
        <div>
          <h2>Roadmap</h2>
          <span>${total} cards grouped by now, next, later</span>
        </div>
        <div class="grid-panel-actions" aria-label="Roadmap actions">
          <button type="button" data-add-entity title="Create roadmap card">New card</button>
        </div>
      </div>
      <div class="roadmap-board" data-roadmap-board>
        ${columns.map(renderRoadmapColumn).join("")}
      </div>
    </section>
  `;
};

const renderRoadmapColumn = (column: RoadmapColumn): string => `
  <section
    class="roadmap-column"
    data-roadmap-column="${column.horizon}"
    data-roadmap-count="${column.entities.length}"
  >
    <header class="roadmap-column__head">
      <div>
        <h3>${escapeHtml(column.label)}</h3>
        <span>${column.entities.length}</span>
      </div>
      <p>${escapeHtml(column.description)}</p>
    </header>
    <div class="roadmap-column__body" role="list">
      ${column.entities.length
        ? column.entities.map(renderRoadmapCard).join("")
        : `<p class="roadmap-empty">Drop cards here when they belong in ${escapeHtml(column.label.toLowerCase())}.</p>`}
    </div>
  </section>
`;

const renderRoadmapCard = (entity: SyncrelEntity): string => {
  const score = readField(entity, "riceScore");
  const scoreChip = score === "" ? "" : `<span class="roadmap-card__score">RICE ${escapeHtml(score)}</span>`;
  return `
    <article
      class="roadmap-card"
      data-roadmap-card="${escapeHtml(entity.id)}"
      draggable="true"
      role="listitem"
    >
      <button type="button" data-roadmap-select="${escapeHtml(entity.id)}" title="Select ${escapeHtml(entity.name)}">
        <span class="roadmap-card__meta">${escapeHtml(entity.type)} / ${escapeHtml(entity.status)}</span>
        <strong>${escapeHtml(entity.name)}</strong>
        ${scoreChip}
      </button>
    </article>
  `;
};
