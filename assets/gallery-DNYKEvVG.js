import"./modulepreload-polyfill-B5Qt9EMX.js";import{E as l,g as p,e as s,f as v,I as w,i as k,p as S,o as T,v as E,s as c,j as f,d as i,m as z,R as C,L as j,l as M,t as m,b as u,n as A,k as I,r as L}from"./entity-card-B90OwkKt.js";const N=`/* Syncrel design tokens.
   Generated from the Figma file "Syncrel" (VD8qAnOteHehzRfqJ1YceU), variables and styles, 2026-12-05.
   This file is a frozen contract: change a value here only together with the Figma variable. */

:root {
  /* Surfaces. bg-workspace is the middle working area; panels and sheets sit on it in bg-panel. */
  --bg-canvas: #f6f6f3;
  --bg-workspace: #eae9e4;
  --bg-panel: #ffffff;
  --bg-sunken: #faf9f7;
  --bg-hover: #f1f1ee;
  --bg-inverse: #14161a;

  /* Text */
  --text-primary: #14161a;
  --text-secondary: #3f4348;
  --text-muted: #686c73;
  --text-placeholder: #8c8f95;
  --text-inverse: #ffffff;

  /* Lines */
  --line-strong: #c8cbce;
  --line-default: #dee0e3;
  --line-soft: #ebedef;
  --line-dot: #c6c5bf;

  /* States. Colour is never the only cue: pair it with an icon, shape or word. */
  --state-danger: #c22826;
  --state-danger-tint: #ffefec;
  --state-success: #1c8742;
  --state-success-tint: #e6fae9;
  --state-warn: #cd8800;

  /* Entity families. strong = glyph, top bar and outline; text = labels on tint; tint = soft fills; soft = hover and selection fills. */
  --entity-goal-strong: #7849c1;
  --entity-goal-text: #523383;
  --entity-goal-tint: #f6f2ff;
  --entity-goal-soft: #e5daff;
  --entity-actor-strong: #b2307a;
  --entity-actor-text: #772151;
  --entity-actor-tint: #ffeff6;
  --entity-actor-soft: #ffd3e6;
  --entity-impact-strong: #c94600;
  --entity-impact-text: #7d2600;
  --entity-impact-tint: #fff0e9;
  --entity-impact-soft: #ffd6c5;
  --entity-feature-strong: #0267c7;
  --entity-feature-text: #02468b;
  --entity-feature-tint: #ebf6ff;
  --entity-feature-soft: #c9e4ff;
  --entity-deliverable-strong: #008258;
  --entity-deliverable-text: #005c35;
  --entity-deliverable-tint: #e8f9f1;
  --entity-deliverable-soft: #c0eed8;
  --entity-feedback-strong: #b18400;
  --entity-feedback-text: #673e00;
  --entity-feedback-tint: #fbf4e4;
  --entity-feedback-soft: #f2dfb8;
  --entity-note-strong: #75716b;
  --entity-note-text: #4b4742;
  --entity-note-tint: #f7f4f0;
  --entity-note-soft: #e5e1da;

  /* Space (px) */
  --space-2: 2px;
  --space-4: 4px;
  --space-6: 6px;
  --space-8: 8px;
  --space-12: 12px;
  --space-16: 16px;
  --space-20: 20px;
  --space-24: 24px;
  --space-32: 32px;
  --space-48: 48px;

  /* Radius. Default is 0 everywhere; xs only for tiny chips, full only for round avatars and step badges. */
  --radius-none: 0;
  --radius-xs: 2px;
  --radius-full: 999px;

  /* Elevation (only popovers, menus, dialogs and the dragged card get a shadow) */
  --shadow-card-hover: 0 2px 6px rgba(20, 23, 26, 0.10);
  --shadow-popover: 0 2px 4px rgba(20, 23, 26, 0.08), 0 12px 28px -4px rgba(20, 23, 26, 0.12);

  /* Selection: thin ink outline plus a faint halo. Same in every lens. */
  --selection-outline: 1.5px solid var(--text-primary);
  --selection-halo: 0 0 0 4px rgba(20, 22, 26, 0.08);

  /* Type families. Geist Mono only for scores, IDs, file paths, code and shortcuts. Never italic anywhere. */
  --font-sans: "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-mono: "Geist Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;

  /* Layout metrics from the screens */
  --topbar-h: 48px;
  --framework-bar-h: 44px;
  --outline-w: 232px;
  --inspector-w: 328px;
  --card-w: 224px;

  /* Motion */
  --ease-out: cubic-bezier(0.215, 0.61, 0.355, 1);
  --ease-in: cubic-bezier(0.55, 0.055, 0.675, 0.19);
  --ease-in-out: cubic-bezier(0.645, 0.045, 0.355, 1);
  --dur-fast: 150ms;
  --dur-base: 250ms;
  --dur-slow: 400ms;
}

/* Text styles. Class names mirror the Figma text styles (Display/40 -> .t-display-40). */
.t-display-40 { font-family: var(--font-sans); font-weight: 600; font-size: 40px; line-height: 44px; letter-spacing: -0.025em; }
.t-title-24 { font-family: var(--font-sans); font-weight: 600; font-size: 24px; line-height: 30px; letter-spacing: -0.015em; }
.t-title-18 { font-family: var(--font-sans); font-weight: 600; font-size: 18px; line-height: 24px; letter-spacing: -0.01em; }
.t-heading-14 { font-family: var(--font-sans); font-weight: 600; font-size: 14px; line-height: 20px; letter-spacing: -0.005em; }
.t-body-13 { font-family: var(--font-sans); font-weight: 400; font-size: 13px; line-height: 20px; letter-spacing: -0.002em; }
.t-body-13-medium { font-family: var(--font-sans); font-weight: 500; font-size: 13px; line-height: 20px; letter-spacing: -0.002em; }
.t-body-15-doc { font-family: var(--font-sans); font-weight: 400; font-size: 15px; line-height: 24px; letter-spacing: -0.003em; }
.t-small-12 { font-family: var(--font-sans); font-weight: 400; font-size: 12px; line-height: 16px; letter-spacing: 0em; }
.t-small-12-medium { font-family: var(--font-sans); font-weight: 500; font-size: 12px; line-height: 16px; letter-spacing: 0em; }
.t-label-11 { font-family: var(--font-sans); font-weight: 500; font-size: 11px; line-height: 14px; letter-spacing: 0.002em; }
.t-mono-12 { font-family: var(--font-mono); font-weight: 400; font-size: 12px; line-height: 16px; letter-spacing: 0em; font-variant-ligatures: none; }
.t-mono-12-strong { font-family: var(--font-mono); font-weight: 600; font-size: 12px; line-height: 16px; letter-spacing: 0em; font-variant-ligatures: none; }
.t-mono-10-caps { font-family: var(--font-mono); font-weight: 500; font-size: 10px; line-height: 12px; letter-spacing: 0.06em; text-transform: uppercase; font-variant-ligatures: none; }

/* Global guardrails */
em, i, cite, var, dfn { font-style: normal; }
`,g=new Map;for(const e of N.matchAll(/--([\w-]+):\s*([^;]+);/g))g.set(e[1],e[2].trim());const d=e=>g.get(e)??"",o=e=>[...g.keys()].filter(a=>a.startsWith(e)),$=e=>`
  <figure class="swatch">
    <span class="swatch-chip" style="background: var(--${e})"></span>
    <figcaption><code>--${s(e)}</code><span class="swatch-value">${s(d(e).toUpperCase())}</span></figcaption>
  </figure>`,n=(e,a,r,x,y)=>`
  <section class="gallery-section" id="${e}" aria-labelledby="${e}-title">
    <header class="gallery-section-head">
      <h3 class="t-title-18" id="${e}-title">${s(a)}</h3>
      ${y?`<span class="gallery-node">Figma ${s(y)}</span>`:""}
    </header>
    ${r?`<p class="gallery-intro">${s(r)}</p>`:""}
    ${x}
  </section>`,t=(e,a)=>`<div class="gallery-spec-row"><span class="gallery-spec-label">${s(e)}</span><div class="gallery-spec-body">${a}</div></div>`,O=n("neutrals","Neutrals","Slightly warm, low chroma. Borders are reserved for interactive edges and selection; surfaces separate with tone first.",`<div class="swatch-grid">${[...o("bg-"),...o("text-"),...o("line-")].map($).join("")}</div>`),B=n("entity-families","Entity families","Seven types, five strong hues plus amber for signals and a neutral for notes. Every type also has a unique glyph shape and a text label, so the map still reads in greyscale.",`<div class="family-grid">${l.map(e=>`
      <div class="family tone-${e}">
        <div class="family-head">${p(e,{size:12})}<span class="family-type">${s(v[e].label)}</span><span class="family-name">${s(v[e].family)}</span></div>
        ${["strong","text","tint","soft"].map(a=>`<div class="family-step"><span class="family-chip" style="background: var(--entity-${e}-${a})"></span><code>${a}</code><span class="swatch-value">${s(d(`entity-${e}-${a}`).toUpperCase())}</span></div>`).join("")}
      </div>`).join("")}</div>`),D=n("states","States","Danger only marks blocking relations and destructive actions. Success only marks done and valid sequencing.",`<div class="swatch-grid">${o("state-").map($).join("")}</div>`),G=[["Accent is ink","Used for the primary action, focus and selection only. No brand blue."],["No boxes inside cards","Cards hold a glyph, a title, one meta line and a meter. Counts, chips and actions live in the inspector or appear on hover."],["Selection is an outline","The selected card gets a 1.5px ink outline and a faint 4px halo. No floating toolbar; the inspector already holds those actions."],["Mono is for numbers","Geist Mono only for scores, formulas, IDs and shortcuts. Labels and meta stay in Inter."],["No italics","Hierarchy comes from size, weight and text step. Quotes sit in a tinted block with a rule."]],U=n("usage-budgets","Usage budgets","Overuse makes any element cheap. These caps are checked in review.",`<div class="budget-grid">${G.map(([e,a])=>`<div class="budget"><div class="t-body-13-medium">${s(e)}</div><p>${s(a)}</p></div>`).join("")}</div>`),F=[["Display/40","t-display-40","Strategy you can read at a glance"],["Title/24","t-title-24","Usage-based billing"],["Title/18","t-title-18","What are you deciding?"],["Heading/14","t-heading-14","Expand enterprise revenue"],["Body/15 Doc","t-body-15-doc","Enterprise admins pay per seat, so expansion stalls."],["Body/13","t-body-13","Select a card to edit its fields, score and spec."],["Body/13 Medium","t-body-13-medium","Select a card to edit its fields, score and spec."],["Small/12","t-small-12","Acme Corp · Intercom · 2 days ago"],["Small/12 Medium","t-small-12-medium","Acme Corp · Intercom · 2 days ago"],["Label/11","t-label-11","Feature"],["Mono/12","t-mono-12","plan.md:8"],["Mono/12 Strong","t-mono-12-strong","12,000 × 2 × 0.80 ÷ 24 = 800"],["Mono/10 Caps","t-mono-10-caps","rice"]],R=n("type","Type","Inter for everything people read, Geist Mono for everything people compare. Base size 13px; nothing below 10px.",`<div class="gallery-specimens">${F.map(([e,a,r])=>t(e,`<span class="${a}">${s(r)}</span>`)).join("")}</div>`),q=n("space","Space, elevation and motion","Space steps for padding and gaps. Only popovers, menus, dialogs and a dragged card get a shadow.",`<div class="gallery-specimens">
    ${o("space-").map(e=>t(`--${e}`,`<span class="space-bar" style="width: var(--${e})"></span><code>${s(d(e))}</code>`)).join("")}
  </div>
  <div class="elevation-row">
    <div class="elevation" style="box-shadow: var(--shadow-card-hover)"><code>--shadow-card-hover</code></div>
    <div class="elevation" style="box-shadow: var(--shadow-popover)"><code>--shadow-popover</code></div>
    <div class="elevation elevation-selected"><code>--selection-outline</code><code>--selection-halo</code></div>
  </div>
  <div class="gallery-specimens">
    ${[...o("dur-"),...o("ease-")].map(e=>t(`--${e}`,`<code>${s(d(e))}</code>`)).join("")}
  </div>`),h=e=>({id:e,type:e,title:"Usage-based billing",status:e==="feedback"||e==="note"?void 0:e==="goal"?"active":"planned",metric:"$120k",score:e==="feedback"||e==="note"?void 0:{value:800,level:4},weight:e==="feedback"?"+3":void 0,links:2}),Y=n("icons","Icons","16px on a 16px grid, round caps and joins, drawn in the current text colour.",`<div class="icon-grid">${w.map(e=>`<figure>${k(e)}<figcaption><code>${s(e)}</code></figcaption></figure>`).join("")}</div>`,"4:2, 51:401"),_=n("glyph","Glyph","One shape per type in its strong colour, at 16 or 12px.",`<div class="gallery-specimens">
    ${t("16px",`<div class="inline-row">${l.map(e=>p(e,{labelled:!0})).join("")}</div>`)}
    ${t("12px",`<div class="inline-row">${l.map(e=>p(e,{size:12,labelled:!0})).join("")}</div>`)}
  </div>`,"5:18"),K=n("status","Status","A shape progression with a word, readable without colour.",`<div class="inline-row">${S.map(e=>T(e)).join("")}</div>`,"5:39"),P=n("score","Score meter and score chip","One ink ramp: quintiles, not hues. The top tier is an ink number and a full meter; unscored stays visible as a call to action.",`<div class="gallery-specimens">
    ${t("Meter 0 to 5",`<div class="inline-row">${[0,1,2,3,4,5].map(e=>E(e,{labelled:!0})).join("")}</div>`)}
    ${t("Top",c({value:800,level:5,framework:"rice"}))}
    ${t("Default",c({value:367,level:3,framework:"rice"}))}
    ${t("Unscored",c({framework:"rice",asButton:!0}))}
    ${t("On a card",c({value:800,level:4}))}
  </div>`,"5:76, 5:98"),H=n("entity-card","Entity card","224px wide: a header row, the title and one meta line. Default and Selected for all seven types. The link count appears on hover.",`<div class="gallery-sheet"><div class="card-grid">${l.map(e=>`<div class="card-pair">${f(h(e))}${f(h(e),{selected:!0})}</div>`).join("")}</div></div>`,"8:380"),V=n("semantic-zoom","Semantic zoom","Three tiers keyed to the card's width on screen: under 80px a type bar, 80 to 160px the header and title with the meter only, over 160px the full card.",`<div class="gallery-sheet"><div class="zoom-grid">${["close","mid","far"].map(e=>`<figure>${f(h("feature"),{zoom:e})}<figcaption><code>${{close:"Close · over 160px",mid:"Mid · 80 to 160px",far:"Far · under 80px"}[e]}</code></figcaption></figure>`).join("")}</div></div>`,"26:184"),W=n("button","Button","28px high. Primary is the ink fill, Secondary is white with a 1px line, Ghost has no fill. The icon is optional.",`<div class="gallery-specimens">
    ${t("Primary",`<div class="inline-row">${i({label:"Share",kind:"primary",icon:"share"})}${i({label:"Open spec",kind:"primary"})}${i({label:"Share",kind:"primary",icon:"share",disabled:!0})}</div>`)}
    ${t("Secondary",`<div class="inline-row">${i({label:"Share",kind:"secondary",icon:"share"})}${i({label:"Add linked card",kind:"secondary",icon:"plus"})}${i({label:"Share",kind:"secondary",icon:"share",disabled:!0})}</div>`)}
    ${t("Ghost",`<div class="inline-row">${i({label:"Share",kind:"ghost",icon:"share"})}${i({label:"Close",kind:"ghost",icon:"close",iconOnly:!0})}${i({label:"More",kind:"ghost",icon:"more",iconOnly:!0})}</div>`)}
  </div>`,"9:188"),Z=["drives","blocks","signal","handoff"],J=n("edge-label","Edge label","18px high on the canvas fill. Blocks is the only relation that is always labelled; the others show on hover.",`<div class="gallery-sheet"><div class="inline-row">${Z.map(e=>z(e,C[e])).join("")}</div></div>`,"9:200"),Q=n("lens-tab","Lens tab","30px high: icon, label and count. The active tab has a white fill and a strong line.",`<div class="gallery-sheet gallery-topbar"><div class="inline-row tight" role="tablist" aria-label="Lenses">${j.map((e,a)=>M({lens:e.id,active:a===0,count:["12","9","6","3","60%"][a]})).join("")}</div></div>`,"9:215"),X=n("type-filter","Type filter","The legend is also the filter. Off fades the glyph and greys the label.",`<div class="gallery-specimens">
    ${t("On",`<div class="inline-row tight">${l.map(e=>m({type:e,count:3})).join("")}</div>`)}
    ${t("Off",`<div class="inline-row tight">${l.map(e=>m({type:e,count:3,on:!1})).join("")}</div>`)}
  </div>`,"9:290"),ee=n("avatar","Avatar, agent avatar and kbd","People are round with initials. Agents are square with the sparkle mark. Keys sit on a sunken fill in mono.",`<div class="gallery-specimens">
    ${t("Avatar",`<div class="inline-row">${u({name:"Tanzir",initials:"TZ"})}${u({name:"Tanzir",initials:"TZ",tone:"light"})}</div>`)}
    ${t("Agent avatar",A("Claude Code"))}
    ${t("Kbd",`<div class="inline-row">${["⌘K","Ctrl+K","Esc","N","L","T","1"].map(I).join("")}</div>`)}
  </div>`,"9:295, 30:2851, 9:296"),ae=[["neutrals","Colour"],["type","Type"],["space","Space"],["icons","Icons"],["glyph","Glyph"],["status","Status"],["score","Score"],["entity-card","Card"],["button","Button"],["edge-label","Edge label"],["lens-tab","Lens tab"],["type-filter","Type filter"],["avatar","Avatar"]],b=document.querySelector("#gallery");b&&(b.outerHTML=`
    <header class="gallery-top">
      <a class="gallery-brand" href="../">Syncrel</a>
      <nav class="gallery-nav" aria-label="Sections">${ae.map(([e,a])=>`<a href="#${e}">${s(a)}</a>`).join("")}</nav>
    </header>
    <main class="gallery">
      <h1 class="t-display-40">Foundations</h1>
      <p class="gallery-lede">Colour only ever means a type or a state. Chrome stays quiet so the graph can speak. Every hue ships as four steps with fixed jobs: strong for glyphs and lines, text for labels, tint for bands, soft for borders.</p>
      ${O}${B}${D}${U}${R}${q}
      <h2 class="t-display-40 gallery-part">Components</h2>
      <p class="gallery-lede">Every component and state the viewer uses, built from the same code.</p>
      ${Y}${_}${K}${P}${H}${V}${W}${J}${Q}${X}${ee}
    </main>
    ${L()}
  `);
//# sourceMappingURL=gallery-DNYKEvVG.js.map
