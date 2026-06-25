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

export interface FrameworkTemplate {
  id: FrameworkId;
  label: string;
  shortLabel: string;
  description: string;
  fields: SchemaField[];
}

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

const opportunitySolutionFields: SchemaField[] = [
  { key: "desiredOutcome", label: "Desired Outcome", type: "text" },
  { key: "opportunity", label: "Opportunity", type: "text" },
  { key: "solutionBet", label: "Solution Bet", type: "text" },
  { key: "assumptionRisk", label: "Assumption Risk", type: "select", options: ["High", "Medium", "Low"] },
  { key: "evidenceStrength", label: "Evidence Strength", type: "select", options: ["Weak", "Moderate", "Strong"] },
];

const kanoFields: SchemaField[] = [
  { key: "kanoCategory", label: "Kano Category", type: "select", options: ["Must-have", "Performance", "Delighter", "Indifferent"] },
  { key: "satisfaction", label: "Satisfaction", type: "number" },
  { key: "dissatisfaction", label: "Dissatisfaction", type: "number" },
  { key: "kanoConfidence", label: "Kano Confidence", type: "percent" },
];

const jobsFields: SchemaField[] = [
  { key: "jobStatement", label: "Job Statement", type: "text" },
  { key: "situation", label: "Situation", type: "text" },
  { key: "motivation", label: "Motivation", type: "text" },
  { key: "expectedOutcome", label: "Expected Outcome", type: "text" },
];

const impactMapFields: SchemaField[] = [
  { key: "actor", label: "Actor", type: "text" },
  { key: "behaviorChange", label: "Behavior Change", type: "text" },
  { key: "impactMetric", label: "Impact Metric", type: "text" },
  { key: "deliverableConfidence", label: "Deliverable Confidence", type: "percent" },
];

const experimentFields: SchemaField[] = [
  { key: "hypothesis", label: "Hypothesis", type: "text" },
  { key: "experimentType", label: "Experiment Type", type: "select", options: ["Prototype", "Concierge", "A/B", "Interview"] },
  { key: "successMetric", label: "Success Metric", type: "text" },
  { key: "learningStatus", label: "Learning Status", type: "select", options: ["Queued", "Running", "Learned", "Stopped"] },
];

const impactRelations: RelationType[] = [
  { key: "drives", label: "drives", inverseLabel: "driven by" },
  { key: "impacts", label: "impacts", inverseLabel: "impacted by" },
  { key: "resolved-by", label: "resolved by", inverseLabel: "resolves" },
  { key: "feedback-origin", label: "feedback origin", inverseLabel: "originates feedback" },
  { key: "blocked-by", label: "blocked by", inverseLabel: "blocks" },
];

export const frameworkCatalog: FrameworkTemplate[] = [
  {
    id: "rice",
    label: "RICE scoring",
    shortLabel: "RICE",
    description: "Reach, impact, confidence, effort, and computed priority score.",
    fields: riceFields,
  },
  {
    id: "story-map",
    label: "User Story Map",
    shortLabel: "Story Map",
    description: "Persona, backbone step, release slice, and journey rank.",
    fields: storyMapFields,
  },
  {
    id: "revenue",
    label: "Revenue assignment",
    shortLabel: "Revenue",
    description: "Contract value, urgency, enterprise flags, and weighted pipeline.",
    fields: revenueFields,
  },
  {
    id: "opportunity-solution-tree",
    label: "Opportunity Solution Tree",
    shortLabel: "OST",
    description: "Outcomes, opportunities, solution bets, assumptions, and evidence.",
    fields: opportunitySolutionFields,
  },
  {
    id: "kano",
    label: "Kano model",
    shortLabel: "Kano",
    description: "Must-have, performance, delighter, and satisfaction signals.",
    fields: kanoFields,
  },
  {
    id: "jobs-to-be-done",
    label: "Jobs to be Done",
    shortLabel: "JTBD",
    description: "Job statement, situation, motivation, and expected outcome.",
    fields: jobsFields,
  },
  {
    id: "impact-mapping",
    label: "Impact mapping",
    shortLabel: "Impact",
    description: "Actors, behavior changes, impact metrics, and delivery confidence.",
    fields: impactMapFields,
  },
  {
    id: "experiment",
    label: "Experiment design",
    shortLabel: "Experiment",
    description: "Hypothesis, experiment type, success metric, and learning status.",
    fields: experimentFields,
  },
];

const frameworkById = new Map(frameworkCatalog.map((framework) => [framework.id, framework]));

export const frameworkTemplate = (id: FrameworkId): FrameworkTemplate => (
  frameworkById.get(id) ?? frameworkCatalog[0]
);

export const enabledFrameworks = (state: SyncrelState): FrameworkTemplate[] => {
  const ids: FrameworkId[] = state.workspace.enabledFrameworks?.length
    ? state.workspace.enabledFrameworks
    : state.workspace.activeFramework
      ? [state.workspace.activeFramework]
      : ["rice"];
  return uniqueFrameworkIds(ids).map((id) => frameworkTemplate(id));
};

export class FrameworkManager {
  applyTemplate(state: SyncrelState, templateId: FrameworkId): SyncrelState {
    if (templateId === "rice") return this.applyRice(state);
    if (templateId === "story-map") return this.applyStoryMap(state);
    if (templateId === "revenue") return this.applyRevenue(state);
    return this.applySchemaOnly(state, templateId);
  }

  enableTemplate(state: SyncrelState, templateId: FrameworkId): SyncrelState {
    return this.applyTemplate(state, templateId);
  }

  removeTemplate(state: SyncrelState, templateId: FrameworkId): SyncrelState {
    const next = cloneState(state);
    const remaining = uniqueFrameworkIds(
      (next.workspace.enabledFrameworks ?? []).filter((id) => id !== templateId),
    );
    const activeFramework = next.workspace.activeFramework === templateId
      ? remaining[0] ?? null
      : next.workspace.activeFramework;
    return {
      ...next,
      workspace: {
        ...next.workspace,
        activeFramework,
        enabledFrameworks: remaining,
        updatedAt: Date.now(),
      },
    };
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
    const configuredSteps = unique(next.entities.map((entity) => stringField(entity.fields, "backboneStep", "")));
    const steps = configuredSteps.length > 1 ? configuredSteps : ["Discover", "Evaluate", "Adopt"];
    const releases = ["MVP", "Release 1.1", "Future"];

    next.entities = next.entities.map((entity, index) => {
      const defaultStep = steps[index % steps.length] ?? "Discover";
      const defaultRelease = releases[Math.floor(index / steps.length) % releases.length] ?? "MVP";
      const step = stringField(entity.fields, "backboneStep", defaultStep);
      const release = stringField(entity.fields, "releaseSlice", defaultRelease);
      const stepIndex = Math.max(0, steps.indexOf(step));
      const releaseIndex = Math.max(0, releases.indexOf(release));
      const stackIndex = Math.floor(index / (steps.length * releases.length));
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
          x: 160 + stepIndex * 260 + stackIndex * 34,
          y: 180 + releaseIndex * 190 + stackIndex * 28,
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

  private applySchemaOnly(state: SyncrelState, templateId: FrameworkId): SyncrelState {
    const template = frameworkTemplate(templateId);
    const next = this.withSchema(state, template.fields, impactRelations);
    next.entities = next.entities.map((entity, index) => ({
      ...entity,
      fields: {
        ...defaultFields(templateId, index),
        ...entity.fields,
      },
    }));
    return this.stamp(next, templateId);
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
        enabledFrameworks: uniqueFrameworkIds([
          ...(state.workspace.enabledFrameworks ?? []),
          templateId,
        ]),
        updatedAt: Date.now(),
      },
    };
  }
}

const defaultFields = (templateId: FrameworkId, index: number): Record<string, unknown> => {
  if (templateId === "kano") {
    return {
      kanoCategory: ["Must-have", "Performance", "Delighter"][index % 3],
      satisfaction: 3,
      dissatisfaction: 2,
      kanoConfidence: 70,
    };
  }
  if (templateId === "opportunity-solution-tree") {
    return {
      desiredOutcome: "Increase customer value",
      opportunity: "Unmet customer need",
      solutionBet: "Candidate solution",
      assumptionRisk: "Medium",
      evidenceStrength: "Moderate",
    };
  }
  if (templateId === "jobs-to-be-done") {
    return {
      jobStatement: "When..., I want..., so I can...",
      situation: "Customer workflow",
      motivation: "Progress sought",
      expectedOutcome: "Measurable improvement",
    };
  }
  if (templateId === "impact-mapping") {
    return {
      actor: "Customer",
      behaviorChange: "Adopt the workflow",
      impactMetric: "Activation",
      deliverableConfidence: 70,
    };
  }
  if (templateId === "experiment") {
    return {
      hypothesis: "We believe this will improve the target metric.",
      experimentType: "Prototype",
      successMetric: "Validated learning",
      learningStatus: "Queued",
    };
  }
  return {};
};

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

const uniqueFrameworkIds = (ids: FrameworkId[]): FrameworkId[] => {
  const valid = ids.filter((id) => frameworkById.has(id));
  return Array.from(new Set(valid));
};
