// `syncrel mcp`: a Model Context Protocol server over stdio (ARCHITECTURE.md §10), so an agent
// can read and keep the plan with tools instead of shell commands. JSON-RPC 2.0, one message per
// line, by hand: initialize, ping, tools/list and tools/call. The tools reuse the commands, so
// they read and write exactly as `syncrel next`, `check`, `done`, `log` and `review` do.

import { createInterface } from "node:readline";
import type { EntityType } from "../domain/types";
import { parseReview, resolveReviewNote } from "../format/review";
import { fromSource } from "../format/source";
import type { RelationKind } from "../format/types";
import { EditConflict, type PlanEdit, addCard, linkCards, renameCard, setCardType, setCardValue } from "../model/edits";
import { type Flags, type Io, check, done, log, next, openPlan, review } from "./commands";
import { PLAN_DIR, writePlanFile } from "./folder";

/** Protocol versions this server speaks, newest first. It uses nothing that changed between them. */
export const PROTOCOL_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

const TYPES: EntityType[] = ["goal", "actor", "impact", "feature", "deliverable", "feedback", "note"];
const RELATIONS: RelationKind[] = ["drives", "blocks", "signal", "handoff"];

interface ToolResult {
  content: { type: "text"; text: string }[];
  isError?: boolean;
}

interface Tool {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations: { readOnlyHint: boolean; destructiveHint: false; idempotentHint: boolean };
  call(args: Record<string, unknown>, io: Io): Promise<ToolResult>;
}

const text = (value: string, isError = false): ToolResult => ({ content: [{ type: "text", text: value.trimEnd() }], ...(isError ? { isError } : {}) });

/** Runs a command with its output caught, as a tool result. */
const viaCommand = async (io: Io, command: (io: Io) => Promise<number>, failsOnCode = true): Promise<ToolResult> => {
  let out = "";
  let err = "";
  const code = await command({ ...io, out: (value) => (out += value), err: (value) => (err += value) });
  return text(`${out}${err}`, failsOnCode && code !== 0);
};

const object = (properties: Record<string, unknown>, required: string[] = []) => ({
  type: "object",
  properties,
  ...(required.length ? { required } : {}),
  additionalProperties: false,
});

const string = (description: string) => ({ type: "string", description });
const words = (value: unknown): string | undefined => (typeof value === "string" && value.trim() ? value.trim() : undefined);

const readTool: Tool = {
  name: "plan_read",
  title: "Read the plan",
  description:
    "Reads a file of the plan in .syncrel/. Without a path it returns plan.md (the map, cards, phases, decisions and questions) and lists the other files, such as specs/SR-14-usage-billing.md, log.md, review.md and rules.md.",
  inputSchema: object({ path: string('A file inside .syncrel/, for example "plan.md" or "specs/SR-14-usage-billing.md". Leave it out for plan.md.') }),
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
  async call(args, io) {
    const plan = await openPlan({ ...io, err: () => undefined });
    if (!plan) return text(`No ${PLAN_DIR}/plan.md here or in any folder above. Run syncrel init to start one.`, true);
    const path = (words(args.path) ?? "plan.md").replace(/\\/g, "/").replace(/^(\.\/)?(\.syncrel\/)?/, "");
    const found = plan.files[path];
    const others = Object.keys(plan.files).filter((name) => name !== path).sort();
    if (found === undefined) return text(`${PLAN_DIR}/ has no ${path}. Its files: ${Object.keys(plan.files).sort().join(", ")}.`, true);
    return text(args.path === undefined ? `${found.trimEnd()}\n\n---\nOther files in ${PLAN_DIR}/: ${others.join(", ") || "none"}.` : found);
  },
};

const nextTool: Tool = {
  name: "plan_next",
  title: "Next task",
  description:
    "The task to work on: the one under way, or else the first that can start. Gives its phase, its card, the path of its spec and its done-when list, as JSON.",
  inputSchema: object({}),
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
  call: (_args, io) => viaCommand(io, (caught) => next(caught, { json: true })),
};

const checkTool: Tool = {
  name: "plan_check",
  title: "Check the plan",
  description:
    "Runs the plan checks that .syncrel/rules.md turns on and returns every result as JSON, with the file and line of each problem. Run it before you end a session and fix anything failing.",
  inputSchema: object({}),
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
  // A failing check is a result, not a failed call.
  call: (_args, io) => viaCommand(io, (caught) => check(caught, { json: true }), false),
};

const doneTool: Tool = {
  name: "task_done",
  title: "Tick a task",
  description: "Ticks a task in plan.md, such as 2.4, and says what comes next. Only the task's line changes.",
  inputSchema: object({ id: string('The task id, for example "2.4".') }, ["id"]),
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
  call: (args, io) => viaCommand(io, (caught) => done(caught, {}, words(args.id))),
};

const logTool: Tool = {
  name: "log_add",
  title: "Log the session",
  description: "Adds one entry for this session to the top of .syncrel/log.md: what you did, what comes next and any question for the person.",
  inputSchema: object(
    {
      did: string("What you did this session."),
      next: string("What comes next."),
      asked: string("A question you need the person to answer, if any."),
      by: string('Who worked, for example "Claude Code". Defaults to "Agent".'),
    },
    ["did"],
  ),
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
  call: (args, io) => {
    const flags: Flags = { did: words(args.did), next: words(args.next), asked: words(args.asked), by: words(args.by) };
    return viaCommand(io, (caught) => log(caught, flags));
  },
};

const reviewListTool: Tool = {
  name: "review_list",
  title: "List review notes",
  description:
    "The notes people left in .syncrel/review.md, as JSON. By default only the open ones; read them first and deal with them. Each note has a number to pass to review_resolve.",
  inputSchema: object({ all: { type: "boolean", description: "Also list the notes already done." } }),
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
  call: (args, io) => viaCommand(io, (caught) => review(caught, { json: true, all: args.all === true })),
};

const reviewResolveTool: Tool = {
  name: "review_resolve",
  title: "Resolve a review note",
  description: 'Marks a note in review.md done and writes what you did after "done:". Only the note\'s line changes.',
  inputSchema: object(
    {
      number: { type: "integer", minimum: 1, description: "The note's number from review_list." },
      reply: string("What you did about it, in a sentence."),
    },
    ["number", "reply"],
  ),
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
  async call(args, io) {
    const plan = await openPlan({ ...io, err: () => undefined });
    if (!plan) return text(`No ${PLAN_DIR}/plan.md here or in any folder above. Run syncrel init to start one.`, true);
    const reply = words(args.reply);
    if (!reply) return text("Say what you did about the note in reply.", true);
    const parsed = parseReview(plan.files["review.md"] ?? "");
    const note = typeof args.number === "number" ? parsed.notes[args.number - 1] : undefined;
    if (!note) return text(`review.md has no note ${String(args.number)}. It has ${parsed.notes.length}: run review_list to see them.`, true);
    await writePlanFile(plan.dir, "review.md", fromSource(resolveReviewNote(parsed.source, note, reply)));
    return text(`Marked note ${String(args.number)} done: ${note.subject} · ${note.text}`);
  },
};

const cardTool: Tool = {
  name: "card_upsert",
  title: "Add or change a card",
  description:
    "Adds a card to the plan, or changes one: its name, its type, its fields (columns of the cards table, such as status, horizon, owner, reach or effort) and its links on the map. Give id to change a card; leave it out, with type and label, to add one. Only the lines that change are written.",
  inputSchema: object({
    id: string('The card to change, for example "F2". Leave it out to add a card.'),
    type: { type: "string", enum: TYPES, description: "The card's type. Needed for a new card." },
    label: string("The card's name. Needed for a new card."),
    fields: {
      type: "object",
      description: 'Values to set, by column name, for example {"status": "active", "effort": "3"}. An empty string clears one.',
      additionalProperties: { type: "string" },
    },
    links: {
      type: "array",
      description: 'Links to add on the map. Each has "to" (this card points at it) or "from" (it points at this card), and a relation.',
      items: object({
        to: string("The card this one points at."),
        from: string("The card that points at this one."),
        relation: { type: "string", enum: RELATIONS, description: 'How they relate. Defaults to "drives".' },
      }),
    },
  }),
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
  async call(args, io) {
    const plan = await openPlan({ ...io, err: () => undefined });
    if (!plan) return text(`No ${PLAN_DIR}/plan.md here or in any folder above. Run syncrel init to start one.`, true);
    let source = plan.files["plan.md"];
    const apply = (edit: PlanEdit) => (source = edit(source));
    const said: string[] = [];
    const cardId = words(args.id);
    const type = typeof args.type === "string" && TYPES.includes(args.type as EntityType) ? (args.type as EntityType) : undefined;
    if (args.type !== undefined && !type) return text(`A card's type is one of ${TYPES.join(", ")}.`, true);
    const label = words(args.label);
    let id: string;
    try {
      if (cardId) {
        const card = plan.graph.cards.find((entry) => entry.id === cardId);
        if (!card) return text(`plan.md has no card ${cardId}. Leave id out, with type and label, to add a card.`, true);
        id = cardId;
        if (label && label !== card.label) {
          apply(renameCard(id, label));
          said.push(`renamed it ${label}`);
        }
        if (type && type !== card.type) {
          apply(setCardType(id, type));
          said.push(`made it a ${type}`);
        }
      } else {
        if (!type || !label) return text("A new card needs a type and a label.", true);
        const added = addCard(type, label);
        apply(added.edit);
        id = added.id();
      }
      const fields = args.fields && typeof args.fields === "object" ? Object.entries(args.fields as Record<string, unknown>) : [];
      for (const [column, value] of fields) {
        if (typeof value !== "string") return text(`The ${column} field needs a string value.`, true);
        apply(setCardValue(id, column, value.trim()));
        said.push(value.trim() ? `set ${column} to ${value.trim()}` : `cleared ${column}`);
      }
      const links = Array.isArray(args.links) ? (args.links as Record<string, unknown>[]) : [];
      for (const link of links) {
        const relation = (typeof link.relation === "string" ? link.relation : "drives") as RelationKind;
        if (!RELATIONS.includes(relation)) return text(`A link's relation is one of ${RELATIONS.join(", ")}.`, true);
        const to = words(link.to);
        const from = words(link.from);
        if (!to === !from) return text('Each link needs either "to" or "from".', true);
        const other = (to ?? from) as string;
        if (!plan.graph.cards.some((card) => card.id === other)) return text(`plan.md has no card ${other} to link to.`, true);
        apply(to ? linkCards(id, to, relation) : linkCards(from as string, id, relation));
        said.push(to ? `linked it to ${to} (${relation})` : `linked ${from} to it (${relation})`);
      }
    } catch (error) {
      if (error instanceof EditConflict) return text(error.message, true);
      throw error;
    }
    if (source === plan.files["plan.md"]) return text(`Nothing to change on ${id}.`);
    await writePlanFile(plan.dir, "plan.md", source);
    const name = label ?? plan.graph.cards.find((entry) => entry.id === id)?.label ?? id;
    return text(cardId ? `Changed ${id} ${name}: ${said.join(", ")}.` : `Added ${id} ${name}${said.length ? ` and ${said.join(", ")}` : ""}.`);
  },
};

export const TOOLS: Tool[] = [readTool, nextTool, checkTool, doneTool, logTool, reviewListTool, reviewResolveTool, cardTool];

// ---------- JSON-RPC ----------

type Id = string | number | null;
interface Request {
  jsonrpc: "2.0";
  id?: Id;
  method: string;
  params?: Record<string, unknown>;
}

const reply = (id: Id, result: unknown) => ({ jsonrpc: "2.0" as const, id, result });
const failure = (id: Id, code: number, message: string) => ({ jsonrpc: "2.0" as const, id, error: { code, message } });

/** The answer to one message, or null for a notification, which gets none. */
export const handle = async (message: unknown, io: Io): Promise<object | null> => {
  if (!message || typeof message !== "object" || Array.isArray(message) || (message as Request).jsonrpc !== "2.0" || typeof (message as Request).method !== "string") {
    return failure((message as Request | null)?.id ?? null, -32600, "Not a JSON-RPC 2.0 request.");
  }
  const { id, method, params = {} } = message as Request;
  if (id === undefined) return null;
  if (method === "initialize") {
    const asked = typeof params.protocolVersion === "string" ? params.protocolVersion : "";
    return reply(id, {
      protocolVersion: PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0],
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: "syncrel", title: "Syncrel", version: __APP_VERSION__ },
      instructions:
        "This repo keeps its plan in .syncrel/. Start with review_list and deal with the open notes, then plan_next. Tick tasks with task_done, add one log_add entry per session, and run plan_check before you end.",
    });
  }
  if (method === "ping") return reply(id, {});
  if (method === "tools/list") return reply(id, { tools: TOOLS.map(({ call: _call, ...tool }) => tool) });
  if (method === "tools/call") {
    const tool = TOOLS.find((entry) => entry.name === params.name);
    if (!tool) return failure(id, -32602, `Unknown tool: ${String(params.name)}.`);
    const args = params.arguments && typeof params.arguments === "object" ? (params.arguments as Record<string, unknown>) : {};
    try {
      return reply(id, await tool.call(args, io));
    } catch (error) {
      return reply(id, text(`${tool.name} stopped: ${error instanceof Error ? error.message : String(error)}`, true));
    }
  }
  return failure(id, -32601, `Method not found: ${method}.`);
};

/**
 * Serves one message per line from `input` until it ends, answering through io.out. Nothing else
 * may go to stdout, so anything for a person goes to io.err.
 */
export const serve = async (input: NodeJS.ReadableStream, io: Io): Promise<number> => {
  const lines = createInterface({ input, crlfDelay: Infinity });
  let queue = Promise.resolve();
  for await (const line of lines) {
    if (!line.trim()) continue;
    // Answer in order, one at a time: a write tool must finish before the next read.
    queue = queue.then(async () => {
      let message: unknown;
      try {
        message = JSON.parse(line);
      } catch {
        io.out(`${JSON.stringify(failure(null, -32700, "That line is not JSON."))}\n`);
        return;
      }
      const answer = await handle(message, io);
      if (answer) io.out(`${JSON.stringify(answer)}\n`);
    });
    await queue;
  }
  await queue;
  return 0;
};

