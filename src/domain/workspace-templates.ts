import { FrameworkManager } from "./framework-manager";
import { createWorkspaceRoomId } from "./share";
import type { FrameworkId, SyncrelState } from "./types";

export type WorkspaceTemplateId = "feature-prioritization" | "story-map" | "revenue-expansion";

export interface WorkspaceTemplate {
  id: WorkspaceTemplateId;
  label: string;
  workspaceName: string;
  description: string;
  frameworkId: FrameworkId;
}

export const workspaceTemplates: WorkspaceTemplate[] = [
  {
    id: "feature-prioritization",
    label: "Feature prioritization",
    workspaceName: "Feature Prioritization",
    description: "RICE scoring canvas for comparing product bets.",
    frameworkId: "rice",
  },
  {
    id: "story-map",
    label: "Story map",
    workspaceName: "Story Map",
    description: "Journey lanes and release slices for planning scope.",
    frameworkId: "story-map",
  },
  {
    id: "revenue-expansion",
    label: "Revenue-expansion review",
    workspaceName: "Revenue-Expansion Review",
    description: "Pipeline-weighted opportunity review for enterprise growth.",
    frameworkId: "revenue",
  },
];

const workspaceTemplateById = new Map(workspaceTemplates.map((template) => [template.id, template]));

export const workspaceTemplate = (id: WorkspaceTemplateId): WorkspaceTemplate => (
  workspaceTemplateById.get(id) ?? workspaceTemplates[0]
);

export const normalizeWorkspaceTemplateId = (value: string | null | undefined): WorkspaceTemplateId | null => (
  workspaceTemplateById.has(value as WorkspaceTemplateId) ? value as WorkspaceTemplateId : null
);

export const workspaceTemplateIdFromUrl = (href = window.location.href): WorkspaceTemplateId | null => {
  const url = new URL(href);
  return normalizeWorkspaceTemplateId(url.searchParams.get("template"));
};

export const workspaceTemplateUrl = (
  templateId: WorkspaceTemplateId,
  room = createWorkspaceRoomId(),
): string => (
  `?room=${encodeURIComponent(room)}&template=${encodeURIComponent(templateId)}`
);

export const createWorkspaceTemplateState = (
  templateId: WorkspaceTemplateId,
  room = createWorkspaceRoomId(),
  now = Date.now(),
): SyncrelState => {
  const template = workspaceTemplate(templateId);
  const base: SyncrelState = {
    version: 1,
    workspace: {
      id: `workspace-${room}`,
      name: template.workspaceName,
      room,
      activeFramework: null,
      enabledFrameworks: [],
      frameworkWelcomeSeen: [template.frameworkId],
      selectedEntityId: null,
      selectedRelationId: null,
      updatedAt: now,
    },
    entities: [],
    relations: [],
    schema: {
      fields: [],
      relationTypes: [],
    },
  };
  const state = new FrameworkManager().applyTemplate(base, template.frameworkId);
  return {
    ...state,
    workspace: {
      ...state.workspace,
      id: `workspace-${room}`,
      name: template.workspaceName,
      room,
      frameworkWelcomeSeen: Array.from(new Set([
        ...(state.workspace.frameworkWelcomeSeen ?? []),
        template.frameworkId,
      ])),
      updatedAt: now,
    },
  };
};
