import { describe, expect, it } from "vitest";
import {
  addFeedback,
  linkEntities,
  moveEntity,
  patchEntity,
  selectEntity,
} from "../src/data/mutations";
import type { SyncrelState } from "../src/domain/types";

const baseState = (): SyncrelState => ({
  version: 1,
  workspace: {
    id: "workspace-1",
    name: "Acme Product Strategy",
    room: "acme-strategy",
    activeFramework: null,
    selectedEntityId: null,
    updatedAt: 1,
  },
  entities: [
    {
      id: "feature-1",
      type: "feature",
      name: "Usage-based billing",
      status: "active",
      fields: { impactScore: 0 },
      doc: "# Usage-based billing",
      position: { x: 100, y: 120 },
      createdAt: 1,
      updatedAt: 1,
    },
    {
      id: "goal-1",
      type: "goal",
      name: "Expand enterprise revenue",
      status: "active",
      fields: {},
      doc: "# Expand enterprise revenue",
      position: { x: 500, y: 80 },
      createdAt: 1,
      updatedAt: 1,
    },
  ],
  relations: [],
  feedback: [],
  votes: [],
  schema: {
    fields: [],
    relationTypes: [],
  },
});

describe("state mutations", () => {
  it("selects an entity without changing the entity list", () => {
    const next = selectEntity(baseState(), "feature-1", 10);

    expect(next.workspace.selectedEntityId).toBe("feature-1");
    expect(next.entities).toHaveLength(2);
    expect(baseState().workspace.selectedEntityId).toBeNull();
  });

  it("patches entity name, document, and fields from one lens for all other lenses", () => {
    const next = patchEntity(baseState(), "feature-1", {
      name: "Metered usage billing",
      doc: "# Metered usage billing\n\n## Scope\nEnterprise billing events.",
      fields: { reach: 5000 },
    }, 20);

    const updated = next.entities.find((entity) => entity.id === "feature-1");
    expect(updated?.name).toBe("Metered usage billing");
    expect(updated?.doc).toContain("Enterprise billing events");
    expect(updated?.fields).toMatchObject({ impactScore: 0, reach: 5000 });
    expect(next.workspace.updatedAt).toBe(20);
  });

  it("moves an entity card while preserving metadata", () => {
    const next = moveEntity(baseState(), "feature-1", { x: 240, y: 320 }, 30);

    const updated = next.entities.find((entity) => entity.id === "feature-1");
    expect(updated?.position).toEqual({ x: 240, y: 320 });
    expect(updated?.name).toBe("Usage-based billing");
  });

  it("creates a semantic relation between two entities", () => {
    const next = linkEntities(baseState(), {
      fromId: "goal-1",
      toId: "feature-1",
      type: "drives",
      label: "drives",
    }, 40);

    expect(next.relations).toEqual([
      {
        id: "rel-goal-1-feature-1-drives",
        fromId: "goal-1",
        toId: "feature-1",
        type: "drives",
        label: "drives",
        createdAt: 40,
      },
    ]);
  });

  it("adds linked feedback and raises the target entity impact score", () => {
    const next = addFeedback(baseState(), {
      entityId: "feature-1",
      client: "Aramco",
      source: "Meeting",
      text: "This is blocking expansion.",
      weight: 4,
    }, 50);

    expect(next.feedback[0]).toMatchObject({
      entityId: "feature-1",
      client: "Aramco",
      status: "linked",
      weight: 4,
    });
    expect(next.entities.find((entity) => entity.id === "feature-1")?.fields.impactScore).toBe(4);
  });
});
