import {
  cloneState,
  numberField,
  stringField,
  type FrameworkId,
  type RelationType,
  type SchemaField,
  type SyncrelEntity,
  type SyncrelState,
} from "./types";

const riceFields: SchemaField[] = [
  { key: "reach", label: "Reach", type: "number", description: "Estimated users or accounts reached." },
  { key: "impact", label: "Impact", type: "number", description: "0.25, 0.5, 1, 2, or 3 impact multiplier." },
  { key: "confidence", label: "Confidence", type: "percent", description: "Confidence percentage from 0 to 100." },
  { key: "effort", label: "Effort", type: "number", description: "Person-weeks or equivalent sizing unit." },
  { key: "valueScore", label: "Value", type: "computed", readonly: true },
  { key: "riceScore", label: "RICE Score", type: "computed", readonly: true },
];

const storyMapFields: SchemaField[] = [
  { key: "persona", label: "User Persona", type: "text" },
  { key: "backboneStep", label: "Backbone Step", type: "text" },
  { key: "releaseSlice", label: "Release Slice", type: "select", options: ["MVP", "Release 1.1", "Future"] },
  { key: "storyMapRank", label: "Story Map Rank", type: "number" },
];

const revenueFields: SchemaField[] = [
  { key: "contractValue", label: "Contract Value", type: "currency" },
  { key: "clientUrgency", label: "Client Urgency", type: "select", options: ["High", "Medium", "Low"] },
  { key: "saudiEnterprise", label: "Saudi Enterprise", type: "boolean" },
  { key: "atRiskAccount", label: "At-Risk Account", type: "boolean" },
  { key: "weightedPipelineValue", label: "Weighted Pipeline Value", type: "computed", readonly: true },
];

const impactRelations: RelationType[] = [
  { key: "drives", label: "drives", inverseLabel: "driven by" },
  { key: "impacts", label: "impacts", inverseLabel: "impacted by" },
  { key: "resolved-by", label: "resolved by", inverseLabel: "resolves" },
  { key: "feedback-origin", label: "feedback origin", inverseLabel: "originates feedback" },
  { key: "blocked-by", label: "blocked by", inverseLabel: "blocks" },
];

export class FrameworkManager {
  applyTemplate(state: SyncrelState, templateId: FrameworkId): SyncrelState {
    if (templateId === "rice") return this.applyRice(state);
    if (templateId === "story-map") return this.applyStoryMap(state);
    return this.applyRevenue(state);
  }

  private applyRice(state: SyncrelState): SyncrelState {
    const next = this.withSchema(state, riceFields, impactRelations);
    const maxValue = Math.max(
      1,
      ...next.entities.map((entity) => {
        const reach = numberField(entity.fields, "reach");
        const impact = numberField(entity.fields, "impact", 1);
        const confidence = numberField(entity.fields, "confidence", 100) / 100;
        return reach * impact * confidence;
      }),
    );

    next.entities = next.entities.map((entity) => {
      if (entity.type !== "feature" && entity.type !== "deliverable") return entity;
      const reach = numberField(entity.fields, "reach");
      const impact = numberField(entity.fields, "impact", 1);
      const confidence = numberField(entity.fields, "confidence", 100) / 100;
      const effort = Math.max(1, numberField(entity.fields, "effort", 1));
      const valueScore = Math.round(reach * impact * confidence);
      const riceScore = Math.round((valueScore / effort) * 100) / 100;
      const effortRatio = Math.min(1, effort / 40);
      const valueRatio = Math.min(1, valueScore / maxValue);

      return {
        ...entity,
        fields: {
          ...entity.fields,
          reach,
          impact,
          confidence: Math.round(confidence * 100),
          effort,
          valueScore,
          riceScore,
        },
        position: {
          x: 180 + valueRatio * 560,
          y: 560 - effortRatio * 340,
        },
      };
    });

    return this.stamp(next, "rice");
  }

  private applyStoryMap(state: SyncrelState): SyncrelState {
    const next = this.withSchema(state, storyMapFields, impactRelations);
    const steps = unique(next.entities.map((entity) => stringField(entity.fields, "backboneStep", "Discover")));
    const releases = ["MVP", "Release 1.1", "Future"];

    next.entities = next.entities.map((entity, index) => {
      const step = stringField(entity.fields, "backboneStep", steps[index % steps.length] ?? "Discover");
      const release = stringField(entity.fields, "releaseSlice", releases[index % releases.length] ?? "MVP");
      const stepIndex = Math.max(0, steps.indexOf(step));
      const releaseIndex = Math.max(0, releases.indexOf(release));
      return {
        ...entity,
        fields: {
          persona: "Product manager",
          storyMapRank: index + 1,
          ...entity.fields,
          backboneStep: step,
          releaseSlice: release,
        },
        doc: entity.doc.trim()
          ? entity.doc
          : `# ${entity.name}\n\n## User Story\nAs a product team, we want ${entity.name.toLowerCase()} so customer value is visible across strategy, planning, and delivery.\n\n## Acceptance Notes\n- Linked to a journey step\n- Assigned to a release slice\n- Has a clear owner before handoff\n`,
        position: {
          x: 160 + stepIndex * 260,
          y: 180 + releaseIndex * 190,
        },
      };
    });

    return this.stamp(next, "story-map");
  }

  private applyRevenue(state: SyncrelState): SyncrelState {
    const next = this.withSchema(state, revenueFields, impactRelations);
    const feedbackWeights = new Map<string, number>();
    for (const item of next.feedback) {
      feedbackWeights.set(item.entityId, (feedbackWeights.get(item.entityId) ?? 0) + item.weight);
    }

    next.entities = next.entities.map((entity, index) => {
      const contractValue = numberField(entity.fields, "contractValue");
      const urgency = stringField(entity.fields, "clientUrgency", "Medium");
      const urgencyMultiplier = urgency === "High" ? 1.2 : 1;
      const feedbackWeight = Math.max(1, feedbackWeights.get(entity.id) ?? 1);
      const weightedPipelineValue = Math.round(contractValue * urgencyMultiplier * feedbackWeight);
      return {
        ...entity,
        fields: {
          saudiEnterprise: false,
          atRiskAccount: urgency === "High",
          ...entity.fields,
          contractValue,
          clientUrgency: urgency,
          weightedPipelineValue,
        },
        position: {
          x: 180 + (index % 3) * 280,
          y: 180 + Math.floor(index / 3) * 180,
        },
      };
    });

    next.entities.sort((a, b) => numberField(b.fields, "weightedPipelineValue") - numberField(a.fields, "weightedPipelineValue"));
    return this.stamp(next, "revenue");
  }

  private withSchema(state: SyncrelState, fields: SchemaField[], relationTypes: RelationType[]): SyncrelState {
    const next = cloneState(state);
    next.schema.fields = mergeFields(next.schema.fields, fields);
    next.schema.relationTypes = mergeRelations(next.schema.relationTypes, relationTypes);
    return next;
  }

  private stamp(state: SyncrelState, templateId: FrameworkId): SyncrelState {
    return {
      ...state,
      workspace: {
        ...state.workspace,
        activeFramework: templateId,
        updatedAt: Date.now(),
      },
    };
  }
}

const mergeFields = (existing: SchemaField[], incoming: SchemaField[]): SchemaField[] => {
  const map = new Map(existing.map((field) => [field.key, field]));
  for (const field of incoming) map.set(field.key, { ...map.get(field.key), ...field });
  return Array.from(map.values());
};

const mergeRelations = (existing: RelationType[], incoming: RelationType[]): RelationType[] => {
  const map = new Map(existing.map((relation) => [relation.key, relation]));
  for (const relation of incoming) map.set(relation.key, { ...map.get(relation.key), ...relation });
  return Array.from(map.values());
};

const unique = (values: string[]): string[] => {
  const seen = values.filter(Boolean);
  return seen.length ? Array.from(new Set(seen)) : ["Discover", "Evaluate", "Adopt"];
};
