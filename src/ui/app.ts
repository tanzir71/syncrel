import type { SyncrelStore } from "../data/syncrel-store";
import type { FrameworkId, SyncrelState } from "../domain/types";
import { renderFeedbackPanel } from "./feedback-panel";
import { renderSpatialMap, CARD_ANCHOR_X, CARD_ANCHOR_Y } from "./spatial-map";
import { renderSpecEditor } from "./spec-editor";
import { renderStructuralGrid } from "./structural-grid";
import { renderUtilityDock } from "./dialogs";
import { escapeHtml, selectedEntity } from "./render-utils";

let docTimer: number | null = null;
const DRAG_THRESHOLD = 3;
const SVG_NS = "http://www.w3.org/2000/svg";

export const mountApp = (root: HTMLElement, store: SyncrelStore): void => {
  const render = (state: SyncrelState) => {
    // Preserve caret/focus across full re-renders so typing in the spec doc or
    // a grid cell is never interrupted by an incoming state update.
    const focus = captureFocus(root);
    root.innerHTML = renderApp(state);
    wireApp(root, store, state);
    restoreFocus(root, focus);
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
        <button class="rail-button is-active" title="Strategy" aria-label="Strategy">◇</button>
        <button class="rail-button" title="Survey" aria-label="Survey">↗</button>
        <button class="rail-button" title="Export" aria-label="Export">⎋</button>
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
  // Grid rows select on click, but never when the click lands on an editable
  // control (so focusing a cell to type does not trigger a re-render), and only
  // when the selection actually changes.
  root.querySelectorAll<HTMLElement>("[data-row-id]").forEach((element) => {
    element.addEventListener("click", (event) => {
      if (event.target instanceof HTMLElement && event.target.closest("input, select, textarea, button, label")) {
        return;
      }
      const id = element.dataset.rowId ?? null;
      if (id && id !== store.getState().workspace.selectedEntityId) store.select(id);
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

  wireMap(root, store);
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

// ---------------------------------------------------------------------------
// Spatial map interactions: drag-to-arrange and drag-to-connect.
// ---------------------------------------------------------------------------

const wireMap = (root: HTMLElement, store: SyncrelStore): void => {
  const surface = root.querySelector<HTMLElement>("[data-map-surface]");
  root.querySelectorAll<HTMLElement>("[data-card-id]").forEach((card) => {
    card.addEventListener("pointerdown", (event) => {
      if (!(event.target instanceof HTMLElement)) return;
      const id = card.dataset.cardId;
      if (!id) return;
      if (event.target.closest("[data-connect-handle]")) {
        event.preventDefault();
        event.stopPropagation();
        startConnect(root, store, surface, id, event);
      } else {
        startMove(store, card, id, event);
      }
    });
  });
};

const startMove = (store: SyncrelStore, card: HTMLElement, id: string, event: PointerEvent): void => {
  event.preventDefault();
  const startX = event.clientX;
  const startY = event.clientY;
  const entity = store.getState().entities.find((item) => item.id === id);
  if (!entity) return;
  const origin = { ...entity.position };
  let moved = false;

  try {
    card.setPointerCapture(event.pointerId);
  } catch {
    /* pointer capture is best-effort */
  }

  const move = (moveEvent: PointerEvent) => {
    const dx = moveEvent.clientX - startX;
    const dy = moveEvent.clientY - startY;
    if (!moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    moved = true;
    card.classList.add("is-dragging");
    card.style.left = `${Math.max(8, origin.x + dx)}px`;
    card.style.top = `${Math.max(8, origin.y + dy)}px`;
  };

  const finish = (upEvent: PointerEvent) => {
    card.removeEventListener("pointermove", move);
    card.removeEventListener("pointerup", finish);
    card.removeEventListener("pointercancel", finish);
    card.classList.remove("is-dragging");
    try {
      card.releasePointerCapture(upEvent.pointerId);
    } catch {
      /* ignore */
    }
    if (moved) {
      store.moveEntity(id, {
        x: Math.max(8, origin.x + upEvent.clientX - startX),
        y: Math.max(8, origin.y + upEvent.clientY - startY),
      });
    } else if (id !== store.getState().workspace.selectedEntityId) {
      store.select(id);
    }
  };

  card.addEventListener("pointermove", move);
  card.addEventListener("pointerup", finish);
  card.addEventListener("pointercancel", finish);
};

const startConnect = (
  root: HTMLElement,
  store: SyncrelStore,
  surface: HTMLElement | null,
  fromId: string,
  event: PointerEvent,
): void => {
  const svg = root.querySelector<SVGSVGElement>(".map-links");
  const entity = store.getState().entities.find((item) => item.id === fromId);
  if (!svg || !surface || !entity) return;

  const x1 = entity.position.x + CARD_ANCHOR_X;
  const y1 = entity.position.y + CARD_ANCHOR_Y;
  const line = document.createElementNS(SVG_NS, "line");
  line.setAttribute("class", "map-temp-link");
  line.setAttribute("x1", String(x1));
  line.setAttribute("y1", String(y1));
  line.setAttribute("x2", String(x1));
  line.setAttribute("y2", String(y1));
  svg.appendChild(line);

  let target: HTMLElement | null = null;

  const move = (moveEvent: PointerEvent) => {
    const rect = surface.getBoundingClientRect();
    line.setAttribute("x2", String(moveEvent.clientX - rect.left + surface.scrollLeft));
    line.setAttribute("y2", String(moveEvent.clientY - rect.top + surface.scrollTop));

    const under = document.elementFromPoint(moveEvent.clientX, moveEvent.clientY);
    const overCard = under instanceof HTMLElement ? under.closest<HTMLElement>("[data-card-id]") : null;
    const next = overCard && overCard.dataset.cardId !== fromId ? overCard : null;
    if (next !== target) {
      target?.classList.remove("is-link-target");
      target = next;
      target?.classList.add("is-link-target");
    }
  };

  const finish = () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", finish);
    window.removeEventListener("pointercancel", finish);
    line.remove();
    const toId = target?.dataset.cardId ?? null;
    target?.classList.remove("is-link-target");
    if (toId && toId !== fromId) {
      const type = root.querySelector<HTMLSelectElement>("[data-link-type]")?.value ?? "drives";
      store.linkEntities({
        fromId,
        toId,
        type,
        label: type === "blocked-by" ? "blocked by" : type,
      });
    }
  };

  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", finish);
  window.addEventListener("pointercancel", finish);
};

// ---------------------------------------------------------------------------
// Focus preservation across full re-renders.
// ---------------------------------------------------------------------------

interface FocusSnapshot {
  selector: string;
  start: number | null;
  end: number | null;
  scrollTop: number;
}

const cssAttr = (value: string): string => value.replace(/["\\]/g, "\\$&");

const focusSelector = (element: HTMLElement): string | null => {
  const data = element.dataset;
  if (data.specDoc !== undefined) return `[data-spec-doc="${cssAttr(data.specDoc)}"]`;
  if (data.specTitle !== undefined) return `[data-spec-title="${cssAttr(data.specTitle)}"]`;
  if (data.gridName !== undefined) return `[data-grid-name="${cssAttr(data.gridName)}"]`;
  if (data.fieldKey !== undefined && data.fieldEntity !== undefined) {
    return `[data-field-entity="${cssAttr(data.fieldEntity)}"][data-field-key="${cssAttr(data.fieldKey)}"]`;
  }
  if (data.surveyAudience !== undefined) return "[data-survey-audience]";
  if (data.utilityOutput !== undefined) return "[data-utility-output]";
  if (data.voteImport !== undefined) return "[data-vote-import]";
  const named = element.getAttribute("name");
  if (named) return `[name="${cssAttr(named)}"]`;
  return null;
};

const captureFocus = (root: HTMLElement): FocusSnapshot | null => {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement) || !root.contains(active)) return null;
  const selector = focusSelector(active);
  if (!selector) return null;
  const snapshot: FocusSnapshot = { selector, start: null, end: null, scrollTop: 0 };
  if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) {
    try {
      snapshot.start = active.selectionStart;
      snapshot.end = active.selectionEnd;
    } catch {
      /* some input types disallow selection access */
    }
    snapshot.scrollTop = active.scrollTop;
  }
  return snapshot;
};

const restoreFocus = (root: HTMLElement, snapshot: FocusSnapshot | null): void => {
  if (!snapshot) return;
  const element = root.querySelector<HTMLElement>(snapshot.selector);
  if (!element) return;
  element.focus({ preventScroll: true });
  if ((element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) && snapshot.start !== null) {
    try {
      element.setSelectionRange(snapshot.start, snapshot.end ?? snapshot.start);
    } catch {
      /* ignore */
    }
    element.scrollTop = snapshot.scrollTop;
  }
};
