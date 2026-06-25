import { describe, expect, it } from "vitest";
import {
  addFeedback,
  addChatMessage,
  addEntity,
  addSchemaField,
  linkEntities,
  moveEntity,
  markFrameworkWelcomeSeen,
  patchEntity,
  patchRelation,
  removeEntity,
  removeRelation,
  selectRelation,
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

  it("adds capped room chat messages to the shared workspace state", () => {
    const withManyMessages = {
      ...baseState(),
      chat: Array.from({ length: 100 }, (_, index) => ({
        id: `chat-${index}`,
        author: "Tanzir",
        text: `message ${index}`,
        createdAt: index,
      })),
    };

    const next = addChatMessage(withManyMessages, {
      author: "Tanzir",
      text: "  Anyone here?  ",
    }, 150);

    expect(next.chat).toHaveLength(100);
    expect(next.chat?.at(-1)).toMatchObject({
      id: "chat-150",
      author: "Tanzir",
      text: "Anyone here?",
      createdAt: 150,
    });
    expect(next.chat?.[0].id).toBe("chat-1");
    expect(next.workspace.updatedAt).toBe(150);
  });

  it("adds a planned feature at a canvas position and selects it", () => {
    const next = addEntity(baseState(), {
      id: "feature-new-billing",
      name: "New billing surface",
      position: { x: 260, y: 180 },
    }, 60);

    const created = next.entities.find((entity) => entity.id === "feature-new-billing");
    expect(created).toMatchObject({
      type: "feature",
      name: "New billing surface",
      status: "planned",
      position: { x: 260, y: 180 },
    });
    expect(created?.doc).toContain("# New billing surface");
    expect(next.workspace.selectedEntityId).toBe("feature-new-billing");
    expect(next.workspace.selectedRelationId).toBeNull();
  });

  it("removes an entity and clears connected graph records", () => {
    const linked = linkEntities(baseState(), {
      fromId: "goal-1",
      toId: "feature-1",
      type: "drives",
      label: "drives",
    }, 40);
    linked.workspace.selectedEntityId = "feature-1";
    linked.feedback = [
      {
        id: "fb-1",
        entityId: "feature-1",
        client: "Aramco",
        source: "QBR",
        text: "Critical",
        status: "linked",
        weight: 5,
        createdAt: 1,
      },
    ];
    linked.votes = [
      {
        id: "vote-1",
        entityId: "feature-1",
        respondent: "PMO",
        score: 5,
        note: "Critical",
        receivedAt: 1,
      },
    ];

    const next = removeEntity(linked, "feature-1", 70);

    expect(next.entities.map((entity) => entity.id)).toEqual(["goal-1"]);
    expect(next.relations).toEqual([]);
    expect(next.feedback).toEqual([]);
    expect(next.votes).toEqual([]);
    expect(next.workspace.selectedEntityId).toBe("goal-1");
    expect(next.workspace.selectedRelationId).toBeNull();
  });

  it("selects, patches, and removes a relation for the inspector", () => {
    const linked = linkEntities(baseState(), {
      fromId: "goal-1",
      toId: "feature-1",
      type: "drives",
      label: "drives",
    }, 40);
    const relationId = "rel-goal-1-feature-1-drives";

    const selected = selectRelation(linked, relationId, 80);
    expect(selected.workspace.selectedRelationId).toBe(relationId);
    expect(selected.workspace.selectedEntityId).toBeNull();

    const patched = patchRelation(selected, relationId, {
      type: "blocked-by",
      label: "needs handoff",
    }, 90);
    expect(patched.relations[0]).toMatchObject({
      id: relationId,
      type: "blocked-by",
      label: "needs handoff",
    });

    const removed = removeRelation(patched, relationId, 100);
    expect(removed.relations).toEqual([]);
    expect(removed.workspace.selectedRelationId).toBeNull();
  });

  it("adds a schema field and initializes existing entities with its default value", () => {
    const next = addSchemaField(baseState(), {
      label: "Confidence",
      type: "number",
      defaultValue: 3,
      required: true,
    }, 110);

    expect(next.schema.fields).toContainEqual({
      key: "confidence",
      label: "Confidence",
      type: "number",
      defaultValue: 3,
      required: true,
    });
    expect(next.entities.map((entity) => entity.fields.confidence)).toEqual([3, 3]);
    expect(next.workspace.updatedAt).toBe(110);
  });

  it("adds select schema field options from a comma-separated list", () => {
    const next = addSchemaField(baseState(), {
      label: "Market",
      type: "select",
      options: ["Saudi", "UAE", "Qatar"],
      defaultValue: "Saudi",
    }, 120);

    expect(next.schema.fields[0]).toMatchObject({
      key: "market",
      type: "select",
      options: ["Saudi", "UAE", "Qatar"],
      defaultValue: "Saudi",
    });
    expect(next.entities.every((entity) => entity.fields.market === "Saudi")).toBe(true);
  });

  it("marks framework welcome cards as seen without duplicating ids", () => {
    const once = markFrameworkWelcomeSeen(baseState(), "rice", 130);
    const twice = markFrameworkWelcomeSeen(once, "rice", 140);

    expect(once.workspace.frameworkWelcomeSeen).toEqual(["rice"]);
    expect(once.workspace.updatedAt).toBe(130);
    expect(twice.workspace.frameworkWelcomeSeen).toEqual(["rice"]);
    expect(twice.workspace.updatedAt).toBe(140);
  });
});
