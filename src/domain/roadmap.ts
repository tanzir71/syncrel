import type { SyncrelEntity, SyncrelState } from "./types";
import { visibleFrameworkEntities } from "./framework-scope";

export const ROADMAP_HORIZON_FIELD = "horizon";
export const ROADMAP_HORIZONS = ["now", "next", "later"] as const;

export type RoadmapHorizon = (typeof ROADMAP_HORIZONS)[number];

export interface RoadmapColumn {
  horizon: RoadmapHorizon;
  label: string;
  description: string;
  entities: SyncrelEntity[];
}

const horizonMeta: Record<RoadmapHorizon, { label: string; description: string }> = {
  now: {
    label: "Now",
    description: "In flight or ready to commit.",
  },
  next: {
    label: "Next",
    description: "Sequenced after the current push.",
  },
  later: {
    label: "Later",
    description: "Parked until evidence or capacity improves.",
  },
};

export const normalizeRoadmapHorizon = (value: unknown): RoadmapHorizon => {
  const normalized = String(value ?? "").trim().toLowerCase().replace(/[\s_-]+/g, "-");
  if (normalized === "now" || normalized === "h1" || normalized === "horizon-1") return "now";
  if (normalized === "later" || normalized === "h3" || normalized === "horizon-3") return "later";
  return "next";
};

export const roadmapHorizonLabel = (horizon: RoadmapHorizon): string => horizonMeta[horizon].label;

export const groupRoadmapEntities = (state: SyncrelState): RoadmapColumn[] => {
  const groups: Record<RoadmapHorizon, SyncrelEntity[]> = {
    now: [],
    next: [],
    later: [],
  };

  for (const entity of visibleFrameworkEntities(state)) {
    groups[normalizeRoadmapHorizon(entity.fields[ROADMAP_HORIZON_FIELD])].push(entity);
  }

  return ROADMAP_HORIZONS.map((horizon) => ({
    horizon,
    label: horizonMeta[horizon].label,
    description: horizonMeta[horizon].description,
    entities: groups[horizon],
  }));
};
