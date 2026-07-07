import type { FrameworkId, SchemaField, SyncrelEntity, SyncrelState } from "../domain/types";
import type { PresenceUser } from "../domain/presence";
import { activeFrameworkFields } from "../domain/framework-fields";
import { frameworkViewState } from "../domain/framework-scope";
import { currencyFormat, escapeHtml, numberFormat } from "./render-utils";

const colorByType: Record<string, string> = {
  goal: "map-card--goal",
  actor: "map-card--actor",
  impact: "map-card--impact",
  feature: "map-card--feature",
  note: "map-card--note",
  deliverable: "map-card--deliverable",
  feedback: "map-card--note",
};

const scoreBadgeByFramework: Partial<Record<FrameworkId, { key: string; label: string; format?: "currency" }>> = {
  rice: { key: "riceScore", label: "RICE" },
  ice: { key: "iceScore", label: "ICE" },
  "weighted-scoring": { key: "weightedScore", label: "Score" },
  wsjf: { key: "wsjfScore", label: "WSJF" },
  "cost-of-delay": { key: "cd3Score", label: "CD3" },
  "opportunity-scoring": { key: "opportunityGap", label: "Gap" },
  "pie-pxl": { key: "pieScore", label: "PIE" },
  revenue: { key: "weightedPipelineValue", label: "Pipe", format: "currency" },
};

export type MapLayoutMode = "manual" | "score";

// Card geometry. Anchors are the card centre offsets used to draw relations.
export const CARD_WIDTH = 184;
export const CARD_ANCHOR_X = CARD_WIDTH / 2; // 92
export const CARD_ANCHOR_Y = 42;
export const MAP_WORLD_WIDTH = 1100;
export const MAP_WORLD_HEIGHT = 780;
export const MAP_INFINITE_CANVAS_SIZE = 1000000;
export const MAP_INFINITE_CANVAS_ORIGIN = MAP_INFINITE_CANVAS_SIZE / 2;
export const MAP_PAN_MARGIN = MAP_INFINITE_CANVAS_ORIGIN;

const SCORE_LAYOUT_START_X = 110;
const SCORE_LAYOUT_START_Y = 120;
const SCORE_LAYOUT_GAP_X = 240;
const SCORE_LAYOUT_GAP_Y = 150;
const SCORE_LAYOUT_COLUMNS = 4;

export const layoutMapEntities = (
  state: SyncrelState,
  mode: MapLayoutMode = "manual",
): SyncrelEntity[] => {
  const view = frameworkViewState(state);
  const descriptor = activeFrameworkScoreDescriptor(view);
  if (mode !== "score" || !descriptor) return view.entities;

  return view.entities
    .map((entity, index) => ({
      entity,
      index,
      score: finiteNumberField(entity.fields[descriptor.key]),
    }))
    .sort((a, b) => {
      if (a.score === null && b.score === null) return a.index - b.index;
      if (a.score === null) return 1;
      if (b.score === null) return -1;
      if (a.score !== b.score) return b.score - a.score;
      return a.index - b.index;
    })
    .map(({ entity }, index) => ({
      ...entity,
      position: {
        x: SCORE_LAYOUT_START_X + (index % SCORE_LAYOUT_COLUMNS) * SCORE_LAYOUT_GAP_X,
        y: SCORE_LAYOUT_START_Y + Math.floor(index / SCORE_LAYOUT_COLUMNS) * SCORE_LAYOUT_GAP_Y,
      },
    }));
};

export const renderSpatialMap = (
  state: SyncrelState,
  layoutMode: MapLayoutMode = "manual",
  presenceUsers: PresenceUser[] = [],
): string => {
  const view = frameworkViewState(state);
  const activeLayoutMode = layoutMode === "score" && activeFrameworkScoreDescriptor(view) ? "score" : "manual";
  const mapView = {
    ...view,
    entities: layoutMapEntities(view, activeLayoutMode),
  };
  const remotePresenceByEntity = remotePresenceMap(presenceUsers);
  const selectedId = view.workspace.selectedEntityId;
  const selectedEntity = selectedId ? mapView.entities.find((entity) => entity.id === selectedId) ?? null : null;
  const relations = mapView.relations.map((relation) => {
    const from = mapView.entities.find((entity) => entity.id === relation.fromId);
    const to = mapView.entities.find((entity) => entity.id === relation.toId);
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
    const selected = relation.id === view.workspace.selectedRelationId;

    return `
      <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="map-link ${selected ? "is-selected" : ""}" marker-end="url(#map-arrowhead)" />
      <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="map-link-hit" data-relation-id="${escapeHtml(relation.id)}" />
      <text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 4}" text-anchor="middle" class="map-link-label ${selected ? "is-selected" : ""}">${escapeHtml(relation.label)}</text>
    `;
  }).join("");

  return `
    <section class="panel panel--map">
      <div class="panel-head">
        <div>
          <h2>Spatial Map</h2>
          <span>${view.entities.length} entities - ${view.relations.length} relations</span>
        </div>
        <div class="map-panel-actions">
          ${renderMapLayoutControl(view, activeLayoutMode)}
          <form class="connect-form" data-connect-form title="Pick a type, then drag a card's + handle onto another card - or use this fallback.">
            <select name="targetId" aria-label="Relation target">
              ${view.entities.map((entity) => `<option value="${escapeHtml(entity.id)}">${escapeHtml(entity.name)}</option>`).join("")}
            </select>
            <select name="type" data-link-type aria-label="Relation type">
              ${relationTypeOptions(state)}
            </select>
            <button type="submit">Link</button>
          </form>
        </div>
      </div>
      <div
        class="map-surface"
        data-map-surface
        data-map-layout-active="${activeLayoutMode}"
        data-infinite-canvas="true"
        data-pan-surface="all-tools"
        data-pan-origin="centered"
        data-pan-margin="${MAP_PAN_MARGIN}"
        data-zoom="1"
        data-camera-x="${MAP_WORLD_WIDTH / 2}"
        data-camera-y="${MAP_WORLD_HEIGHT / 2}"
      >
        <div class="map-world-frame" data-map-world-frame>
          <div class="map-world" data-map-world>
        <svg class="map-links" viewBox="-${MAP_INFINITE_CANVAS_ORIGIN} -${MAP_INFINITE_CANVAS_ORIGIN} ${MAP_INFINITE_CANVAS_SIZE} ${MAP_INFINITE_CANVAS_SIZE}" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <marker id="map-arrowhead" markerWidth="9" markerHeight="9" refX="7" refY="3.2" orient="auto" markerUnits="userSpaceOnUse">
              <path d="M0,0 L7,3.2 L0,6.4 Z" class="map-arrow" />
            </marker>
          </defs>
          ${relations}
        </svg>
        ${mapView.entities.map((entity) => (
          renderCard(
            entity,
            entity.id === selectedId,
            view.workspace.activeFramework,
            remotePresenceByEntity.get(entity.id) ?? null,
          )
        )).join("")}
        ${mapView.entities.length === 0 ? renderMapEmptyState() : ""}
          </div>
        </div>
        <div class="map-hint" data-map-hint><b>Scroll</b> to zoom - <b>Double-click</b> to create - drag empty canvas to pan forever - drag <b>+</b> to link</div>
      </div>
      <div class="map-overlay" data-map-overlay aria-hidden="true">
        <div class="axis axis--x">value / strategic pull</div>
        <div class="axis axis--y">effort / dependency pressure</div>
      </div>
      ${selectedEntity ? renderEntityInspector(mapView, selectedEntity) : ""}
    </section>
  `;
};

const renderMapLayoutControl = (state: SyncrelState, activeLayoutMode: MapLayoutMode): string => {
  const descriptor = activeFrameworkScoreDescriptor(state);
  const scoreLabel = descriptor ? `${descriptor.label} score` : "Score";
  return `
    <label class="map-layout-control">
      <span>Layout</span>
      <select data-map-layout-mode data-map-layout-active="${activeLayoutMode}" aria-label="Map layout">
        <option value="manual"${activeLayoutMode === "manual" ? " selected" : ""}>Manual</option>
        <option value="score"${activeLayoutMode === "score" ? " selected" : ""}${descriptor ? "" : " disabled"}>${escapeHtml(scoreLabel)}</option>
      </select>
    </label>
  `;
};

const renderCard = (
  entity: SyncrelEntity,
  selected: boolean,
  activeFramework: FrameworkId | null,
  remoteUser: PresenceUser | null = null,
): string => {
  const impact = typeof entity.fields.impactScore === "number" ? entity.fields.impactScore : 0;
  const scoreBadge = frameworkScoreBadge(entity, activeFramework);
  const revenue = typeof entity.fields.weightedPipelineValue === "number"
    ? entity.fields.weightedPipelineValue
    : typeof entity.fields.contractValue === "number"
      ? entity.fields.contractValue
      : null;
  const scale = Math.min(1, impact / 8);
  return `
    <article
      class="map-card ${colorByType[entity.type] ?? "map-card--feature"} ${selected ? "is-selected" : ""}${remoteUser ? " is-remote-active" : ""}"
      style="left:${entity.position.x}px; top:${entity.position.y}px; --weight:${scale};${remoteUser ? ` --presence-color:${escapeHtml(presenceColor(remoteUser.color))};` : ""}"
      data-card-id="${escapeHtml(entity.id)}"
    >
      <div class="map-card__head">
        <div class="map-card__type">${escapeHtml(entity.type)}</div>
        ${scoreBadge === null ? "" : `
          <span class="map-card__score" data-framework-score-badge="${escapeHtml(activeFramework ?? "")}" title="${escapeHtml(scoreBadge.title)}"><b>${escapeHtml(scoreBadge.label)}</b><span>${escapeHtml(scoreBadge.value)}</span></span>
        `}
      </div>
      ${remoteUser ? `<span class="map-card__presence" title="${escapeHtml(`${remoteUser.name} is editing`)}">${escapeHtml(presenceInitials(remoteUser.name))}</span>` : ""}
      ${selected
        ? `<input class="map-card__title-input" data-inline-title="${escapeHtml(entity.id)}" aria-label="Rename ${escapeHtml(entity.name)}" title="${escapeHtml(entity.name)}" value="${escapeHtml(entity.name)}" />`
        : `<h3 class="map-card__title" title="${escapeHtml(entity.name)}">${escapeHtml(entity.name)}</h3>`}
      <div class="map-card__meta">
        ${revenue === null ? "" : `<span>${currencyFormat.format(revenue)}</span>`}
      </div>
      <div class="map-card__bar"><span style="width:${Math.max(8, scale * 100)}%"></span></div>
      ${selected ? `<button type="button" class="map-card__delete" data-delete-entity="${escapeHtml(entity.id)}" data-confirm-text="Confirm delete" title="Delete ${escapeHtml(entity.name)}" aria-label="Delete ${escapeHtml(entity.name)}">x</button>` : ""}
      ${selected ? `<button type="button" class="map-card__spec" data-open-spec="${escapeHtml(entity.id)}" title="${escapeHtml(specActionLabel(entity))}" aria-label="${escapeHtml(specActionLabel(entity))}">Spec</button>` : ""}
      <button type="button" class="map-card__quick map-card__quick--right" data-quick-source="${escapeHtml(entity.id)}" data-quick-create="right" title="Create linked node to the right" aria-label="Create linked node to the right">+</button>
      <button type="button" class="map-card__quick map-card__quick--bottom" data-quick-source="${escapeHtml(entity.id)}" data-quick-create="bottom" title="Create linked node below" aria-label="Create linked node below">+</button>
      <span class="map-card__handle" data-connect-handle title="Drag onto another card to link" aria-hidden="true">+</span>
    </article>
  `;
};

const remotePresenceMap = (users: PresenceUser[]): Map<string, PresenceUser> => {
  const byEntity = new Map<string, PresenceUser>();
  for (const user of users) {
    if (user.local || !user.selectedEntityId || byEntity.has(user.selectedEntityId)) continue;
    byEntity.set(user.selectedEntityId, user);
  }
  return byEntity;
};

const presenceInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const initials = parts.length > 1
    ? `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`
    : (parts[0] ?? "?").slice(0, 2);
  return initials.toUpperCase();
};

const presenceColor = (color: string): string => (
  /^#[0-9a-fA-F]{6}$/.test(color) ? color : "var(--blue)"
);

const frameworkScoreBadge = (
  entity: SyncrelEntity,
  activeFramework: FrameworkId | null,
): { label: string; value: string; title: string } | null => {
  if (!activeFramework) return null;
  const descriptor = scoreBadgeByFramework[activeFramework];
  if (!descriptor) return null;
  const value = finiteNumberField(entity.fields[descriptor.key]);
  if (value === null) return null;
  const formattedValue = descriptor.format === "currency"
    ? currencyFormat.format(value)
    : numberFormat.format(value);
  return {
    label: descriptor.label,
    value: formattedValue,
    title: `${descriptor.label} ${formattedValue}`,
  };
};

const activeFrameworkScoreDescriptor = (
  state: SyncrelState,
): { key: string; label: string; format?: "currency" } | null => (
  state.workspace.activeFramework ? scoreBadgeByFramework[state.workspace.activeFramework] ?? null : null
);

const finiteNumberField = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "string" || value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const renderMapEmptyState = (): string => `
  <div class="map-empty">
    <strong>Start with a card, framework, or import.</strong>
    <span>The same graph will fill the map, fields, specs, and polls.</span>
    <div class="map-empty__actions" aria-label="Empty workspace actions">
      <button type="button" data-add-entity>Add a card</button>
      <button type="button" data-tool-toggle="frameworks">Pick a framework</button>
      <button type="button" data-open-settings>Import CSV</button>
    </div>
  </div>
`;

const renderEntityInspector = (state: SyncrelState, entity: SyncrelEntity): string => `
  <form class="entity-inspector" data-entity-inspector="${escapeHtml(entity.id)}">
    <div class="entity-inspector__head">
      <div>
        <span>Selected card</span>
        <strong>${escapeHtml(entity.name)}</strong>
      </div>
      <button type="button" class="entity-inspector__close" data-close-inspector title="Close selected card" aria-label="Close selected card">&times;</button>
    </div>
    <label>
      <span>Name</span>
      <input data-inspector-name="${escapeHtml(entity.id)}" value="${escapeHtml(entity.name)}" />
    </label>
    <label>
      <span>Type</span>
      <select data-inspector-type="${escapeHtml(entity.id)}">
        ${["goal", "actor", "impact", "feature", "deliverable", "note"].map((type) => (
          `<option value="${escapeHtml(type)}" ${type === entity.type ? "selected" : ""}>${escapeHtml(type)}</option>`
        )).join("")}
      </select>
    </label>
    <label>
      <span>Status</span>
      <select data-inspector-status="${escapeHtml(entity.id)}">
        ${["active", "planned", "done", "archived"].map((status) => (
          `<option value="${escapeHtml(status)}" ${status === entity.status ? "selected" : ""}>${escapeHtml(status)}</option>`
        )).join("")}
      </select>
    </label>
    <div class="entity-inspector__doc-card">
      <div>
        <span>Spec</span>
        <strong>${escapeHtml(specTitle(entity))}</strong>
      </div>
      <p>${escapeHtml(docSummary(entity.doc))}</p>
      <button type="button" data-open-spec="${escapeHtml(entity.id)}">${escapeHtml(specActionLabel(entity))}</button>
    </div>
    <div class="entity-inspector__fields">
      ${activeFrameworkFields(state).length === 0
        ? `<p>No framework fields yet. Open Fields or Frameworks to add structure.</p>`
        : activeFrameworkFields(state).slice(0, 8).map((field) => renderInspectorField(entity, field)).join("")}
    </div>
    <div class="entity-inspector__actions">
      <button type="button" data-quick-source="${escapeHtml(entity.id)}" data-quick-create="right">Duplicate linked</button>
      <button type="button" data-tool-toggle="grid">Edit fields</button>
    </div>
  </form>
`;

const specActionLabel = (entity: SyncrelEntity): string => (
  entity.type === "note" || entity.type === "feedback" ? "Open note spec" : "Write spec"
);

const specTitle = (entity: SyncrelEntity): string => (
  entity.type === "note" || entity.type === "feedback" ? "Note spec" : "Product spec"
);

const docSummary = (doc: string): string => {
  const text = doc
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[-*]\s+/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return "Start a focused spec from this canvas card.";
  return text.length > 96 ? `${text.slice(0, 93)}...` : text;
};

const renderInspectorField = (entity: SyncrelEntity, field: SchemaField): string => {
  const value = entity.fields[field.key] ?? field.defaultValue ?? "";
  const missing = field.required && (value === "" || value === undefined || value === null);
  if (field.readonly || field.type === "computed") {
    return `
      <label class="${missing ? "is-missing" : ""}">
        <span>${escapeHtml(field.label)}</span>
        <output>${escapeHtml(value)}</output>
      </label>
    `;
  }
  if (field.type === "boolean") {
    return `
      <label class="entity-inspector__check ${missing ? "is-missing" : ""}">
        <input type="checkbox" data-inspector-field-key="${escapeHtml(field.key)}" data-inspector-field-entity="${escapeHtml(entity.id)}" ${value === true ? "checked" : ""} />
        <span>${escapeHtml(field.label)}</span>
      </label>
    `;
  }
  if (field.options?.length) {
    return `
      <label class="${missing ? "is-missing" : ""}">
        <span>${escapeHtml(field.label)}</span>
        <select data-inspector-field-key="${escapeHtml(field.key)}" data-inspector-field-entity="${escapeHtml(entity.id)}">
          ${field.options.map((option) => `<option value="${escapeHtml(option)}" ${option === value ? "selected" : ""}>${escapeHtml(option)}</option>`).join("")}
        </select>
      </label>
    `;
  }
  return `
    <label class="${missing ? "is-missing" : ""}">
      <span>${escapeHtml(field.label)}</span>
      <input data-inspector-field-key="${escapeHtml(field.key)}" data-inspector-field-entity="${escapeHtml(entity.id)}" value="${escapeHtml(value)}" />
    </label>
  `;
};

const relationTypeOptions = (state: SyncrelState, selected = "drives"): string => {
  const types = state.schema.relationTypes.length > 0
    ? state.schema.relationTypes.map((relationType) => ({ key: relationType.key, label: relationType.label }))
    : [
      { key: "drives", label: "drives" },
      { key: "blocked-by", label: "blocked by" },
      { key: "signal-origin", label: "signal origin" },
    ];
  if (!types.some((type) => type.key === selected)) types.push({ key: selected, label: selected });
  return types.map((type) => (
    `<option value="${escapeHtml(type.key)}" ${type.key === selected ? "selected" : ""}>${escapeHtml(type.label)}</option>`
  )).join("");
};
