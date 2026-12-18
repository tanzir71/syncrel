// The Spec lens (screen 04, Figma 18:1029): the spec of the chosen card as a document, with
// "On this page" and the other specs on the left, and on the right why the card exists, what
// it is linked to, and the files it lives in. The document is read-only; the agent writes it.

import { writeFrontmatter } from "../../format/frontmatter";
import { parseMarkdown } from "../../format/markdown";
import { DIAGRAM_KINDS, type DiagramKind } from "../../format/spec";
import { traceCard } from "../../model/trace";
import type { Card, PlanGraph, Spec } from "../../model/types";
import type { AppState } from "../../store/app-state";
import { linksOf, sourceLineOf, sourceWhen } from "../inspector/inspector";
import { isEditable } from "../shell/banner";
import { closeMenu, closeMenuWithin, toggleMenu } from "../shell/menu";
import { ENTITY_META } from "../ui/entity";
import { quote } from "../ui/entity-card";
import { glyph } from "../ui/glyph";
import { attrs, cx, esc } from "../ui/html";
import { icon } from "../ui/icons";
import { scoreChip } from "../ui/score";
import { statusBadge } from "../ui/status";
import type { DrawResult } from "./diagrams";
import { type OutlineEntry, specDocument } from "./markdown-html";

export interface SpecActions {
  /** Shows another card's spec. */
  select(id: string): void;
  /** Copies text; resolves whether it worked. */
  copyText(text: string): Promise<boolean>;
  /** Saves a file to the person's downloads. */
  download(name: string, text: string): void;
  /** Draws Mermaid text. Without it, diagrams show their text. */
  draw?(text: string): Promise<DrawResult>;
  /** Appends a diagram of a kind to a spec file; resolves whether it was saved. */
  addDiagram?(path: string, kind: DiagramKind): Promise<boolean>;
}

/** "Add a diagram" names each kind by what it shows (screen 17). */
export const DIAGRAM_CHOICES: Record<DiagramKind, { name: string; what: string }> = {
  flow: { name: "Flow", what: "Steps and decisions" },
  sequence: { name: "Sequence", what: "Who talks to whom, in order" },
  entity: { name: "Entity relationship", what: "What is stored and how it links" },
  state: { name: "State", what: "The states a thing moves through" },
  timeline: { name: "Timeline", what: "Work laid out over weeks" },
};

const addDiagramHtml = (): string =>
  `<div class="menu-anchor spec-add-diagram" data-edit>
    <button${attrs({
      type: "button",
      class: "spec-add",
      "data-spec-menu": "diagram",
      "aria-haspopup": "menu",
      "aria-expanded": "false",
      "aria-controls": "spec-diagram-menu",
    })}><span class="spec-add-plus" aria-hidden="true">+</span><span>Add a diagram</span></button>
    <div class="menu spec-diagram-menu" id="spec-diagram-menu" role="menu" aria-label="Add a diagram" hidden>${DIAGRAM_KINDS.map(
      (kind) =>
        `<button type="button" class="menu-item spec-diagram-choice" role="menuitem" data-add-diagram="${kind}"><span class="spec-choice-name">${esc(
          DIAGRAM_CHOICES[kind].name,
        )}</span> <span class="spec-choice-what">${esc(DIAGRAM_CHOICES[kind].what)}</span></button>`,
    ).join("")}</div>
  </div>`;

export interface SpecView {
  element: HTMLElement;
  update(state: AppState): void;
}

/** The card the lens shows: the selected one, else the first card with a spec file, else the first feature. */
export const specCardOf = (graph: PlanGraph, selected: string | null): Card | null => {
  const chosen = selected ? graph.cards.find((card) => card.id === selected) : undefined;
  if (chosen) return chosen;
  const hasFile = (card: Card) => card.spec !== null && graph.specs.some((spec) => spec.path === card.spec);
  return graph.cards.find(hasFile) ?? graph.cards.find((card) => card.type === "feature") ?? null;
};

/** The spec file a card points to, when it is in the folder. */
export const specOf = (graph: PlanGraph, card: Card): Spec | null =>
  (card.spec ? graph.specs.find((spec) => spec.path === card.spec) : undefined) ??
  graph.specs.find((spec) => spec.card === card.id) ??
  null;

/** The word beside another spec in the outline: Draft, Active, Done, Archived, Missing or Empty. */
export const specState = (graph: PlanGraph, card: Card): string => {
  const spec = specOf(graph, card);
  if (spec) return spec.status === "active" ? "Active" : spec.status === "done" ? "Done" : spec.status === "archived" ? "Archived" : "Draft";
  return card.spec ? "Missing" : "Empty";
};

/** The spec's file as it is on disk: frontmatter, then the body. */
export const specText = (spec: Spec): string =>
  spec.frontmatter ? `${writeFrontmatter(spec.frontmatter.entries.map((entry) => [entry.key, entry.value] as const)).join("\n")}\n${spec.body}` : spec.body;

const fileName = (path: string): string => path.slice(path.lastIndexOf("/") + 1);

// ---------- Left: on this page, other specs ----------

const outlineHtml = (entries: OutlineEntry[], current: string | null, card: Card, graph: PlanGraph): string => {
  const page = entries.length
    ? `<h2 class="spec-label" id="spec-page-label">On this page</h2>
      <ul class="spec-nav" aria-labelledby="spec-page-label">${entries
        .map(
          (entry) =>
            `<li><button${attrs({
              type: "button",
              class: cx("spec-nav-item", entry.id === current && "is-current"),
              "data-spec-jump": entry.id,
              "aria-current": entry.id === current ? "location" : undefined,
              title: entry.label,
            })}><span class="spec-nav-name">${esc(entry.label)}</span>${
              entry.count !== undefined ? `<span class="spec-nav-count"><span class="sr-only">, </span>${entry.count}<span class="sr-only"> votes</span></span>` : ""
            }</button></li>`,
        )
        .join("")}</ul>`
    : "";
  const others = graph.cards.filter((other) => other.id !== card.id && (other.type === "feature" || specOf(graph, other) !== null));
  const list = others.length
    ? `<h2 class="spec-label" id="spec-others-label">Other specs</h2>
      <ul class="spec-nav" aria-labelledby="spec-others-label">${others
        .map((other) => {
          const state = specState(graph, other);
          return `<li><button${attrs({ type: "button", class: "spec-nav-item spec-other", "data-select-card": other.id, title: other.label })}>${glyph(other.type, {
            size: 12,
          })}<span class="spec-nav-name">${esc(other.label)}</span><span class="spec-other-state"><span class="sr-only">, </span>${esc(state)}</span></button></li>`;
        })
        .join("")}</ul>`
    : "";
  return `${page}${page && list ? `<div class="spec-nav-gap"></div>` : ""}${list}`;
};

// ---------- Middle: the document ----------

const kicker = (card: Card, spec: Spec | null): string =>
  `<p class="spec-kicker"><span class="${cx("type-chip", `type-chip-${card.type}`)}">${glyph(card.type, { size: 12 })}<span>${esc(ENTITY_META[card.type].label)} spec</span></span> ${
    spec?.id ? `<span class="spec-id">${esc(spec.id)}</span>` : `<span class="spec-id">${esc(card.id)}</span>`
  }</p>`;

const metaHtml = (card: Card, spec: Spec | null, state: AppState, graph: PlanGraph): string => {
  const status = spec?.status ?? card.status;
  const score = graph.scores[card.id];
  const framework = graph.meta.framework && graph.meta.framework !== "none" ? graph.meta.framework : undefined;
  const source = sourceLineOf(card, graph, state.sync);
  const when = sourceWhen(source);
  const parts = [
    status ? statusBadge(status) : "",
    score ? scoreChip({ value: score.value, level: score.level, framework }) : "",
    source.author && when ? `<span class="spec-edited">${icon("history", { size: 12 })}<span>${esc(source.author)} edited ${esc(when)}</span></span>` : "",
  ].filter(Boolean);
  return parts.length ? `<div class="spec-meta">${parts.join(" ")}</div>` : "";
};

const noSpecHtml = (card: Card): string => {
  const name = esc(card.label);
  const text = card.spec
    ? `plan.md points to <span class="spec-path">${esc(card.spec)}</span>, but the file isn't in the folder yet.`
    : `Your agent writes specs in <span class="spec-path">.syncrel/specs/</span>, one file per card. Ask it to write one for ${name}. The card's spec column in plan.md then points to the file.`;
  return `<div class="spec-empty">
      <h2 class="spec-h2">${card.spec ? "The spec file is missing" : "No spec yet"}</h2>
      <p class="spec-p">${text}</p>
    </div>`;
};

// ---------- Right: why, links, files ----------

const chainHtml = (card: Card, graph: PlanGraph, hasSpec: boolean): string => {
  const byId = new Map(graph.cards.map((entry) => [entry.id, entry]));
  const steps = [...traceCard(graph, card.id).up.map((id) => byId.get(id) as Card), card];
  const rows = steps
    .map((step, index) => {
      const last = index === steps.length - 1;
      const label = last && hasSpec ? "This spec" : ENTITY_META[step.type].label;
      const name = `<span class="spec-chain-kind">${esc(label)}</span> <span class="spec-chain-name">${esc(step.type === "feedback" ? quote(step.label) : step.label)}</span>`;
      return `<li class="${cx("spec-chain-step", `is-${step.type}`, last && "is-last")}">
          <span class="spec-chain-mark" aria-hidden="true">${glyph(step.type)}${last ? "" : `<span class="spec-chain-line"></span>`}</span>
          ${last ? `<span class="spec-chain-text">${name}</span>` : `<button${attrs({ type: "button", class: "spec-chain-text", "data-select-card": step.id })}>${name}</button>`}
        </li>`;
    })
    .join("");
  const lonely = steps.length === 1 && card.type !== "goal" ? `<p class="spec-quiet">Not linked to a goal yet.</p>` : "";
  return `<section class="spec-section" aria-labelledby="spec-why-label">
      <h2 class="spec-label" id="spec-why-label">Why this exists</h2>
      <ol class="spec-chain">${rows}</ol>${lonely}
    </section>`;
};

const linkedHtml = (card: Card, graph: PlanGraph): string => {
  const chain = new Set(traceCard(graph, card.id).up);
  const rows = linksOf(card, graph).filter((row) => !chain.has(row.other.id));
  if (rows.length === 0) return "";
  return `<section class="spec-section" aria-labelledby="spec-linked-label">
      <h2 class="spec-label" id="spec-linked-label">Linked</h2>
      <ul class="spec-linked">${rows
        .map(({ other, words, link }) => {
          const name = other.type === "feedback" ? (other.fields.source ?? quote(other.label)) : other.label;
          return `<li><button${attrs({ type: "button", class: "spec-linked-row", "data-select-card": other.id, title: `${card.label} · ${words.toLowerCase()} · ${other.label}` })}>${glyph(
            other.type,
            { size: 12 },
          )}<span class="spec-linked-name">${esc(name)}</span> <span class="${cx("spec-linked-words", link.relation === "blocks" && "is-blocks")}">${esc(words)}</span></button></li>`;
        })
        .join("")}</ul>
    </section>`;
};

const filesHtml = (card: Card, spec: Spec, graph: PlanGraph, copied: boolean): string => {
  // The same line the inspector names: the card in the Map block, else its row.
  const line = card.line ?? card.rowLine;
  const paths = [spec.path, line !== null ? `plan.md, line ${line}` : "plan.md", ...(graph.log.length ? ["log.md"] : [])];
  return `<section class="spec-files" aria-labelledby="spec-files-title">
      <h2 class="spec-files-title" id="spec-files-title">This spec is a file in your repo</h2>
      <p class="spec-files-text">It lives in .syncrel/ next to your code. Your agent reads and edits it like any other file; every save is kept in History.</p>
      <ul class="spec-files-list">${paths.map((path) => `<li>${icon("spec", { size: 12 })}<span>${esc(path)}</span></li>`).join("")}</ul>
      <div class="spec-files-actions">
        <button type="button" class="btn btn-primary btn-text" data-spec-action="copy-path">${icon("download", { size: 14 })}<span>${copied ? "Path copied" : "Copy path"}</span></button>
        <button type="button" class="btn btn-secondary btn-text" data-spec-action="export" title="Save ${esc(fileName(spec.path))}"><span>Export</span></button>
      </div>
      <p class="sr-only" role="status">${copied ? `Copied .syncrel/${esc(spec.path)}` : ""}</p>
    </section>`;
};

// ---------- The view ----------

export const createSpecView = (actions: SpecActions): SpecView => {
  const element = document.createElement("div");
  element.className = "spec-lens";
  element.dataset.lensView = "spec";
  element.innerHTML = `<nav class="spec-outline" aria-label="Spec outline"></nav>
    <div class="spec-scroll"><article class="spec-sheet" aria-labelledby="spec-title"></article></div>
    <aside class="spec-context" aria-label="About this spec"></aside>`;
  const outline = element.querySelector(".spec-outline") as HTMLElement;
  const scroll = element.querySelector(".spec-scroll") as HTMLElement;
  const sheet = element.querySelector(".spec-sheet") as HTMLElement;
  const context = element.querySelector(".spec-context") as HTMLElement;

  let state: AppState | null = null;
  let shown: { graph: PlanGraph; cardId: string | null; sync: AppState["sync"] } | null = null;
  let entries: OutlineEntry[] = [];
  let current: string | null = null;
  let copied = false;
  /** After a jump from the outline, that section stays current until the person scrolls. */
  let pinned = false;
  /** Diagram or Mermaid, per diagram (by spec path and line); Diagram when not set. */
  const views = new Map<string, "diagram" | "mermaid">();
  /** Drawings by their Mermaid text, so a re-render doesn't draw again. */
  const drawings = new Map<string, Promise<DrawResult>>();
  let copiedTimer = 0;

  const shownCard = (): { card: Card; spec: Spec | null; graph: PlanGraph } | null => {
    const graph = state?.graph;
    if (!graph) return null;
    const card = specCardOf(graph, state?.selected ?? null);
    return card ? { card, spec: specOf(graph, card), graph } : null;
  };

  const renderOutline = () => {
    const shown = shownCard();
    if (!shown) {
      outline.innerHTML = "";
      return;
    }
    const focused = outline.contains(document.activeElement) ? (document.activeElement as HTMLElement) : null;
    const key = focused?.dataset.specJump ?? (focused?.dataset.selectCard ? `card:${focused.dataset.selectCard}` : null);
    outline.innerHTML = outlineHtml(entries, current, shown.card, shown.graph);
    if (key) {
      const selector = key.startsWith("card:") ? `[data-select-card="${CSS.escape(key.slice(5))}"]` : `[data-spec-jump="${CSS.escape(key)}"]`;
      outline.querySelector<HTMLElement>(selector)?.focus();
    }
  };

  const renderContext = () => {
    const shown = shownCard();
    if (!shown) {
      context.innerHTML = "";
      return;
    }
    const { card, spec, graph } = shown;
    const focused = context.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.specAction : undefined;
    context.innerHTML = [chainHtml(card, graph, spec !== null), linkedHtml(card, graph), spec ? filesHtml(card, spec, graph, copied) : ""]
      .filter(Boolean)
      .join(`<hr class="spec-divider">`);
    if (focused) context.querySelector<HTMLElement>(`[data-spec-action="${focused}"]`)?.focus();
  };

  const render = () => {
    const found = shownCard();
    if (!found || !state) {
      sheet.innerHTML = `<p class="spec-p">There are no cards in this plan yet.</p>`;
      entries = [];
      renderOutline();
      renderContext();
      return;
    }
    const { card, spec, graph } = found;
    const doc = spec ? specDocument(parseMarkdown(spec.body, spec.bodyLine)) : { html: noSpecHtml(card), outline: [] };
    entries = doc.outline;
    if (!entries.some((entry) => entry.id === current)) current = entries[0]?.id ?? null;
    closeMenuWithin(sheet);
    const adding = spec && actions.addDiagram && isEditable(state) ? addDiagramHtml() : "";
    sheet.innerHTML = `<header class="spec-head">
        ${kicker(card, spec)}
        <h1 class="spec-title" id="spec-title">${esc(spec?.title ?? card.label)}</h1>
        ${metaHtml(card, spec, state, graph)}
      </header>
      <div class="spec-body">${doc.html}</div>${adding}`;
    renderOutline();
    renderContext();
    showDiagrams();
  };

  const diagramKey = (figure: HTMLElement): string => `${shownCard()?.spec?.path ?? ""}:${figure.dataset.diagram ?? ""}`;

  /** Shows each diagram as its drawing or its text, and draws the ones not drawn yet. */
  const showDiagrams = () => {
    for (const figure of sheet.querySelectorAll<HTMLElement>("[data-diagram]")) {
      const view = actions.draw ? (views.get(diagramKey(figure)) ?? "diagram") : "mermaid";
      figure.dataset.view = view;
      for (const option of figure.querySelectorAll<HTMLElement>("[data-diagram-view]")) option.setAttribute("aria-pressed", String(option.dataset.diagramView === view));
      (figure.querySelector("[data-diagram-canvas]") as HTMLElement).hidden = view !== "diagram";
      (figure.querySelector("[data-diagram-source]") as HTMLElement).hidden = view !== "mermaid";
      for (const foot of figure.querySelectorAll<HTMLElement>("[data-foot]")) foot.hidden = foot.dataset.foot !== view;
      if (view === "diagram") void drawInto(figure);
    }
  };

  const drawInto = async (figure: HTMLElement) => {
    const canvas = figure.querySelector<HTMLElement>("[data-diagram-canvas]");
    const text = figure.querySelector("[data-diagram-source]")?.textContent ?? "";
    if (!canvas || !actions.draw || canvas.dataset.drawn === text) return;
    let drawing = drawings.get(text);
    if (!drawing) {
      drawing = actions.draw(text);
      drawings.set(text, drawing);
    }
    const result = await drawing;
    if (!canvas.isConnected || figure.querySelector("[data-diagram-source]")?.textContent !== text) return;
    canvas.dataset.drawn = text;
    if ("svg" in result) {
      canvas.innerHTML = result.svg;
      canvas.classList.remove("has-error");
    } else {
      drawings.delete(text);
      canvas.classList.add("has-error");
      canvas.innerHTML = `<p class="spec-diagram-error">${icon("alert", { size: 14 })}<span>Mermaid couldn't draw this: ${esc(result.error)} Switch to Mermaid to see the text.</span></p>`;
    }
  };

  /** The section at the top of the scrolled document is the current one. */
  const followScroll = () => {
    if (entries.length === 0 || pinned) return;
    const top = scroll.getBoundingClientRect().top + 48;
    let next = entries[0].id;
    for (const entry of entries) {
      const target = sheet.querySelector<HTMLElement>(`#${CSS.escape(entry.id)}`);
      if (target && target.getBoundingClientRect().top <= top) next = entry.id;
    }
    // At the very bottom the last section counts, even when it is too short to reach the top.
    if (scroll.scrollTop > 0 && scroll.scrollTop + scroll.clientHeight >= scroll.scrollHeight - 2) next = entries[entries.length - 1].id;
    if (next !== current) {
      current = next;
      for (const item of outline.querySelectorAll<HTMLElement>("[data-spec-jump]")) {
        const on = item.dataset.specJump === current;
        item.classList.toggle("is-current", on);
        if (on) item.setAttribute("aria-current", "location");
        else item.removeAttribute("aria-current");
      }
    }
  };
  scroll.addEventListener("scroll", followScroll, { passive: true });
  const unpin = () => {
    pinned = false;
  };
  for (const name of ["wheel", "touchstart", "pointerdown", "keydown"]) scroll.addEventListener(name, unpin, { passive: true });

  const jump = (id: string) => {
    const target = sheet.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
    if (!target) return;
    const smooth = !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    // Scroll the document column only: scrollIntoView would also shift the workspace around it.
    const top = target.getBoundingClientRect().top - scroll.getBoundingClientRect().top + scroll.scrollTop - 24;
    scroll.scrollTo?.({ top: Math.max(0, top), behavior: smooth ? "smooth" : "auto" });
    target.focus({ preventScroll: true });
    current = id;
    pinned = true;
    renderOutline();
  };

  element.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    const toggle = target.closest<HTMLElement>("[data-diagram-view]");
    const figure = toggle?.closest<HTMLElement>("[data-diagram]");
    if (toggle && figure) {
      views.set(diagramKey(figure), toggle.dataset.diagramView === "mermaid" ? "mermaid" : "diagram");
      showDiagrams();
      return;
    }
    const menu = target.closest<HTMLElement>("[data-spec-menu]");
    if (menu) {
      toggleMenu(menu, event.detail === 0);
      return;
    }
    const kind = target.closest<HTMLElement>("[data-add-diagram]")?.dataset.addDiagram as DiagramKind | undefined;
    if (kind) {
      closeMenu();
      const path = shownCard()?.spec?.path;
      if (!path || !actions.addDiagram) return;
      const before = sheet.querySelectorAll("[data-diagram]").length;
      void actions.addDiagram(path, kind).then((saved) => {
        if (!saved) return;
        // Show the new diagram: the last one, under its own heading.
        const figures = sheet.querySelectorAll<HTMLElement>("[data-diagram]");
        const added = figures.length > before ? figures[figures.length - 1] : null;
        const title = added?.querySelector<HTMLElement>("h2.spec-diagram-title");
        if (title) jump(title.id);
      });
      return;
    }
    const jumpTo = target.closest<HTMLElement>("[data-spec-jump]");
    if (jumpTo?.dataset.specJump) {
      jump(jumpTo.dataset.specJump);
      return;
    }
    const select = target.closest<HTMLElement>("[data-select-card]");
    if (select?.dataset.selectCard) {
      actions.select(select.dataset.selectCard);
      return;
    }
    const action = target.closest<HTMLElement>("[data-spec-action]")?.dataset.specAction;
    const found = shownCard();
    if (!action || !found?.spec) return;
    if (action === "copy-path") {
      void actions.copyText(`.syncrel/${found.spec.path}`).then((ok) => {
        if (!ok) return;
        copied = true;
        renderContext();
        window.clearTimeout(copiedTimer);
        copiedTimer = window.setTimeout(() => {
          copied = false;
          renderContext();
        }, 2000);
      });
    } else if (action === "export") {
      actions.download(fileName(found.spec.path), specText(found.spec));
    }
  });

  return {
    element,
    update(next) {
      state = next;
      const cardId = next.graph ? (specCardOf(next.graph, next.selected)?.id ?? null) : null;
      if (shown && next.graph === shown.graph && cardId === shown.cardId && next.sync === shown.sync) return;
      const moved = !shown || cardId !== shown.cardId;
      shown = next.graph ? { graph: next.graph, cardId, sync: next.sync } : null;
      if (moved) {
        current = null;
        pinned = false;
      }
      render();
      if (moved) scroll.scrollTop = 0;
    },
  };
};
