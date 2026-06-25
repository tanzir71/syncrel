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

// Card geometry. Anchors are the card centre offsets used to draw relations.
export const CARD_WIDTH = 184;
export const CARD_ANCHOR_X = CARD_WIDTH / 2; // 92
export const CARD_ANCHOR_Y = 42;

export const renderSpatialMap = (state: SyncrelState): string => {
  const selectedId = state.workspace.selectedEntityId;
  const relations = state.relations.map((relation) => {
    const from = state.entities.find((entity) => entity.id === relation.fromId);
    const to = state.entities.find((entity) => entity.id === relation.toId);
    if (!from || !to) return "";

    const fx = from.position.x + CARD_ANCHOR_X;
    const fy = from.position.y + CARD_ANCHOR_Y;
    const tx = to.position.x + CARD_ANCHOR_X;
    const ty = to.position.y + CARD_ANCHOR_Y;
    const dx = tx - fx;
    const dy = ty - fy;
    const len = Math.hypot(dx, dy) || 1;
    // Pull the endpoints back so the line begins/ends near the card edges
    // and the arrowhead stays visible instead of hiding under the target card.
    const startGap = Math.min(len / 2 - 1, 14);
    const endGap = Math.min(len / 2 - 1, 56);
    const x1 = fx + (dx / len) * startGap;
    const y1 = fy + (dy / len) * startGap;
    const x2 = tx - (dx / len) * endGap;
    const y2 = ty - (dy / len) * endGap;

    return `
      <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="map-link" marker-end="url(#map-arrowhead)" />
      <text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 4}" text-anchor="middle" class="map-link-label">${escapeHtml(relation.label)}</text>
    `;
  }).join("");

  return `
    <section class="panel panel--map">
      <div class="panel-head">
        <div>
          <h2>Spatial Map</h2>
          <span>${state.entities.length} entities · ${state.relations.length} relations</span>
        </div>
        <form class="connect-form" data-connect-form title="Pick a type, then drag a card's + handle onto another card — or use this fallback.">
          <select name="targetId" aria-label="Relation target">
            ${state.entities.map((entity) => `<option value="${escapeHtml(entity.id)}">${escapeHtml(entity.name)}</option>`).join("")}
          </select>
          <select name="type" data-link-type aria-label="Relation type">
            <option value="drives">drives</option>
            <option value="blocked-by">blocked by</option>
            <option value="feedback-origin">feedback origin</option>
          </select>
          <button type="submit">Link</button>
        </form>
      </div>
      <div class="map-surface" data-map-surface>
        <svg class="map-links" viewBox="0 0 1100 780" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <marker id="map-arrowhead" markerWidth="9" markerHeight="9" refX="7" refY="3.2" orient="auto" markerUnits="userSpaceOnUse">
              <path d="M0,0 L7,3.2 L0,6.4 Z" class="map-arrow" />
            </marker>
          </defs>
          ${relations}
        </svg>
        ${state.entities.map((entity) => renderCard(entity, entity.id === selectedId)).join("")}
        <div class="map-hint"><b>Drag</b> a card to arrange · drag the <b>+</b> handle onto another card to link</div>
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
      <span class="map-card__handle" data-connect-handle title="Drag onto another card to link" aria-hidden="true">+</span>
    </article>
  `;
};
