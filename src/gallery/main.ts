import "../viewer/styles/index.css";
import "./gallery.css";
import tokensCss from "../viewer/styles/tokens.css?raw";
import { renderBuildStamp } from "../viewer/ui/build-stamp";
import {
  LENSES,
  RELATION_LABELS,
  type RelationKind,
  agentAvatar,
  avatar,
  button,
  edgeLabel,
  kbd,
  lensTab,
  typeFilter,
} from "../viewer/ui/controls";
import { ENTITY_META, ENTITY_STATUSES, ENTITY_TYPES } from "../viewer/ui/entity";
import { type EntityCardData, entityCard } from "../viewer/ui/entity-card";
import { glyph } from "../viewer/ui/glyph";
import { esc } from "../viewer/ui/html";
import { ICON_NAMES, icon } from "../viewer/ui/icons";
import { scoreChip, scoreMeter } from "../viewer/ui/score";
import { statusBadge } from "../viewer/ui/status";
import type { EntityType } from "../domain/types";

// ---------- Tokens, read from tokens.css so the gallery never drifts ----------

const TOKENS = new Map<string, string>();
for (const match of tokensCss.matchAll(/--([\w-]+):\s*([^;]+);/g)) TOKENS.set(match[1], match[2].trim());

const tokenValue = (name: string): string => TOKENS.get(name) ?? "";
const tokensWith = (prefix: string): string[] => [...TOKENS.keys()].filter((name) => name.startsWith(prefix));

const swatch = (name: string): string => `
  <figure class="swatch">
    <span class="swatch-chip" style="background: var(--${name})"></span>
    <figcaption><code>--${esc(name)}</code><span class="swatch-value">${esc(tokenValue(name).toUpperCase())}</span></figcaption>
  </figure>`;

// ---------- Layout helpers ----------

const section = (id: string, title: string, intro: string, body: string, node?: string): string => `
  <section class="gallery-section" id="${id}" aria-labelledby="${id}-title">
    <header class="gallery-section-head">
      <h3 class="t-title-18" id="${id}-title">${esc(title)}</h3>
      ${node ? `<span class="gallery-node">Figma ${esc(node)}</span>` : ""}
    </header>
    ${intro ? `<p class="gallery-intro">${esc(intro)}</p>` : ""}
    ${body}
  </section>`;

const specimenRow = (label: string, content: string): string =>
  `<div class="gallery-spec-row"><span class="gallery-spec-label">${esc(label)}</span><div class="gallery-spec-body">${content}</div></div>`;

// ---------- Foundations ----------

const neutrals = section(
  "neutrals",
  "Neutrals",
  "Slightly warm, low chroma. Borders are reserved for interactive edges and selection; surfaces separate with tone first.",
  `<div class="swatch-grid">${[...tokensWith("bg-"), ...tokensWith("text-"), ...tokensWith("line-")].map(swatch).join("")}</div>`,
);

const families = section(
  "entity-families",
  "Entity families",
  "Seven types, five strong hues plus amber for signals and a neutral for notes. Every type also has a unique glyph shape and a text label, so the map still reads in greyscale.",
  `<div class="family-grid">${ENTITY_TYPES.map(
    (type) => `
      <div class="family tone-${type}">
        <div class="family-head">${glyph(type, { size: 12 })}<span class="family-type">${esc(
          ENTITY_META[type].label,
        )}</span><span class="family-name">${esc(ENTITY_META[type].family)}</span></div>
        ${["strong", "text", "tint", "soft"]
          .map(
            (step) =>
              `<div class="family-step"><span class="family-chip" style="background: var(--entity-${type}-${step})"></span><code>${step}</code><span class="swatch-value">${esc(
                tokenValue(`entity-${type}-${step}`).toUpperCase(),
              )}</span></div>`,
          )
          .join("")}
      </div>`,
  ).join("")}</div>`,
);

const states = section(
  "states",
  "States",
  "Danger only marks blocking relations and destructive actions. Success only marks done and valid sequencing.",
  `<div class="swatch-grid">${tokensWith("state-").map(swatch).join("")}</div>`,
);

const BUDGETS = [
  ["Accent is ink", "Used for the primary action, focus and selection only. No brand blue."],
  [
    "No boxes inside cards",
    "Cards hold a glyph, a title, one meta line and a meter. Counts, chips and actions live in the inspector or appear on hover.",
  ],
  [
    "Selection is an outline",
    "The selected card gets a 1.5px ink outline and a faint 4px halo. No floating toolbar; the inspector already holds those actions.",
  ],
  ["Mono is for numbers", "Geist Mono only for scores, formulas, IDs and shortcuts. Labels and meta stay in Inter."],
  ["No italics", "Hierarchy comes from size, weight and text step. Quotes sit in a tinted block with a rule."],
];

const budgets = section(
  "usage-budgets",
  "Usage budgets",
  "Overuse makes any element cheap. These caps are checked in review.",
  `<div class="budget-grid">${BUDGETS.map(
    ([title, text]) => `<div class="budget"><div class="t-body-13-medium">${esc(title)}</div><p>${esc(text)}</p></div>`,
  ).join("")}</div>`,
);

const TYPE_STYLES: Array<[string, string, string]> = [
  ["Display/40", "t-display-40", "Strategy you can read at a glance"],
  ["Title/24", "t-title-24", "Usage-based billing"],
  ["Title/18", "t-title-18", "What are you deciding?"],
  ["Heading/14", "t-heading-14", "Expand enterprise revenue"],
  ["Body/15 Doc", "t-body-15-doc", "Enterprise admins pay per seat, so expansion stalls."],
  ["Body/13", "t-body-13", "Select a card to edit its fields, score and spec."],
  ["Body/13 Medium", "t-body-13-medium", "Select a card to edit its fields, score and spec."],
  ["Small/12", "t-small-12", "Acme Corp · Intercom · 2 days ago"],
  ["Small/12 Medium", "t-small-12-medium", "Acme Corp · Intercom · 2 days ago"],
  ["Label/11", "t-label-11", "Feature"],
  ["Mono/12", "t-mono-12", "plan.md:8"],
  ["Mono/12 Strong", "t-mono-12-strong", "12,000 × 2 × 0.80 ÷ 24 = 800"],
  ["Mono/10 Caps", "t-mono-10-caps", "rice"],
];

const type = section(
  "type",
  "Type",
  "Inter for everything people read, Geist Mono for everything people compare. Base size 13px; nothing below 10px.",
  `<div class="gallery-specimens">${TYPE_STYLES.map(([label, className, sample]) =>
    specimenRow(label, `<span class="${className}">${esc(sample)}</span>`),
  ).join("")}</div>`,
);

const space = section(
  "space",
  "Space, elevation and motion",
  "Space steps for padding and gaps. Only popovers, menus, dialogs and a dragged card get a shadow.",
  `<div class="gallery-specimens">
    ${tokensWith("space-")
      .map((name) =>
        specimenRow(`--${name}`, `<span class="space-bar" style="width: var(--${name})"></span><code>${esc(tokenValue(name))}</code>`),
      )
      .join("")}
  </div>
  <div class="elevation-row">
    <div class="elevation" style="box-shadow: var(--shadow-card-hover)"><code>--shadow-card-hover</code></div>
    <div class="elevation" style="box-shadow: var(--shadow-popover)"><code>--shadow-popover</code></div>
    <div class="elevation elevation-selected"><code>--selection-outline</code><code>--selection-halo</code></div>
  </div>
  <div class="gallery-specimens">
    ${[...tokensWith("dur-"), ...tokensWith("ease-")]
      .map((name) => specimenRow(`--${name}`, `<code>${esc(tokenValue(name))}</code>`))
      .join("")}
  </div>`,
);

// ---------- Components ----------

const sampleCard = (cardType: EntityType): EntityCardData => ({
  id: cardType,
  type: cardType,
  title: "Usage-based billing",
  status: cardType === "feedback" || cardType === "note" ? undefined : cardType === "goal" ? "active" : "planned",
  metric: "$120k",
  score: cardType === "feedback" || cardType === "note" ? undefined : { value: 800, level: 4 },
  weight: cardType === "feedback" ? "+3" : undefined,
  links: 2,
});

const icons = section(
  "icons",
  "Icons",
  "16px on a 16px grid, round caps and joins, drawn in the current text colour.",
  `<div class="icon-grid">${ICON_NAMES.map(
    (name) => `<figure>${icon(name)}<figcaption><code>${esc(name)}</code></figcaption></figure>`,
  ).join("")}</div>`,
  "4:2, 51:401",
);

const glyphs = section(
  "glyph",
  "Glyph",
  "One shape per type in its strong colour, at 16 or 12px.",
  `<div class="gallery-specimens">
    ${specimenRow("16px", `<div class="inline-row">${ENTITY_TYPES.map((t) => glyph(t, { labelled: true })).join("")}</div>`)}
    ${specimenRow("12px", `<div class="inline-row">${ENTITY_TYPES.map((t) => glyph(t, { size: 12, labelled: true })).join("")}</div>`)}
  </div>`,
  "5:18",
);

const status = section(
  "status",
  "Status",
  "A shape progression with a word, readable without colour.",
  `<div class="inline-row">${ENTITY_STATUSES.map((s) => statusBadge(s)).join("")}</div>`,
  "5:39",
);

const score = section(
  "score",
  "Score meter and score chip",
  "One ink ramp: quintiles, not hues. The top tier is an ink number and a full meter; unscored stays visible as a call to action.",
  `<div class="gallery-specimens">
    ${specimenRow("Meter 0 to 5", `<div class="inline-row">${[0, 1, 2, 3, 4, 5].map((level) => scoreMeter(level, { labelled: true })).join("")}</div>`)}
    ${specimenRow("Top", scoreChip({ value: 800, level: 5, framework: "rice" }))}
    ${specimenRow("Default", scoreChip({ value: 367, level: 3, framework: "rice" }))}
    ${specimenRow("Unscored", scoreChip({ framework: "rice", asButton: true }))}
    ${specimenRow("On a card", scoreChip({ value: 800, level: 4 }))}
  </div>`,
  "5:76, 5:98",
);

const cards = section(
  "entity-card",
  "Entity card",
  "224px wide: a header row, the title and one meta line. Default and Selected for all seven types. The link count appears on hover.",
  `<div class="gallery-sheet"><div class="card-grid">${ENTITY_TYPES.map(
    (t) => `<div class="card-pair">${entityCard(sampleCard(t))}${entityCard(sampleCard(t), { selected: true })}</div>`,
  ).join("")}</div></div>`,
  "8:380",
);

const zoom = section(
  "semantic-zoom",
  "Semantic zoom",
  "Three tiers keyed to the card's width on screen: under 80px a type bar, 80 to 160px the header and title with the meter only, over 160px the full card.",
  `<div class="gallery-sheet"><div class="zoom-grid">${(["close", "mid", "far"] as const)
    .map(
      (tier) =>
        `<figure>${entityCard(sampleCard("feature"), { zoom: tier })}<figcaption><code>${
          { close: "Close · over 160px", mid: "Mid · 80 to 160px", far: "Far · under 80px" }[tier]
        }</code></figcaption></figure>`,
    )
    .join("")}</div></div>`,
  "26:184",
);

const buttons = section(
  "button",
  "Button",
  "28px high. Primary is the ink fill, Secondary is white with a 1px line, Ghost has no fill. The icon is optional.",
  `<div class="gallery-specimens">
    ${specimenRow("Primary", `<div class="inline-row">${button({ label: "Share", kind: "primary", icon: "share" })}${button({ label: "Open spec", kind: "primary" })}${button({ label: "Share", kind: "primary", icon: "share", disabled: true })}</div>`)}
    ${specimenRow("Secondary", `<div class="inline-row">${button({ label: "Share", kind: "secondary", icon: "share" })}${button({ label: "Add linked card", kind: "secondary", icon: "plus" })}${button({ label: "Share", kind: "secondary", icon: "share", disabled: true })}</div>`)}
    ${specimenRow("Ghost", `<div class="inline-row">${button({ label: "Share", kind: "ghost", icon: "share" })}${button({ label: "Close", kind: "ghost", icon: "close", iconOnly: true })}${button({ label: "More", kind: "ghost", icon: "more", iconOnly: true })}</div>`)}
  </div>`,
  "9:188",
);

const RELATION_ORDER: RelationKind[] = ["drives", "blocks", "signal", "handoff"];

const edges = section(
  "edge-label",
  "Edge label",
  "18px high on the canvas fill. Blocks is the only relation that is always labelled; the others show on hover.",
  `<div class="gallery-sheet"><div class="inline-row">${RELATION_ORDER.map((relation) => edgeLabel(relation, RELATION_LABELS[relation])).join("")}</div></div>`,
  "9:200",
);

const lensTabs = section(
  "lens-tab",
  "Lens tab",
  "30px high: icon, label and count. The active tab has a white fill and a strong line.",
  `<div class="gallery-sheet gallery-topbar"><div class="inline-row tight" role="tablist" aria-label="Lenses">${LENSES.map((lens, index) =>
    lensTab({ lens: lens.id, active: index === 0, count: ["12", "9", "6", "3", "60%"][index] }),
  ).join("")}</div></div>`,
  "9:215",
);

const filters = section(
  "type-filter",
  "Type filter",
  "The legend is also the filter. Off fades the glyph and greys the label.",
  `<div class="gallery-specimens">
    ${specimenRow("On", `<div class="inline-row tight">${ENTITY_TYPES.map((t) => typeFilter({ type: t, count: 3 })).join("")}</div>`)}
    ${specimenRow("Off", `<div class="inline-row tight">${ENTITY_TYPES.map((t) => typeFilter({ type: t, count: 3, on: false })).join("")}</div>`)}
  </div>`,
  "9:290",
);

const people = section(
  "avatar",
  "Avatar, agent avatar and kbd",
  "People are round with initials. Agents are square with the sparkle mark. Keys sit on a sunken fill in mono.",
  `<div class="gallery-specimens">
    ${specimenRow("Avatar", `<div class="inline-row">${avatar({ name: "Tanzir", initials: "TZ" })}${avatar({ name: "Tanzir", initials: "TZ", tone: "light" })}</div>`)}
    ${specimenRow("Agent avatar", agentAvatar("Claude Code"))}
    ${specimenRow("Kbd", `<div class="inline-row">${["⌘K", "Ctrl+K", "Esc", "N", "L", "T", "1"].map(kbd).join("")}</div>`)}
  </div>`,
  "9:295, 30:2851, 9:296",
);

// ---------- Page ----------

const NAV: Array<[string, string]> = [
  ["neutrals", "Colour"],
  ["type", "Type"],
  ["space", "Space"],
  ["icons", "Icons"],
  ["glyph", "Glyph"],
  ["status", "Status"],
  ["score", "Score"],
  ["entity-card", "Card"],
  ["button", "Button"],
  ["edge-label", "Edge label"],
  ["lens-tab", "Lens tab"],
  ["type-filter", "Type filter"],
  ["avatar", "Avatar"],
];

const root = document.querySelector<HTMLElement>("#gallery");
if (root) {
  root.outerHTML = `
    <header class="gallery-top">
      <a class="gallery-brand" href="../">Syncrel</a>
      <nav class="gallery-nav" aria-label="Sections">${NAV.map(([id, label]) => `<a href="#${id}">${esc(label)}</a>`).join("")}</nav>
    </header>
    <main class="gallery">
      <h1 class="t-display-40">Foundations</h1>
      <p class="gallery-lede">Colour only ever means a type or a state. Chrome stays quiet so the graph can speak. Every hue ships as four steps with fixed jobs: strong for glyphs and lines, text for labels, tint for bands, soft for borders.</p>
      ${neutrals}${families}${states}${budgets}${type}${space}
      <h2 class="t-display-40 gallery-part">Components</h2>
      <p class="gallery-lede">Every component and state the viewer uses, built from the same code.</p>
      ${icons}${glyphs}${status}${score}${cards}${zoom}${buttons}${edges}${lensTabs}${filters}${people}
    </main>
    ${renderBuildStamp()}
  `;
}
