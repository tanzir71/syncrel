// Specs and roadmap, ready to print or save as a PDF: a sheet only the printer sees, made of the
// roadmap by horizon and each spec as the Spec lens reads it. The browser's print dialog does the
// rest (Save as PDF is one of its printers), so there is no PDF library.

import { parseMarkdown } from "../../format/markdown";
import { HORIZONS } from "../../format/vocab";
import type { PlanGraph } from "../../model/types";
import { specDocument } from "../spec/markdown-html";
import { esc } from "../ui/html";

const HORIZON_WORDS = { now: "Now", next: "Next", later: "Later" } as const;

/** The printed pages: the roadmap, then every spec. */
export const printSheetHtml = (graph: PlanGraph): string => {
  const planned = HORIZONS.map((horizon) => {
    const cards = graph.cards.filter((card) => card.horizon === horizon);
    return `<section class="print-horizon"><h3>${HORIZON_WORDS[horizon]}</h3>${
      cards.length
        ? `<ul>${cards.map((card) => `<li><span class="print-id">${esc(card.id)}</span> ${esc(card.label)}${card.status ? ` <span class="print-status">${esc(card.status)}</span>` : ""}</li>`).join("")}</ul>`
        : "<p>Nothing planned.</p>"
    }</section>`;
  }).join("");
  const specs = graph.specs
    .map((spec) => {
      const card = graph.cards.find((entry) => entry.spec === spec.path);
      const title = spec.title || card?.label || spec.path;
      return `<article class="print-spec"><p class="print-path">${esc(spec.path)}</p><h2>${esc(title)}</h2>${specDocument(parseMarkdown(spec.body)).html}</article>`;
    })
    .join("");
  return `<header class="print-head"><h1>${esc(graph.meta.name)}</h1><p>Roadmap and specs</p></header>
    <section class="print-roadmap"><h2>Roadmap</h2><div class="print-horizons">${planned}</div></section>
    ${specs || "<p>This plan has no specs yet.</p>"}`;
};

/** Opens the print dialog with the sheet; the sheet goes once printing is done. */
export const printSpecsAndRoadmap = (graph: PlanGraph): void => {
  document.querySelector(".print-sheet")?.remove();
  const sheet = document.createElement("div");
  sheet.className = "print-sheet";
  sheet.innerHTML = printSheetHtml(graph);
  // Diagrams print as their Mermaid text: drawing them needs the Spec lens.
  for (const source of sheet.querySelectorAll<HTMLElement>("[data-diagram-source]")) source.hidden = false;
  for (const part of sheet.querySelectorAll<HTMLElement>("[data-diagram-canvas], .spec-toggle, [data-foot]")) part.remove();
  document.body.append(sheet);
  document.documentElement.classList.add("is-printing-sheet");
  const done = () => {
    document.documentElement.classList.remove("is-printing-sheet");
    sheet.remove();
  };
  window.addEventListener("afterprint", done, { once: true });
  window.print();
};
