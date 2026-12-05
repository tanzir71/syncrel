import "../viewer/styles/index.css";
import "../viewer/placeholder.css";
import "./gallery.css";
import { renderBuildStamp } from "../viewer/ui/build-stamp";
import { LENSES, agentAvatar, avatar, button, edgeLabel, kbd, lensTab, typeFilter } from "../viewer/ui/controls";
import { ENTITY_STATUSES, ENTITY_TYPES } from "../viewer/ui/entity";
import { type EntityCardData, entityCard } from "../viewer/ui/entity-card";
import { glyph } from "../viewer/ui/glyph";
import { ICON_NAMES, icon } from "../viewer/ui/icons";
import { scoreChip, scoreMeter } from "../viewer/ui/score";
import { statusBadge } from "../viewer/ui/status";

const sampleCard = (type: EntityCardData["type"]): EntityCardData => ({
  id: type,
  type,
  title: "Usage-based billing",
  status: type === "feedback" || type === "note" ? undefined : type === "goal" ? "active" : "planned",
  metric: "$120k",
  score: type === "feedback" || type === "note" ? undefined : { value: 800, level: 4 },
  weight: type === "feedback" ? "+3" : undefined,
  links: 2,
});

const root = document.querySelector<HTMLElement>("#gallery");
if (root) {
  document.body.classList.add("placeholder-page");
  root.outerHTML = `
    <main>
      <h1 class="t-title-24">Syncrel component gallery</h1>
      <p>Every component and design token will be shown here.</p>
      <section class="gallery-row" aria-label="Glyphs">
        ${ENTITY_TYPES.map((type) => glyph(type)).join("")}
        ${ENTITY_TYPES.map((type) => glyph(type, { size: 12 })).join("")}
      </section>
      <section class="gallery-row" aria-label="Status">${ENTITY_STATUSES.map((status) => statusBadge(status)).join("")}</section>
      <section class="gallery-row" aria-label="Score meter">${[0, 1, 2, 3, 4, 5].map((level) => scoreMeter(level)).join("")}</section>
      <section class="gallery-row" aria-label="Score chip">
        ${scoreChip({ value: 800, level: 5, framework: "rice" })}
        ${scoreChip({ value: 367, level: 3, framework: "rice" })}
        ${scoreChip({ framework: "rice" })}
        ${scoreChip({ value: 800, level: 5 })}
      </section>
      <section class="gallery-row" aria-label="Buttons">
        ${button({ label: "Share", kind: "primary", icon: "share" })}
        ${button({ label: "Share", kind: "secondary", icon: "share" })}
        ${button({ label: "Share", kind: "ghost", icon: "share" })}
        ${button({ label: "Open spec", kind: "primary" })}
        ${button({ label: "Close", kind: "ghost", icon: "close", iconOnly: true })}
      </section>
      <section class="gallery-row" aria-label="Edge labels">
        ${edgeLabel("drives")}${edgeLabel("blocks")}${edgeLabel("signal")}${edgeLabel("handoff")}
      </section>
      <section class="gallery-row" role="tablist" aria-label="Lens tabs">
        ${LENSES.map((lens, index) => lensTab({ lens: lens.id, active: index === 0, count: [12, 9, 6, 3, "60%"][index] })).join("")}
      </section>
      <section class="gallery-row" aria-label="Type filters">
        ${ENTITY_TYPES.map((type) => typeFilter({ type, count: 3 })).join("")}
      </section>
      <section class="gallery-row" aria-label="Type filters off">
        ${ENTITY_TYPES.map((type) => typeFilter({ type, count: 3, on: false })).join("")}
      </section>
      <section class="gallery-row" aria-label="Avatars and keys">
        ${avatar({ name: "Tanzir", initials: "TZ" })}
        ${avatar({ name: "Tanzir", initials: "TZ", tone: "light" })}
        ${agentAvatar("Claude Code")}
        ${kbd("⌘K")}${kbd("Esc")}${kbd("N")}
      </section>
      <section class="gallery-cards" aria-label="Entity cards">
        ${ENTITY_TYPES.map((type) => entityCard(sampleCard(type))).join("")}
        ${ENTITY_TYPES.map((type) => entityCard(sampleCard(type), { selected: true })).join("")}
      </section>
      <section class="gallery-cards" aria-label="Semantic zoom">
        ${(["close", "mid", "far"] as const).map((zoom) => entityCard(sampleCard("feature"), { zoom })).join("")}
      </section>
      <section class="gallery-icons" aria-label="Icons">
        ${ICON_NAMES.map((name) => `<figure>${icon(name)}<figcaption class="t-mono-12">${name}</figcaption></figure>`).join("")}
      </section>
    </main>
    ${renderBuildStamp()}
  `;
}
