// The score matrix (screen 06): scored cards placed by value against work. Value is what the
// score multiplies before it divides by work (reach × impact × confidence for RICE); work is the
// divisor (effort, job size or duration). Centre lines split the plot into four quadrants named in
// plain words. Cards the framework scores but can't place yet go in a tray under the plot.

import type { EntityType } from "../domain/types";
import { matrixPoints } from "./layout";
import { frameworkScores, scoreInputKeys } from "./scores";
import type { PlanGraph } from "./types";

export type Quadrant = "quick-wins" | "big-bets" | "fill-ins" | "time-sinks";

export const QUADRANTS: Record<Quadrant, { name: string; hint: string }> = {
  "quick-wins": { name: "Quick wins", hint: "High value, low effort" },
  "big-bets": { name: "Big bets", hint: "High value, high effort" },
  "fill-ins": { name: "Fill-ins", hint: "Low value, low effort" },
  "time-sinks": { name: "Time sinks", hint: "Low value, high effort" },
};

export interface MatrixAxis {
  /** The value at the far end of the axis. The centre line sits at half of it. */
  max: number;
  /** Tick values from 0 to max, evenly spaced. */
  ticks: number[];
}

export interface PlacedPoint {
  id: string;
  value: number;
  work: number;
  /** 0 to 1 along the work axis (left to right) and the value axis (bottom to top). */
  across: number;
  up: number;
  quadrant: Quadrant;
}

export interface UnplacedCard {
  id: string;
  /** The score's unanswered inputs, by their terms in lower case: "reach", "effort". */
  missing: string[];
}

export interface ScoreMatrix {
  /** The framework weighs work, so cards can be placed. */
  plotted: boolean;
  /** The work input's key, for its unit: "effort" is in person-weeks. */
  workKey: string | null;
  value: MatrixAxis;
  work: MatrixAxis;
  points: PlacedPoint[];
  unplaced: UnplacedCard[];
}

const WORK_KEYS = ["effort", "jobSize", "duration"];

/** Axis ends that split into four even, readable steps: 32 for 24 weeks, 24k for 19,200. */
const NICE = [1, 1.2, 1.6, 2, 2.4, 3.2, 4, 4.8, 6, 8, 10];

export const niceAxis = (largest: number): MatrixAxis => {
  const target = largest > 0 ? largest * 1.05 : 1;
  const power = 10 ** Math.floor(Math.log10(target));
  const max = (NICE.find((step) => step * power >= target - 1e-9) ?? 10) * power;
  return { max, ticks: [0, 1, 2, 3, 4].map((step) => Number(((max * step) / 4).toPrecision(12))) };
};

const quadrantOf = (across: number, up: number): Quadrant =>
  up >= 0.5 ? (across <= 0.5 ? "quick-wins" : "big-bets") : across <= 0.5 ? "fill-ins" : "time-sinks";

/** Places the plan's scored cards. Types switched off in the legend stay off the matrix. */
export const scoreMatrix = (graph: Pick<PlanGraph, "scores" | "cards" | "meta">, hidden: readonly EntityType[] = []): ScoreMatrix => {
  const framework = graph.meta.framework;
  const workKey = frameworkScores(framework) ? (scoreInputKeys(framework).find((key) => WORK_KEYS.includes(key)) ?? null) : null;
  const shown = new Set(graph.cards.filter((card) => !hidden.includes(card.type)).map((card) => card.id));
  const scores = workKey ? Object.values(graph.scores).filter((score) => shown.has(score.cardId)) : [];
  const raw = matrixPoints({ scores: Object.fromEntries(scores.map((score) => [score.cardId, score])) });
  const value = niceAxis(Math.max(0, ...raw.map((point) => point.value)));
  const work = niceAxis(Math.max(0, ...raw.map((point) => point.effort)));
  const points = raw.map((point) => {
    const across = Math.min(1, point.effort / work.max);
    const up = Math.min(1, Math.max(0, point.value / value.max));
    return { id: point.id, value: point.value, work: point.effort, across, up, quadrant: quadrantOf(across, up) };
  });
  const placed = new Set(points.map((point) => point.id));
  const unplaced = scores
    .filter((score) => !placed.has(score.cardId))
    .map((score) => ({
      id: score.cardId,
      missing: score.inputs.filter((input) => input.value === null || (WORK_KEYS.includes(input.key) && input.value <= 0)).map((input) => input.label.toLowerCase()),
    }));
  return { plotted: workKey !== null, workKey, value, work, points, unplaced };
};
