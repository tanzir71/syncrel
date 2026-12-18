// An image of the lens on screen, made from what it shows: boxes, borders, icons and text at
// their places. On the map that is the cards and the links' lines, in plan space; on the other
// lenses it is the whole view, scrolled parts included. The SVG carries the fonts it uses
// (Latin letters only), so it looks the same wherever it opens, and the PNG is that SVG drawn
// at twice the size.
const SVG_NS = "http://www.w3.org/2000/svg";
const PAD = 32;

const isClear = (color: string): boolean => color === "transparent" || /rgba\([^)]*,\s*0\)$/.test(color);

const escapeXml = (text: string): string => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const num = (value: number): string => String(Math.round(value * 100) / 100);

/** Skipped: screen-reader text, hidden parts and the hit areas of links. */
const skipped = (element: Element): boolean => {
  if (element.closest(".sr-only, [hidden], .compare-banner, .review-mark-hidden")) return true;
  const style = getComputedStyle(element);
  return style.display === "none" || style.visibility === "hidden";
};

/** The opacity an element is drawn with: its own times its parents', up to the root. */
const opacityOf = (element: Element, world: Element): number => {
  let value = 1;
  for (let node: Element | null = element; node && node !== world.parentElement; node = node.parentElement) {
    value *= Number(getComputedStyle(node).opacity || 1);
  }
  return value;
};

/** The font files the page uses for these families, as data URLs, so the image carries them. */
const embeddedFonts = async (families: ReadonlySet<string>): Promise<string> => {
  const rules: CSSFontFaceRule[] = [];
  for (const sheet of [...document.styleSheets]) {
    let list: CSSRuleList;
    try {
      list = sheet.cssRules;
    } catch {
      continue;
    }
    for (const rule of [...list]) if (rule instanceof CSSFontFaceRule) rules.push(rule);
  }
  const faces: string[] = [];
  for (const rule of rules) {
    const family = rule.style.getPropertyValue("font-family").replace(/["']/g, "").trim();
    const range = rule.style.getPropertyValue("unicode-range");
    if (!families.has(family) || (range && !/U\+0+-F?FF\b|U\+0000-00FF/i.test(range))) continue;
    const url = /url\(["']?([^"')]+)["']?\)/.exec(rule.style.getPropertyValue("src"))?.[1];
    if (!url) continue;
    try {
      const blob = await (await fetch(new URL(url, rule.parentStyleSheet?.href ?? location.href))).blob();
      const data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      });
      faces.push(`@font-face{font-family:"${family}";src:url(${data});font-weight:${rule.style.getPropertyValue("font-weight") || "400"};font-style:normal}`);
    } catch {
      // Without the font the image uses the reader's own sans-serif.
    }
  }
  return faces.join("");
};

/** An icon's or a diagram's inside, with the colours its classes give its shapes written on them. */
const svgInside = (element: SVGSVGElement, color: string): string => {
  const copy = element.cloneNode(true) as SVGSVGElement;
  const sources = [...element.querySelectorAll("*")];
  const targets = [...copy.querySelectorAll("*")];
  sources.forEach((source, index) => {
    if (!(source instanceof SVGGeometryElement)) return;
    const style = getComputedStyle(source);
    const target = targets[index];
    target.setAttribute("stroke", style.stroke);
    target.setAttribute("fill", style.fill);
    target.setAttribute("stroke-width", style.strokeWidth);
    if (style.strokeDasharray !== "none") target.setAttribute("stroke-dasharray", style.strokeDasharray);
  });
  return copy.innerHTML.replace(/currentColor/g, color);
};

const firstFamily = (stack: string): string => stack.split(",")[0].replace(/["']/g, "").trim();

/** What one image is drawn from. */
interface Scene {
  /** Places are measured from this element's corner. */
  root: HTMLElement;
  /** How much the page zooms the root: the map's zoom, else 1. */
  scale: number;
  /** The elements whose boxes, borders and icons are drawn. */
  boxes: Iterable<Element>;
  /** The map's link lines, drawn first. */
  edges: SVGSVGElement | null;
  /** Text inside these is left out (it is drawn some other way, or not at all). */
  quiet: string;
  background: string;
}

/** The element whose clipped end a text runs into, when its overflow ends with an ellipsis. */
const clippedBy = (element: HTMLElement): HTMLElement | null => {
  for (let node: HTMLElement | null = element, depth = 0; node && depth < 3; node = node.parentElement, depth += 1) {
    if (getComputedStyle(node).textOverflow === "ellipsis") return node;
  }
  return null;
};

const drawSvg = async (scene: Scene): Promise<string | null> => {
  const { root, scale } = scene;
  const origin = root.getBoundingClientRect();
  const place = (rect: DOMRect) => ({ x: (rect.left - origin.left) / scale, y: (rect.top - origin.top) / scale, width: rect.width / scale, height: rect.height / scale });

  const shapes: string[] = [];
  const texts: string[] = [];
  const families = new Set<string>();
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const grow = (box: { x: number; y: number; width: number; height: number }) => {
    minX = Math.min(minX, box.x);
    minY = Math.min(minY, box.y);
    maxX = Math.max(maxX, box.x + box.width);
    maxY = Math.max(maxY, box.y + box.height);
  };

  // The links: their lines and ends, with the colours the page gives them.
  const edges = scene.edges;
  if (edges) {
    const at = place(edges.getBoundingClientRect());
    const box = edges.viewBox.baseVal;
    const dx = at.x - (box && box.width ? box.x : 0);
    const dy = at.y - (box && box.width ? box.y : 0);
    const parts: string[] = [];
    for (const shape of edges.querySelectorAll<SVGGeometryElement>("path, line, polyline, polygon, circle, rect")) {
      const style = getComputedStyle(shape);
      const stroke = style.stroke;
      const fill = style.fill;
      if ((isClear(stroke) || stroke === "none") && (isClear(fill) || fill === "none")) continue;
      if (style.display === "none" || style.visibility === "hidden") continue;
      const copy = shape.cloneNode(false) as SVGElement;
      copy.removeAttribute("class");
      copy.removeAttribute("style");
      copy.setAttribute("stroke", stroke);
      copy.setAttribute("fill", fill);
      copy.setAttribute("stroke-width", style.strokeWidth);
      if (style.strokeDasharray !== "none") copy.setAttribute("stroke-dasharray", style.strokeDasharray);
      copy.setAttribute("stroke-linecap", style.strokeLinecap);
      copy.setAttribute("stroke-linejoin", style.strokeLinejoin);
      const opacity = opacityOf(shape, root);
      if (opacity < 1) copy.setAttribute("opacity", num(opacity));
      parts.push(copy.outerHTML);
      const bounds = shape.getBBox();
      grow({ x: bounds.x + dx, y: bounds.y + dy, width: bounds.width, height: bounds.height });
    }
    shapes.push(`<g transform="translate(${num(dx)} ${num(dy)})">${parts.join("")}</g>`);
  }

  // Boxes, borders and icons.
  for (const element of scene.boxes) {
    if (!(element instanceof HTMLElement || element instanceof SVGSVGElement)) continue;
    // Inside an icon or a diagram: drawn with it.
    if (element instanceof SVGSVGElement && element.ownerSVGElement) continue;
    if (skipped(element)) continue;
    const rect = element.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) continue;
    const box = place(rect);
    const style = getComputedStyle(element);
    const opacity = opacityOf(element, root);
    const faded = opacity < 1 ? ` opacity="${num(opacity)}"` : "";
    if (element instanceof SVGSVGElement) {
      const markup = svgInside(element, style.color);
      const id = element.id ? ` id="${escapeXml(element.id)}"` : "";
      shapes.push(`<svg${id} x="${num(box.x)}" y="${num(box.y)}" width="${num(box.width)}" height="${num(box.height)}" viewBox="${element.getAttribute("viewBox") ?? `0 0 ${box.width} ${box.height}`}" fill="${element.getAttribute("fill") ?? "none"}" stroke="${(element.getAttribute("stroke") ?? "none").replace("currentColor", style.color)}" stroke-width="${element.getAttribute("stroke-width") ?? "1"}" stroke-linecap="round" stroke-linejoin="round"${faded}>${markup}</svg>`);
      grow(box);
      continue;
    }
    grow(box);
    if (!isClear(style.backgroundColor)) shapes.push(`<rect x="${num(box.x)}" y="${num(box.y)}" width="${num(box.width)}" height="${num(box.height)}" fill="${style.backgroundColor}"${faded}/>`);
    const sides = [
      ["Top", box.x, box.y, box.x + box.width, box.y],
      ["Right", box.x + box.width, box.y, box.x + box.width, box.y + box.height],
      ["Bottom", box.x, box.y + box.height, box.x + box.width, box.y + box.height],
      ["Left", box.x, box.y, box.x, box.y + box.height],
    ] as const;
    for (const [side, x1, y1, x2, y2] of sides) {
      const width = Number.parseFloat(style.getPropertyValue(`border-${side.toLowerCase()}-width`));
      const color = style.getPropertyValue(`border-${side.toLowerCase()}-color`);
      const line = style.getPropertyValue(`border-${side.toLowerCase()}-style`);
      if (!width || line === "none" || line === "hidden" || isClear(color)) continue;
      // The border sits inside the box: move the line in by half its width.
      const inset = width / 2;
      const ix = side === "Left" ? inset : side === "Right" ? -inset : 0;
      const iy = side === "Top" ? inset : side === "Bottom" ? -inset : 0;
      const dash = line === "dashed" ? ` stroke-dasharray="${num(width * 3)} ${num(width * 2)}"` : line === "dotted" ? ` stroke-dasharray="${num(width)} ${num(width)}"` : "";
      shapes.push(`<line x1="${num(x1 + ix)}" y1="${num(y1 + iy)}" x2="${num(x2 + ix)}" y2="${num(y2 + iy)}" stroke="${color}" stroke-width="${num(width)}"${dash}${faded}/>`);
    }
  }

  // The words, a line at a time, where the page wrapped them.
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const parent = node.parentElement;
    if (!parent || !node.data.trim() || parent.closest(scene.quiet) || skipped(parent)) continue;
    const style = getComputedStyle(parent);
    const family = firstFamily(style.fontFamily);
    families.add(family);
    // A text cut off with an ellipsis stops where the page cut it.
    const clip = clippedBy(parent);
    const clipBox = clip ? place(clip.getBoundingClientRect()) : null;
    const clipRight = clipBox ? clipBox.x + clipBox.width : Infinity;
    const lines = new Map<number, { x: number; y: number; bottom: number; words: string[]; cut: boolean }>();
    const range = document.createRange();
    const pattern = /\S+/g;
    for (let match = pattern.exec(node.data); match; match = pattern.exec(node.data)) {
      range.setStart(node, match.index);
      range.setEnd(node, match.index + match[0].length);
      const rect = range.getBoundingClientRect();
      if (rect.width < 1) continue;
      const box = place(rect);
      const key = Math.round(box.y);
      const line = lines.get(key) ?? { x: box.x, y: box.y, bottom: box.y + box.height, words: [], cut: false };
      lines.set(key, line);
      if (line.cut) continue;
      if (box.x + box.width > clipRight + 0.5) {
        line.cut = true;
        continue;
      }
      line.words.push(match[0]);
    }
    const opacity = opacityOf(parent, root);
    const size = Number.parseFloat(style.fontSize) || 12;
    const through = style.textDecorationLine.includes("line-through") ? ` text-decoration="line-through"` : "";
    for (const line of lines.values()) {
      if (!line.words.length) continue;
      // The baseline sits about a fifth of the line box above its bottom.
      const baseline = line.bottom - (line.bottom - line.y) * 0.22;
      const words = `${line.words.join(" ")}${line.cut ? "…" : ""}`;
      texts.push(
        `<text x="${num(line.x)}" y="${num(baseline)}" font-family="${escapeXml(`'${family}', sans-serif`)}" font-size="${num(size)}" font-weight="${style.fontWeight}" fill="${style.color}" xml:space="preserve"${through}${opacity < 1 ? ` opacity="${num(opacity)}"` : ""}>${escapeXml(words)}</text>`,
      );
    }
  }

  if (!Number.isFinite(minX)) return null;
  const x = Math.floor(minX - PAD);
  const y = Math.floor(minY - PAD);
  const width = Math.ceil(maxX - minX + PAD * 2);
  const height = Math.ceil(maxY - minY + PAD * 2);
  const background = scene.background;
  const fonts = await embeddedFonts(families);
  return `<svg xmlns="${SVG_NS}" width="${width}" height="${height}" viewBox="${x} ${y} ${width} ${height}">${fonts ? `<style>${fonts}</style>` : ""}<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${isClear(background) ? "#ffffff" : background}"/>${shapes.join("")}${texts.join("")}</svg>`;
};

/** The map as an SVG document, or null when the map isn't on screen. */
export const mapSvg = async (root: ParentNode = document): Promise<string | null> => {
  const world = root.querySelector<HTMLElement>("[data-map-world]");
  const firstCard = world?.querySelector<HTMLElement>("[data-card-slot]");
  if (!world || !firstCard) return null;
  return drawSvg({
    root: world,
    scale: firstCard.getBoundingClientRect().width / (firstCard.offsetWidth || 1) || 1,
    boxes: world.querySelectorAll(".map-labels *, .map-cards *"),
    edges: world.querySelector<SVGSVGElement>("svg.map-edges"),
    quiet: "svg, .map-link-list",
    background: getComputedStyle(world.closest(".map") ?? world).backgroundColor,
  });
};

/** The lens on screen as an SVG document: the map in plan space, any other lens whole. */
export const lensSvg = async (root: ParentNode = document): Promise<string | null> => {
  if (root.querySelector("[data-map-world]")) return mapSvg(root);
  const workspace = root.querySelector<HTMLElement>("#workspace");
  const lens = workspace?.firstElementChild;
  if (!workspace || !(lens instanceof HTMLElement)) return null;
  const background = getComputedStyle(lens).backgroundColor;
  return drawSvg({
    root: lens,
    scale: 1,
    boxes: [lens, ...lens.querySelectorAll("*")],
    edges: null,
    quiet: "svg",
    background: isClear(background) ? getComputedStyle(workspace).backgroundColor : background,
  });
};

/** The SVG drawn as a PNG, at twice its size so it stays sharp. */
export const svgToPng = async (svg: string, ratio = 2): Promise<Blob> => {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.naturalWidth * ratio);
    canvas.height = Math.round(image.naturalHeight * ratio);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser can't draw the image.");
    context.scale(ratio, ratio);
    context.drawImage(image, 0, 0);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("This browser can't make a PNG."))), "image/png"));
  } finally {
    URL.revokeObjectURL(url);
  }
};
