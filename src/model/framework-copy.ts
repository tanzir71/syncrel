// Plain-language copy for the frameworks, next to their definitions in
// src/domain/framework-manager.ts (DESIGN.md §6): what each one does, how a top rank
// reads, each score input as a question, and the plain answer words.

import type { FrameworkId } from "../domain/types";

/** "Planning with RICE ranks features by value for the effort". */
export const FRAMEWORK_DOES: Record<FrameworkId, string> = {
  rice: "ranks features by value for the effort",
  ice: "ranks ideas by impact, confidence and ease",
  "value-effort": "sorts features into quick wins, big bets, fill-ins and ones to skip",
  "weighted-scoring": "ranks features by how well they fit the strategy and help customers",
  wsjf: "ranks work by what costs most to delay for its size",
  "cost-of-delay": "ranks work by what each week of waiting costs",
  moscow: "sorts features into must, should, could and won't",
  "opportunity-scoring": "ranks needs that matter most and are served least",
  eisenhower: "sorts work by how urgent and how important it is",
  "impact-effort": "sorts features by impact against effort",
  "buy-a-feature": "lets people spend a budget on the features they want most",
  "stack-ranking": "puts every feature in one ordered list",
  "pie-pxl": "ranks tests by potential, importance and ease",
  "story-map": "lays features out along the steps people take",
  revenue: "ranks work by the revenue it brings in or protects",
  "opportunity-solution-tree": "links an outcome to the needs and the solutions that test them",
  kano: "sorts features into must-haves, performance features and delighters",
  "jobs-to-be-done": "describes the job people hire the product to do",
  "impact-mapping": "links goals to the people and the changes that get you there",
  experiment: "tracks what each test should teach you",
  "north-star": "ties work to the one number that matters most",
  okrs: "ties work to objectives and measurable key results",
  gist: "breaks goals into ideas, step projects and tasks",
  heart: "measures happiness, engagement, adoption, retention and task success",
  aarrr: "ties work to a stage of the customer funnel",
  "now-next-later": "places work in now, next or later",
  "three-horizons": "balances work between today's core and future bets",
  "lean-canvas": "lays out the problem, the customers and how the business works",
  "value-proposition-canvas": "matches what customers need with what the product offers",
  swot: "sorts signals into strengths, weaknesses, opportunities and threats",
  "five-forces": "maps the forces that shape competition",
};

/** How the top-ranked card reads on the rank line: "Rank 1 of 3 · Best value for the effort so far". */
export const FRAMEWORK_BEST: Partial<Record<FrameworkId, string>> = {
  rice: "Best value for the effort so far",
  ice: "Best mix of impact, confidence and ease so far",
  "weighted-scoring": "Best fit for the strategy so far",
  wsjf: "Costliest to delay for its size so far",
  "cost-of-delay": "Costliest to delay so far",
  "opportunity-scoring": "Biggest unmet need so far",
  "pie-pxl": "Most promising test so far",
  revenue: "Most revenue at stake so far",
};

/** A score input asked as a question, with the muted helper that names the term. */
export interface InputCopy {
  question: string;
  helper: string;
}

/** Questions for score inputs, by framework and field key. */
export const INPUT_COPY: Partial<Record<FrameworkId, Record<string, InputCopy>>> = {
  rice: {
    reach: { question: "How many people will it reach?", helper: "Reach · people per quarter" },
    impact: { question: "How much will it help each one?", helper: "Impact · from a little to massive" },
    confidence: { question: "How sure are we?", helper: "Confidence" },
    effort: { question: "How much work is it?", helper: "Effort · person-weeks" },
  },
  ice: {
    impact: { question: "How much will it help?", helper: "Impact · 1 to 10" },
    confidence: { question: "How sure are we?", helper: "Confidence" },
    ease: { question: "How easy is it to ship?", helper: "Ease · 1 to 10" },
  },
  "weighted-scoring": {
    strategicFit: { question: "How well does it fit the strategy?", helper: "Strategic fit · 1 to 5" },
    customerValue: { question: "How much does it help customers?", helper: "Customer value · 1 to 5" },
    deliveryConfidence: { question: "How sure are we that we can ship it?", helper: "Delivery confidence" },
  },
  wsjf: {
    userBusinessValue: { question: "How much is it worth to people and the business?", helper: "Value · relative points" },
    timeCriticality: { question: "How much does waiting hurt?", helper: "Time criticality · relative points" },
    riskReduction: { question: "How much risk does it remove?", helper: "Risk reduction · relative points" },
    jobSize: { question: "How big is the job?", helper: "Job size · relative points" },
  },
  "cost-of-delay": {
    costOfDelay: { question: "What does a week of waiting cost?", helper: "Cost of delay · per week" },
    duration: { question: "How long will it take?", helper: "Duration · weeks" },
  },
  "opportunity-scoring": {
    opportunityImportance: { question: "How much does this need matter?", helper: "Importance · 1 to 10" },
    currentSatisfaction: { question: "How well is it served today?", helper: "Satisfaction · 1 to 10" },
  },
  "pie-pxl": {
    piePotential: { question: "How much could it improve?", helper: "Potential · 1 to 10" },
    pieImportance: { question: "How much does the page it touches matter?", helper: "Importance · 1 to 10" },
    pieEase: { question: "How easy is it to test?", helper: "Ease · 1 to 10" },
  },
  revenue: {
    contractValue: { question: "How much revenue is at stake?", helper: "Contract value" },
    clientUrgency: { question: "How urgent is it for the client?", helper: "Client urgency · high adds a fifth" },
  },
};

// ---------- Plain answer words ----------

const IMPACT_WORDS: ReadonlyArray<readonly [number, string]> = [
  [0.25, "a little"],
  [0.5, "some"],
  [1, "a fair amount"],
  [2, "a lot"],
  [3, "a great deal"],
];

/** RICE impact 0.25, 0.5, 1, 2 and 3 as words; other values take the nearest step. */
export const impactWords = (impact: number): string => {
  let best = IMPACT_WORDS[0];
  for (const step of IMPACT_WORDS) {
    if (Math.abs(Math.log(impact / step[0])) < Math.abs(Math.log(impact / best[0]))) best = step;
  }
  return impact > 0 ? best[1] : "none";
};

/** 80% or more: "Fairly sure"; 50% to 79%: "Somewhat sure"; below 50%: "A guess". */
export const confidenceWords = (percent: number): string => {
  if (percent >= 80) return "Fairly sure";
  if (percent >= 50) return "Somewhat sure";
  return "A guess";
};

const WEEKS_PER_MONTH = 52 / 12;

/** Person-weeks as months for one person: "about 6 months solo". */
export const soloMonths = (weeks: number): string => {
  const months = weeks / WEEKS_PER_MONTH;
  if (months < 0.75) return "under a month solo";
  const rounded = Math.round(months);
  return rounded === 1 ? "about a month solo" : `about ${rounded} months solo`;
};

export const plural = (count: number, one: string, many = `${one}s`): string => (count === 1 ? one : many);

/** en-US digits: 12,000; up to one decimal for small values. */
export const formatNumber = (value: number): string =>
  value.toLocaleString("en-US", { maximumFractionDigits: Math.abs(value) < 10 ? 2 : Math.abs(value) < 100 ? 1 : 0 });

export const capitalise = (text: string): string => (text ? text[0].toUpperCase() + text.slice(1) : text);

/** "reach, impact and effort". */
export const listWords = (words: readonly string[]): string =>
  words.length <= 1 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
