import { describe, expect, it } from "vitest";
import { createSurveyToken, decodeSurveyToken, mergeSurveyResponse } from "../src/domain/survey";
import { exportLinearIssues } from "../src/domain/linear-exporter";
import type { SyncrelEntity, SyncrelState } from "../src/domain/types";

const entity = (id: string, name: string, fields: Record<string, unknown> = {}): SyncrelEntity => ({
  id,
  type: "feature",
  name,
  status: "active",
  fields,
  doc: `# ${name}\n\n## Overview\nShip ${name}.`,
  position: { x: 0, y: 0 },
  createdAt: 1,
  updatedAt: 1,
});

const baseState = (): SyncrelState => ({
  version: 1,
  workspace: {
    id: "workspace-1",
    name: "Acme Product Strategy",
    room: "acme-strategy",
    activeFramework: "rice",
    selectedEntityId: "f1",
    updatedAt: 1,
  },
  entities: [
    entity("f1", "Usage-based billing", { riceScore: 800, priority: "High" }),
    entity("f2", "Webhook access", { riceScore: 120, priority: "Medium" }),
  ],
  relations: [],
  feedback: [],
  votes: [],
  schema: {
    fields: [],
    relationTypes: [],
  },
});

describe("survey tokens", () => {
  it("compresses a feature list into a URL-safe token and decodes it", () => {
    const token = createSurveyToken(baseState(), ["f1", "f2"], {
      audience: "Saudi enterprise council",
      expiresAt: 2000,
    });

    expect(token).not.toContain(" ");
    const decoded = decodeSurveyToken(token);
    expect(decoded.workspaceName).toBe("Acme Product Strategy");
    expect(decoded.features.map((feature) => feature.name)).toEqual(["Usage-based billing", "Webhook access"]);
    expect(decoded.audience).toBe("Saudi enterprise council");
  });

  it("merges returned survey votes into entity vote totals", () => {
    const next = mergeSurveyResponse(baseState(), {
      respondent: "Aramco PMO",
      receivedAt: 3000,
      votes: [
        { entityId: "f1", score: 5, note: "Critical for expansion" },
        { entityId: "f2", score: 2, note: "Later" },
      ],
    });

    expect(next.votes).toHaveLength(2);
    expect(next.entities.find((item) => item.id === "f1")?.fields.priorityVotes).toBe(5);
    expect(next.entities.find((item) => item.id === "f2")?.fields.priorityVotes).toBe(2);
  });
});

describe("Linear exporter", () => {
  it("exports selected entities as Linear-ready JSON issues", () => {
    const payload = exportLinearIssues(baseState(), ["f1", "f2"]);

    expect(payload).toEqual([
      {
        title: "Usage-based billing",
        description: "# Usage-based billing\n\n## Overview\nShip Usage-based billing.",
        priority: 1,
        labels: ["Syncrel", "High"],
        metadata: {
          syncrelEntityId: "f1",
          framework: "rice",
          riceScore: 800,
        },
      },
      {
        title: "Webhook access",
        description: "# Webhook access\n\n## Overview\nShip Webhook access.",
        priority: 3,
        labels: ["Syncrel", "Medium"],
        metadata: {
          syncrelEntityId: "f2",
          framework: "rice",
          riceScore: 120,
        },
      },
    ]);
  });
});
