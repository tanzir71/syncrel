import type { SyncrelEntity, SyncrelState } from "../domain/types";
import { currencyFormat, escapeHtml, numberFormat } from "./render-utils";

const colorByType: Record<string, string> = {
  goal: "map-card--goal",
  actor: "map-card--actor",
  impact: "map-card--impact",
  feature: "map-card--feature",
  deliverable: "map-card--deliverable",
  feedback: "map-card--feedback",
};

export const renderSpatialMap = (state: SyncrelState): string => {
  const selectedId = state.workspace.selectedEntityId;
  const relations = state.relations.map((relation) => {
    const from = state.entities.find((entity) => entity.id === relation.fromId);
    const to = state.entities.find((entity) => entity.id === relation.toId);
    if (!from || !to) return "";
    return `
      <line
        x1="${from.position.x + 112}"
        y1="${from.position.y + 58}"
        x2="${to.position.x + 112}"
        y2="${to.position.y + 58}"
        class="map-link"
      />
      <text x="${(from.position.x + to.position.x) / 2 + 112}" y="${(from.position.y + to.position.y) / 2 + 48}" class="map-link-label">${escapeHtml(relation.label)}</text>
    `;
  }).join("");

  return `
    <section class="panel panel--map">
      <div class="panel-head">
        <div>
          <h2>Spatial Map</h2>
          <span>${state.entities.length} entities · ${state.relations.length} relations</span>
        </div>
        <form class="connect-form" data-connect-form>
          <select name="targetId" aria-label="Relation target">
            ${state.entities.map((entity) => `<option value="${escapeHtml(entity.id)}">${escapeHtml(entity.name)}</option>`).join("")}
          </select>
          <select name="type" aria-label="Relation type">
            <option value="drives">drives</option>
            <option value="blocked-by">blocked by</option>
            <option value="feedback-origin">feedback origin</option>
          </select>
          <button type="submit">Link</button>
        </form>
      </div>
      <div class="map-surface" data-map-surface>
        <svg class="map-links" viewBox="0 0 1100 780" preserveAspectRatio="none" aria-hidden="true">
          ${relations}
        </svg>
        ${state.entities.map((entity) => renderCard(entity, entity.id === selectedId)).join("")}
        <div class="axis axis--x">value / strategic pull</div>
        <div class="axis axis--y">effort / dependency pressure</div>
      </div>
    </section>
  `;
};

const renderCard = (entity: SyncrelEntity, selected: boolean): string => {
  const impact = typeof entity.fields.impactScore === "number" ? entity.fields.impactScore : 0;
  const score = typeof entity.fields.riceScore === "number" ? entity.fields.riceScore : null;
  const revenue = typeof entity.fields.weightedPipelineValue === "number"
    ? entity.fields.weightedPipelineValue
    : typeof entity.fields.contractValue === "number"
      ? entity.fields.contractValue
      : null;
  const scale = Math.min(1, impact / 8);
  return `
    <article
      class="map-card ${colorByType[entity.type] ?? "map-card--feature"} ${selected ? "is-selected" : ""}"
      style="left:${entity.position.x}px; top:${entity.position.y}px; --weight:${scale};"
      data-card-id="${escapeHtml(entity.id)}"
    >
      <div class="map-card__type">${escapeHtml(entity.type)}</div>
      <h3>${escapeHtml(entity.name)}</h3>
      <div class="map-card__meta">
        ${score === null ? "" : `<span>RICE ${numberFormat.format(score)}</span>`}
        ${revenue === null ? "" : `<span>${currencyFormat.format(revenue)}</span>`}
      </div>
      <div class="map-card__bar"><span style="width:${Math.max(8, scale * 100)}%"></span></div>
    </article>
  `;
};
