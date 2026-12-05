// WebMCP (ARCHITECTURE.md §10). When the browser offers `navigator.modelContext`, an agent working
// in the browser can read the open plan and review what changed since the person last looked,
// with the same Approve and Send back the agent panel offers. A lazy chunk: app.ts loads it only
// when `navigator.modelContext` exists, and otherwise nothing happens.

import type { Store } from "../store/app-state";
import { changeWords, seenScores } from "./review/changes";
import { isEditable } from "./shell/banner";

interface ToolResult {
  content: { type: "text"; text: string }[];
  isError?: boolean;
}

export interface WebMcpTool {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations: { readOnlyHint: boolean };
  execute(input: Record<string, unknown>): Promise<ToolResult>;
}

/** The parts of the WebMCP API Syncrel uses: one tool at a time, or all tools at once. */
export interface ModelContext {
  registerTool?(tool: WebMcpTool): unknown;
  provideContext?(context: { tools: WebMcpTool[] }): unknown;
}

export interface WebMcpContext {
  store: Store;
  /** The plan's files as last read or written. */
  files(): Record<string, string>;
  approve(keys: ReadonlySet<string> | "all"): void;
  sendBack(keys: ReadonlySet<string> | "all", note: string): Promise<boolean>;
}

const text = (value: string, isError = false): ToolResult => ({ content: [{ type: "text", text: value }], ...(isError ? { isError } : {}) });
const NO_PLAN = "No plan is open in Syncrel yet.";

const keysSchema = {
  type: "array",
  items: { type: "string" },
  description: "The keys of the changes, from changes_list. Leave it out for all of them.",
};

/** The keys asked for, all of them, or the first key that isn't a change. */
const chosenKeys = (input: Record<string, unknown>, open: readonly string[]): ReadonlySet<string> | "all" | { unknown: string } => {
  if (!Array.isArray(input.keys)) return "all";
  const keys = input.keys.filter((key): key is string => typeof key === "string");
  const unknown = keys.find((key) => !open.includes(key));
  return unknown !== undefined ? { unknown } : new Set(keys);
};

export const webMcpTools = (context: WebMcpContext): WebMcpTool[] => {
  const openKeys = () => context.store.get().review?.items.map((item) => item.key) ?? [];
  const count = (keys: ReadonlySet<string> | "all") => (keys === "all" ? openKeys().length : keys.size);
  const changes = (n: number) => `${n} ${n === 1 ? "change" : "changes"}`;
  return [
    {
      name: "plan_read",
      title: "Read the plan",
      description:
        "Reads a file of the plan open in Syncrel. Without a path it returns plan.md (the map, cards, phases, decisions and questions) and lists the other files, such as specs, log.md and review.md.",
      inputSchema: { type: "object", properties: { path: { type: "string", description: 'For example "plan.md" or "specs/SR-14-usage-billing.md".' } } },
      annotations: { readOnlyHint: true },
      async execute(input) {
        const files = context.files();
        if (!context.store.get().graph || !files["plan.md"]) return text(NO_PLAN, true);
        const path = typeof input.path === "string" && input.path.trim() ? input.path.trim().replace(/^(\.\/)?(\.syncrel\/)?/, "") : "plan.md";
        const found = files[path];
        if (found === undefined) return text(`The plan has no ${path}. Its files: ${Object.keys(files).sort().join(", ")}.`, true);
        if (input.path !== undefined) return text(found);
        const others = Object.keys(files).filter((name) => name !== path).sort();
        return text(`${found.trimEnd()}\n\n---\nOther files: ${others.join(", ") || "none"}.`);
      },
    },
    {
      name: "changes_list",
      title: "List changes to review",
      description:
        "What changed in the plan since the person last looked, as JSON: each change's key, what it is, where it is and the score it moved. Approve or send back changes by key.",
      inputSchema: { type: "object", properties: {} },
      annotations: { readOnlyHint: true },
      async execute() {
        const state = context.store.get();
        if (!state.graph) return text(NO_PLAN, true);
        const review = state.review;
        if (!review) return text("[]");
        const before = seenScores(review.seen, state.graph);
        const graph = state.graph;
        return text(JSON.stringify(review.items.map((item) => ({ key: item.key, ...changeWords(item, graph, before) })), null, 2));
      },
    },
    {
      name: "change_approve",
      title: "Approve changes",
      description: "Marks changes as looked at and fine, as Looks good does in the agent panel. Give their keys from changes_list, or none for all of them.",
      inputSchema: { type: "object", properties: { keys: keysSchema } },
      annotations: { readOnlyHint: false },
      async execute(input) {
        if (!context.store.get().graph) return text(NO_PLAN, true);
        const keys = chosenKeys(input, openKeys());
        if (typeof keys === "object" && "unknown" in keys) return text(`There is no change ${keys.unknown} to review. Run changes_list to see them.`, true);
        const n = count(keys);
        if (n === 0) return text("Nothing to approve: there are no changes to review.");
        context.approve(keys);
        return text(`Approved ${changes(n)}.`);
      },
    },
    {
      name: "change_send_back",
      title: "Send changes back",
      description:
        "Sends changes back to the agent that made them, with a note. The note goes to review.md for its next session, and the changes count as looked at. Give their keys from changes_list, or none for all of them.",
      inputSchema: {
        type: "object",
        properties: { note: { type: "string", description: "What to change, in a sentence or two." }, keys: keysSchema },
        required: ["note"],
      },
      annotations: { readOnlyHint: false },
      async execute(input) {
        const state = context.store.get();
        if (!state.graph) return text(NO_PLAN, true);
        if (!isEditable(state)) return text("This plan is open read-only, so the note can't be written to review.md. Open the repo folder in Syncrel to send changes back.", true);
        const note = typeof input.note === "string" ? input.note.trim() : "";
        if (!note) return text("Say what to change in note.", true);
        const keys = chosenKeys(input, openKeys());
        if (typeof keys === "object" && "unknown" in keys) return text(`There is no change ${keys.unknown} to review. Run changes_list to see them.`, true);
        const n = count(keys);
        if (n === 0) return text("Nothing to send back: there are no changes to review.");
        if (!(await context.sendBack(keys, note))) return text("The note could not be saved to review.md. Check that Syncrel can still write to the folder.", true);
        return text(`Sent back ${changes(n)}. The note is in review.md for the agent's next session.`);
      },
    },
  ];
};

/** Registers the tools with the browser; returns how many. */
export const registerWebMcp = (modelContext: ModelContext, context: WebMcpContext): number => {
  const tools = webMcpTools(context);
  if (typeof modelContext.registerTool === "function") for (const tool of tools) modelContext.registerTool(tool);
  else if (typeof modelContext.provideContext === "function") modelContext.provideContext({ tools });
  else return 0;
  return tools.length;
};
