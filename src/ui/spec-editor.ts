import type { SyncrelEntity, SyncrelState } from "../domain/types";
import { escapeHtml } from "./render-utils";

export const renderSpecEditor = (state: SyncrelState): string => {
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
  return `
    <section class="panel panel--spec panel--spec-immersive">
      <div class="spec-command-strip">
        <div>
          <span>Spec Document</span>
          <strong>${escapeHtml(entity.name)}</strong>
        </div>
        <div class="spec-command-strip__tools">
          <button type="button" data-spec-insert="heading">H2</button>
          <button type="button" data-spec-insert="bullet">List</button>
          <button type="button" data-spec-insert="decision">Decision</button>
          <button type="button" data-spec-insert="question">Question</button>
          <div class="spec-mode-toggle" aria-label="Spec view mode">
            <button type="button" class="is-active" data-spec-mode="write">Write</button>
            <button type="button" data-spec-mode="preview">Preview</button>
          </div>
        </div>
      </div>
      <div class="spec-workspace">
        <aside class="spec-outline" aria-label="Document outline">
          <strong>Outline</strong>
          <div>${renderOutline(doc)}</div>
        </aside>
        <section class="spec-editor-pane" aria-label="Spec writing surface">
          <div class="spec-page">
            <div class="spec-page__toolbar">
              <label>
                <span>Title</span>
                <input data-spec-title="${escapeHtml(entity.id)}" value="${escapeHtml(entity.name)}" />
              </label>
              <div class="spec-writing-meta">
                <span>${wordCount} words</span>
                <span class="status-chip">${escapeHtml(entity.status)}</span>
              </div>
            </div>
            <div class="spec-writing-surface">
              <textarea
                data-spec-doc="${escapeHtml(entity.id)}"
                spellcheck="true"
                autocomplete="off"
                autocapitalize="sentences"
                placeholder="Write the spec. Start with context, decision, constraints, and open questions."
              >${escapeHtml(doc)}</textarea>
            </div>
          </div>
        </section>
        <aside class="spec-reading-pane" aria-label="Markdown preview">
          <div class="spec-preview">
            <div class="spec-preview__head">
              <strong>Reading preview</strong>
              <span>Markdown</span>
            </div>
            <div class="spec-preview__body">${renderMarkdownPreview(doc)}</div>
          </div>
        </aside>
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

const renderMarkdownPreview = (doc: string): string => {
  const html: string[] = [];
  let inList = false;
  const closeList = () => {
    if (!inList) return;
    html.push("</ul>");
    inList = false;
  };

  for (const rawLine of doc.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) {
      closeList();
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      closeList();
      const level = heading[1].length;
      html.push(`<h${level}>${escapeHtml(heading[2].trim())}</h${level}>`);
      continue;
    }

    const bullet = line.match(/^[-*]\s+(.+)$/);
    if (bullet) {
      if (!inList) {
        html.push("<ul>");
        inList = true;
      }
      html.push(`<li>${escapeHtml(bullet[1])}</li>`);
      continue;
    }

    closeList();
    html.push(`<p>${escapeHtml(line)}</p>`);
  }

  closeList();
  return html.join("") || `<p class="spec-preview__empty">Start with a heading to shape the spec.</p>`;
};
