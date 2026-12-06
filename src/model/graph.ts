// Builds the plan graph from the parsed files of a `.syncrel` folder: each map node merged
// with its row in the cards table, the links, the scores, and everything else as read.

import { frameworkCatalog } from "../domain/framework-manager";
import { frontmatterValue } from "../format/frontmatter";
import { parseLog } from "../format/log";
import { mapBlockLines } from "../format/mermaid";
import { parsePlan } from "../format/plan";
import { parseReview } from "../format/review";
import { effectiveRules, parseRules } from "../format/rules";
import { issue } from "../format/source";
import { parseSpec } from "../format/spec";
import type { CardRow, FormatIssue, LogFile, MapNode, PlanFile, ReviewFile, RulesFile, SpecFile } from "../format/types";
import { isCardStatus, isHorizon } from "../format/vocab";
import { scoreCards } from "./scores";
import type { Card, EntityType, FrameworkId, Link, MapText, PlanGraph, PlanMeta } from "./types";

/** The parsed files of one `.syncrel` folder. Only plan.md is required. */
export interface PlanFiles {
  plan: PlanFile;
  specs?: SpecFile[];
  log?: LogFile | null;
  review?: ReviewFile | null;
  rules?: RulesFile | null;
}

/** Columns that are not fields: they have places of their own on a card. */
const OWN_COLUMNS = new Set(["id", "card", "status", "horizon", "spec"]);

const FRAMEWORK_IDS = new Set<string>(frameworkCatalog.map((framework) => framework.id));

/** A card's type guessed from its id when it is only in the table: F1 is a feature. */
const TYPE_BY_PREFIX: Record<string, EntityType> = {
  G: "goal",
  A: "actor",
  I: "impact",
  F: "feature",
  D: "deliverable",
  R: "feedback",
  N: "note",
};

export const typeFromId = (id: string): EntityType => TYPE_BY_PREFIX[id[0]?.toUpperCase() ?? ""] ?? "note";

/** Parses every file of a folder given as path → text, paths relative to `.syncrel/`. */
export const parsePlanFolder = (files: Record<string, string>): PlanFiles => {
  const plan = parsePlan(files["plan.md"] ?? "", "plan.md");
  const specs = Object.keys(files)
    .filter((path) => /^specs\/[^/]+\.md$/i.test(path))
    .sort()
    .map((path) => parseSpec(files[path], path));
  return {
    plan,
    specs,
    log: files["log.md"] !== undefined ? parseLog(files["log.md"]) : null,
    review: files["review.md"] !== undefined ? parseReview(files["review.md"]) : null,
    rules: files["rules.md"] !== undefined ? parseRules(files["rules.md"]) : null,
  };
};

/**
 * Re-parses only the files in `changed` (added, edited or removed) and keeps the earlier
 * parse of everything else. `files` is the whole folder as it is now.
 */
export const reparsePlanFolder = (previous: PlanFiles, files: Record<string, string>, changed: readonly string[]): PlanFiles => {
  const touched = new Set(changed);
  const earlierSpecs = new Map((previous.specs ?? []).map((spec) => [spec.path, spec]));
  const specs = Object.keys(files)
    .filter((path) => /^specs\/[^/]+\.md$/i.test(path))
    .sort()
    .map((path) => (!touched.has(path) && earlierSpecs.get(path)) || parseSpec(files[path], path));
  const optional = <T>(name: string, parse: (text: string) => T, earlier: T | null | undefined): T | null => {
    if (!touched.has(name)) return earlier ?? null;
    return files[name] !== undefined ? parse(files[name]) : null;
  };
  return {
    plan: touched.has("plan.md") ? parsePlan(files["plan.md"] ?? "", "plan.md") : previous.plan,
    specs,
    log: optional("log.md", parseLog, previous.log),
    review: optional("review.md", parseReview, previous.review),
    rules: optional("rules.md", parseRules, previous.rules),
  };
};

const cellOf = (row: CardRow | undefined, column: string): string => {
  if (!row) return "";
  const key = Object.keys(row.cells).find((candidate) => candidate.toLowerCase() === column);
  return key ? row.cells[key] : "";
};

const mergeCard = (id: string, node: MapNode | undefined, row: CardRow | undefined, issues: FormatIssue[]): Card => {
  const status = cellOf(row, "status");
  const horizon = cellOf(row, "horizon");
  if (row && status && !isCardStatus(status)) {
    issues.push(issue("plan.md", row.line, `"${status}" is not a status. Use planned, active, done or archived.`, "warning"));
  }
  if (row && horizon && !isHorizon(horizon)) {
    issues.push(issue("plan.md", row.line, `"${horizon}" is not a horizon. Use now, next or later.`, "warning"));
  }
  const fields: Record<string, string> = {};
  for (const [column, value] of Object.entries(row?.cells ?? {})) {
    if (!OWN_COLUMNS.has(column.toLowerCase()) && value !== "") fields[column] = value;
  }
  return {
    id,
    type: node?.type ?? typeFromId(id),
    label: node?.label ?? (cellOf(row, "card") || id),
    status: isCardStatus(status) ? status : null,
    horizon: isHorizon(horizon) ? horizon : null,
    fields,
    spec: cellOf(row, "spec") || null,
    line: node?.line ?? null,
    rowLine: row?.line ?? null,
    pin: null,
  };
};

/** Merges the map and the table into cards, then adds links, scores and the other files. */
export const buildGraph = (files: PlanFiles): PlanGraph => {
  const { plan } = files;
  const issues: FormatIssue[] = [
    ...plan.issues,
    ...(files.specs ?? []).flatMap((spec) => spec.issues),
    ...(files.log?.issues ?? []),
    ...(files.review?.issues ?? []),
    ...(files.rules?.issues ?? []),
  ];

  let framework: PlanMeta["framework"] = null;
  if (plan.framework === "none" || (plan.framework && FRAMEWORK_IDS.has(plan.framework))) {
    framework = plan.framework as FrameworkId | "none";
  } else if (plan.framework) {
    const line = plan.frontmatter?.entries.find((entry) => entry.key === "framework")?.line ?? 1;
    issues.push(issue("plan.md", line, `"${plan.framework}" is not a framework Syncrel knows, so cards are not scored.`, "warning"));
  }

  const nodes = plan.map?.nodes ?? [];
  const rows = plan.cards?.rows ?? [];
  const rowById = new Map(rows.map((row) => [row.id, row]));
  const nodeIds = new Set(nodes.map((node) => node.id));
  const cards: Card[] = [
    ...nodes.map((node) => mergeCard(node.id, node, rowById.get(node.id), issues)),
    ...rows.filter((row) => !nodeIds.has(row.id)).map((row) => mergeCard(row.id, undefined, row, issues)),
  ];
  const byId = new Map(cards.map((card) => [card.id, card]));
  for (const pin of plan.map?.pins ?? []) {
    const card = byId.get(pin.id);
    if (card && !card.pin) card.pin = { x: pin.x, y: pin.y };
  }

  const links: Link[] = [];
  const seen = new Map<string, number>();
  for (const edge of plan.map?.edges ?? []) {
    if (!byId.has(edge.from) || !byId.has(edge.to)) continue;
    const base = `${edge.from}-${edge.relation}-${edge.to}`;
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    links.push({
      id: count === 1 ? base : `${base}#${count}`,
      from: edge.from,
      to: edge.to,
      relation: edge.relation,
      ...(edge.text ? { text: edge.text } : {}),
      line: edge.line,
    });
  }

  return {
    meta: {
      name: plan.plan,
      framework,
      ...(plan.repo !== undefined ? { repo: plan.repo } : {}),
      ...(plan.updated !== undefined ? { updated: plan.updated } : {}),
      ...(plan.title !== undefined ? { title: plan.title } : {}),
      ...(plan.map ? { direction: plan.map.direction } : {}),
      ...capacityOf(plan),
    },
    cards,
    links,
    phases: plan.phases,
    decisions: plan.decisions,
    questions: plan.questions,
    specs: (files.specs ?? []).map(({ source: _source, issues: _issues, ...spec }) => spec),
    log: files.log?.entries ?? [],
    review: files.review?.notes ?? [],
    rules: effectiveRules(files.rules ?? null),
    scores: scoreCards(cards, links, framework),
    issues,
    columns: plan.cards?.columns ?? [],
    ...(plan.map ? { mapText: mapTextOf(plan) } : {}),
  };
};

/** The Map block's lines, for the source split. */
const mapTextOf = (plan: PlanFile): MapText => {
  const map = plan.map as NonNullable<PlanFile["map"]>;
  const { lines, first } = mapBlockLines(plan.source, map);
  return { text: lines.join("\n"), first, closed: map.closed };
};

/** Reads a folder (path → text) straight into a graph. */
export const graphFromFolder = (files: Record<string, string>): PlanGraph => buildGraph(parsePlanFolder(files));

/** `capacity: 40` (or `40 pw`) in the frontmatter: person-weeks per roadmap horizon. */
const capacityOf = (plan: PlanFile): { capacity?: number } => {
  const raw = frontmatterValue(plan.frontmatter, "capacity")?.trim().replace(/\s*pw$/i, "");
  const value = raw ? Number(raw) : Number.NaN;
  return Number.isFinite(value) && value > 0 ? { capacity: value } : {};
};
