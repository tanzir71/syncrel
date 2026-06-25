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

// The app renders a static shell once, then repaints only the regions whose
// HTML actually changed. This replaces the previous full innerHTML rebuild on
// every keystroke/drag — the single largest source of UI lag.
export const mountApp = (root: HTMLElement, store: SyncrelStore): void => {
  root.innerHTML = renderShell();

  const region = (name: string): HTMLElement => {
    const el = root.querySelector<HTMLElement>(`[data-region="${name}"]`);
    if (!el) throw new Error(`Missing region: ${name}`);
    return el;
  };
  const regions = {
    commandBar: region("commandBar"),
    map: region("map"),
    grid: region("grid"),
    spec: region("spec"),
    utility: region("utility"),
    feedback: region("feedback"),
  };
  const signature: Record<string, string> = {};

  const render = (state: SyncrelState) => {
    paint(regions.commandBar, "commandBar", renderCommandBar(state), signature);
    paint(regions.map, "map", renderSpatialMap(state), signature);
    paint(regions.grid, "grid", renderStructuralGrid(state), signature);
    paint(regions.spec, "spec", renderSpecEditor(state), signature);
    paint(regions.utility, "utility", renderUtilityDock(state), signature);
    paint(regions.feedback, "feedback", renderFeedbackPanel(state), signature);
  };

  wireEvents(root, store);
  store.subscribe(render);

  window.addEventListener("beforeunload", () => store.destroy(), { once: true });
};

// Only a *text-editing* control holding focus blocks a repaint, so a caret is
// never wiped mid-keystroke. Buttons, selects and checkboxes repaint freely.
const holdsTextFocus = (el: HTMLElement): boolean => {
  const active = document.activeElement;
  return (
    active instanceof HTMLElement &&
    el.contains(active) &&
    active.matches("textarea, input:not([type=checkbox]):not([type=radio])")
  );
};

const paint = (el: HTMLElement, key: string, html: string, signature: Record<string, string>): void => {
  if (signature[key] === html) return; // region unchanged — skip all DOM work
  if (holdsTextFocus(el)) return; // don't clobber the field being typed in
  signature[key] = html;
  el.innerHTML = html;
};

const renderShell = (): string => `
  <main class="app-shell">
    <nav class="rail" aria-label="Workspace navigation">
      <div class="brand-mark">S</div>
      <button class="rail-button is-active" title="Strategy" aria-label="Strategy">◇</button>
      <button class="rail-button" title="Survey" aria-label="Survey">↗</button>
      <button class="rail-button" title="Export" aria-label="Export">⎋</button>
    </nav>
    <section class="main-stage">
      <header class="command-bar" data-region="commandBar"></header>
      <div class="workbench">
        <div class="left-stack">
          <div class="region" data-region="map"></div>
          <div class="region" data-region="grid"></div>
        </div>
        <div class="right-stack">
          <div class="region" data-region="spec"></div>
          <div class="region" data-region="utility"></div>
        </div>
        <div class="region" data-region="feedback"></div>
      </div>
    </section>
  </main>
`;

const renderCommandBar = (state: SyncrelState): string => {
  const selected = selectedEntity(state);
  return `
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
  `;
};

const frameworkButton = (id: FrameworkId, label: string, active: FrameworkId | null): string => `
  <button type="button" data-framework="${id}" class="${active === id ? "is-active" : ""}">${label}</button>
`;

// ---------------------------------------------------------------------------
// Event delegation: listeners are attached once to the root and survive region
// repaints, so we never re-bind handlers after a render.
// ---------------------------------------------------------------------------

const wireEvents = (root: HTMLElement, store: SyncrelStore): void => {
  root.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;

    const framework = target.closest<HTMLElement>("[data-framework]");
    if (framework) {
      store.applyFramework(framework.dataset.framework as FrameworkId);
      return;
    }

    if (target.closest("[data-generate-survey]")) {
      const state = store.getState();
      const ids = checkedEntityIds(root, state);
      const audience = root.querySelector<HTMLInputElement>("[data-survey-audience]")?.value ?? "External council";
      writeUtility(root, `${window.location.origin}${window.location.pathname}vote.html?q=${store.createSurvey(ids, audience)}`);
      return;
    }

    if (target.closest("[data-export-linear]")) {
      writeUtility(root, store.exportLinear(checkedEntityIds(root, store.getState())));
      return;
    }

    if (target.closest("[data-import-votes]")) {
      const raw = root.querySelector<HTMLTextAreaElement>("[data-vote-import]")?.value ?? "";
      if (!raw.trim()) return;
      try {
        store.importSurveyResponse(JSON.parse(raw));
      } catch {
        /* ignore malformed vote JSON */
      }
      return;
    }

    const row = target.closest<HTMLElement>("[data-row-id]");
    if (row && !target.closest("input, select, textarea, button, label")) {
      const id = row.dataset.rowId ?? null;
      if (id && id !== store.getState().workspace.selectedEntityId) store.select(id);
    }
  });

  root.addEventListener("change", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;

    if (target instanceof HTMLTextAreaElement && target.dataset.specDoc !== undefined) {
      if (docTimer) {
        window.clearTimeout(docTimer);
        docTimer = null;
      }
      store.patchEntity(target.dataset.specDoc, { doc: target.value });
      return;
    }

    if (target instanceof HTMLInputElement && target.dataset.gridName !== undefined) {
      store.patchEntity(target.dataset.gridName, { name: target.value });
      return;
    }

    if (target instanceof HTMLInputElement && target.dataset.specTitle !== undefined) {
      store.patchEntity(target.dataset.specTitle, { name: target.value });
      return;
    }

    if (
      (target instanceof HTMLInputElement || target instanceof HTMLSelectElement) &&
      target.dataset.fieldKey !== undefined
    ) {
      const entityId = target.dataset.fieldEntity ?? "";
      const key = target.dataset.fieldKey ?? "";
      const value = target instanceof HTMLInputElement && target.type === "checkbox"
        ? target.checked
        : coerceValue(target.value);
      if (key === "status") {
        const next = store.getState();
        store.setState({
          ...next,
          entities: next.entities.map((entity) => (
            entity.id === entityId ? { ...entity, status: String(value) as typeof entity.status } : entity
          )),
        });
        return;
      }
      store.patchEntity(entityId, { fields: { [key]: value } });
    }
  });

  root.addEventListener("input", (event) => {
    const target = event.target;
    if (target instanceof HTMLTextAreaElement && target.dataset.specDoc !== undefined) {
      const id = target.dataset.specDoc;
      const value = target.value;
      if (docTimer) window.clearTimeout(docTimer);
      docTimer = window.setTimeout(() => store.patchEntity(id, { doc: value }), 220);
    }
  });

  root.addEventListener("submit", (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;

    if (form.matches("[data-feedback-form]")) {
      event.preventDefault();
      const selected = selectedEntity(store.getState());
      if (!selected) return;
      const data = new FormData(form);
      store.addFeedback({
        entityId: selected.id,
        client: String(data.get("client") ?? "Unknown client"),
        source: String(data.get("source") ?? "Meeting"),
        text: String(data.get("text") ?? ""),
        weight: Number(data.get("weight") ?? 3),
      });
      return;
    }

    if (form.matches("[data-connect-form]")) {
      event.preventDefault();
      const selected = selectedEntity(store.getState());
      if (!selected) return;
      const data = new FormData(form);
      const targetId = String(data.get("targetId") ?? "");
      const type = String(data.get("type") ?? "drives");
      if (!targetId || targetId === selected.id) return;
      store.linkEntities({
        fromId: selected.id,
        toId: targetId,
        type,
        label: type === "blocked-by" ? "blocked by" : type,
      });
    }
  });

  root.addEventListener("pointerdown", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const card = target.closest<HTMLElement>("[data-card-id]");
    if (!card) return;
    const id = card.dataset.cardId;
    if (!id) return;
    const surface = root.querySelector<HTMLElement>("[data-map-surface]");
    if (target.closest("[data-connect-handle]")) {
      event.preventDefault();
      event.stopPropagation();
      startConnect(root, store, surface, id, event);
    } else {
      startMove(store, card, id, event);
    }
  });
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
