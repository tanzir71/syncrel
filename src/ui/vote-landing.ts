import {
  pollVoteChoiceFromUrl,
  pollVoteChoiceLink,
  pollVotePacketFromUrl,
  pollVoteReturnLink,
  type PollVotePacket,
} from "../domain/share";
import { renderBrandMark } from "./brand";
import { escapeHtml } from "./render-utils";

export const shouldRenderVoteLanding = (href = currentHref()): boolean => (
  pollVotePacketFromUrl(href) !== null
);

export const renderVoteLandingPage = (href = currentHref()): string => {
  const packet = pollVotePacketFromUrl(href);
  if (!packet) return renderInvalidVoteLanding();
  const choice = pollVoteChoiceFromUrl(href);
  const selected = packet.options.find((option) => option.id === choice) ?? null;
  return `
    <main class="vote-shell" data-vote-landing data-vote-state="${selected ? "thanks" : "open"}">
      <header class="vote-header">
        <a class="landing-brand" href="/" aria-label="Syncrel home">
${renderBrandMark("landing-brand__mark")}
          <strong>Syncrel</strong>
        </a>
      </header>
      <section class="vote-card" aria-labelledby="vote-title">
        <span class="vote-card__eyebrow">Spec poll</span>
        <h1 id="vote-title">${escapeHtml(packet.question)}</h1>
        <p class="vote-card__source">${escapeHtml(packet.title)}</p>
        <blockquote>${escapeHtml(packet.excerpt)}</blockquote>
        ${selected ? renderThanks(packet, selected.id, selected.label) : renderOptions(packet, href)}
      </section>
    </main>
  `;
};

const renderOptions = (packet: PollVotePacket, href: string): string => `
  <div class="vote-options" aria-label="Poll options">
    ${packet.options.map((option) => `
      <a data-vote-option="${escapeHtml(option.id)}" href="${escapeHtml(pollVoteChoiceLink(packet, option.id, href))}">
        ${escapeHtml(option.label)}
      </a>
    `).join("")}
  </div>
  <a class="vote-back-link" data-vote-back href="${escapeHtml(packet.backHref)}">Open workspace instead</a>
`;

const renderThanks = (packet: PollVotePacket, optionId: string, label: string): string => `
  <div class="vote-thanks" data-vote-thanks>
    <strong>Thanks for voting.</strong>
    <p>Your choice: <span data-vote-choice="${escapeHtml(optionId)}">${escapeHtml(label)}</span></p>
    <a class="vote-back-link" data-vote-back href="${escapeHtml(pollVoteReturnLink(packet, optionId))}">Back to workspace</a>
  </div>
`;

const renderInvalidVoteLanding = (): string => `
  <main class="vote-shell" data-vote-landing data-vote-state="invalid">
    <header class="vote-header">
      <a class="landing-brand" href="/" aria-label="Syncrel home">
${renderBrandMark("landing-brand__mark")}
        <strong>Syncrel</strong>
      </a>
    </header>
    <section class="vote-card" aria-labelledby="vote-title">
      <span class="vote-card__eyebrow">Spec poll</span>
      <h1 id="vote-title">This vote link is unavailable.</h1>
      <p class="vote-card__source">Ask for a fresh poll link, or open Syncrel to continue.</p>
      <a class="vote-back-link" data-vote-back href="/">Open Syncrel</a>
    </section>
  </main>
`;

const currentHref = (): string => (
  typeof window === "undefined" ? "https://syncrel.local/" : window.location.href
);
