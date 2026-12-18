// Draws spec diagrams with Mermaid, loaded the first time a spec shows one, so it never
// counts against the viewer's budget. Colours and type come from tokens.css, read at load.

import type { Mermaid } from "mermaid";

export type DrawResult = { svg: string } | { error: string };

let loading: Promise<Mermaid> | null = null;
let count = 0;

const token = (name: string): string => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

const load = (): Promise<Mermaid> => {
  loading ??= import("mermaid").then(({ default: mermaid }) => {
    const ink = token("--text-primary");
    const panel = token("--bg-panel");
    const canvas = token("--bg-canvas");
    const line = token("--line-strong");
    const secondary = token("--text-secondary");
    const font = token("--font-sans");
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      theme: "base",
      fontFamily: font,
      themeVariables: {
        fontFamily: font,
        fontSize: "12px",
        background: panel,
        primaryColor: panel,
        primaryTextColor: ink,
        primaryBorderColor: ink,
        secondaryColor: canvas,
        tertiaryColor: canvas,
        lineColor: secondary,
        textColor: ink,
        mainBkg: panel,
        nodeBorder: ink,
        clusterBkg: canvas,
        clusterBorder: line,
        edgeLabelBackground: panel,
        actorBkg: panel,
        actorBorder: ink,
        actorTextColor: ink,
        actorLineColor: line,
        signalColor: ink,
        signalTextColor: secondary,
        labelBoxBkgColor: panel,
        labelBoxBorderColor: line,
        labelTextColor: ink,
        loopTextColor: secondary,
        noteBkgColor: canvas,
        noteBorderColor: line,
        noteTextColor: ink,
        activationBkgColor: canvas,
        activationBorderColor: line,
        attributeBackgroundColorOdd: panel,
        attributeBackgroundColorEven: canvas,
        taskBkgColor: canvas,
        taskBorderColor: ink,
        taskTextColor: ink,
        taskTextOutsideColor: ink,
        activeTaskBkgColor: panel,
        activeTaskBorderColor: ink,
        sectionBkgColor: canvas,
        altSectionBkgColor: panel,
        sectionBkgColor2: canvas,
        gridColor: line,
        todayLineColor: token("--state-danger"),
      },
      // Sized so a four-actor sequence fits the 736px sheet at its own type size (screen 17).
      sequence: {
        mirrorActors: false,
        showSequenceNumbers: false,
        width: 100,
        height: 28,
        actorMargin: 52,
        boxMargin: 8,
        noteMargin: 8,
        messageMargin: 30,
        diagramMarginX: 12,
        diagramMarginY: 8,
        actorFontSize: 12,
        actorFontWeight: 500,
        messageFontSize: 12,
        noteFontSize: 12,
      },
      flowchart: { curve: "linear", padding: 12 },
      er: { fontSize: 12, minEntityHeight: 40, minEntityWidth: 80, entityPadding: 12 },
    });
    return mermaid;
  });
  return loading;
};

/** Draws Mermaid text as an SVG string, or says why it couldn't. */
export const drawDiagram = async (text: string): Promise<DrawResult> => {
  let mermaid: Mermaid;
  try {
    mermaid = await load();
  } catch {
    loading = null;
    return { error: "Syncrel couldn't load the diagram drawer. Check your connection and open the spec again." };
  }
  count += 1;
  const id = `spec-mermaid-${count}`;
  try {
    // Mermaid sizes boxes by measuring their text, so measure it in the page's own type.
    await document.fonts?.ready;
    const { svg } = await mermaid.render(id, text);
    return { svg };
  } catch (error) {
    // Mermaid leaves its scratch element behind when a diagram fails.
    document.getElementById(id)?.remove();
    document.getElementById(`d${id}`)?.remove();
    const message = error instanceof Error ? error.message : String(error);
    return { error: message.split("\n").find((line) => line.trim() !== "")?.trim() ?? "The text isn't a diagram Mermaid knows." };
  }
};
