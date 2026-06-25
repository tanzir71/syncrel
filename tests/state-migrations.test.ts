import { describe, expect, it } from "vitest";
import { migrateLegacyFieldReferences } from "../src/domain/state-migrations";
import type { EntityType, SyncrelEntity, SyncrelState } from "../src/domain/types";

const starter = (
  role: string,
  type: EntityType,
  position = { x: 180, y: 551.5 },
): SyncrelEntity => ({
  id: `starter-rice-${role}`,
  type,
  name: `RICE ${role}`,
  status: "active",
  fields: {
    frameworkCanvas: "rice",
    frameworkStarterFramework: "rice",
    frameworkStarterRole: role,
    reach: 0,
    impact: 1,
    confidence: 100,
    effort: 1,
    valueScore: 0,
    riceScore: 0,
  },
  doc: "",
  position,
  createdAt: 1,
  updatedAt: 1,
});

const state = (): SyncrelState => ({
  version: 1,
  workspace: {
    id: "workspace-1",
    name: "RICE starter migration",
    room: "rice-starter-migration",
    activeFramework: "rice",
    selectedEntityId: null,
    updatedAt: 1,
  },
  entities: [
    starter("outcome", "goal", { x: 150, y: 150 }),
    starter("segment", "actor", { x: 420, y: 150 }),
    starter("baseline", "feature"),
    starter("lever", "feature"),
    starter("bet", "deliverable"),
  ],
  relations: [],
  schema: {
    fields: [],
    relationTypes: [],
  },
});

describe("state migrations", () => {
  it("repairs existing unscored RICE starter cards that collapsed onto one position", () => {
    const next = migrateLegacyFieldReferences(state());
    const starterNotes = next.entities.filter((entity) => (
      entity.fields.frameworkStarterFramework === "rice"
    ));

    const positions = starterNotes.map((entity) => `${Math.round(entity.position.x)}:${Math.round(entity.position.y)}`);
    expect(new Set(positions).size).toBe(starterNotes.length);

    const baseline = next.entities.find((entity) => entity.id === "starter-rice-baseline");
    const lever = next.entities.find((entity) => entity.id === "starter-rice-lever");
    const bet = next.entities.find((entity) => entity.id === "starter-rice-bet");

    expect(baseline?.fields.riceScore).toBe(315);
    expect(lever?.fields.riceScore).toBe(650);
    expect(bet?.fields.riceScore).toBe(180);
  });
});
