// The Map block: a small Mermaid flowchart subset, parsed here without loading Mermaid.
// See ARCHITECTURE.md §4.2.
//
// Reading keeps every line: lines the subset does not know go to `unknown`, untouched.
// Writing changes as little as it can: a new label or type rewrites the node's own line,
// a pin rewrites its own comment, and a new card or link adds one line.

import { insertLines, issue, lineAt, linesBetween, removeLines, replaceLine } from "./source";
import type {
  EntityType,
  FormatIssue,
  MapBlock,
  MapDirection,
  MapEdge,
  MapLine,
  MapNode,
  MapPin,
  RelationKind,
  SourceText,
} from "./types";
import { RELATION_ARROWS, SHAPE_TYPES, TYPE_SHAPES } from "./vocab";

// ---------- Labels ----------

/** Mermaid writes a double quote inside a label as #quot;. */
export const encodeLabel = (label: string): string => label.replace(/[\r\n]+/g, " ").replace(/"/g, "#quot;");

const NAMED: Record<string, string> = { quot: '"', amp: "&", lt: "<", gt: ">", nbsp: " " };

export const decodeLabel = (label: string): string =>
  label.replace(/#(\w+);/g, (whole, code: string) => {
    if (/^\d+$/.test(code)) return Number(code) <= 0x10ffff ? String.fromCodePoint(Number(code)) : whole;
    return NAMED[code] ?? whole;
  });

// ---------- Scanning one statement ----------

interface Span {
  start: number;
  end: number;
}

interface DefScan {
  syntax: "shape" | "classic";
  /** From the character after the id to the end of the definition. */
  span: Span;
  /** The shape name, or the bracket pair ("(())"). */
  shape: string;
  type: EntityType;
  known: boolean;
  label: string | null;
  /** The label value, quotes included (shape syntax), or the text between the brackets (classic). */
  labelSpan: Span | null;
  /** The shape value (shape syntax). */
  shapeSpan: Span | null;
  /** End of the last key/value pair inside `@{ }`, where a new key can go. */
  insertAt: number;
}

interface OperandScan {
  id: string;
  span: Span;
  def?: DefScan;
}

interface LinkScan {
  arrow: string;
  relation: RelationKind;
  text?: string;
  span: Span;
}

interface StatementScan {
  groups: OperandScan[][];
  links: LinkScan[];
}

interface Bracket {
  open: string;
  close: string[];
  type: EntityType;
  known: boolean;
}

// Longest openers first, so "((" is tried before "(" and "[[" before "[".
const BRACKETS: Bracket[] = [
  { open: "(((", close: [")))"], type: "note", known: false },
  { open: "((", close: ["))"], type: "goal", known: true },
  { open: "([", close: ["])"], type: "actor", known: true },
  { open: "(", close: [")"], type: "note", known: false },
  { open: "[[", close: ["]]"], type: "note", known: false },
  { open: "[(", close: [")]"], type: "note", known: false },
  { open: "[/", close: ["/]", "\\]"], type: "note", known: false },
  { open: "[\\", close: ["\\]", "/]"], type: "note", known: false },
  { open: "[", close: ["]"], type: "feature", known: true },
  { open: "{{", close: ["}}"], type: "deliverable", known: true },
  { open: "{", close: ["}"], type: "note", known: false },
  { open: ">", close: ["]"], type: "feedback", known: true },
];

const KEYWORDS = new Set(["end", "subgraph", "classDef", "class", "style", "linkStyle", "click", "direction", "accTitle", "accDescr"]);

const ID = /[A-Za-z0-9_]+/y;
const ARROW = /(-\.+->|-{2,}>|-{2,}x|={2,}>)/y;
const KEY = /[A-Za-z_][\w-]*/y;

export const relationOf = (arrow: string): RelationKind => {
  if (arrow.startsWith("-.")) return "signal";
  if (arrow.startsWith("==")) return "handoff";
  if (arrow.endsWith("x")) return "blocks";
  return "drives";
};

/** Reads one statement: node definitions and links. Returns null for anything else. */
const scanStatement = (text: string): StatementScan | null => {
  let i = 0;
  const n = text.length;
  const skip = (): void => {
    while (i < n && (text[i] === " " || text[i] === "\t")) i += 1;
  };

  const readQuoted = (): string | null => {
    // At a double quote: read to the next one. Mermaid has no escapes inside quotes.
    const close = text.indexOf('"', i + 1);
    if (close < 0) return null;
    const value = text.slice(i + 1, close);
    i = close + 1;
    return value;
  };

  const readShapeSyntax = (start: number): DefScan | null => {
    i += 2; // past "@{"
    let shape = "rect";
    let shapeSpan: Span | null = null;
    let label: string | null = null;
    let labelSpan: Span | null = null;
    let insertAt = i;
    for (;;) {
      skip();
      if (text[i] === ",") {
        i += 1;
        continue;
      }
      if (text[i] === "}") {
        i += 1;
        break;
      }
      KEY.lastIndex = i;
      const key = KEY.exec(text);
      if (!key) return null;
      i += key[0].length;
      skip();
      if (text[i] !== ":") return null;
      i += 1;
      skip();
      const valueStart = i;
      let value: string;
      if (text[i] === '"') {
        const quoted = readQuoted();
        if (quoted === null) return null;
        value = quoted;
      } else {
        while (i < n && text[i] !== "," && text[i] !== "}") i += 1;
        if (i >= n) return null;
        value = text.slice(valueStart, i).trimEnd();
      }
      const valueSpan = { start: valueStart, end: valueStart + (text[valueStart] === '"' ? value.length + 2 : value.length) };
      insertAt = valueSpan.end;
      if (key[0] === "shape") {
        shape = value.trim();
        shapeSpan = valueSpan;
      } else if (key[0] === "label") {
        label = decodeLabel(value);
        labelSpan = valueSpan;
      }
    }
    const type = SHAPE_TYPES[shape];
    return {
      syntax: "shape",
      span: { start, end: i },
      shape,
      type: type ?? "note",
      known: Boolean(type),
      label,
      labelSpan,
      shapeSpan,
      insertAt,
    };
  };

  const readClassic = (start: number): DefScan | null => {
    const bracket = BRACKETS.find((candidate) => text.startsWith(candidate.open, i));
    if (!bracket) return null;
    i += bracket.open.length;
    const innerStart = i;
    skip();
    let label: string;
    let closeAt: number;
    let closer: string | undefined;
    if (text[i] === '"') {
      const quoted = readQuoted();
      if (quoted === null) return null;
      label = quoted;
      skip();
      closer = bracket.close.find((candidate) => text.startsWith(candidate, i));
      if (!closer) return null;
      closeAt = i;
    } else {
      const found = bracket.close
        .map((candidate) => ({ candidate, at: text.indexOf(candidate, i) }))
        .filter((option) => option.at >= 0)
        .sort((a, b) => a.at - b.at)[0];
      if (!found) return null;
      closer = found.candidate;
      closeAt = found.at;
      label = text.slice(i, closeAt).trim();
    }
    i = closeAt + closer.length;
    return {
      syntax: "classic",
      span: { start, end: i },
      shape: bracket.open + closer,
      type: bracket.type,
      known: bracket.known,
      label: decodeLabel(label),
      labelSpan: { start: innerStart, end: closeAt },
      shapeSpan: null,
      insertAt: closeAt,
    };
  };

  const readOperand = (): OperandScan | null => {
    ID.lastIndex = i;
    const id = ID.exec(text);
    if (!id) return null;
    const start = i;
    i += id[0].length;
    const defStart = i;
    let def: DefScan | undefined;
    if (text.startsWith("@{", i)) {
      def = readShapeSyntax(defStart) ?? undefined;
      if (!def) return null;
    } else if (BRACKETS.some((bracket) => text.startsWith(bracket.open, i))) {
      def = readClassic(defStart) ?? undefined;
      if (!def) return null;
    }
    return { id: id[0], span: { start, end: i }, def };
  };

  const readGroup = (): OperandScan[] | null => {
    const group: OperandScan[] = [];
    for (;;) {
      skip();
      const operand = readOperand();
      if (!operand) return null;
      group.push(operand);
      skip();
      if (text[i] !== "&") return group;
      i += 1;
    }
  };

  const first = readGroup();
  if (!first) return null;
  if (KEYWORDS.has(first[0].id) && !first[0].def) return null;
  const groups = [first];
  const links: LinkScan[] = [];
  for (;;) {
    skip();
    ARROW.lastIndex = i;
    const arrow = ARROW.exec(text);
    if (!arrow) break;
    const start = i;
    i += arrow[0].length;
    let edgeText: string | undefined;
    if (text[i] === "|") {
      const close = text.indexOf("|", i + 1);
      if (close < 0) return null;
      edgeText = text.slice(i + 1, close).trim().replace(/^"(.*)"$/, "$1");
      i = close + 1;
    }
    links.push({ arrow: arrow[0], relation: relationOf(arrow[0]), text: edgeText || undefined, span: { start, end: i } });
    const group = readGroup();
    if (!group) return null;
    groups.push(group);
  }
  skip();
  if (text[i] === ";") i += 1;
  skip();
  return i === n ? { groups, links } : null;
};

interface ScannedEdge {
  from: string;
  to: string;
  arrow: string;
  relation: RelationKind;
  text?: string;
}

const edgesOf = (scan: StatementScan): ScannedEdge[] => {
  const edges: ScannedEdge[] = [];
  scan.links.forEach((link, index) => {
    for (const from of scan.groups[index]) {
      for (const to of scan.groups[index + 1]) {
        edges.push({ from: from.id, to: to.id, arrow: link.arrow, relation: link.relation, text: link.text });
      }
    }
  });
  return edges;
};

// ---------- Parsing the block ----------

const HEADER = /^(flowchart|graph)\s+(TD|TB|LR|RL|BT)\s*;?\s*$/i;
const PIN = /^%%\s*@pos\s+([A-Za-z0-9_]+)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s*$/;
const FENCE_OPEN = /^\s*(`{3,}|~{3,})\s*mermaid\b/;

export interface MapResult {
  map: MapBlock | null;
  issues: FormatIssue[];
}

/** The line of the first ```mermaid fence between two lines, or null. */
export const findMermaidFence = (source: SourceText, from = 1, to = source.lines.length): number | null => {
  for (let line = from; line <= to; line += 1) if (FENCE_OPEN.test(lineAt(source, line))) return line;
  return null;
};

const indentOf = (text: string): string => /^\s*/.exec(text)?.[0] ?? "";

/**
 * Parses the fenced block that opens at `fenceLine`. Line numbers in the result and the
 * issues are lines of the whole file.
 */
export const parseMapBlock = (source: SourceText, fenceLine: number, file = "plan.md"): MapResult => {
  const opening = FENCE_OPEN.exec(lineAt(source, fenceLine));
  if (!opening) return { map: null, issues: [issue(file, fenceLine, "Expected a ```mermaid line here.")] };
  const fence = opening[1];
  const closing = new RegExp(`^\\s*${fence[0] === "`" ? "`" : "~"}{${fence.length},}\\s*$`);
  let endLine = source.lines.length;
  let closed = false;
  for (let line = fenceLine + 1; line <= source.lines.length; line += 1) {
    if (closing.test(lineAt(source, line))) {
      endLine = line;
      closed = true;
      break;
    }
  }
  const lastInside = closed ? endLine - 1 : endLine;
  const result = parseMapLines(source, fenceLine + 1, lastInside, file);
  const issues = result.issues;
  if (!closed) issues.unshift(issue(file, fenceLine, "The map block has no closing ``` line."));
  return { map: { ...result.map, startLine: fenceLine, endLine, closed }, issues };
};

/**
 * Parses map statements from `first` to `last` (inclusive). Used for the fenced block in
 * plan.md and for standalone .mmd files.
 */
export const parseMapLines = (
  source: SourceText,
  first: number,
  last: number,
  file = "plan.md",
): { map: MapBlock; issues: FormatIssue[] } => {
  const issues: FormatIssue[] = [];
  const nodes: MapNode[] = [];
  const edges: MapEdge[] = [];
  const pins: MapPin[] = [];
  const comments: MapLine[] = [];
  const unknown: MapLine[] = [];
  const byId = new Map<string, MapNode>();
  const referenced: { id: string; line: number }[] = [];
  let keyword: MapBlock["keyword"] = "flowchart";
  let direction: MapDirection = "TD";
  let headerLine: number | null = null;
  let headerReported = false;

  for (let line = first; line <= last; line += 1) {
    const raw = lineAt(source, line);
    const text = raw.trim();
    if (text === "") continue;
    if (text.startsWith("%%")) {
      const pin = PIN.exec(text);
      if (pin) pins.push({ id: pin[1], x: Number(pin[2]), y: Number(pin[3]), line });
      else comments.push({ text: raw, line });
      continue;
    }
    if (headerLine === null && !headerReported) {
      const header = HEADER.exec(text);
      if (header) {
        keyword = header[1].toLowerCase() as MapBlock["keyword"];
        direction = header[2].toUpperCase() as MapDirection;
        headerLine = line;
        continue;
      }
      issues.push(issue(file, line, "The map should start with a line like \"flowchart TD\"."));
      headerReported = true;
    }
    const scan = scanStatement(text);
    if (!scan) {
      unknown.push({ text: raw, line });
      issues.push(issue(file, line, `Syncrel does not read this map line, so it is kept as it is: ${text}`, "warning"));
      continue;
    }
    for (const operand of scan.groups.flat()) {
      if (!operand.def) {
        if (scan.links.length === 0) {
          // A bare id on its own line declares a node with Mermaid's default shape.
          if (!byId.has(operand.id)) {
            const node: MapNode = { id: operand.id, type: "feature", label: operand.id, shape: "", syntax: "classic", line };
            byId.set(node.id, node);
            nodes.push(node);
          }
        } else {
          referenced.push({ id: operand.id, line });
        }
        continue;
      }
      const def = operand.def;
      if (byId.has(operand.id)) {
        issues.push(issue(file, line, `${operand.id} is defined twice in the map. The first one is used.`, "warning"));
        continue;
      }
      if (!def.known) {
        issues.push(
          issue(file, line, `The shape "${def.shape}" is not one Syncrel knows, so ${operand.id} is shown as a note.`, "warning"),
        );
      }
      const node: MapNode = {
        id: operand.id,
        type: def.type,
        label: def.label ?? operand.id,
        shape: def.shape,
        syntax: def.syntax,
        line,
      };
      byId.set(node.id, node);
      nodes.push(node);
    }
    for (const edge of edgesOf(scan)) {
      edges.push({ from: edge.from, to: edge.to, relation: edge.relation, ...(edge.text ? { text: edge.text } : {}), line });
    }
  }

  const warned = new Set<string>();
  for (const ref of referenced) {
    if (byId.has(ref.id) || warned.has(ref.id)) continue;
    warned.add(ref.id);
    issues.push(issue(file, ref.line, `${ref.id} is linked in the map but has no node of its own.`, "warning"));
  }
  for (const pin of pins) {
    if (!byId.has(pin.id)) issues.push(issue(file, pin.line, `@pos names ${pin.id}, which is not in the map.`, "warning"));
  }
  if (headerLine === null && !headerReported) {
    issues.unshift(issue(file, Math.max(1, first - 1), "The map has no \"flowchart TD\" line."));
  }

  return {
    map: {
      keyword,
      direction,
      // Without fences (a .mmd file) the block runs from line first - 1 to last.
      startLine: first - 1,
      endLine: last,
      closed: false,
      headerLine,
      nodes,
      edges,
      pins,
      comments,
      unknown,
    },
    issues,
  };
};

// ---------- Writing ----------

export interface NewNode {
  id: string;
  type: EntityType;
  label: string;
}

export interface NewEdge {
  from: string;
  to: string;
  relation: RelationKind;
  text?: string;
}

export const nodeLine = (node: NewNode, indent = "  "): string =>
  `${indent}${node.id}@{ shape: ${TYPE_SHAPES[node.type]}, label: "${encodeLabel(node.label)}" }`;

export const edgeLine = (edge: NewEdge, indent = "  "): string =>
  `${indent}${edge.from} ${RELATION_ARROWS[edge.relation]}${edge.text ? `|${edge.text.replace(/\|/g, "/")}|` : ""} ${edge.to}`;

export const pinLine = (id: string, x: number, y: number, indent = "  "): string =>
  `${indent}%% @pos ${id} ${Math.round(x)} ${Math.round(y)}`;

/** A whole Map block for a new file: fence, header, nodes, a blank line, links, pins. */
export const writeMapBlock = (
  nodes: readonly NewNode[],
  edges: readonly NewEdge[],
  pins: readonly { id: string; x: number; y: number }[] = [],
  direction: MapDirection = "TD",
): string[] => [
  "```mermaid",
  `flowchart ${direction}`,
  ...nodes.map((node) => nodeLine(node)),
  ...(nodes.length > 0 && edges.length > 0 ? [""] : []),
  ...edges.map((edge) => edgeLine(edge)),
  ...pins.map((pin) => pinLine(pin.id, pin.x, pin.y)),
  "```",
];

/** The indentation used inside the block, taken from its first statement. */
const blockIndent = (source: SourceText, map: MapBlock): string => {
  const first = map.nodes[0]?.line ?? map.edges[0]?.line;
  return first ? indentOf(lineAt(source, first)) : "  ";
};

/** The last line inside the block that is not blank (the header, at least). */
const lastContentLine = (source: SourceText, map: MapBlock): number => {
  const last = map.closed ? map.endLine - 1 : map.endLine;
  for (let line = last; line > map.startLine; line -= 1) if (lineAt(source, line).trim() !== "") return line;
  return map.headerLine ?? map.startLine;
};

const findDefinition = (source: SourceText, node: MapNode): { text: string; operand: OperandScan; def: DefScan } => {
  const text = lineAt(source, node.line);
  const offset = text.length - text.trimStart().length;
  const scan = scanStatement(text.trim());
  const operand = scan?.groups.flat().find((candidate) => candidate.id === node.id && candidate.def);
  if (!scan || !operand?.def) throw new Error(`Could not find ${node.id} on line ${node.line}.`);
  const shift = (span: Span): Span => ({ start: span.start + offset, end: span.end + offset });
  const def = operand.def;
  return {
    text,
    operand: { ...operand, span: shift(operand.span) },
    def: {
      ...def,
      span: shift(def.span),
      labelSpan: def.labelSpan && shift(def.labelSpan),
      shapeSpan: def.shapeSpan && shift(def.shapeSpan),
      insertAt: def.insertAt + offset,
    },
  };
};

const splice = (text: string, span: Span, value: string): string => text.slice(0, span.start) + value + text.slice(span.end);

const nodeOf = (map: MapBlock, id: string): MapNode => {
  const node = map.nodes.find((candidate) => candidate.id === id);
  if (!node) throw new Error(`${id} is not in the map.`);
  return node;
};

/** Changes a card's label. Only the node's line changes. */
export const setNodeLabel = (source: SourceText, map: MapBlock, id: string, label: string): SourceText => {
  const node = nodeOf(map, id);
  if (node.label === label) return source;
  if (node.shape === "") {
    // A bare id: give it a definition in place.
    const text = lineAt(source, node.line);
    return replaceLine(source, node.line, text.replace(id, `${id}["${encodeLabel(label)}"]`));
  }
  const { text, def } = findDefinition(source, node);
  const quoted = `"${encodeLabel(label)}"`;
  if (def.labelSpan) return replaceLine(source, node.line, splice(text, def.labelSpan, quoted));
  // Shape syntax without a label key: add one after the last key.
  return replaceLine(source, node.line, splice(text, { start: def.insertAt, end: def.insertAt }, `, label: ${quoted}`));
};

/** Changes a card's type. Only the node's line changes. */
export const setNodeType = (source: SourceText, map: MapBlock, id: string, type: EntityType): SourceText => {
  const node = nodeOf(map, id);
  if (node.type === type && node.shape !== "") return source;
  const text = lineAt(source, node.line);
  if (node.shape === "") return replaceLine(source, node.line, text.replace(id, nodeLine({ id, type, label: node.label }, "")));
  const found = findDefinition(source, node);
  if (found.def.syntax === "shape" && found.def.shapeSpan) {
    return replaceLine(source, node.line, splice(found.text, found.def.shapeSpan, TYPE_SHAPES[type]));
  }
  const rewritten = `@{ shape: ${TYPE_SHAPES[type]}, label: "${encodeLabel(node.label)}" }`;
  return replaceLine(source, node.line, splice(found.text, found.def.span, rewritten));
};

/** Adds a card as one new line after the last node. */
export const addNode = (source: SourceText, map: MapBlock, node: NewNode): SourceText => {
  if (map.nodes.some((candidate) => candidate.id === node.id)) throw new Error(`${node.id} is already in the map.`);
  const nodeOnly = map.nodes.filter((candidate) => !map.edges.some((edge) => edge.line === candidate.line));
  const after = nodeOnly.at(-1)?.line ?? map.headerLine ?? map.startLine;
  return insertLines(source, after, [nodeLine(node, blockIndent(source, map))]);
};

/** Adds a link as one new line after the last link (after a blank line when it is the first). */
export const addEdge = (source: SourceText, map: MapBlock, edge: NewEdge): SourceText => {
  const indent = blockIndent(source, map);
  const lastEdge = map.edges.at(-1)?.line;
  if (lastEdge) return insertLines(source, lastEdge, [edgeLine(edge, indent)]);
  const lastNode = map.nodes.at(-1)?.line;
  if (lastNode) return insertLines(source, lastNode, ["", edgeLine(edge, indent)]);
  return insertLines(source, map.headerLine ?? map.startLine, [edgeLine(edge, indent)]);
};

type LineEdits = Map<number, string[]>;

const applyLineEdits = (source: SourceText, edits: LineEdits): SourceText => {
  let next = source;
  for (const line of [...edits.keys()].sort((a, b) => b - a)) {
    const replacement = edits.get(line) ?? [];
    if (replacement.length === 0) next = removeLines(next, line);
    else {
      next = replaceLine(next, line, replacement[0]);
      next = insertLines(next, line, replacement.slice(1));
    }
  }
  return next;
};

/**
 * Rewrites the statements on one line after keeping only some of its links (and changing
 * some arrows). Node definitions on the line are kept. Links that share a start, arrow and
 * text are written as one fan-out: `A --> B & C`.
 */
const rewriteEdgeLine = (
  text: string,
  keep: (edge: ScannedEdge) => ScannedEdge | null,
  drop: ReadonlySet<string> = new Set(),
): string[] => {
  const indent = indentOf(text);
  const scan = scanStatement(text.trim());
  if (!scan) return [text];
  const definitions = new Map<string, string>();
  const trimmed = text.trim();
  for (const operand of scan.groups.flat()) {
    if (operand.def && !drop.has(operand.id) && !definitions.has(operand.id)) definitions.set(operand.id, trimmed.slice(operand.span.start, operand.span.end));
  }
  const edges = edgesOf(scan)
    .map(keep)
    .filter((edge): edge is ScannedEdge => edge !== null);
  const statements: { from: string; arrow: string; text?: string; to: string[] }[] = [];
  for (const edge of edges) {
    const last = statements.at(-1);
    if (last && last.from === edge.from && last.arrow === edge.arrow && last.text === edge.text) last.to.push(edge.to);
    else statements.push({ from: edge.from, arrow: edge.arrow, text: edge.text, to: [edge.to] });
  }
  const written = new Set<string>();
  const operand = (id: string): string => {
    if (written.has(id)) return id;
    written.add(id);
    return definitions.get(id) ?? id;
  };
  const lines = statements.map(
    (statement) =>
      `${indent}${operand(statement.from)} ${statement.arrow}${statement.text ? `|${statement.text}|` : ""} ${statement.to
        .map(operand)
        .join(" & ")}`,
  );
  for (const [id, definition] of definitions) if (!written.has(id)) lines.push(`${indent}${definition}`);
  return lines;
};

const sameEdge = (a: { from: string; to: string; relation: RelationKind }, b: ScannedEdge): boolean =>
  a.from === b.from && a.to === b.to && a.relation === b.relation;

/** Removes one link. A line with only that link goes; a fan-out line loses one target. */
export const removeEdge = (source: SourceText, map: MapBlock, edge: Pick<MapEdge, "from" | "to" | "relation" | "line">): SourceText => {
  let done = false;
  const lines = rewriteEdgeLine(lineAt(source, edge.line), (candidate) => {
    if (!done && sameEdge(edge, candidate)) {
      done = true;
      return null;
    }
    return candidate;
  });
  if (!done) throw new Error(`No ${edge.from} to ${edge.to} link on line ${edge.line}.`);
  void map;
  return applyLineEdits(source, new Map([[edge.line, lines]]));
};

/** Changes a link's relation. When the link is alone on its line, only its arrow changes. */
export const setEdgeRelation = (
  source: SourceText,
  map: MapBlock,
  edge: Pick<MapEdge, "from" | "to" | "relation" | "line">,
  relation: RelationKind,
): SourceText => {
  if (edge.relation === relation) return source;
  const text = lineAt(source, edge.line);
  const scan = scanStatement(text.trim());
  if (scan && edgesOf(scan).length === 1 && scan.links.length === 1) {
    const offset = text.length - text.trimStart().length;
    const link = scan.links[0];
    const arrow = { start: link.span.start + offset, end: link.span.start + offset + link.arrow.length };
    return replaceLine(source, edge.line, splice(text, arrow, RELATION_ARROWS[relation]));
  }
  let done = false;
  const lines = rewriteEdgeLine(text, (candidate) => {
    if (!done && sameEdge(edge, candidate)) {
      done = true;
      return { ...candidate, relation, arrow: RELATION_ARROWS[relation] };
    }
    return candidate;
  });
  if (!done) throw new Error(`No ${edge.from} to ${edge.to} link on line ${edge.line}.`);
  void map;
  return applyLineEdits(source, new Map([[edge.line, lines]]));
};

/** Pins a card where the person dropped it: rewrites its @pos comment, or adds one. */
export const setPin = (source: SourceText, map: MapBlock, id: string, x: number, y: number): SourceText => {
  const pin = map.pins.find((candidate) => candidate.id === id);
  if (pin) {
    const text = pinLine(id, x, y, indentOf(lineAt(source, pin.line)));
    return text === lineAt(source, pin.line) ? source : replaceLine(source, pin.line, text);
  }
  return insertLines(source, lastContentLine(source, map), [pinLine(id, x, y, blockIndent(source, map))]);
};

/** Removes a card's @pos comment, so the layout places it again. */
export const removePin = (source: SourceText, map: MapBlock, id: string): SourceText => {
  const pin = map.pins.find((candidate) => candidate.id === id);
  return pin ? removeLines(source, pin.line) : source;
};

/** Removes a card: its node line, every link to or from it, and its pin. */
export const removeNode = (source: SourceText, map: MapBlock, id: string): SourceText => {
  const node = nodeOf(map, id);
  const edits: LineEdits = new Map();
  const touched = new Set(map.edges.filter((edge) => edge.from === id || edge.to === id).map((edge) => edge.line));
  touched.add(node.line);
  for (const line of touched) {
    const text = lineAt(source, line);
    const scan = scanStatement(text.trim());
    if (scan && scan.links.length === 0) {
      // A definition line: drop this node, keep any others defined on it.
      const rest = scan.groups[0].filter((operand) => operand.id !== id);
      const trimmed = text.trim();
      edits.set(line, rest.length === 0 ? [] : [`${indentOf(text)}${rest.map((operand) => trimmed.slice(operand.span.start, operand.span.end)).join(" & ")}`]);
      continue;
    }
    edits.set(line, rewriteEdgeLine(text, (edge) => (edge.from === id || edge.to === id ? null : edge), new Set([id])));
  }
  for (const pin of map.pins) if (pin.id === id) edits.set(pin.line, []);
  return applyLineEdits(source, edits);
};

// ---------- The block as text (the source split) ----------

/** The lines between the block's fences, and the plan.md line of the first of them. */
export const mapBlockLines = (source: SourceText, map: MapBlock): { lines: string[]; first: number } => {
  const first = map.startLine + 1;
  const last = map.closed ? map.endLine - 1 : map.endLine;
  return { lines: last >= first ? linesBetween(source, first, last) : [], first };
};

const ANY_FENCE = /^\s*(`{3,}|~{3,})\s*$/;
const ANY_FENCE_OPEN = /^\s*(`{3,}|~{3,})\s*(mermaid)?\s*$/i;

/** The first line (from 1) that is a bare ``` fence, which would end the map block early. */
export const fenceLineIn = (text: string): number | null => {
  const index = text.split(/\r\n?|\n/).findIndex((line) => ANY_FENCE.test(line));
  return index < 0 ? null : index + 1;
};

/** Pasted Mermaid, ready for the block: no fences around it, no blank lines at the ends, \n line breaks. */
export const stripMermaidFences = (text: string): string => {
  const lines = text.replace(/^﻿/, "").replace(/\r\n?/g, "\n").split("\n");
  const trim = () => {
    while (lines.length > 0 && lines[0].trim() === "") lines.shift();
    while (lines.length > 0 && lines[lines.length - 1].trim() === "") lines.pop();
  };
  trim();
  if (lines.length > 0 && ANY_FENCE_OPEN.test(lines[0])) {
    lines.shift();
    if (lines.length > 0 && ANY_FENCE.test(lines[lines.length - 1])) lines.pop();
    trim();
  }
  return lines.join("\n");
};

/**
 * Replaces everything between the block's fences with `text`, one line per line. The fences
 * and the rest of the file stay as they are.
 */
export const setMapBlockText = (source: SourceText, map: MapBlock, text: string): SourceText => {
  if (!map.closed) throw new Error("The map block has no closing ``` line.");
  const fence = fenceLineIn(text);
  if (fence !== null) throw new Error(`Line ${fence} is a \`\`\` line, which would end the map block early.`);
  const lines = text === "" ? [] : text.replace(/\r\n?/g, "\n").split("\n");
  const { lines: before, first } = mapBlockLines(source, map);
  if (before.length === lines.length && before.every((line, index) => line === lines[index])) return source;
  const cleared = before.length > 0 ? removeLines(source, first, first + before.length - 1) : source;
  return insertLines(cleared, map.startLine, lines);
};
