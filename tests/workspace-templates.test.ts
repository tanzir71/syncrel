import { describe, expect, it } from "vitest";
import {
  createWorkspaceTemplateState,
  workspaceTemplateIdFromUrl,
  workspaceTemplateUrl,
  workspaceTemplates,
} from "../src/domain/workspace-templates";
import { visibleFrameworkEntities } from "../src/domain/framework-scope";

describe("workspace templates", () => {
  it("creates seeded workspaces with the intended active framework", () => {
    expect(workspaceTemplates.map((template) => template.id)).toEqual([
      "feature-prioritization",
      "story-map",
      "revenue-expansion",
    ]);

    for (const template of workspaceTemplates) {
      const state = createWorkspaceTemplateState(template.id, `${template.id}-room`, 500);
      const visible = visibleFrameworkEntities(state);

      expect(state.workspace.room).toBe(`${template.id}-room`);
      expect(state.workspace.name).toBe(template.workspaceName);
      expect(state.workspace.activeFramework).toBe(template.frameworkId);
      expect(state.workspace.enabledFrameworks).toContain(template.frameworkId);
      expect(visible.length).toBeGreaterThanOrEqual(5);
      expect(visible.every((entity) => entity.fields.frameworkCanvas === template.frameworkId)).toBe(true);
    }
  });

  it("builds and reads template URLs without accepting unknown ids", () => {
    expect(workspaceTemplateUrl("story-map", "syncrel-story-room"))
      .toBe("?room=syncrel-story-room&template=story-map");
    expect(workspaceTemplateIdFromUrl("https://example.test/?room=x&template=revenue-expansion"))
      .toBe("revenue-expansion");
    expect(workspaceTemplateIdFromUrl("https://example.test/?room=x&template=unknown"))
      .toBeNull();
  });
});
