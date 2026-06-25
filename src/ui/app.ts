import type { SyncrelStore } from "../data/syncrel-store";
import type { FrameworkId, SyncrelState } from "../domain/types";
import { renderFeedbackPanel } from "./feedback-panel";
import { renderSpatialMap } from "./spatial-map";
import { renderSpecEditor } from "./spec-editor";
import { renderStructuralGrid } from "./structural-grid";
import { renderUtilityDock } from "./dialogs";
import { escapeHtml, selectedEntity } from "./render-utils";

let docTimer: number | null = null;

export const mountApp = (root: HTMLElement, store: SyncrelStore): void => {
  let lastState = store.getState();
  const render = (state: SyncrelState) => {
    lastState = state;
    root.innerHTML = renderApp(state);
    wireApp(root, store, state);
  };

  store.subscribe(render);

  window.addEventListener("beforeunload", () => store.destroy(), { once: true });
};

const renderApp = (state: SyncrelState): string => {
  const selected = selectedEntity(state);
  return `
    <main class="app-shell">
      <nav class="rail" aria-label="Workspace navigation">
        <div class="brand-mark">S</div>
        <button class="rail-button is-active" title="Strategy">◇</button>
        <button class="rail-button" title="Survey">↗</button>
        <button class="rail-button" title="Export">⎋</button>
      </nav>
      <section class="main-stage">
        <header class="command-bar">
          <div class="workspace-title">
            <strong>Syncrel</strong>
            <span>${escapeHtml(state.workspace.name)}</span>
            <code>?room=${escapeHtml(state.workspace.room)}</code>
          </div>
          <div class="framework-switcher">
            ${frameworkButton("rice", "RICE", state.workspace.activeFramework)}
            ${frameworkButton("story-map", "Story Map", state.workspace.activeFramework)}
            ${frameworkButton("revenue", "Revenue", state.workspace.activeFramework)}
          </div>
          <div class="selection-readout">
            <span>${escapeHtml(selected?.type ?? "entity")}</span>
            <strong>${escapeHtml(selected?.name ?? "No selection")}</strong>
          </div>
        </header>
        <div class="workbench">
          <div class="left-stack">
            ${renderSpatialMap(state)}
            ${renderStructuralGrid(state)}
          </div>
          <div class="right-stack">
            ${renderSpecEditor(state)}
            ${renderUtilityDock(state)}
          </div>
          ${renderFeedbackPanel(state)}
        </div>
      </section>
    </main>
  `;
};

const frameworkButton = (id: FrameworkId, label: string, active: FrameworkId | null): string => `
  <button type="button" data-framework="${id}" class="${active === id ? "is-active" : ""}">${label}</button>
`;

const wireApp = (root: HTMLElement, store: SyncrelStore, state: SyncrelState): void => {
  root.querySelectorAll<HTMLElement>("[data-card-id], [data-row-id]").forEach((element) => {
    element.addEventListener("click", () => {
      const id = element.dataset.cardId ?? element.dataset.rowId ?? null;
      store.select(id);
    });
  });

  root.querySelectorAll<HTMLButtonElement>("[data-framework]").forEach((button) => {
    button.addEventListener("click", () => {
      store.applyFramework(button.dataset.framework as FrameworkId);
    });
  });

  root.querySelectorAll<HTMLInputElement>("[data-grid-name]").forEach((input) => {
    input.addEventListener("change", () => {
      store.patchEntity(input.dataset.gridName ?? "", { name: input.value });
    });
  });

  root.querySelectorAll<HTMLInputElement | HTMLSelectElement>("[data-field-key]").forEach((input) => {
    input.addEventListener("change", () => {
      const entityId = input.dataset.fieldEntity ?? "";
      const key = input.dataset.fieldKey ?? "";
      const value = input instanceof HTMLInputElement && input.type === "checkbox"
        ? input.checked
        : coerceValue(input.value);
      if (key === "status") {
        store.patchEntity(entityId, { fields: {}, name: undefined });
        const next = store.getState();
        store.setState({
          ...next,
          entities: next.entities.map((entity) => entity.id === entityId ? { ...entity, status: String(value) as typeof entity.status } : entity),
        });
        return;
      }
      store.patchEntity(entityId, { fields: { [key]: value } });
    });
  });

  root.querySelectorAll<HTMLInputElement>("[data-spec-title]").forEach((input) => {
    input.addEventListener("change", () => {
      store.patchEntity(input.dataset.specTitle ?? "", { name: input.value });
    });
  });

  root.querySelectorAll<HTMLTextAreaElement>("[data-spec-doc]").forEach((textarea) => {
    textarea.addEventListener("input", () => {
      if (docTimer) window.clearTimeout(docTimer);
      docTimer = window.setTimeout(() => {
        store.patchEntity(textarea.dataset.specDoc ?? "", { doc: textarea.value });
      }, 220);
    });
  });

  root.querySelector<HTMLFormElement>("[data-feedback-form]")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const selected = selectedEntity(state);
    if (!selected) return;
    const form = new FormData(event.currentTarget as HTMLFormElement);
    store.addFeedback({
      entityId: selected.id,
      client: String(form.get("client") ?? "Unknown client"),
      source: String(form.get("source") ?? "Meeting"),
      text: String(form.get("text") ?? ""),
      weight: Number(form.get("weight") ?? 3),
    });
  });

  root.querySelector<HTMLFormElement>("[data-connect-form]")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const selected = selectedEntity(state);
    if (!selected) return;
    const form = new FormData(event.currentTarget as HTMLFormElement);
    const targetId = String(form.get("targetId") ?? "");
    const type = String(form.get("type") ?? "drives");
    if (!targetId || targetId === selected.id) return;
    store.linkEntities({
      fromId: selected.id,
      toId: targetId,
      type,
      label: type === "blocked-by" ? "blocked by" : type,
    });
  });

  root.querySelector<HTMLButtonElement>("[data-generate-survey]")?.addEventListener("click", () => {
    const ids = checkedEntityIds(root, state);
    const audience = root.querySelector<HTMLInputElement>("[data-survey-audience]")?.value ?? "External council";
    writeUtility(root, `${window.location.origin}${window.location.pathname}vote.html?q=${store.createSurvey(ids, audience)}`);
  });

  root.querySelector<HTMLButtonElement>("[data-export-linear]")?.addEventListener("click", () => {
    writeUtility(root, store.exportLinear(checkedEntityIds(root, state)));
  });

  root.querySelector<HTMLButtonElement>("[data-import-votes]")?.addEventListener("click", () => {
    const raw = root.querySelector<HTMLTextAreaElement>("[data-vote-import]")?.value ?? "";
    if (!raw.trim()) return;
    store.importSurveyResponse(JSON.parse(raw));
  });

  wireDrag(root, store);
};

const checkedEntityIds = (root: HTMLElement, state: SyncrelState): string[] => {
  const checked = Array.from(root.querySelectorAll<HTMLInputElement>("[data-export-check]:checked")).map((input) => input.value);
  if (checked.length > 0) return checked;
  const selected = selectedEntity(state);
  return selected ? [selected.id] : state.entities.slice(0, 3).map((entity) => entity.id);
};

const writeUtility = (root: HTMLElement, value: string): void => {
  const output = root.querySelector<HTMLTextAreaElement>("[data-utility-output]");
  if (output) {
    output.value = value;
    output.focus();
    output.select();
  }
};

const coerceValue = (value: string): string | number => {
  const trimmed = value.trim();
  if (trimmed !== "" && Number.isFinite(Number(trimmed))) return Number(trimmed);
  return value;
};

const wireDrag = (root: HTMLElement, store: SyncrelStore): void => {
  root.querySelectorAll<HTMLElement>("[data-card-id]").forEach((card) => {
    card.addEventListener("pointerdown", (event) => {
      if (!(event.target instanceof HTMLElement)) return;
      const id = card.dataset.cardId;
      if (!id) return;
      event.preventDefault();
      store.select(id);
      const startX = event.clientX;
      const startY = event.clientY;
      const entity = store.getState().entities.find((item) => item.id === id);
      if (!entity) return;
      const origin = { ...entity.position };

      const move = (moveEvent: PointerEvent) => {
        const next = {
          x: Math.max(24, origin.x + moveEvent.clientX - startX),
          y: Math.max(24, origin.y + moveEvent.clientY - startY),
        };
        card.style.left = `${next.x}px`;
        card.style.top = `${next.y}px`;
      };

      const up = (upEvent: PointerEvent) => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        store.moveEntity(id, {
          x: Math.max(24, origin.x + upEvent.clientX - startX),
          y: Math.max(24, origin.y + upEvent.clientY - startY),
        });
      };

      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
    });
  });
};
