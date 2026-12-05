# Landing motion

Six landing sections animate, each to explain one user flow. Everything else on the page stays still.

The source of truth is the "Landing motion" page in Figma (`56:540`). Each clip there is a top-level frame with keyframes. If the Figma MCP server is connected, `get_motion_context` on a clip node with `recursive: true` returns every keyframe track as CSS `@keyframes` with exact percentages.

Recordings are in `design/motion/`. A clip's resting frame (what Figma shows when nothing plays) is the matching image in `design/landing/`.

## Rules

- **Play and pause:** play a clip when its section is at least half in view (IntersectionObserver, threshold 0.5) and pause it when it leaves. Restart from 0 on each entry. Loop after the clip's duration.
- **Reduced motion:** with `prefers-reduced-motion: reduce`, do not animate. Show the resting frame, where every element is visible and in place. It is designed to read on its own.
- **One focus at a time:** one thing moves at a time. Entrances last 0.25 to 0.4s with ease-out. No bounce, no parallax, no scroll-jacking.
- **Loop seams:** each loop ends by fading its moving parts out (0.4 to 0.5s), so the restart is seamless.
- **Demo cursor:** the cursor is a drawn element. Never move the visitor's pointer.
- **Implementation:**
  - Use a small helper over the Web Animations API, `timeline(el, tracks, durationMs)`, built with `element.animate(keyframes, { duration, iterations: Infinity })` and keyframe `offset = t / duration`. No dependencies.
  - Hold steps (text swaps) use two keyframes at nearly the same offset.
  - "Reveal" means an edge or arrow draws in. Clip its container from 0 to full height (or width, in the direction the arrow points) with `clip-path: inset(...)`. Do not use `stroke-dashoffset`, because dashed lines must stay dashed.
- **Notation below:** `in` is opacity 0 to 1, with an 8px rise for cards and 4px for tags, over 0.35s with ease-out unless stated. `t` is seconds from the start of the clip.

## M1 Hero: the agent writes, you approve (10s)

Node `56:541`. The plan.md pane writes itself, the map builds as the lines land, and the person approves the agent's new card.

- **Code lines:** line i appears at `0.30 + 0.13 × i` (opacity over 0.12s).
- **Cards:**
  - goal in at 1.25, impact 1.40, F1 1.55, F2 1.70;
  - the "New from your agent" tag in at 2.30;
  - the feedback card in at 3.00.
- **Edges reveal downward:** goal to impact 1.85 to 2.15; impact to F1 and to F2 2.05 to 2.40; the dotted feedback link 3.35 to 3.65.
- **Sync pill:** "Your agent is writing plan.md…" with an amber dot (`--state-warn`) from 0 to 2.9, then a hold-step to "Watching .syncrel/ · updated 4s ago" with a green dot.
- **Cursor:**
  - It appears at 3.7, starting 200px right and 130px down of its target.
  - It reaches the New tag at 4.45 and holds until 4.9.
  - It moves to "Looks good" by 5.35 and presses (scale 0.88) at 5.42 to 5.68.
  - It leaves from 6.0 to 6.9 (180px right, 110px down) and fades out from 6.5 to 6.9.
- **Review popover** ("Looks good" in Primary, "Send back" in Secondary): in from 4.55 to 4.8, out from 5.95 to 6.2. The button presses (scale 0.94) at 5.45 to 5.7.
- **Approval:**
  - the New tag fades out at 5.7 to 5.85;
  - the "Approved" tag (success) fades in at 5.75 to 6.0;
  - a green 1.5px ring around F2 shows from 5.7 to 5.9 and fades out from 7.4 to 8.0.
- **Loop end:** everything that animated in fades out from 9.2 to 9.7.

## M2 How it works: the loop as a two-lane flow (13.4s)

Node `58:411`. The swimlane diagram has two lanes, "Your agent" and "You":

- 01 Drafts the plan (`plan.md`);
- 02 Reviews what changed (`changed since you looked`);
- 03 Looks right? (a decision diamond);
- 04 Builds the next task (`npx syncrel next`);
- 05 Writes progress back (`log.md`).

Links:

- "Send back with a note" with a `review.md` chip (dashed);
- "Looks good";
- "Next session starts here".

A 10px ink token with a 2px white ring travels the edges at constant speed and hides while it is "inside" a step. The active step gets a 1.5px ink ring (0.2s in, 0.25s out). The diamond fills ink while active.

| t (s) | Active step or token edge | Caption |
|---|---|---|
| 0.0 to 1.1 | 01 | Your agent drafts the plan as plain files in your repo. |
| 1.0 to 1.9 | token 01 → 02 | |
| 1.9 to 3.0 | 02 | You open Syncrel and see only what changed since you last looked. |
| 2.9 to 3.3 | token 02 → 03 | |
| 3.3 to 4.0 | 03 | Not right yet? Send it back with a note. It lands in review.md. |
| 3.9 to 5.1 | token 03 → 01 via send back; the review.md chip pulses (scale 1.08) at 4.3 to 4.7 | |
| 5.1 to 6.0 | 01 | The agent reads your note and revises. You check again. |
| 5.9 to 7.3 | token 01 → 02 → 03 | |
| 7.3 to 7.9 | 03 | Looks good. Approving is one click. |
| 7.8 to 8.6 | token 03 → 04 via "Looks good" | |
| 8.6 to 9.6 | 04 | The agent builds the next unblocked task from its spec. |
| 9.5 to 9.8 | token 04 → 05 | |
| 9.8 to 10.8 | 05 | Progress, decisions and what is next are written back to log.md. |
| 10.7 to 12.0 | token 05 → 01 via "Next session starts here" | |
| 12.0 to 13.2 | 01 | The next session starts where this one stopped. |

Captions crossfade (0.2s in, 0.15s out) in one line under the diagram. In the resting frame the caption reads: "The agent plans and builds. You judge what changed, in one place."

## M3 Why not markdown: sections become views (9.2s)

Node `59:416`. On the left, a highlight band (`--bg-hover` with a 2px ink left edge) moves through the PLAN.md sections. On the right, the matching view appears.

| t (s) | Left highlight | Right side | Header caption |
|---|---|---|---|
| 0.3 to 2.3 | `## Status` | Progress block in at 0.8; done segments grow from 0 to full at 1.0 to 1.4 and 1.35 to 1.75 | Status block becomes progress |
| 2.6 to 5.0 | `## Priorities` table | Rows in at 3.0, 3.25 and 3.5; each score bar grows over 0.5s, 0.25s after its row | Table becomes a ranked list |
| 5.3 to 7.6 | `## Tasks` checklist | Blocker lines in at 5.7 and 6.0 | Checklist shows what is blocked |

The resting caption, "nothing extra to write", returns from 7.9 to 8.2. Right-side content fades out from 8.6 to 9.0.

## M4 Mermaid: text becomes the map (10s)

Node `59:4829`. Each Mermaid line appears (opacity over 0.15s). Its row in the "How text becomes cards" key lights up from `t + 0.1` to `t + 0.9`, and the matching card or link appears.

| t (s) | Line | Key row | Map |
|---|---|---|---|
| 0.3 | `flowchart TD` | | |
| 0.9 | `G1@{ shape: circle … }` | circle → Goal | goal card in at 1.2 |
| 1.9 | `F1@{ shape: rect … }` | rect → Feature | feature card in at 2.2 |
| 2.9 | `T1@{ shape: hex … }` | hex → Deliverable | deliverable card in at 3.2 |
| 3.9 | `R1@{ shape: flag … }` | flag → Feedback | feedback card in at 4.2 |
| 4.6 | blank line | | |
| 5.0 | `G1 --> F1` | --> drives | edge reveals downward, 5.35 to 5.7 |
| 6.0 | `F1 ==> T1` | ==> hands off to | edge reveals downward, 6.35 to 6.7 |
| 7.0 | `R1 -.-> F1` | -.-> signal from | edge reveals leftward, 7.35 to 7.7 |

Everything fades out from 9.4 to 9.8.

## M5 You stay in charge: approve or send back (9.4s)

Node `60:511`.

- **0.4, 0.9 and 1.4:** three change rows arrive (in, with a 6px rise). The header counts "Changed since you looked · 1", then 2, then 3.
- **1.9 to 2.45:** the cursor enters, moves to row 1's "Looks good" and presses at 2.55 to 2.8.
  - Row 1's actions fade out, and "Approved" (success dot and text) fades in at 2.9.
  - The header drops to 2.
- **3.6:** the cursor moves to row 2's "Send back" and presses at 3.75 to 4.0. A note bubble appears below the row from 3.95 to 4.2.
  - The bubble shows "Your note to the agent", then the note text, then "Saved to .syncrel/review.md".
  - The note text types in from 4.2 to 5.2: a character-by-character opacity reveal, no caret.
  - The cursor steps aside.
- **5.4 to 5.65:** the bubble fades out. Row 2 shows "Sent back · in review.md" (amber dot, `--entity-feedback-text`). The header drops to 1.
- **6.3:** the cursor reaches row 3's "Looks good", presses at 6.4 to 6.65, and row 3 shows "Approved".
  - The header becomes "All caught up" in success.
  - "Approve all" fades out at 6.6 to 6.8.
- **7.0 to 7.4:** the cursor leaves.
- **8.8 to 9.2:** the loop fades out.

The note bubble overlaps the row below. The list and its parents must not clip it.

## M6 Free, and it stays free: how one change travels (9.8s)

Node `61:518`. This is a sequence diagram.

- **Lifelines:** Your agent; `.syncrel/` in your repo; Syncrel (in your browser); You; and GitHub Pages.
- **Machine boundary:** the first four sit inside a dashed "On your computer" box. Its caption reads "Nothing is uploaded. Your files never leave it." GitHub Pages sits outside the box.
- **Message timing:** message i starts at `0.3 + 0.75 × i`. Its arrow reveals over 0.35s in the direction it points. Its label (a muted number, then text) fades in from `t + 0.15` to `t + 0.4`.

| # | From → to | Label |
|---|---|---|
| 1 | GitHub Pages → Syncrel (dashed, muted) | Sends the viewer once. Static files, no data. |
| 2 | Agent → repo | Writes plan.md |
| 3 | Repo → Syncrel | Change noticed by the folder watch |
| 4 | Syncrel → You | Marks what changed |
| 5 | You → Syncrel | Send back: "Link the survey" |
| 6 | Syncrel → repo | Writes your note to review.md |
| 7 | Repo → agent | Reads review.md before its next step |
| 8 | Agent → repo | Updates plan.md and log.md |
| 9 | Repo → Syncrel | Shows the revision. You approve it. |

Everything fades out from 9.2 to 9.6.
