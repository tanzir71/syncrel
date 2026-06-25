import { describe, expect, it } from "vitest";
import { exportGridCsv, importGridCsv } from "../src/domain/csv";
import type { SyncrelEntity, SyncrelState } from "../src/domain/types";

const entity = (overrides: Partial<SyncrelEntity> = {}): SyncrelEntity => ({
  id: overrides.id ?? "feature-1",
  type: overrides.type ?? "feature",
  name: overrides.name ?? "Usage-based billing",
  status: overrides.status ?? "active",
  fields: overrides.fields ?? { reach: 1200, launchReady: true },
  doc: overrides.doc ?? "# Usage-based billing\nLine one, with comma\nLine \"two\"",
  position: overrides.position ?? { x: 100, y: 120 },
  createdAt: overrides.createdAt ?? 1,
  updatedAt: overrides.updatedAt ?? 1,
});

const state = (entities: SyncrelEntity[] = [entity()]): SyncrelState => ({
  version: 1,
  workspace: {
    id: "workspace-1",
    name: "Acme Product Strategy",
    room: "acme-strategy",
    activeFramework: null,
    selectedEntityId: entities[0]?.id ?? null,
    updatedAt: 1,
  },
  entities,
  relations: [],
  feedback: [],
  votes: [],
  schema: {
    fields: [
      { key: "reach", label: "Reach", type: "number" },
      { key: "launchReady", label: "Launch Ready", type: "boolean" },
    ],
    relationTypes: [],
  },
});

describe("grid CSV", () => {
  it("exports selected grid rows with stable headers and CSV escaping", () => {
    const csv = exportGridCsv(state(), ["feature-1"]);

    expect(csv.split("\n")[0]).toBe("id,type,name,status,doc,positionX,positionY,reach,launchReady");
    expect(csv).toContain("\"# Usage-based billing\nLine one, with comma\nLine \"\"two\"\"\"");
  });

  it("imports CSV rows as new entities with typed fields and inferred schema", () => {
    const csv = [
      "name,type,status,reach,launchReady,priority,doc,positionX,positionY",
      "\"Metered, billing\",feature,planned,42,true,High,\"# Metered\nLine two\",260,180",
    ].join("\n");

    const next = importGridCsv(state([]), csv, 200);

    expect(next.entities).toHaveLength(1);
    expect(next.entities[0]).toMatchObject({
      type: "feature",
      name: "Metered, billing",
      status: "planned",
      doc: "# Metered\nLine two",
      position: { x: 260, y: 180 },
    });
    expect(next.entities[0].fields).toMatchObject({
      reach: 42,
      launchReady: true,
      priority: "High",
    });
    expect(next.schema.fields.map((field) => field.key)).toEqual(
      expect.arrayContaining(["reach", "launchReady", "priority"]),
    );
    expect(next.workspace.selectedEntityId).toBe(next.entities[0].id);
  });
});
