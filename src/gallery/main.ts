import "../viewer/styles/index.css";
import "../viewer/placeholder.css";
import "./gallery.css";
import { renderBuildStamp } from "../viewer/ui/build-stamp";
import { ENTITY_STATUSES, ENTITY_TYPES } from "../viewer/ui/entity";
import { glyph } from "../viewer/ui/glyph";
import { ICON_NAMES, icon } from "../viewer/ui/icons";
import { scoreChip, scoreMeter } from "../viewer/ui/score";
import { statusBadge } from "../viewer/ui/status";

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
      <section class="gallery-icons" aria-label="Icons">
        ${ICON_NAMES.map((name) => `<figure>${icon(name)}<figcaption class="t-mono-12">${name}</figcaption></figure>`).join("")}
      </section>
    </main>
    ${renderBuildStamp()}
  `;
}
