import type { SyncrelEntity, SyncrelState } from "../domain/types";
import { escapeHtml } from "./render-utils";

export const renderSpecEditor = (state: SyncrelState, outlineExpanded = false): string => {
  const entity = state.workspace.selectedEntityId
    ? state.entities.find((item) => item.id === state.workspace.selectedEntityId) ?? null
    : null;
  if (!entity) {
    return `
      <section class="panel panel--spec">
        <div class="panel-head"><h2>Spec Document</h2></div>
        <div class="spec-empty">
          <strong>No entity selected</strong>
          <span>Create or select an entity to edit its spec from the same graph used by the map and grid.</span>
          <button type="button" data-add-entity title="Create feature" aria-label="Create feature">+</button>
        </div>
      </section>
    `;
  }

  const doc = entity.doc.trim() ? entity.doc : defaultSpec(entity);
  const wordCount = wordsIn(doc);
  const outlineId = `spec-outline-${escapeHtml(entity.id)}`;
  return `
    <section class="panel panel--spec panel--spec-immersive">
      <div class="spec-workspace" ${outlineExpanded ? 'data-spec-outline-expanded="true"' : 'data-spec-outline-collapsed="true"'}>
        <aside class="spec-outline" id="${outlineId}" data-spec-outline-panel aria-label="Document outline" aria-hidden="${outlineExpanded ? "false" : "true"}">
          <strong>Outline</strong>
          <div>${renderOutline(doc)}</div>
        </aside>
        <section class="spec-editor-pane" aria-label="Spec writing surface">
          <div class="spec-page">
            <div class="spec-page__header">
              <input
                class="spec-title-inline"
                type="text"
                data-spec-title="${escapeHtml(entity.id)}"
                value="${escapeHtml(entity.name)}"
                aria-label="Spec title"
                autocomplete="off"
              />
              <div class="spec-writing-meta">
                <span>${wordCount} words</span>
                <span class="status-chip">${escapeHtml(entity.status)}</span>
              </div>
              <div class="spec-page__actions">
                <button
                  type="button"
                  class="spec-outline-toggle ${outlineExpanded ? "is-active" : ""}"
                  data-toggle-spec-outline
                  aria-controls="${outlineId}"
                  aria-expanded="${outlineExpanded ? "true" : "false"}"
                  title="${outlineExpanded ? "Hide document outline" : "Show document outline"}"
                >Outline</button>
                <button type="button" data-spec-insert="heading">H2</button>
                <button type="button" data-spec-insert="bullet">List</button>
                <button type="button" data-spec-insert="decision">Decision</button>
                <button type="button" data-spec-insert="question">Question</button>
              </div>
            </div>
            <div class="spec-writing-surface">
              <textarea
                data-spec-doc="${escapeHtml(entity.id)}"
                spellcheck="true"
                autocomplete="off"
                autocapitalize="sentences"
                rows="12"
                placeholder="Write the spec. Start with context, decision, constraints, and open questions."
              >${escapeHtml(doc)}</textarea>
            </div>
          </div>
        </section>
      </div>
    </section>
  `;
};

const wordsIn = (doc: string): number => (
  doc.trim() ? doc.trim().split(/\s+/).length : 0
);

const defaultSpec = (entity: SyncrelEntity): string => `# ${entity.name}

## Context
Describe the customer, business, or product situation this card represents.

## Proposal
- What should change
- How the framework fields should shape the decision
- What evidence is still missing

## Open Questions
- What needs validation before build
`;

const renderOutline = (doc: string): string => {
  const headings = doc
    .split(/\r?\n/)
    .map((line) => line.match(/^(#{1,3})\s+(.+)$/))
    .filter((match): match is RegExpMatchArray => Boolean(match))
    .map((match) => ({ level: match[1].length, title: match[2].trim() }))
    .filter((heading) => heading.title.length > 0);

  if (headings.length === 0) return `<span class="spec-outline__empty">No headings yet</span>`;
  return headings.map((heading, index) => `
    <button type="button" data-spec-outline="${index}" style="--outline-depth:${heading.level - 1};">
      <span>H${heading.level}</span>
      ${escapeHtml(heading.title)}
    </button>
  `).join("");
};
