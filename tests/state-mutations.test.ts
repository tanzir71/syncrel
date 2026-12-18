import { describe, expect, it } from "vitest";
import {
  addChatMessage,
  addEntity,
  addSpecPoll,
  addSpecPollOption,
  addSchemaField,
  linkEntities,
  moveEntity,
  markFrameworkWelcomeSeen,
  patchEntity,
  patchSpecPollOption,
  patchSpecPollQuestion,
  patchRelation,
  renameWorkspace,
  removeEntity,
  removeRelation,
  removeSpecPollOption,
  selectRelation,
  selectEntity,
  setEntityHorizon,
  voteSpecPoll,
} from "../src/domain/mutations";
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

  it("renames the workspace without changing its room id or share target", () => {
    const next = renameWorkspace(baseState(), "  Enterprise renewal board  ", 12);

    expect(next.workspace.name).toBe("Enterprise renewal board");
    expect(next.workspace.room).toBe("acme-strategy");
    expect(next.workspace.id).toBe("workspace-1");
    expect(next.workspace.updatedAt).toBe(12);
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

  it("moves an entity between roadmap horizons through a shared field", () => {
    const next = setEntityHorizon(baseState(), "feature-1", "later", 35);

    const updated = next.entities.find((entity) => entity.id === "feature-1");
    expect(updated?.fields).toMatchObject({ impactScore: 0, horizon: "later" });
    expect(updated?.updatedAt).toBe(35);
    expect(next.workspace.updatedAt).toBe(35);
  });

  it("normalizes legacy roadmap horizon labels when a card is moved", () => {
    const current = baseState();
    current.entities[0].fields.horizon = "H2";

    const next = setEntityHorizon(current, "feature-1", "next", 36);

    expect(next.entities[0].fields.horizon).toBe("next");
    expect(next.entities[0].updatedAt).toBe(36);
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

  it("edits inline spec polls and keeps one vote per unique viewer", () => {
    const withPoll = addSpecPoll(baseState(), "feature-1", 200);
    const createdEntity = withPoll.entities.find((entity) => entity.id === "feature-1");
    const pollId = createdEntity?.polls?.[0].id ?? "";
    const firstOptionId = createdEntity?.polls?.[0].options[0]?.id ?? "";
    const secondOptionId = createdEntity?.polls?.[0].options[1]?.id ?? "";

    expect(createdEntity?.polls?.[0]).toMatchObject({
      question: "What should readers vote on?",
      options: [
        { label: "Option 1" },
        { label: "Option 2" },
      ],
      votes: [],
    });

    const editedQuestion = patchSpecPollQuestion(withPoll, "feature-1", pollId, "Which launch shape is clearer?", 210);
    const editedFirst = patchSpecPollOption(editedQuestion, "feature-1", pollId, firstOptionId, "Meter events first", 220);
    const withThird = addSpecPollOption(editedFirst, "feature-1", pollId, 230);
    const thirdOptionId = withThird.entities.find((entity) => entity.id === "feature-1")?.polls?.[0].options[2]?.id ?? "";
    const editedThird = patchSpecPollOption(withThird, "feature-1", pollId, thirdOptionId, "Invoice preview first", 240);
    const withoutSecond = removeSpecPollOption(editedThird, "feature-1", pollId, secondOptionId, 250);
    const firstVote = voteSpecPoll(withoutSecond, "feature-1", pollId, firstOptionId, "viewer-1", 260);
    const blockedSecondVote = voteSpecPoll(firstVote, "feature-1", pollId, thirdOptionId, "viewer-1", 270);

    const poll = blockedSecondVote.entities.find((entity) => entity.id === "feature-1")?.polls?.[0];
    expect(poll?.question).toBe("Which launch shape is clearer?");
    expect(poll?.options.map((option) => option.label)).toEqual(["Meter events first", "Invoice preview first"]);
    expect(poll?.votes).toEqual([
      { viewerId: "viewer-1", optionId: firstOptionId, votedAt: 260 },
    ]);
    expect(blockedSecondVote.workspace.updatedAt).toBe(260);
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

    const next = removeEntity(linked, "feature-1", 70);

    expect(next.entities.map((entity) => entity.id)).toEqual(["goal-1"]);
    expect(next.relations).toEqual([]);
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
      options: ["Enterprise", "Mid-market", "Startup"],
      defaultValue: "Enterprise",
    }, 120);

    expect(next.schema.fields[0]).toMatchObject({
      key: "market",
      type: "select",
      options: ["Enterprise", "Mid-market", "Startup"],
      defaultValue: "Enterprise",
    });
    expect(next.entities.every((entity) => entity.fields.market === "Enterprise")).toBe(true);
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
