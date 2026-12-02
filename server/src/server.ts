import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { Refusal } from "./errors.js";
import { defaultStateRoot, repositoryIdentity } from "./repository.js";
import { Store } from "./store.js";
import { assertConfirmable, operate, view } from "./engine.js";
import { confirm, propose, worktree, write, type Proposal } from "./outputs.js";

export function createServer(options: { stateRoot?: string; now?: () => Date; beforeOutputCommit?: (file: string) => void } = {}): McpServer {
  const server = new McpServer({ name: "charcoal", version: "0.1.0" });
  const store = new Store(options.stateRoot ?? defaultStateRoot(), options.now);
  const identity = (target: string) => repositoryIdentity(target, store.root);
  const result = async (operation: () => unknown | Promise<unknown>) => {
    try {
      const value = await operation();
      const structuredContent = { refused: false, result: value };
      return { content: [{ type: "text" as const, text: JSON.stringify(structuredContent) }], structuredContent };
    } catch (error) {
      if (!(error instanceof Refusal)) throw error;
      const structuredContent = { refused: true, reason: error.reason, message: error.message, ...error.details };
      return { isError: true, content: [{ type: "text" as const, text: JSON.stringify(structuredContent) }], structuredContent };
    }
  };
  const target = z.string().default("");
  const key = z.string();
  const expectedVersion = z.string();
  const editable = (subject: { records: Record<string, unknown> }) => {
    const proposal = subject.records.proposal as Proposal | undefined;
    if (proposal && proposal.status !== "proposed") throw new Refusal("recovery_required", "Complete the confirmed write before editing the subject.");
    delete subject.records.proposal;
  };
  server.registerTool("subject", {
    description: "Read subjects without changing them; may create or repair Charcoal's private state directory. Every operation requires target, the repository directory. Operations: list, resume, check_confirmation, cleanup (report only).",
    annotations: { destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: z.discriminatedUnion("op", [
      z.object({ op: z.literal("list"), target }),
      z.object({ op: z.literal("resume"), target, key }),
      z.object({ op: z.literal("check_confirmation"), target, key }),
      z.object({ op: z.literal("cleanup"), target, confirm: z.literal(false).default(false) }),
    ]),
  }, args => result(() => {
    const id = identity(args.target);
    switch (args.op) {
      case "list": return { subjects: store.list(id).map(({ key, name, phase, updatedAt }) => ({ key, name, phase, updatedAt })) };
      case "resume": return view(store.resume(id, args.key));
      case "check_confirmation": { const subject = store.resume(id, args.key); assertConfirmable(subject); return view(subject); }
      case "cleanup": return { orphans: store.cleanup(false) };
    }
  }));
  const base = { target, key, expectedVersion };
  const str = z.string();
  const answerFields = { answer: str.optional(), rationale: str.optional(), quotedWording: str.optional(), settle: z.boolean().optional(), material: z.boolean().optional(), revisitDecision: str.optional(), decisionKey: str.optional() };
  server.registerTool("record", {
    description: "Change subject state. Every operation requires target, the repository directory; all but create and cleanup also take the subject key and expectedVersion, the version returned by the last read or mutation. Abandon and cleanup with confirm true delete state. Other operations: create, rename, draft, candidate, agree, question, answer, concern, requirement, unknown, design, rework, enter_clarify, advance, revisit.",
    annotations: { destructiveHint: true, openWorldHint: false },
    inputSchema: z.discriminatedUnion("op", [
      z.object({ op: z.literal("create"), target, name: str, command: z.enum(["coal", "sear"]) }),
      z.object({ op: z.literal("rename"), ...base, name: str }),
      z.object({ op: z.literal("abandon"), ...base }),
      z.object({ op: z.literal("cleanup"), target, confirm: z.literal(true) }),
      z.object({ op: z.literal("draft"), ...base, field: str, text: str.optional(), gap: z.boolean().optional() }),
      z.object({ op: z.literal("candidate"), ...base, question: str, choice: str, rationale: str, quotedWording: str.optional(), material: z.boolean().optional(), decisionKey: str.optional() }),
      z.object({ op: z.literal("agree"), ...base, id: str, choice: str.optional(), rationale: str.optional(), quotedWording: str.optional(), decisionKey: str.optional() }),
      z.object({ op: z.literal("question"), ...base, text: str, dependsOn: z.array(str).optional(), ...answerFields }),
      z.object({ op: z.literal("answer"), ...base, id: str, ...answerFields }),
      z.object({ op: z.literal("concern"), ...base, id: str, applicability: str.optional(), disposition: str.optional(), reason: str.optional(), reinstate: z.boolean().optional() }),
      z.object({ op: z.literal("requirement"), ...base, id: str.optional(), text: str, critical: z.boolean().optional(), check: str.optional() }),
      z.object({ op: z.literal("unknown"), ...base, id: str.optional(), text: str, impact: str.optional() }),
      z.object({ op: z.literal("design"), ...base, boundaries: str, ownership: str, constraints: str, rationale: str, qualityScenarios: str }),
      z.object({ op: z.literal("rework"), ...base, collection: str, id: str, text: str }),
      z.object({ op: z.literal("enter_clarify"), ...base }),
      z.object({ op: z.literal("advance"), ...base, destination: str }),
      z.object({ op: z.literal("revisit"), ...base, destination: str, decisionIds: z.array(str) }),
    ]),
  }, args => result(async () => {
    const id = identity(args.target);
    if (args.op === "create") return store.create(id, args.name, args.command);
    if (args.op === "cleanup") return { orphans: store.cleanup(true) };
    if (args.op === "abandon") return store.mutate(id, args.key, args.expectedVersion, () => null);
    if (args.op === "rename") return store.mutate(id, args.key, args.expectedVersion, s => {
      if (!args.name.trim()) throw new Refusal("invalid_name", "Name cannot be empty.");
      editable(s); return { ...s, name: args.name };
    });
    return view((await store.mutate(id, args.key, args.expectedVersion, subject => {
      editable(subject); return operate(subject, args.op === "rework" ? "rework_record" : args.op, args);
    }))!);
  }));
  server.registerTool("output", {
    description: "Propose, confirm, or write confirmed output files. Every operation requires target, the repository directory, the subject key and expectedVersion, the version returned by the last read or mutation.",
    annotations: { destructiveHint: true, idempotentHint: false, openWorldHint: false },
    inputSchema: z.discriminatedUnion("op", [
      z.object({ op: z.literal("propose"), ...base, locations: z.object({ requirements: str.optional(), design: str.optional(), decisions: str.optional() }).strict().optional() }).strict(),
      z.object({ op: z.literal("confirm"), ...base, bindingDigest: str, userConfirmed: z.boolean() }).strict(),
      z.object({ op: z.literal("write"), ...base }).strict(),
    ]),
  }, args => result(async () => {
    const id = identity(args.target), root = worktree(args.target);
    if (args.op === "propose") {
      let shown: unknown[] = [];
      const subject = await store.mutate(id, args.key, args.expectedVersion, s => {
        editable(s);
        const proposal = propose(s, id, root, args.locations ?? {});
        shown = proposal.files; s.records.proposal = proposal.proposal; return s;
      });
      const proposal = subject!.records.proposal as Proposal;
      return { version: subject!.version, bindingDigest: proposal.bindingDigest, files: shown };
    }
    if (args.op === "confirm") return store.mutate(id, args.key, args.expectedVersion, s => {
      assertConfirmable(s);
      if (!args.userConfirmed) throw new Refusal("confirmation_required", "Explicit user confirmation is required.");
      confirm(s, id, root, args.bindingDigest); return s;
    });
    let files: { path: string; status: string }[] = [];
    const written = await store.mutate(id, args.key, args.expectedVersion, s => { files = write(s, id, root, options.beforeOutputCommit); return s; });
    await store.mutate(id, args.key, written!.version, () => null);
    return { files };
  }));
  return server;
}
