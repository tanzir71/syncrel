// The six landing clips, M1 to M6 (MOTION.md), keyed by each section's `data-clip`. Times are the
// Figma clips' own, in seconds. A section without a clip simply stays still.

import { EASE_IN, EASE_IN_OUT, EASE_OUT, type ClipDefinition, fadeIn, fadeOut, moves, ms, press, reveal, steps, type Frame, type Track } from "./motion";

/** The loop seam: everything that came in fades out together before the clip starts again. */
const seam = (t: number, duration = 0.5): Frame[] => fadeOut(t, duration);

const each = (section: HTMLElement, selector: string): HTMLElement[] => [...section.querySelectorAll<HTMLElement>(selector)];

// M1, the hero (10s): plan.md types in, the map builds from it, the agent's new card gets a
// review popover, the cursor approves it, and the pill goes from writing to watching.
const M1: ClipDefinition = {
  duration: 10_000,
  tracks: (section) => {
    const out = seam(9.2);
    const card = (part: string, t: number): Track => ({ target: `[data-hero-card="${part}"]`, frames: [...fadeIn(t), ...out] });
    const edge = (part: string, t: number, duration: number): Track => ({
      target: `[data-hero-edge="${part}"]`,
      frames: [...reveal(t, "down", duration), ...out],
    });
    const part = (name: string, frames: Frame[]): Track => ({ target: `[data-hero-part="${name}"]`, frames });
    return [
      ...each(section, "[data-code-line]").map((target, i): Track => ({ target, frames: [...fadeIn(0.3 + 0.13 * i, 0, 0.12), ...out] })),
      card("goal", 1.25),
      card("impact", 1.4),
      card("f1", 1.55),
      card("f2", 1.7),
      card("feedback", 3),
      edge("goal", 1.85, 0.3),
      edge("f1", 2.05, 0.35),
      edge("f2", 2.05, 0.35),
      edge("feedback", 3.35, 0.3),
      part("new", [...fadeIn(2.3, 4), ...fadeOut(5.7, 0.15)]),
      part("writing", steps("opacity", 1, [[2.9, 0], [9.7, 1]])),
      part("watching", steps("opacity", 0, [[2.9, 1], [9.7, 0]])),
      part("popover", [...fadeIn(4.55, 4, 0.25), ...fadeOut(5.95, 0.25)]),
      part("looks-good", press(5.45, 0.94, 0.1, 0.15)),
      part("approved", [...fadeIn(5.75, 4, 0.25), ...out]),
      part("ring", [...fadeIn(5.7, 0, 0.2), ...fadeOut(7.4, 0.6)]),
      part("cursor", [
        ...fadeIn(3.7, 0, 0.2),
        ...fadeOut(6.5, 0.4),
        ...press(5.42, 0.88, 0.1, 0.16),
        ...moves([
          [0, 200, 130],
          [3.7, 200, 130, EASE_IN_OUT],
          [4.45, 87.25, 36.2],
          [4.9, 87.25, 36.2, EASE_IN_OUT],
          [5.35, 0, 0],
          [6, 0, 0, EASE_IN],
          [6.9, 180, 110],
        ]),
      ]),
    ];
  },
};

// M2, how it works (13.4s). Figma keeps these times as percentages of the clip.
const M2_LENGTH = 13.4;
const at2 = (percent: number): number => (percent / 100) * M2_LENGTH;
/** Opacity 0 to 1 over [a, b] (ease-out), then 1 to 0 over [c, d] (ease-in), in percent. */
const showing = (...ranges: (readonly [number, number, number, number])[]): Frame[] =>
  ranges.flatMap(([a, b, c, d]) => [...fadeIn(at2(a), 0, at2(b) - at2(a)), ...fadeOut(at2(c), at2(d) - at2(c))]);
/** Visible only inside these windows (hold steps), in fractions of the clip. */
const visibleIn = (windows: readonly (readonly [number, number])[]): Frame[] =>
  steps(
    "opacity",
    windows[0][0] === 0 ? 1 : 0,
    windows.flatMap(([from, to]) => (from === 0 ? [[to * M2_LENGTH, 0] as const] : [[from * M2_LENGTH, 1] as const, [to * M2_LENGTH, 0] as const])),
  );
// The token's path in stage pixels from where it rests. "hold" jumps at the next point; the rest
// move at constant speed.
const TOKEN_PATH: readonly (readonly [number, number, number, "hold"?])[] = [
  [0, 0, 0], [7.463, 0, 0], [10.874, 162, 0], [14.179, 162, 157, "hold"], [21.642, 260, 202], [24.627, 337, 201, "hold"],
  [29.104, 358, 222], [29.848, 358, 285], [35.228, -98, 285], [38.06, -98, 45, "hold"], [44.03, 0, 0], [46.304, 162, 0],
  [48.507, 162, 157, "hold"], [52.239, 260, 202], [54.478, 337, 201, "hold"], [58.209, 358, 180], [62.28, 358, 0],
  [64.179, 442, 0, "hold"], [70.896, 638, 0], [73.134, 682, 0, "hold"], [79.851, 780, -45], [80.218, 780, -81],
  [89.185, -98, -81], [89.552, -98, -45], [100, -98, -45],
];
const M2: ClipDefinition = {
  duration: 13_400,
  tracks: () => [
    {
      target: '[data-flow-part="token"]',
      frames: [
        ...visibleIn([[0, 0.1424], [0.2164, 0.2469], [0.291, 0.3812], [0.4403, 0.4857], [0.5224, 0.5454], [0.5821, 0.6424], [0.709, 0.732], [0.7985, 0.8962]]),
        ...TOKEN_PATH.map(([percent, x, y, hold]): Frame => ({ at: ms(at2(percent)), translate: `${x}px ${y}px`, easing: hold ? "step-end" : "linear" })),
      ],
    },
    { target: '[data-flow-ring="01"]', frames: showing([1.493, 2.985, 8.209, 10.075], [38.06, 39.552, 44.776, 46.642], [89.552, 91.045, 95.522, 97.388]) },
    { target: '[data-flow-ring="02"]', frames: showing([14.179, 15.672, 22.388, 24.254], [48.507, 50, 52.985, 54.851]) },
    { target: '[data-flow-ring="04"]', frames: showing([64.179, 65.672, 71.642, 73.507]) },
    { target: '[data-flow-ring="05"]', frames: showing([73.134, 74.627, 80.597, 82.463]) },
    { target: '[data-flow-part="decision-active"]', frames: showing([24.627, 26.119, 29.851, 31.716], [54.478, 55.97, 58.955, 60.821]) },
    {
      target: '[data-flow-part="review-chip"]',
      frames: [
        { at: ms(at2(32.09)), scale: 1, easing: EASE_OUT },
        { at: ms(at2(33.209)), scale: 1.08, easing: EASE_IN_OUT },
        { at: ms(at2(35.075)), scale: 1 },
      ],
    },
    { target: '[data-flow-caption="0"]', frames: [{ at: 0, opacity: 0 }] },
    ...(
      [
        [0, 1.493, 13.06, 14.179],
        [14.179, 15.672, 23.507, 24.627],
        [24.627, 26.119, 36.94, 38.06],
        [38.06, 39.552, 53.358, 54.478],
        [54.478, 55.97, 63.06, 64.179],
        [64.179, 65.672, 72.015, 73.134],
        [73.134, 74.627, 88.433, 89.552],
        [89.552, 91.045, 97.388, 98.507],
      ] as const
    ).map((range, i): Track => ({ target: `[data-flow-caption="${i + 1}"]`, frames: showing(range) })),
  ],
};

/** A fill that grows from the left edge (`from` is the hidden right inset), ease-out. */
const grow = (t: number, duration: number, from = "100%"): Frame[] => [
  { at: ms(t), clipPath: `inset(0 ${from} 0 0)`, easing: EASE_OUT },
  { at: ms(t + duration), clipPath: "inset(0 0 0 0)" },
];

// M3, why not markdown (9.2s): a band moves through PLAN.md's sections while the matching view
// builds on the right.
const M3: ClipDefinition = {
  duration: 9_200,
  tracks: (section) => {
    const out = seam(8.6, 0.4);
    const band = (name: string, a: number, b: number): Track => ({ target: `[data-md-hl="${name}"]`, frames: [...fadeIn(a, 0, 0.3), ...fadeOut(b, 0.3)] });
    const caption = (i: number, a: number, b: number): Track => ({ target: `[data-md-caption="${i}"]`, frames: [...fadeIn(a, 0, 0.25), ...fadeOut(b, 0.2)] });
    const rows = each(section, '[data-md-part="row"]');
    const bars = each(section, '[data-md-part="bar"]');
    const tasks = each(section, '[data-md-part="task"]');
    return [
      band("status", 0.3, 2.3),
      band("priorities", 2.6, 5),
      band("tasks", 5.3, 7.6),
      { target: '[data-md-caption="0"]', frames: fadeIn(7.9, 0, 0.3) },
      caption(1, 0.3, 2.4),
      caption(2, 2.6, 5.1),
      caption(3, 5.3, 7.7),
      { target: '[data-md-part="phase"]', frames: [...fadeIn(0.8, 6), ...out] },
      { target: '[data-md-seg="1"]', frames: grow(1, 0.4, "calc(100% - 1px)") },
      { target: '[data-md-seg="2"]', frames: grow(1.35, 0.4, "calc(100% - 1px)") },
      ...rows.map((target, i): Track => ({ target, frames: [...fadeIn(3 + 0.25 * i, 6), ...out] })),
      ...bars.map((target, i): Track => ({ target, frames: grow(3.25 + 0.25 * i, 0.5) })),
      ...tasks.map((target, i): Track => ({ target, frames: [...fadeIn(5.7 + 0.3 * i, 6), ...out] })),
    ];
  },
};

// M4, Mermaid (10s): each line of text appears, its row in the key lights up and the matching
// card or link appears on the map.
const M4: ClipDefinition = {
  duration: 10_000,
  tracks: (section) => {
    const out = seam(9.4, 0.4);
    const lines = each(section, '[data-mermaid-part="text"] [data-code-line]');
    const keys = each(section, ".lp-key-hl");
    const LINE_AT = [0.3, 0.9, 1.9, 2.9, 3.9, 4.6, 5, 6, 7];
    const KEY_AT = [0.9, 1.9, 2.9, 3.9, 5, 6, 7];
    const card = (part: string, t: number): Track => ({ target: `[data-mermaid-card="${part}"]`, frames: [...fadeIn(t, 6), ...out] });
    const edge = (part: string, t: number, direction: "down" | "left"): Track => ({
      target: `[data-mermaid-edge="${part}"]`,
      frames: [...reveal(t, direction), ...out],
    });
    return [
      ...lines.map((target, i): Track => ({ target, frames: [...fadeIn(LINE_AT[i] ?? 0, 0, 0.15), ...out] })),
      ...keys.map((target, i): Track => ({ target, frames: [...fadeIn((KEY_AT[i] ?? 0) + 0.1, 0, 0.2), ...fadeOut((KEY_AT[i] ?? 0) + 0.9, 0.3)] })),
      card("goal", 1.2),
      card("feature", 2.2),
      card("deliverable", 3.2),
      card("feedback", 4.2),
      edge("drives", 5.35, "down"),
      edge("handoff", 6.35, "down"),
      edge("signal", 7.35, "left"),
    ];
  },
};

// M5, you stay in charge (9.4s): three changes arrive, the cursor approves one, sends one back
// with a typed note and approves the last. Figma keeps some of these times as percentages.
const M5_LENGTH = 9.4;
const at5 = (percent: number): number => (percent / 100) * M5_LENGTH;
const M5: ClipDefinition = {
  duration: 9_400,
  tracks: (section) => {
    const out = seam(8.8, 0.4);
    const rows = each(section, '[data-review-part="row"]');
    const actions = each(section, '[data-review-part="actions"]');
    const labels = each(section, '[data-review-part="resolved"]');
    const chars = each(section, "[data-review-char]");
    const head = (name: string, windows: readonly (readonly [number, number])[]): Track => ({
      target: `[data-review-head="${name}"]`,
      frames: steps("opacity", 0, windows.flatMap(([from, to]) => (to >= 100 ? [[at5(from), 1] as const] : [[at5(from), 1] as const, [at5(to), 0] as const]))),
    });
    const ACTIONS_OUT = [2.75, 5.55, 6.6];
    const LABEL_IN = [2.9, 5.7, 6.75];
    const PRESSES = [
      [27.128, 28.191, 29.787],
      [39.894, 40.957, 42.553],
      [68.085, 69.149, 70.745],
    ];
    return [
      ...rows.map((target, i): Track => ({ target, frames: [...fadeIn(0.4 + 0.5 * i, 6, 0.3), ...out] })),
      head("3", [[14.904, 29.787]]),
      head("1", [[4.255, 9.574], [59.585, 71.277]]),
      head("2", [[9.585, 14.894], [29.798, 59.574]]),
      head("done", [[71.287, 100]]),
      { target: '[data-review-part="all"]', frames: [...fadeOut(6.6, 0.2), ...steps("opacity", 0, [[at5(98.936), 1]]).slice(1)] },
      ...actions.map((target, i): Track => ({ target, frames: [...fadeOut(ACTIONS_OUT[i] ?? 0, 0.2), ...steps("opacity", 0, [[at5(97.872), 1]]).slice(1)] })),
      ...labels.map((target, i): Track => ({ target, frames: [...fadeIn(LABEL_IN[i] ?? 0, 0, 0.25), ...fadeOut(8.8, 0.25)] })),
      { target: '[data-review-part="bubble"]', frames: [...fadeIn(3.95, -4, 0.25), ...fadeOut(5.4, 0.25)] },
      ...chars.map((target, i): Track => ({ target, frames: steps("opacity", 0, [[4.2 + i * 0.02083, 1]]) })),
      {
        target: '[data-review-part="cursor"]',
        frames: [
          ...fadeIn(1.9, 0, 0.2),
          ...fadeOut(7, 0.4),
          ...PRESSES.flatMap(([a, b, c]) => [
            { at: ms(at5(a)), scale: 1, easing: EASE_OUT },
            { at: ms(at5(b)), scale: 0.88, easing: EASE_OUT },
            { at: ms(at5(c)), scale: 1 },
          ]),
          ...moves([
            [0, 150, 70],
            [at5(20.213), 150, 70, EASE_IN_OUT],
            [at5(26.064), 0, 0],
            [at5(34.043), 0, 0, EASE_IN_OUT],
            [at5(38.298), 73.5, 37],
            [at5(43.617), 73.5, 37, EASE_IN_OUT],
            [at5(47.872), 133.5, 107],
            [at5(61.702), 133.5, 107, EASE_IN_OUT],
            [at5(67.021), 0, 74],
            [at5(72.34), 0, 74, EASE_IN],
            [at5(78.723), 160, 120],
          ]),
        ],
      },
    ];
  },
};

// M6, free (9.8s): one change travels the sequence diagram, a message every 0.75s.
const M6: ClipDefinition = {
  duration: 9_800,
  tracks: (section) => {
    const out = seam(9.2, 0.4);
    const arrows = each(section, "[data-seq-step]");
    const labels = each(section, "[data-seq-label]");
    return [
      ...arrows.map((target, i): Track => ({
        target,
        frames: [...reveal(0.3 + 0.75 * i, target.dataset.seqTowards === "left" ? "left" : "right"), ...out],
      })),
      ...labels.map((target, i): Track => ({ target, frames: [...fadeIn(0.3 + 0.75 * i + 0.15, 0, 0.25), ...out] })),
    ];
  },
};

export const CLIPS: Record<string, ClipDefinition> = { M1, M2, M3, M4, M5, M6 };
