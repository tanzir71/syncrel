# Design

Figma file: `VD8qAnOteHehzRfqJ1YceU` ("Syncrel").

| Page | Node ID |
|---|---|
| Cover & rationale | `0:1` |
| Foundations | `3:2` |
| Components | `3:3` |
| Screens | `3:4` |
| Landing | `33:683` |
| Landing motion | `56:540` |

Exported images are in `handoff/design/`. The tokens are in `handoff/design/tokens.css`.

## 1. Principles

These came out of several review rounds with the owner. Treat them as rules.

1. **Calm before clever.** The owner called earlier versions "too cluttered" and the selected state "too heavy". Every element has to earn its place. Overusing any element (tints, badges, shadows, motion, chips) makes the product feel cheap.
2. **Colour only ever means a type or a state.** Seven entity families, three states (success, warn, danger) and ink. Nothing decorative. Colour is never the only cue: each type also has a glyph shape and a text label.
3. **Plain language first.** Newcomers do not know RICE, MoSCoW or Impact Mapping. Say what a method does, ask its inputs as questions, and put the formulas behind "Show the math".
4. **Strong isolation.** The middle working area is a darker surface (`--bg-workspace`). Side panels, tables and documents are white (`--bg-panel`) with a 1px `--line-default` edge. Tables and documents sit on the workspace as white sheets with margins.
5. **Selection is light.** A 1.5px ink outline plus a 4px halo at 8% ink (`--selection-outline`, `--selection-halo`). The same in every lens and layout.
6. **No italics, anywhere.** Not for quotes, placeholders or emphasis. Use weight or colour instead.
7. **Mono is a signal.** Geist Mono with ligatures off is only for scores, IDs, file paths, code and keys.
8. **Square corners.** Radius 0, except round person avatars and the round step badges in Trace a path. Agents get square avatars; people stay round.
9. **Do not copy competitor layouts.** Eraser and others were references for parity, not templates.

## 2. Foundations

See `design/system/foundations.png` and `design/system/encoding-grammar.png`.

**Type scale.** The class names in `tokens.css` mirror the Figma text styles.

| Style | Used for |
|---|---|
| Display/40 | Landing headlines |
| Title/24 | Landing section titles, dialog titles |
| Title/18 | Panel titles, card titles in the inspector, dialog headers |
| Heading/14 | Section headings inside panels |
| Body/13, Body/13 Medium | Default UI text |
| Body/15 Doc | Spec documents |
| Small/12, Small/12 Medium | Secondary UI text, table cells, captions |
| Label/11 | Small group labels ("What decides it", "Passed"), sentence case, not capitals |
| Mono/12, Mono/12 Strong | Scores, IDs, paths, code, keys |
| Mono/10 Caps | Tiny framework tags inside score chips only |

**Text contrast (M12.2).** Text reaches 4.5:1 on what it sits on. In code this changes two greys from the images:

- `--text-placeholder` (3.2:1 on white) is only for input placeholders and disabled controls. Text the images show in it, such as IDs, counts and step numbers, uses `--text-muted`.
- `--text-muted` reaches 4.3:1 on `--bg-workspace`. Text that sits straight on the workspace uses `--text-secondary`.

**Space:** 2, 4, 6, 8, 12, 16, 20, 24, 32, 48.

**Elevation:** only popovers, menus, dialogs and a dragged card get a shadow (`--shadow-popover`, `--shadow-card-hover`).

## 3. Encoding grammar

| Type | Glyph | Colour family | Card treatment |
|---|---|---|---|
| Goal | ring | violet | 2px top bar |
| Actor | person | magenta | 2px top bar |
| Impact | triangle | orange | 2px top bar |
| Feature | square | blue | 2px top bar |
| Deliverable | hexagon | green | 2px top bar |
| Feedback | diamond | amber | 3px left bar, quote text, weight like `+3` on the right |
| Note | outline square | neutral | tinted background, no bar |

**Status** uses a shape progression with a word: Planned is a dashed ring, Active a half-filled circle, Done a filled check in success green, Archived muted.

**Score:** a number in Mono/12 Strong plus a 5-bar meter (levels 0 to 5) in ink. "Score it" in a dashed chip when unscored. The top tier is not a different colour; the meter carries it.

**Relations:**

| Relation | Line | End marker | Label |
|---|---|---|---|
| Drives | solid grey, orthogonal | arrow | none |
| Blocks | dashed danger red | cross or arrow | "Blocks" with the blocked icon; the only always-labelled relation |
| Signal | dotted amber | dot | "Signal from" |
| Hands off to | solid ink, heavier | diamond | "Hands off to" |

Hovering any edge shows its sentence ("Usage-based billing blocks Linear-ready export"). Selecting it raises both ends and dims everything else. See `design/system/interaction-details.png`.

## 4. Components

Shown on the Components page (`3:3`) and in `design/system/`.

| Component | Node | Spec |
|---|---|---|
| Icons (41) + `icon/help` | `4:2`, `51:401` | 16px, stroke 1.25, `currentColor` |
| Glyph | `5:18` | 12 or 16px, entity strong colour |
| Status | `5:39` | glyph + label, gap 5 |
| Score meter | `5:76` | 5 bars, gap 2, 20 × 12 |
| Score chip | `5:98` | tiers Top / Default / Unscored; optional framework tag in Mono/10 Caps |
| Entity card | `8:380` | 224px wide; header row (glyph, type label in entity text colour, score on the right), title, meta row (status plus one metric). Default and Selected states for all seven types |
| Button | `9:188` | 28px high; Primary (ink fill), Secondary (white, 1px line), Ghost; optional 16px icon |
| Edge label | `9:200` | 18px high, padding 2/6, workspace fill |
| Lens tab | `9:215` | 30px high, icon + label + count; the active tab has a white fill and a strong line |
| Type filter | `9:290` | legend chip that is also the filter; on and off states |
| Avatar | `9:295` | 22px round, initials, ink or light |
| Agent avatar | `30:2851` | 22px square, sparkle mark, 1.5px ink outline |
| Kbd | `9:296` | key in Mono/12 on sunken fill with a 1px line |

**Interaction details** (`26:184`):

- **Typed quick-add:** the + handle offers only the types the framework allows next, each with the relation it creates.
- **Edge hover and selection:** described in section 3.
- **Semantic zoom:** under 80px the card is a type bar; from 80 to 160px it shows type and title; over 160px it shows everything.
- **Changes show where they happen:** a field the agent rewrote carries its mark, and the score moves in place.

## 5. Layout metrics

| Element | Size |
|---|---|
| Top bar | 48px |
| Framework bar | 44px |
| Outline panel | 232px |
| Inspector, agent panel, history panel | 328px |
| Workspace | fills the middle |
| Floating creation dock | bottom centre |
| Zoom control | bottom right |
| Desktop frame | 1440 × 900 |
| Spec document | 736px sheet, 48px side margins, 40px top |

**Responsive:**

- **Viewer:** desktop-first. Under 1024px the inspector becomes an overlay sheet. Under 768px show a read-only map with a note: "Syncrel is built for bigger screens. Open this link on a laptop to edit."
- **Landing page:** works from 360px up with no horizontal scroll.

## 6. The plain-language framework layer

- **Framework bar:** "Planning with [RICE ▾] ranks features by value for the effort · (?) How it works". Each framework needs a one-line "what it does" sentence; write them in `src/model/framework-copy.ts` next to the existing definitions.
- **Score tab** (screen 01):
  1. Rank line: "Rank 1 of 3 · Best value for the effort so far".
  2. A plain sentence built from the inputs, for example "Reaches about **12,000 people** a quarter and helps each of them **a lot**. We are **fairly sure** of that, and it takes about **24 weeks** of work."
  3. "What decides it": one row per input, written as a question with its answer on the right and a muted helper line naming the term ("Reach · people per quarter").
  4. "Show the math", collapsed.
  5. Evidence: the first signal and "Show n more".
- **Plain answer words:**
  - Impact 0.25, 0.5, 1, 2 and 3 read as a little, some, a fair amount, a lot and a great deal.
  - Confidence of 80% or more reads as "Fairly sure", 50% to 79% as "Somewhat sure", and below 50% as "A guess".
  - Effort in person-weeks also reads as months for one person.
- **Fields lens** (screen 02):
  - **Simple** columns by default: card, status, score, why it ranks here.
  - **All inputs** adds the framework fields with plain headers.
- **Matrix axes:** "More value" and "More work".
- **Framework guide** (screen 14):
  - Methods are grouped by job: Rank what to build, Explain why, Decide what is in.
  - Each method has a sentence, a picture with example values, and where it shows up.
  - The footer shows the `framework:` line the agent writes.
  - `design/screens/14b-guide-other-methods.png` shows the same pattern for Impact mapping and MoSCoW.

## 7. Screen index

Images are in `design/screens/`. Where an older note in Figma disagrees with the README's "Screens that changed direction", the README wins.

| # | Screen | Node | Image | Milestone | Build notes |
|---|---|---|---|---|---|
| 01 | Map lens, card selected | `10:2` | `01-map.png` | M4 | Lens tabs with counts; legend doubles as filter; inspector with the plain-language Score tab and the source line `plan.md:8 · by Claude Code, 4s ago` |
| 02 | Fields lens | `15:606` | `02-fields.png` | M6 | Simple / All inputs toggle; white sheet on the workspace; score tooltip explains "Why #2?" in words with "Show the math" |
| 03 | Roadmap lens | `17:797` | `03-roadmap.png` | M6 | Now / Next / Later with shape markers and capacity bars in person-weeks; lanes from impacts; blocking links cross lanes, with a check when the order is valid; empty cells say what to do |
| 04 | Spec lens | `18:1029` | `04-spec.png` | M7 | Document sheet with the why-chain beside it. AI suggestions arrive as a dashed draft to accept. The box reads "This spec is a file in your repo" with its paths. Polls are read-only (see README) |
| 05 | First run | `19:1162` | `05-first-run.png` | M5 | Intent picker with three starts; ghost preview chain on the canvas with labelled arrows (who can make it happen, by doing what differently, helped by what we ship); Getting started checklist; inspector doubles as a shortcut sheet |
| 06 | Score matrix layout | `21:1285` | `06-score-matrix.png` | M5 | White plot on the workspace, dark axes and centre lines, quadrants named in plain words, unscored tray |
| 08 | Mermaid source split | `30:1964` | `08-mermaid-source.png` | M5 | Source toggle splits the map with its Mermaid text; editing either side updates the other; shape names take their type colour |
| 09 | Watching the agent | `31:2291` | `09-agent-review.png` | M8 | Changed since you looked; Looks good or Send back (with a note) per change; Approve all |
| 10 | Open a plan | `32:2689` | `10-open-a-plan.png` | M3 | Open repo folder, load from GitHub, examples, drop anywhere; `npx syncrel init` hint |
| 11 | Progress lens | `42:3108` | `11-progress.png` | M7 | Phases; Working on now with done-when; Waiting on you (questions with quick answers); Up next; Decisions; Session log |
| 12 | Version history | `43:3265` | `12-version-history.png` | M8 | Compare banner; added cards outlined in green; changed values old → new; unchanged cards dimmed; snapshots and commits; Restore |
| 13 | Import and export | `43:4141` | `13-import-export.png` | M9 | Two columns, Bring in and Take out, each with a format chip and one-line description; "Every import is kept as a version" |
| 14 | Framework guide | `53:4097` | `14-framework-guide.png` | M5 | See section 6 |
| 15 | Trace a path | `63:4499` | `15-trace-a-path.png` | M5 | T on a card; everything else dims; numbered steps; playback bar; "Why this card exists" sentence in type colours |
| 16 | Plan checks | `64:4857` | `16-plan-checks.png` | M9 | Summary counts; warnings expanded with Ask the agent / Open card; passed rules collapsed; where checks run; rules live in `rules.md` |
| 17 | Spec with diagrams | `65:5010` | `17-spec-diagrams.png` | M7 | Diagram / Mermaid toggle per block; "Add a diagram" menu names types by what they show |

Keyboard shortcuts in the design:

| Key | Action |
|---|---|
| N | New card of the type you last used |
| L | Link the selected card |
| S | Open the selected card's spec |
| T | Trace the selected card |
| 1 to 5 | Switch lenses |
| ⌘K or Ctrl+K | Search and commands |
| Esc | Close or exit |

## 8. Landing page

The landing frame is `37:439`. The section images are in `design/landing/`.

| Order | Section | Image | Motion |
|---|---|---|---|
| 1 | Nav | `01-nav.png` | none |
| 2 | Hero | `02-hero.png` | M1 |
| 3 | How it works | `03-how-it-works.png` | M2 |
| 4 | Why not markdown | `04-why-not-markdown.png` | M3 |
| 5 | Mermaid explained | `05-mermaid.png` | M4 |
| 6 | Five lenses | `06-lenses.png` | none |
| 7 | Works with your agent | `07-agents.png` | M5 |
| 8 | Compare, with Eraser and plain-text tools | `08-compare.png` | none |
| 9 | Free, and it stays free | `09-free.png` | M6 |
| 10 | Closing call to action and footer | `10-cta.png` | none |

The motion is specified in `MOTION.md`.

- **Comparison facts** (Eraser plans and limits) come from eraser.io/pricing, checked in December 2026. Keep the dated footnote, and do not add claims about Eraser beyond what the design shows.
- **Product mockups:** use real DOM built from the gallery components, not screenshots, so they stay sharp. The hero map, the How it works flow and the sequence diagram are DOM or inline SVG.
