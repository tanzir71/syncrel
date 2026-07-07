import type { SpecPoll, SyncrelEntity, SyncrelState } from "../domain/types";
import { frameworkViewState } from "../domain/framework-scope";
import { pollVoteLink } from "../domain/share";
import { escapeHtml } from "./render-utils";

export type SpecViewMode = "write" | "read";

export const renderSpecEditor = (
  state: SyncrelState,
  outlineExpanded = false,
  viewerId = "",
  canEdit = true,
  viewMode: SpecViewMode = canEdit ? "write" : "read",
): string => {
  const view = frameworkViewState(state);
  const entity = view.workspace.selectedEntityId
    ? view.entities.find((item) => item.id === view.workspace.selectedEntityId) ?? null
    : null;
  if (!entity) {
    return `
      <section class="panel panel--spec">
        <div class="panel-head"><h2>Spec Document</h2></div>
        <p class="spec-empty">No spec yet; add or select a card to write beside the map.</p>
      </section>
    `;
  }

  const doc = entity.doc.trim() ? entity.doc : defaultSpec(entity);
  const wordCount = wordsIn(doc);
  const outlineId = `spec-outline-${escapeHtml(entity.id)}`;
  const mode: SpecViewMode = canEdit && viewMode === "write" ? "write" : "read";
  return `
    <section class="panel panel--spec panel--spec-immersive">
      <div class="spec-workspace" data-spec-view="${mode}" ${outlineExpanded ? 'data-spec-outline-expanded="true"' : 'data-spec-outline-collapsed="true"'}>
        <aside class="spec-outline" id="${outlineId}" data-spec-outline-panel aria-label="Document outline" aria-hidden="${outlineExpanded ? "false" : "true"}">
          <strong>Outline</strong>
          <div>${renderOutline(doc)}</div>
        </aside>
        <section class="spec-editor-pane" aria-label="${mode === "write" ? "Spec writing surface" : "Spec read view"}">
          <div class="spec-page">
            <div class="spec-page__header">
              ${mode === "write" ? `<input
                  class="spec-title-inline"
                  type="text"
                  data-spec-title="${escapeHtml(entity.id)}"
                  value="${escapeHtml(entity.name)}"
                  aria-label="Spec title"
                  autocomplete="off"
                />` : `<h1 class="spec-read-title">${escapeHtml(entity.name)}</h1>`}
              <div class="spec-writing-meta">
                <span data-spec-word-count="${escapeHtml(entity.id)}" data-spec-word-count-value="${wordCount}">${wordLabel(wordCount)}</span>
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
                ${canEdit ? `
                  <div class="spec-mode-toggle" role="group" aria-label="Spec view">
                    <button type="button" data-spec-view-toggle="write" aria-pressed="${mode === "write" ? "true" : "false"}" class="${mode === "write" ? "is-active" : ""}">Write</button>
                    <button type="button" data-spec-view-toggle="read" aria-pressed="${mode === "read" ? "true" : "false"}" class="${mode === "read" ? "is-active" : ""}">Read</button>
                  </div>
                  ${mode === "write" ? `<div class="spec-toolbar" role="group" aria-label="Spec inserts">
                    <button type="button" data-spec-insert="h1">H1</button>
                    <button type="button" data-spec-insert="h2">H2</button>
                    <button type="button" data-spec-insert="bullet">Bullet</button>
                    <button type="button" data-add-spec-poll="${escapeHtml(entity.id)}">Insert poll</button>
                  </div>` : ""}
                ` : ""}
              </div>
            </div>
            ${mode === "write" ? `<div class="spec-writing-surface">
                <textarea
                  data-spec-doc="${escapeHtml(entity.id)}"
                  spellcheck="true"
                  autocomplete="off"
                  autocapitalize="sentences"
                  rows="12"
                  placeholder="Write the spec. Start with context, decision, constraints, and open questions."
                >${escapeHtml(doc)}</textarea>
              </div>` : `<article class="spec-reading-pane">
                <div class="spec-rendered-doc">${renderSpecMarkdown(doc)}</div>
              </article>`}
            ${renderSpecPolls(view, entity, viewerId, canEdit)}
          </div>
        </section>
      </div>
    </section>
  `;
};

const wordsIn = (doc: string): number => (
  doc.trim() ? doc.trim().split(/\s+/).length : 0
);

const wordLabel = (count: number): string => `${count} ${count === 1 ? "word" : "words"}`;

export const renderSpecMarkdown = (doc: string): string => {
  const html: string[] = [];
  let inList = false;
  const closeList = (): void => {
    if (!inList) return;
    html.push("</ul>");
    inList = false;
  };

  for (const line of doc.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) {
      closeList();
      continue;
    }

    const heading = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      closeList();
      const level = heading[1].length;
      html.push(`<h${level}>${escapeHtml(heading[2].trim())}</h${level}>`);
      continue;
    }

    const bullet = trimmed.match(/^[-*]\s+(.+)$/);
    if (bullet) {
      if (!inList) {
        html.push("<ul>");
        inList = true;
      }
      html.push(`<li>${escapeHtml(bullet[1].trim())}</li>`);
      continue;
    }

    closeList();
    html.push(`<p>${escapeHtml(trimmed)}</p>`);
  }

  closeList();
  return html.join("");
};

const renderSpecPolls = (
  state: SyncrelState,
  entity: SyncrelEntity,
  viewerId: string,
  canEdit: boolean,
): string => {
  const polls = entity.polls ?? [];
  if (polls.length === 0) return "";
  return `
    <div class="spec-polls" aria-label="Spec polls">
      ${polls.map((poll) => renderSpecPoll(state, entity.id, poll, viewerId, canEdit)).join("")}
    </div>
  `;
};

const renderSpecPoll = (
  state: SyncrelState,
  entityId: string,
  poll: SpecPoll,
  viewerId: string,
  canEdit: boolean,
): string => {
  const totalVotes = poll.votes.length;
  const totalVoters = new Set(poll.votes.map((vote) => vote.viewerId)).size;
  const viewerVote = viewerId ? poll.votes.find((vote) => vote.viewerId === viewerId) ?? null : null;
  const voted = Boolean(viewerVote);
  const pollClass = ["spec-poll", voted ? "spec-poll--voted" : ""].filter(Boolean).join(" ");
  const voteLink = pollVoteLink(state, entityId, poll.id);
  return `
    <article class="${pollClass}" data-spec-poll="${escapeHtml(poll.id)}" data-spec-poll-voted="${voted ? "true" : "false"}" data-spec-poll-total-voters="${totalVoters}">
      <div class="spec-poll__head">
        <span>Poll</span>
        ${canEdit ? `<button
            type="button"
            data-remove-spec-poll="${escapeHtml(poll.id)}"
            data-spec-poll-entity="${escapeHtml(entityId)}"
            title="Remove poll"
            aria-label="Remove poll"
          >Remove</button>` : ""}
      </div>
      <input
        class="spec-poll__question"
        data-spec-poll-question="${escapeHtml(poll.id)}"
        data-spec-poll-entity="${escapeHtml(entityId)}"
        value="${escapeHtml(poll.question)}"
        aria-label="Poll question"
        ${canEdit ? "" : "readonly"}
      />
      <div class="spec-poll__options">
        ${poll.options.map((option) => {
          const count = poll.votes.filter((vote) => vote.optionId === option.id).length;
          const percent = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
          const selected = viewerVote?.optionId === option.id;
          return `
            <div class="spec-poll-option ${canEdit ? "" : "spec-poll-option--vote-only"}">
              <button
                type="button"
                class="spec-poll-option__vote ${selected ? "is-selected" : ""}"
                data-spec-poll-vote="${escapeHtml(poll.id)}"
                data-spec-poll-entity="${escapeHtml(entityId)}"
                data-spec-poll-option="${escapeHtml(option.id)}"
                aria-pressed="${selected ? "true" : "false"}"
                aria-disabled="${voted ? "true" : "false"}"
              >
                <span class="spec-poll-option__bar" style="width:${percent}%"></span>
                <span data-spec-poll-option-display="${escapeHtml(option.id)}">${escapeHtml(option.label)}</span>
                <span class="spec-poll-option__meta">
                  <strong>${percent}%</strong>
                  <span data-spec-poll-option-count="${escapeHtml(option.id)}">${voteLabel(count)}</span>
                </span>
              </button>
              ${canEdit ? `<input
                  data-spec-poll-option-label="${escapeHtml(poll.id)}"
                  data-spec-poll-entity="${escapeHtml(entityId)}"
                  data-spec-poll-option="${escapeHtml(option.id)}"
                  value="${escapeHtml(option.label)}"
                  aria-label="Poll option label"
                />
                <button
                  type="button"
                  data-remove-spec-poll-option="${escapeHtml(poll.id)}"
                  data-spec-poll-entity="${escapeHtml(entityId)}"
                  data-spec-poll-option="${escapeHtml(option.id)}"
                  ${poll.options.length <= 2 ? "disabled" : ""}
                  title="Remove option"
                  aria-label="Remove option"
                >-</button>` : ""}
            </div>
          `;
        }).join("")}
      </div>
      <div class="spec-poll__foot">
        <span>${voteLabel(totalVotes)} · ${totalVoters} ${totalVoters === 1 ? "voter" : "voters"}</span>
        <a class="spec-poll__share" data-spec-poll-share="${escapeHtml(poll.id)}" href="${escapeHtml(voteLink)}" target="_blank" rel="noreferrer">Vote link</a>
        ${canEdit ? `<button
            type="button"
            data-add-spec-poll-option="${escapeHtml(poll.id)}"
            data-spec-poll-entity="${escapeHtml(entityId)}"
          >Add option</button>` : ""}
      </div>
      ${voted ? `<p class="spec-poll__voted-state" data-spec-poll-voted-state>You voted; this browser cannot vote again.</p>` : ""}
    </article>
  `;
};

const voteLabel = (count: number): string => `${count} ${count === 1 ? "vote" : "votes"}`;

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
