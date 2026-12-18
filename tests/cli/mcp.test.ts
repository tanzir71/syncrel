import { cp, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { afterEach, describe, expect, it } from "vitest";
import type { Io } from "../../src/cli/commands";
import { run } from "../../src/cli/main";
import { PROTOCOL_VERSIONS, TOOLS, handle, serve } from "../../src/cli/mcp";

const EXAMPLE = join(process.cwd(), "public/examples/q3-product-strategy/.syncrel");
const SESSION = join(process.cwd(), "tests/cli/fixtures/mcp-session.jsonl");

const made: string[] = [];

const exampleRepo = async (): Promise<string> => {
  const dir = await mkdtemp(join(tmpdir(), "syncrel-mcp-"));
  made.push(dir);
  await cp(EXAMPLE, join(dir, ".syncrel"), { recursive: true });
  return dir;
};

afterEach(async () => {
  await Promise.all(made.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

interface Answer {
  jsonrpc: "2.0";
  id: string | number | null;
  result?: { content?: { type: string; text: string }[]; isError?: boolean; [key: string]: unknown };
  error?: { code: number; message: string };
}

/** Plays recorded lines into the server, as a client writes them to stdin, and reads every answer. */
const play = async (cwd: string, lines: string[]): Promise<{ answers: Answer[]; err: string }> => {
  let out = "";
  let err = "";
  const io: Io = { cwd, out: (text) => (out += text), err: (text) => (err += text), now: () => new Date(2026, 11, 6, 9, 30) };
  expect(await serve(Readable.from(lines.map((line) => `${line}\n`)), io)).toBe(0);
  return { answers: out.trim().split("\n").map((line) => JSON.parse(line) as Answer), err };
};

const textOf = (answer: Answer | undefined): string => answer?.result?.content?.[0]?.text ?? "";

describe("syncrel mcp", () => {
  it("plays a recorded session: reads, ticks a task, adds a card, resolves a note and logs", async () => {
    const dir = await exampleRepo();
    const recorded = (await readFile(SESSION, "utf8")).trim().split(/\r?\n/);
    const { answers, err } = await play(dir, recorded);
    expect(err).toBe("");
    // The initialized notification gets no answer; every request gets one, in order.
    expect(answers.map((answer) => answer.id)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
    const byId = new Map(answers.map((answer) => [answer.id, answer]));

    expect(byId.get(0)?.result).toMatchObject({
      protocolVersion: "2025-06-18",
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: "syncrel", title: "Syncrel" },
    });

    const tools = byId.get(1)?.result?.tools as { name: string; inputSchema: { type: string } }[];
    expect(tools.map((tool) => tool.name)).toEqual([
      "plan_read",
      "plan_next",
      "plan_check",
      "task_done",
      "log_add",
      "review_list",
      "review_resolve",
      "card_upsert",
    ]);
    for (const tool of tools) expect(tool.inputSchema.type).toBe("object");
    expect(tools[0]).not.toHaveProperty("call");

    expect(JSON.parse(textOf(byId.get(2)))).toEqual([]);
    expect(JSON.parse(textOf(byId.get(3)))).toMatchObject({ underWay: true, task: { id: "2.4" }, spec: ".syncrel/specs/SR-14-usage-billing.md" });
    expect(textOf(byId.get(4))).toContain("## Done when");
    expect(textOf(byId.get(5))).toContain("Ticked 2.4 Invoice line items in plan.md.");
    expect(textOf(byId.get(6))).toBe(
      "Added F5 Usage alerts and set status to planned, set effort to 2, linked I1 to it (drives), linked it to F1 (blocks).",
    );
    expect(textOf(byId.get(7))).toBe("Changed F4 Engineering export: renamed it Engineering export, set owner to Dana.");
    expect(textOf(byId.get(8))).toBe("Marked note 2 done: Plan · Approved.");
    expect(textOf(byId.get(9))).toBe("Added a session by Claude Code to the top of log.md.");

    const checked = byId.get(10)?.result;
    expect(checked?.isError).toBeUndefined();
    expect(JSON.parse(textOf(byId.get(10))).counts).toMatchObject({ failing: 0 });

    expect(byId.get(11)?.result).toEqual({});
    expect(byId.get(12)?.error).toEqual({ code: -32602, message: "Unknown tool: plan_delete." });
    expect(byId.get(13)?.error).toEqual({ code: -32601, message: "Method not found: resources/list." });

    // What the session wrote, line by line.
    const plan = await readFile(join(dir, ".syncrel", "plan.md"), "utf8");
    expect(plan).toMatch(/- \[x\] 2\.4 Invoice line items/);
    expect(plan).toContain('F5@{ shape: rect, label: "Usage alerts" }');
    expect(plan).toContain("I1 --> F5");
    expect(plan).toContain("F5 --x F1");
    expect(plan).toContain('label: "Engineering export"');
    expect(plan).toMatch(/\| F4 \| Engineering export \|.*\| Dana \|/);
    expect(await readFile(join(dir, ".syncrel", "review.md"), "utf8")).toContain("- [x] 2026-12-04 18:30 · Plan · Approved. done: started phase 2.");
    expect((await readFile(join(dir, ".syncrel", "log.md"), "utf8")).split("\n").slice(2, 5)).toEqual([
      "## 2026-12-06 09:30 · Claude Code",
      "- Did: Ticked 2.4 and added usage alerts.",
      "- Next: Admin usage preview.",
    ]);
  });

  it("answers in the version the client asks for, or its newest", async () => {
    const io: Io = { cwd: process.cwd(), out: () => undefined, err: () => undefined };
    const asked = async (version: string) =>
      ((await handle({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: version } }, io)) as Answer).result?.protocolVersion;
    expect(await asked("2024-11-05")).toBe("2024-11-05");
    expect(await asked("2030-01-01")).toBe(PROTOCOL_VERSIONS[0]);
  });

  it("says what went wrong as a tool error the agent can read", async () => {
    const dir = await exampleRepo();
    const call = (name: string, args: Record<string, unknown>) => JSON.stringify({ jsonrpc: "2.0", id: name, method: "tools/call", params: { name, arguments: args } });
    const { answers } = await play(dir, [
      call("task_done", { id: "9.9" }),
      call("review_resolve", { number: 7, reply: "Done." }),
      call("plan_read", { path: "../package.json" }),
      call("card_upsert", { type: "feature" }),
      call("card_upsert", { id: "F99", label: "Ghost" }),
      call("card_upsert", { id: "F1", links: [{ to: "F42" }] }),
      call("card_upsert", { id: "F1", links: [{ to: "F2", relation: "likes" }] }),
      '{"jsonrpc":"2.0","id":"bad","params":{}}',
      "{not json",
    ]);
    const errors = answers.slice(0, 7).map((answer) => [answer.result?.isError, textOf(answer)]);
    expect(errors).toEqual([
      [true, "plan.md has no task 9.9. Task ids look like 2.4: run syncrel next to see one."],
      [true, "review.md has no note 7. It has 2: run review_list to see them."],
      [true, expect.stringContaining(".syncrel/ has no ../package.json. Its files: log.md, plan.md, review.md")],
      [true, "A new card needs a type and a label."],
      [true, "plan.md has no card F99. Leave id out, with type and label, to add a card."],
      [true, "plan.md has no card F42 to link to."],
      [true, "A link's relation is one of drives, blocks, signal, handoff."],
    ]);
    expect(answers[7].error?.code).toBe(-32600);
    expect(answers[8]).toEqual({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "That line is not JSON." } });
    // Nothing was written.
    expect(await readFile(join(dir, ".syncrel", "plan.md"), "utf8")).toBe(await readFile(join(EXAMPLE, "plan.md"), "utf8"));
  });

  it("runs as syncrel mcp, reading the input stream", async () => {
    const dir = await exampleRepo();
    let out = "";
    const code = await run(["mcp"], {
      cwd: dir,
      out: (text) => (out += text),
      err: () => undefined,
      input: Readable.from(['{"jsonrpc":"2.0","id":1,"method":"ping"}\n']),
    });
    expect(code).toBe(0);
    expect(JSON.parse(out)).toEqual({ jsonrpc: "2.0", id: 1, result: {} });
  });

  it("describes every tool with a title and a JSON schema", () => {
    for (const tool of TOOLS) {
      expect(tool.title).toMatch(/^[A-Z][a-z]/);
      expect(tool.description.length).toBeGreaterThan(40);
      expect(tool.inputSchema).toMatchObject({ type: "object", additionalProperties: false });
    }
  });
});
