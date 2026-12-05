// Scores, ranks and their plain-language reading.
//
// Field keys, labels and types come from the framework catalog in
// src/domain/framework-manager.ts. The arithmetic for RICE is the manager's
// (reach × impact × confidence ÷ effort); the other scoring frameworks use the score
// their catalog entry names (iceScore, wsjfScore, cd3Score…). Frameworks without a
// computed score (MoSCoW, Kano…) give no scores.

import { frameworkTemplate } from "../domain/framework-manager";
import type { FrameworkId, SchemaField } from "../domain/types";
import {
  FRAMEWORK_BEST,
  INPUT_COPY,
  capitalise,
  confidenceWords,
  formatNumber,
  impactWords,
  listWords,
  plural,
  soloMonths,
} from "./framework-copy";
import type { Card, CardScore, Link, Phrase, ScoreInput, ScoreLevel } from "./types";

/** Reads a number from a cell: "12,000", "80%", "$120k", "1.5m". null when it is not one. */
export const parseNumber = (raw: string): number | null => {
  const text = raw.trim().replace(/[,\s_]/g, "").replace(/^[$€£¥]/, "");
  const match = /^([-+]?\d*\.?\d+)(%|k|m|bn)?$/i.exec(text);
  if (!match) return null;
  const value = Number(match[1]);
  const scale = { k: 1e3, m: 1e6, bn: 1e9 }[match[2]?.toLowerCase() as "k" | "m" | "bn"] ?? 1;
  return Number.isFinite(value) ? value * scale : null;
};

/** A percent cell: "80%" or "80" is 80; "0.8" without a sign is read as 80. */
const parsePercent = (raw: string): number | null => {
  const value = parseNumber(raw);
  if (value === null) return null;
  return !raw.includes("%") && value > 0 && value <= 1 ? value * 100 : value;
};

interface ScoreRule {
  /** Inputs that must be answered, in the order the Score tab asks them. */
  required: string[];
  /** Inputs that change the score but have a default. */
  optional?: string[];
  compute: (values: Record<string, number>, raw: Record<string, string>) => number;
  math: (values: Record<string, number>, raw: Record<string, string>, score: number) => string;
}

const n = formatNumber;
const pct = (value: number): string => `${n(value)}%`;

const RULES: Partial<Record<FrameworkId, ScoreRule>> = {
  rice: {
    required: ["reach", "impact", "confidence", "effort"],
    compute: (v) => (v.reach * v.impact * (v.confidence / 100)) / v.effort,
    math: (v, _raw, score) => `${n(v.reach)} × ${n(v.impact)} × ${pct(v.confidence)} ÷ ${n(v.effort)} = ${n(score)}`,
  },
  ice: {
    required: ["impact", "confidence", "ease"],
    compute: (v) => v.impact * (v.confidence / 100) * v.ease,
    math: (v, _raw, score) => `${n(v.impact)} × ${pct(v.confidence)} × ${n(v.ease)} = ${n(score)}`,
  },
  "weighted-scoring": {
    required: ["strategicFit", "customerValue", "deliveryConfidence"],
    compute: (v) => (v.strategicFit + v.customerValue) * (v.deliveryConfidence / 100),
    math: (v, _raw, score) => `(${n(v.strategicFit)} + ${n(v.customerValue)}) × ${pct(v.deliveryConfidence)} = ${n(score)}`,
  },
  wsjf: {
    required: ["userBusinessValue", "timeCriticality", "riskReduction", "jobSize"],
    compute: (v) => (v.userBusinessValue + v.timeCriticality + v.riskReduction) / v.jobSize,
    math: (v, _raw, score) =>
      `(${n(v.userBusinessValue)} + ${n(v.timeCriticality)} + ${n(v.riskReduction)}) ÷ ${n(v.jobSize)} = ${n(score)}`,
  },
  "cost-of-delay": {
    required: ["costOfDelay", "duration"],
    compute: (v) => v.costOfDelay / v.duration,
    math: (v, _raw, score) => `${n(v.costOfDelay)} ÷ ${n(v.duration)} = ${n(score)}`,
  },
  "opportunity-scoring": {
    required: ["opportunityImportance", "currentSatisfaction"],
    compute: (v) => v.opportunityImportance - v.currentSatisfaction,
    math: (v, _raw, score) => `${n(v.opportunityImportance)} − ${n(v.currentSatisfaction)} = ${n(score)}`,
  },
  "pie-pxl": {
    required: ["piePotential", "pieImportance", "pieEase"],
    compute: (v) => (v.piePotential + v.pieImportance + v.pieEase) / 3,
    math: (v, _raw, score) => `(${n(v.piePotential)} + ${n(v.pieImportance)} + ${n(v.pieEase)}) ÷ 3 = ${n(score)}`,
  },
  revenue: {
    required: ["contractValue"],
    optional: ["clientUrgency"],
    compute: (v, raw) => v.contractValue * (/^high$/i.test(raw.clientUrgency ?? "") ? 1.2 : 1),
    math: (v, raw, score) => `${n(v.contractValue)}${/^high$/i.test(raw.clientUrgency ?? "") ? " × 1.2" : ""} = ${n(score)}`,
  },
};

/** Inputs that divide the score; zero or less leaves the card unscored. */
const DIVISORS = new Set(["effort", "jobSize", "duration"]);

/** Whether a framework gives cards a number. */
export const frameworkScores = (framework: FrameworkId | "none" | null | undefined): framework is FrameworkId =>
  Boolean(framework && framework !== "none" && RULES[framework]);

/** The input keys a framework's score reads, required ones first. */
export const scoreInputKeys = (framework: FrameworkId): string[] => {
  const rule = RULES[framework];
  return rule ? [...rule.required, ...(rule.optional ?? [])] : [];
};

/** A card's cell for a field key, matching the column name without regard to case. */
export const fieldValue = (fields: Record<string, string>, key: string): string => {
  if (key in fields) return fields[key];
  const lower = key.toLowerCase();
  const found = Object.keys(fields).find((candidate) => candidate.toLowerCase() === lower);
  return found ? fields[found] : "";
};

/** The meter: five bars for the top fifth of ranks, one for the bottom fifth. */
export const levelFor = (rank: number | null, of: number): ScoreLevel => {
  if (rank === null || rank < 1) return 0;
  return Math.max(1, 5 - Math.floor((5 * (rank - 1)) / Math.max(of, 5))) as ScoreLevel;
};

interface Draft {
  card: Card;
  value: number | null;
  values: Record<string, number>;
  raw: Record<string, string>;
  missing: string[];
  inputs: ScoreInput[];
}

const describeInput = (framework: FrameworkId, field: SchemaField, raw: string, value: number | null, signals: number): ScoreInput => {
  const copy = INPUT_COPY[framework]?.[field.key] ?? { question: `${field.label}?`, helper: field.label };
  const base = { key: field.key, label: field.label, question: copy.question, raw, value };
  if (value === null && field.type !== "select") return { ...base, answer: "", helper: copy.helper };
  const backed = signals > 0 ? `, backed by ${signals} ${plural(signals, "signal")}` : "";
  if (framework === "rice") {
    if (field.key === "reach") return { ...base, answer: n(value ?? 0), helper: copy.helper };
    if (field.key === "impact") return { ...base, answer: capitalise(impactWords(value ?? 0)), helper: copy.helper };
    if (field.key === "confidence") {
      return { ...base, answer: confidenceWords(value ?? 0), helper: `${copy.helper} · ${pct(value ?? 0)}${backed}` };
    }
    if (field.key === "effort") {
      const weeks = value ?? 0;
      return { ...base, answer: `${n(weeks)} ${plural(weeks, "week")}`, helper: `${copy.helper}, ${soloMonths(weeks)}` };
    }
  }
  if (field.type === "percent") {
    const words = /confidence/i.test(field.key) ? confidenceWords(value ?? 0) : pct(value ?? 0);
    return { ...base, answer: words, helper: `${copy.helper} · ${pct(value ?? 0)}${/confidence/i.test(field.key) ? backed : ""}` };
  }
  if (field.type === "select") return { ...base, answer: raw || "Medium", helper: copy.helper };
  if (field.type === "currency") return { ...base, answer: raw, helper: copy.helper };
  return { ...base, answer: n(value ?? 0), helper: copy.helper };
};

const strong = (text: string): Phrase => ({ text, strong: true });

const riceSentence = (v: Record<string, number>): Phrase[] => {
  const people = `${n(v.reach)} ${plural(v.reach, "person", "people")}`;
  const weeks = `${n(v.effort)} ${plural(v.effort, "week")}`;
  const sure =
    v.confidence >= 50
      ? [{ text: ". We are " }, strong(confidenceWords(v.confidence).toLowerCase()), { text: " of that, and it takes about " }]
      : [{ text: ". That is " }, strong("a guess"), { text: ", and it takes about " }];
  return [
    { text: "Reaches about " },
    strong(people),
    { text: " a quarter and helps each of them " },
    strong(impactWords(v.impact)),
    ...sure,
    strong(weeks),
    { text: " of work." },
  ];
};

const genericSentence = (inputs: ScoreInput[]): Phrase[] => {
  const parts: Phrase[] = [];
  inputs.forEach((input, index) => {
    const joiner = index === 0 ? "" : index === inputs.length - 1 ? " and " : ", ";
    const answer = /^[A-Z][a-z]/.test(input.answer) ? input.answer.toLowerCase() : input.answer;
    parts.push({ text: `${joiner}${index === 0 ? input.label : input.label.toLowerCase()} ` }, strong(answer));
  });
  parts.push({ text: "." });
  return parts;
};

/**
 * Scores every card the framework applies to: every feature, and any other card with at
 * least one score input filled in. Ranks count scored cards of the same type.
 */
export const scoreCards = (
  cards: readonly Card[],
  links: readonly Link[],
  framework: FrameworkId | "none" | null | undefined,
): Record<string, CardScore> => {
  if (!frameworkScores(framework)) return {};
  const rule = RULES[framework] as ScoreRule;
  const template = frameworkTemplate(framework);
  const keys = scoreInputKeys(framework);
  const fieldOf = (key: string): SchemaField =>
    template.fields.find((field) => field.key === key) ?? { key, label: capitalise(key), type: "number" };

  const drafts: Draft[] = [];
  for (const card of cards) {
    const raw: Record<string, string> = {};
    for (const key of keys) raw[key] = fieldValue(card.fields, key).trim();
    const answered = keys.some((key) => raw[key] !== "");
    if (card.type !== "feature" && !answered) continue;
    const signals = links.filter((link) => link.relation === "signal" && link.to === card.id).length;
    const values: Record<string, number> = {};
    const missing: string[] = [];
    const inputs: ScoreInput[] = [];
    for (const key of keys) {
      const field = fieldOf(key);
      const parsed = field.type === "select" ? null : field.type === "percent" ? parsePercent(raw[key]) : parseNumber(raw[key]);
      const usable = parsed !== null && !(DIVISORS.has(key) && parsed <= 0) ? parsed : null;
      if (usable !== null) values[key] = usable;
      else if (rule.required.includes(key)) missing.push(field.label);
      inputs.push(describeInput(framework, field, raw[key], usable, signals));
    }
    let value: number | null = missing.length === 0 ? rule.compute(values, raw) : null;
    if (value !== null && !Number.isFinite(value)) value = null;
    drafts.push({ card, value, values, raw, missing, inputs });
  }

  const scores: Record<string, CardScore> = {};
  const types = new Set(drafts.map((draft) => draft.card.type));
  for (const type of types) {
    const group = drafts.filter((draft) => draft.card.type === type);
    const scored = group.filter((draft) => draft.value !== null).sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
    const of = scored.length;
    for (const draft of group) {
      const rank = draft.value === null ? null : scored.findIndex((other) => (other.value ?? 0) === draft.value) + 1;
      const unscored = draft.value === null;
      const ahead = rank === null ? 0 : rank - 1;
      scores[draft.card.id] = {
        cardId: draft.card.id,
        framework,
        value: draft.value,
        level: levelFor(rank, of),
        rank,
        of,
        inputs: draft.inputs,
        missing: draft.missing,
        sentence: unscored
          ? [{ text: `Not ranked yet: ${listWords(draft.missing.map((label) => label.toLowerCase()))} ${draft.missing.length === 1 ? "is" : "are"} unanswered.` }]
          : framework === "rice"
            ? riceSentence(draft.values)
            : genericSentence(draft.inputs),
        standing: unscored
          ? "Can't be ranked yet"
          : ahead === 0
            ? (FRAMEWORK_BEST[framework] ?? "Top of the list so far")
            : `Behind ${ahead} ${plural(ahead, "card")}`,
        math: unscored ? "" : rule.math(draft.values, draft.raw, draft.value as number),
      };
    }
  }
  return scores;
};

/** The sentence as plain text, for titles and screen readers. */
export const phraseText = (phrases: readonly Phrase[]): string => phrases.map((phrase) => phrase.text).join("");
