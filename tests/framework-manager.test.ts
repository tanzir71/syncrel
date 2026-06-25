import { describe, expect, it } from "vitest";
import { visibleFrameworkEntities } from "../src/domain/framework-scope";
import { enabledFrameworks, frameworkCatalog, FrameworkManager } from "../src/domain/framework-manager";
import type { SyncrelEntity, SyncrelState } from "../src/domain/types";

const feature = (overrides: Partial<SyncrelEntity> = {}): SyncrelEntity => ({
  id: overrides.id ?? "feature-1",
  type: "feature",
  name: overrides.name ?? "Usage-based billing",
  status: "active",
  fields: {},
  doc: "",
  position: { x: 0, y: 0 },
  createdAt: 1,
  updatedAt: 1,
  ...overrides,
});

const state = (entities: SyncrelEntity[] = [feature()]): SyncrelState => ({
  version: 1,
  workspace: {
    id: "workspace-1",
    name: "Acme Product Strategy",
    room: "acme-strategy",
    activeFramework: null,
    selectedEntityId: null,
    updatedAt: 1,
  },
  entities,
  relations: [],
  schema: {
    fields: [],
    relationTypes: [],
  },
});

describe("FrameworkManager", () => {
  it("exposes an expanded predefined catalog and keeps a user-curated framework set", () => {
    const manager = new FrameworkManager();
    const next = manager.enableTemplate(state(), "kano");

    expect(frameworkCatalog.map((framework) => framework.id)).toEqual(
      expect.arrayContaining([
        "rice",
        "ice",
        "value-effort",
        "weighted-scoring",
        "wsjf",
        "cost-of-delay",
        "moscow",
        "kano",
        "opportunity-scoring",
        "eisenhower",
        "impact-effort",
        "buy-a-feature",
        "stack-ranking",
        "pie-pxl",
        "impact-mapping",
        "story-map",
        "opportunity-solution-tree",
        "jobs-to-be-done",
        "north-star",
        "okrs",
        "gist",
        "heart",
        "aarrr",
        "revenue",
        "now-next-later",
        "three-horizons",
        "lean-canvas",
        "value-proposition-canvas",
        "swot",
        "five-forces",
      ]),
    );
    expect(frameworkCatalog.length).toBeGreaterThanOrEqual(30);
    expect(enabledFrameworks(next).map((framework) => framework.id)).toContain("kano");
    expect(next.workspace.activeFramework).toBe("kano");
    expect(next.schema.fields.map((field) => field.key)).toEqual(
      expect.arrayContaining(["kanoCategory", "satisfaction", "dissatisfaction"]),
    );
  });

  it("keeps newly added framework canvases separate from the current framework", () => {
    const manager = new FrameworkManager();
    const rice = manager.applyTemplate(state([
      feature({ id: "feature-usage", name: "Usage-based billing", fields: { reach: 12000, impact: 2, confidence: 80, effort: 24 } }),
    ]), "rice");

    const next = manager.enableTemplate(rice, "kano");
    const riceEntities = next.entities.filter((entity) => entity.fields.frameworkCanvas === "rice");
    const kanoEntities = next.entities.filter((entity) => entity.fields.frameworkCanvas === "kano");

    expect(riceEntities.map((entity) => entity.name)).toEqual(["Usage-based billing"]);
    expect(kanoEntities.length).toBeGreaterThanOrEqual(5);
    expect(kanoEntities.map((entity) => entity.name)).not.toContain("Usage-based billing");
    expect(next.workspace.activeFramework).toBe("kano");
    expect(visibleFrameworkEntities(next).every((entity) => entity.fields.frameworkCanvas === "kano")).toBe(true);

    const backToRice = manager.applyTemplate(next, "rice");
    expect(visibleFrameworkEntities(backToRice).map((entity) => entity.name)).toEqual(["Usage-based billing"]);
  });

  it("seeds an impressive starter canvas once when a framework is newly added", () => {
    const manager = new FrameworkManager();
    const rice = manager.applyTemplate(state(), "rice");
    const next = manager.enableTemplate(rice, "kano");
    const starterNotes = next.entities.filter((entity) => (
      entity.fields.frameworkStarterFramework === "kano"
    ));

    expect(starterNotes.map((entity) => entity.name)).toEqual([
      "Kano outcome to protect",
      "Kano customer segment",
      "Kano must-have baseline",
      "Kano performance lever",
      "Kano delighter bet",
    ]);
    expect(starterNotes.map((entity) => entity.fields.frameworkStarterRole)).toEqual([
      "outcome",
      "segment",
      "baseline",
      "lever",
      "bet",
    ]);
    expect(starterNotes.map((entity) => entity.type)).toEqual(["goal", "actor", "feature", "feature", "deliverable"]);
    expect(starterNotes.every((entity) => entity.status === "active")).toBe(true);
    expect(starterNotes.every((entity) => entity.fields.frameworkCanvas === "kano")).toBe(true);
    expect(starterNotes[0].doc).toContain("How to use this starter canvas");
    expect(starterNotes[2].doc).toContain("Replace this sample with your real product idea.");
    expect(starterNotes[4].doc).toContain("Inline poll to add");
    expect(starterNotes[1].position.y).toBe(starterNotes[0].position.y);
    expect(starterNotes[2].position.y).toBeGreaterThan(starterNotes[1].position.y);

    const reapplied = manager.enableTemplate(next, "kano");
    expect(reapplied.entities.filter((entity) => (
      entity.fields.frameworkStarterFramework === "kano"
    ))).toHaveLength(5);
  });

  it("keeps RICE starter notes spread out after score-based positioning", () => {
    const manager = new FrameworkManager();
    const next = manager.applyTemplate(state([]), "rice");
    const starterNotes = next.entities.filter((entity) => (
      entity.fields.frameworkStarterFramework === "rice"
    ));

    expect(starterNotes).toHaveLength(5);
    const positions = starterNotes.map((entity) => `${Math.round(entity.position.x)}:${Math.round(entity.position.y)}`);
    expect(new Set(positions).size).toBe(starterNotes.length);

    for (let index = 0; index < starterNotes.length; index += 1) {
      for (let otherIndex = index + 1; otherIndex < starterNotes.length; otherIndex += 1) {
        const first = starterNotes[index];
        const second = starterNotes[otherIndex];
        const distance = Math.hypot(
          first.position.x - second.position.x,
          first.position.y - second.position.y,
        );
        expect(distance).toBeGreaterThanOrEqual(170);
      }
    }
  });

  it("injects RICE fields and computes scores from reach, impact, confidence, and effort", () => {
    const manager = new FrameworkManager();
    const next = manager.applyTemplate(state([
      feature({
        fields: {
          reach: 12000,
          impact: 2,
          confidence: 80,
          effort: 24,
        },
      }),
    ]), "rice");

    expect(next.workspace.activeFramework).toBe("rice");
    expect(next.schema.fields.map((field) => field.key)).toEqual(
      expect.arrayContaining(["reach", "impact", "confidence", "effort", "riceScore", "valueScore"]),
    );
    expect(next.entities[0].fields.riceScore).toBe(800);
    expect(next.entities[0].fields.valueScore).toBe(19200);
    expect(next.entities[0].position.x).toBeGreaterThan(200);
    expect(next.entities[0].position.y).toBeLessThan(500);
  });

  it("injects user story mapping metadata and lays cards by journey step and release slice", () => {
    const manager = new FrameworkManager();
    const next = manager.applyTemplate(state([
      feature({ id: "f1", fields: { backboneStep: "Discover", releaseSlice: "MVP" } }),
      feature({ id: "f2", fields: { backboneStep: "Configure", releaseSlice: "Release 1.1" } }),
    ]), "story-map");

    expect(next.schema.fields.map((field) => field.key)).toEqual(
      expect.arrayContaining(["persona", "backboneStep", "releaseSlice", "storyMapRank"]),
    );
    expect(next.entities[0].position.y).toBeLessThan(next.entities[1].position.y);
    expect(next.entities[0].doc).toContain("User Story");
  });

  it("spreads story-map cards across default journey lanes when no lane fields exist yet", () => {
    const manager = new FrameworkManager();
    const next = manager.applyTemplate(state([
      feature({ id: "f1" }),
      feature({ id: "f2" }),
      feature({ id: "f3" }),
      feature({ id: "f4" }),
    ]), "story-map");

    const positions = new Set(next.entities.map((entity) => `${entity.position.x}:${entity.position.y}`));

    expect(positions.size).toBe(next.entities.length);
    expect(next.entities.map((entity) => entity.fields.backboneStep)).toEqual(["Discover", "Evaluate", "Adopt", "Discover"]);
    expect(next.entities.map((entity) => entity.fields.releaseSlice)).toEqual(["MVP", "MVP", "MVP", "Release 1.1"]);
  });

  it("injects revenue fields and calculates weighted pipeline value from customer signal strength", () => {
    const manager = new FrameworkManager();
    const base = state([
      feature({ id: "feature-1", fields: { contractValue: 120000, clientUrgency: "High", impactScore: 5 } }),
      feature({ id: "feature-2", fields: { contractValue: 80000, clientUrgency: "Low", impactScore: 1 } }),
    ]);

    const next = manager.applyTemplate(base, "revenue");

    expect(next.schema.fields.map((field) => field.key)).toEqual(
      expect.arrayContaining(["contractValue", "clientUrgency", "enterpriseAccount", "atRiskAccount", "weightedPipelineValue"]),
    );
    expect(JSON.stringify(next.schema.fields)).not.toMatch(/saudi/i);
    expect(JSON.stringify(next.entities.map((entity) => entity.fields))).not.toMatch(/saudi/i);
    expect(next.entities[0].fields.weightedPipelineValue).toBe(720000);
    expect(next.entities[1].fields.weightedPipelineValue).toBe(80000);
    expect(next.entities[0].fields.weightedPipelineValue).toBeGreaterThan(next.entities[1].fields.weightedPipelineValue as number);
  });
});
