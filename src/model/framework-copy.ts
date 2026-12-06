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

// ---------- The framework guide (screen 14) ----------

/** The job a method does, which is how the guide groups them (DESIGN.md §6). */
export type FrameworkJob = "rank" | "why" | "in";

export const JOB_TITLES: Record<FrameworkJob, string> = {
  rank: "Rank what to build",
  why: "Explain why",
  in: "Decide what is in",
};

export const JOBS: readonly FrameworkJob[] = ["rank", "why", "in"];

export interface GuideCopy {
  job: FrameworkJob;
  /** The method's name in the guide and the framework bar, in sentence case. */
  name: string;
  /** The line under the name in the guide's list: "Value for the effort". */
  short: string;
  /** What the name stands for, beside it in the detail: "Reach, Impact, Confidence, Effort". */
  expands: string;
  /** What it does, and when to use it. */
  sentence: string;
  /** Where it shows up in Syncrel, when it differs from the usual for its kind. */
  where?: readonly string[];
}

export const FRAMEWORK_GUIDE: Record<FrameworkId, GuideCopy> = {
  rice: {
    job: "rank",
    name: "RICE",
    short: "Value for the effort",
    expands: "Reach, Impact, Confidence, Effort",
    sentence: "Ranks features by how much good they do for the work they take. Use it when there are more ideas than time and you need an order you can explain.",
    where: ["A score and rank on every feature card", "Each score explained in plain words in the Score tab", "Score matrix: value up, work across"],
  },
  ice: {
    job: "rank",
    name: "ICE",
    short: "A quick gut-check ranking",
    expands: "Impact, Confidence, Ease",
    sentence: "Ranks ideas by how much they help, how sure you are and how easy they are. Use it when you need a first order fast and the numbers would be guesses anyway.",
  },
  "value-effort": {
    job: "rank",
    name: "Value vs effort",
    short: "Two questions on a 2 × 2",
    expands: "Value against effort",
    sentence: "Places each feature by how much it is worth and how much work it takes. Use it when you want the quick wins to stand out without scoring every detail.",
  },
  wsjf: {
    job: "rank",
    name: "WSJF",
    short: "What waiting costs you",
    expands: "Weighted shortest job first",
    sentence: "Ranks work by what it costs to wait for it, for its size. Use it when deadlines and risk matter as much as value.",
  },
  "weighted-scoring": {
    job: "rank",
    name: "Weighted scoring",
    short: "Fit with the strategy",
    expands: "Strategic fit, customer value, confidence",
    sentence: "Ranks features by how well they fit the strategy and help customers, weighted by how sure you are. Use it when leaders have agreed on what matters most.",
  },
  "cost-of-delay": {
    job: "rank",
    name: "Cost of delay",
    short: "The price of every week",
    expands: "Cost of delay divided by duration",
    sentence: "Ranks work by what each week of waiting costs, for the time it takes. Use it when money is lost while something waits.",
  },
  "opportunity-scoring": {
    job: "rank",
    name: "Opportunity scoring",
    short: "Needs that are served least",
    expands: "Importance minus satisfaction",
    sentence: "Ranks needs by how much they matter and how poorly they are met today. Use it when you have survey answers about what customers value.",
  },
  "impact-effort": {
    job: "rank",
    name: "Impact vs effort",
    short: "Impact against effort",
    expands: "Impact against effort",
    sentence: "Sorts features by the impact they make against the effort they take. Use it when the team needs to agree quickly on what is worth the work.",
  },
  "pie-pxl": {
    job: "rank",
    name: "PIE",
    short: "Which test to run first",
    expands: "Potential, Importance, Ease",
    sentence: "Ranks tests by their potential, how important the page is and how easy the test is. Use it when there are more tests to run than time to run them.",
  },
  revenue: {
    job: "rank",
    name: "Revenue at stake",
    short: "Money each piece brings in",
    expands: "Contract value and urgency",
    sentence: "Ranks work by the revenue it brings in or protects. Use it when deals and renewals depend on what ships.",
  },
  "buy-a-feature": {
    job: "rank",
    name: "Buy a feature",
    short: "Spend a budget on features",
    expands: "A budget to spend",
    sentence: "Gives people a fixed budget to spend on the features they want most. Use it when you need customers or colleagues to show real trade-offs.",
  },
  "stack-ranking": {
    job: "rank",
    name: "Stack ranking",
    short: "One list, no ties",
    expands: "First to last",
    sentence: "Puts every feature in one list, from most to least important, with no ties. Use it when everything feels like the top priority.",
  },
  "impact-mapping": {
    job: "why",
    name: "Impact mapping",
    short: "Goal, people, change, then work",
    expands: "Why, who, how, what",
    sentence: "Ties every piece of work to the goal it serves, through the people whose behavior has to change. Use it when work keeps appearing that nobody can connect to a goal.",
    where: ["Map rows from goal down to the work", "The outline as a tree", "Roadmap lanes by impact"],
  },
  "opportunity-solution-tree": {
    job: "why",
    name: "Opportunity tree",
    short: "Outcome, problems, then ideas",
    expands: "Outcome, opportunities, solutions, tests",
    sentence: "Links one outcome to the customer problems behind it, then to ideas and the tests that check them. Use it when you want to explore options before you commit to one.",
  },
  "jobs-to-be-done": {
    job: "why",
    name: "Jobs to be done",
    short: "The job people hire it for",
    expands: "Situation, motivation, outcome",
    sentence: "Describes the job people hire the product to do, in their own situation. Use it when features pile up but nobody can say which problem they solve.",
  },
  "north-star": {
    job: "why",
    name: "North star",
    short: "One number that matters",
    expands: "A north star metric and its inputs",
    sentence: "Ties every piece of work to the one number that best shows customers get value. Use it when teams pull in different directions.",
  },
  okrs: {
    job: "why",
    name: "OKRs",
    short: "Objectives and key results",
    expands: "Objectives and key results",
    sentence: "Ties work to an objective and the results that prove it was met. Use it when goals are set for a quarter and progress needs a number.",
  },
  gist: {
    job: "why",
    name: "GIST",
    short: "Goals, ideas, steps, tasks",
    expands: "Goals, Ideas, Step-projects, Tasks",
    sentence: "Breaks goals into ideas, small step projects and tasks, and keeps ideas cheap to drop. Use it when plans change often and long roadmaps go stale.",
  },
  heart: {
    job: "why",
    name: "HEART",
    short: "Signs of a good experience",
    expands: "Happiness, Engagement, Adoption, Retention, Task success",
    sentence: "Measures the experience through happiness, engagement, adoption, retention and task success. Use it when you need to say what better looks like for users.",
  },
  aarrr: {
    job: "why",
    name: "AARRR",
    short: "Stages of the funnel",
    expands: "Acquisition, Activation, Retention, Referral, Revenue",
    sentence: "Ties work to the stage of the customer funnel it improves. Use it when growth stalls and you need to find where people drop off.",
  },
  experiment: {
    job: "why",
    name: "Experiments",
    short: "What each test should teach",
    expands: "Hypothesis, test, result",
    sentence: "Tracks what each test should teach you and what you learned from it. Use it when you are unsure and want to learn before you build.",
  },
  "lean-canvas": {
    job: "why",
    name: "Lean canvas",
    short: "The business on one page",
    expands: "Problem, customers, solution, money",
    sentence: "Lays out the problem, the customers, the solution and how the business makes money, on one page. Use it when you are shaping a new product.",
  },
  "value-proposition-canvas": {
    job: "why",
    name: "Value proposition canvas",
    short: "Needs matched to what you offer",
    expands: "Customer jobs, pains and gains",
    sentence: "Matches what customers need with what the product offers. Use it to check that the product solves a pain people really have.",
  },
  swot: {
    job: "why",
    name: "SWOT",
    short: "Where you stand",
    expands: "Strengths, Weaknesses, Opportunities, Threats",
    sentence: "Sorts what you know into strengths, weaknesses, opportunities and threats. Use it when the team needs a shared view of where it stands.",
  },
  "five-forces": {
    job: "why",
    name: "Five forces",
    short: "What shapes the competition",
    expands: "Rivals, newcomers, substitutes, buyers, suppliers",
    sentence: "Maps the five forces that shape competition in a market. Use it when you are deciding whether a market is worth entering.",
  },
  moscow: {
    job: "in",
    name: "MoSCoW",
    short: "Must, should, could, won't",
    expands: "Must, Should, Could, Won't",
    sentence: "Sorts features into four buckets for one deadline. Use it when the date is fixed and you need to agree on what can slip.",
    where: ["Fields grouped by bucket", "A capacity bar on the roadmap", "Bucket shown on each card instead of a score"],
  },
  "now-next-later": {
    job: "in",
    name: "Now, next, later",
    short: "Order without dates",
    expands: "Now, Next, Later",
    sentence: "Places work in now, next or later instead of on dates. Use it when you want to share an order without promising a schedule.",
  },
  "story-map": {
    job: "in",
    name: "Story map",
    short: "User steps across, releases down",
    expands: "Steps across, release slices down",
    sentence: "Lays features out along the steps people take, then slices them into releases. Use it when you need to decide what the first release must include.",
  },
  kano: {
    job: "in",
    name: "Kano",
    short: "Must-haves and delighters",
    expands: "Must-have, Performance, Delighter",
    sentence: "Sorts features into must-haves, performance features and delighters by how customers react to them. Use it to learn which features people expect and which surprise them.",
  },
  eisenhower: {
    job: "in",
    name: "Eisenhower matrix",
    short: "Urgent against important",
    expands: "Urgent and important",
    sentence: "Sorts work by how urgent and how important it is. Use it when the team is busy but not sure it is busy with the right things.",
  },
  "three-horizons": {
    job: "in",
    name: "Three horizons",
    short: "Today, next and later bets",
    expands: "Core, emerging, future",
    sentence: "Balances work between today's core business, growing bets and ideas for later. Use it when the present keeps crowding out the future.",
  },
};

/** The methods the guide lists before "See all": the common ones for each job, as in screen 14. */
export const FEATURED_FRAMEWORKS: readonly FrameworkId[] = ["rice", "ice", "value-effort", "wsjf", "impact-mapping", "opportunity-solution-tree", "moscow", "now-next-later"];
