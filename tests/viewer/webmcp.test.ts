import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { graphFromFolder } from "../../src/model/graph";
import { reviewItems, snapshotOf } from "../../src/model/review";
import { type AppState, createStore, initialState } from "../../src/store/app-state";
import { type WebMcpContext, type WebMcpTool, registerWebMcp, webMcpTools } from "../../src/viewer/webmcp";
import { agentChange, agentLogEntry } from "../support/agent-change";

const DIR = "public/examples/q3-product-strategy/.syncrel";
const read = (path: string) => readFileSync(`${DIR}/${path}`, "utf8");
const FILES = { "plan.md": agentChange(read("plan.md")), "log.md": agentLogEntry(read("log.md")), "review.md": read("review.md") };
const BEFORE = graphFromFolder({ "plan.md": read("plan.md"), "log.md": read("log.md") });
const AFTER = graphFromFolder(FILES);

const setup = (patch: Partial<AppState> = {}) => {
  const seen = snapshotOf(BEFORE, 0);
  const store = createStore(
    initialState({
      graph: AFTER,
      source: { kind: "folder", repo: "acme-app", readOnly: false },
      review: { seen, items: reviewItems(seen, AFTER) },
      ...patch,
    }),
  );
  const context: WebMcpContext = { store, files: () => FILES, approve: vi.fn(), sendBack: vi.fn(async () => true) };
  const tools = new Map(webMcpTools(context).map((tool) => [tool.name, tool]));
  const call = async (name: string, input: Record<string, unknown> = {}) => {
    const result = await (tools.get(name) as WebMcpTool).execute(input);
    return { text: result.content[0].text, isError: result.isError === true };
  };
  return { store, context, call };
};

describe("WebMCP", () => {
  it("registers the read and review tools one by one, or all at once", () => {
    const { context } = setup();
    const registerTool = vi.fn();
    expect(registerWebMcp({ registerTool }, context)).toBe(4);
    expect(registerTool.mock.calls.map(([tool]) => [tool.name, tool.annotations.readOnlyHint])).toEqual([
      ["plan_read", true],
      ["changes_list", true],
      ["change_approve", false],
      ["change_send_back", false],
    ]);
    const provideContext = vi.fn();
    expect(registerWebMcp({ provideContext }, context)).toBe(4);
    expect(provideContext.mock.calls[0][0].tools).toHaveLength(4);
    expect(registerWebMcp({}, context)).toBe(0);
  });

  it("reads the open plan's files", async () => {
    const { call } = setup();
    const plan = await call("plan_read");
    expect(plan.text.startsWith(FILES["plan.md"].trimEnd())).toBe(true);
    expect(plan.text).toContain("Other files: log.md, review.md.");
    expect((await call("plan_read", { path: ".syncrel/log.md" })).text).toBe(FILES["log.md"]);
    expect(await call("plan_read", { path: "specs/none.md" })).toEqual({ text: "The plan has no specs/none.md. Its files: log.md, plan.md, review.md.", isError: true });
  });

  it("lists the changes since the person last looked, with their keys and words", async () => {
    const { store, call } = setup();
    const listed = JSON.parse((await call("changes_list")).text) as { key: string; title: string; detail: string }[];
    expect(listed.map((change) => change.key)).toEqual(store.get().review?.items.map((item) => item.key));
    expect(listed.some((change) => change.title === "New deliverable: Usage preview in admin console")).toBe(true);
    expect(listed[0].detail).toMatch(/plan\.md/);
  });

  it("approves some changes or all of them", async () => {
    const { store, context, call } = setup();
    const [first, second] = store.get().review?.items.map((item) => item.key) ?? [];
    expect(await call("change_approve", { keys: [first, second] })).toEqual({ text: "Approved 2 changes.", isError: false });
    expect(context.approve).toHaveBeenLastCalledWith(new Set([first, second]));
    const total = store.get().review?.items.length ?? 0;
    expect((await call("change_approve")).text).toBe(`Approved ${total} changes.`);
    expect(context.approve).toHaveBeenLastCalledWith("all");
    expect(await call("change_approve", { keys: ["card:Z9"] })).toEqual({ text: "There is no change card:Z9 to review. Run changes_list to see them.", isError: true });
  });

  it("sends changes back with a note, only when the plan can be written", async () => {
    const { store, context, call } = setup();
    const [first] = store.get().review?.items.map((item) => item.key) ?? [];
    expect(await call("change_send_back", { keys: [first], note: "Keep impact at 3." })).toEqual({
      text: "Sent back 1 change. The note is in review.md for the agent's next session.",
      isError: false,
    });
    expect(context.sendBack).toHaveBeenCalledWith(new Set([first]), "Keep impact at 3.");
    expect((await call("change_send_back", { note: " " })).isError).toBe(true);

    const readOnly = setup({ source: { kind: "github", repo: "acme/acme-app", readOnly: true } });
    const refused = await readOnly.call("change_send_back", { note: "Keep impact at 3." });
    expect(refused.isError).toBe(true);
    expect(refused.text).toContain("open read-only");
    expect(readOnly.context.sendBack).not.toHaveBeenCalled();
  });

  it("says when no plan is open", async () => {
    const { call } = setup({ graph: null, review: null });
    for (const name of ["plan_read", "changes_list", "change_approve", "change_send_back"]) {
      expect(await call(name, { note: "x" })).toEqual({ text: "No plan is open in Syncrel yet.", isError: true });
    }
  });
});
