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
  const target = z.string().default("").describe("Target repository directory (required).");
  const key = z.string();
  const expectedVersion = z.string().describe("Version returned by the last read or mutation.");
  const editable = (subject: { records: Record<string, unknown> }) => {
    const proposal = subject.records.proposal as Proposal | undefined;
    if (proposal && proposal.status !== "proposed") throw new Refusal("recovery_required", "Complete the confirmed write before editing the subject.");
    delete subject.records.proposal;
  };
  server.registerTool("start", { description: "List open subjects for a repository.", inputSchema: z.object({ target }) },
    ({ target }) => result(() => ({ subjects: store.list(identity(target)).map(({ key, name, phase, updatedAt }) => ({ key, name, phase, updatedAt })) })));
  server.registerTool("create_subject", { description: "Create a subject after its name is agreed.", inputSchema: z.object({ target, name: z.string(), command: z.enum(["coal", "sear"]) }) },
    ({ target, name, command }) => result(() => store.create(identity(target), name, command)));
  server.registerTool("resume", { description: "Resume a subject.", inputSchema: z.object({ target, key }) },
    ({ target, key }) => result(() => view(store.resume(identity(target), key))));
  server.registerTool("rename", { description: "Rename a subject without changing its key.", inputSchema: z.object({ target, key, name: z.string(), expectedVersion }) },
    ({ target, key, name, expectedVersion }) => result(() => store.mutate(identity(target), key, expectedVersion, s => {
      if (!name.trim()) throw new Refusal("invalid_name", "Name cannot be empty.");
      editable(s);
      return { ...s, name };
    })));
  server.registerTool("abandon", { description: "Remove a subject.", inputSchema: z.object({ target, key, expectedVersion }) },
    ({ target, key, expectedVersion }) => result(() => store.mutate(identity(target), key, expectedVersion, () => null)));
  server.registerTool("cleanup", { description: "List or remove entries for missing repositories.", inputSchema: z.object({ target, confirm: z.boolean().default(false) }) },
    ({ target, confirm }) => result(() => { identity(target); return { orphans: store.cleanup(confirm) }; }));
  const base = { target, key, expectedVersion };
  const register = (name: string, action: string, fields: z.ZodRawShape) => {
    server.registerTool(name, { description: `Record or update ${name.replaceAll("_", " ")}.`, inputSchema: z.object({ ...base, ...fields }) },
      args => result(async () => view((await store.mutate(identity(args.target as string), args.key as string, args.expectedVersion as string, subject => { editable(subject); return operate(subject, action, args); }))!)));
  };
  const str = z.string();
  register("record_draft", "draft", { field: str, text: str.optional(), gap: z.boolean().optional() });
  register("submit_candidate", "candidate", { question: str, choice: str, rationale: str, quotedWording: str.optional(), material: z.boolean().optional(), decisionKey: str.optional() });
  register("agree", "agree", { id: str, choice: str.optional(), rationale: str.optional(), quotedWording: str.optional(), decisionKey: str.optional() });
  const answerFields = { answer: str.optional(), rationale: str.optional(), quotedWording: str.optional(), settle: z.boolean().optional(), material: z.boolean().optional(), revisitDecision: str.optional(), decisionKey: str.optional() };
  register("record_question", "question", { text: str, dependsOn: z.array(str).optional(), ...answerFields });
  register("answer_question", "answer", { id: str, ...answerFields });
  register("record_concern", "concern", { id: str, applicability: str.optional(), disposition: str.optional(), reason: str.optional(), reinstate: z.boolean().optional() });
  register("record_requirement", "requirement", { id: str.optional(), text: str, critical: z.boolean().optional(), check: str.optional() });
  register("record_unknown", "unknown", { id: str.optional(), text: str, impact: str.optional() });
  register("record_design", "design", { boundaries: str, ownership: str, constraints: str, rationale: str, qualityScenarios: str });
  register("rework_record", "rework_record", { collection: str, id: str, text: str });
  register("sear_enter_clarify", "enter_clarify", {});
  register("advance", "advance", { destination: str });
  register("revisit", "revisit", { destination: str, decisionIds: z.array(str) });
  server.registerTool("check_confirmation", { description: "Report whether the subject may seek final confirmation.", inputSchema: z.object({ target, key }) },
    ({ target, key }) => result(() => { const subject = store.resume(identity(target), key); assertConfirmable(subject); return view(subject); }));
  server.registerTool("propose_outputs", { description: "Render and present the proposed output files.", inputSchema: z.object({ ...base, locations: z.object({ requirements: str.optional(), design: str.optional(), decisions: str.optional() }).strict().optional() }).strict() },
    ({ target, key, expectedVersion, locations }) => result(async () => {
      const id = identity(target), root = worktree(target);
      let shown: unknown[] = [];
      const subject = await store.mutate(id, key, expectedVersion, s => {
        editable(s);
        const proposal = propose(s, id, root, locations ?? {});
        shown = proposal.files; s.records.proposal = proposal.proposal; return s;
      });
      const proposal = subject!.records.proposal as Proposal;
      return { version: subject!.version, bindingDigest: proposal.bindingDigest, files: shown };
    }));
  server.registerTool("confirm_final", { description: "Confirm the presented output proposal.", inputSchema: z.object({ ...base, bindingDigest: str, userConfirmed: z.boolean() }).strict() },
    ({ target, key, expectedVersion, bindingDigest, userConfirmed }) => result(async () => {
      const id = identity(target), root = worktree(target);
      return store.mutate(id, key, expectedVersion, s => {
        assertConfirmable(s);
        if (!userConfirmed) throw new Refusal("confirmation_required", "Explicit user confirmation is required.");
        confirm(s, id, root, bindingDigest); return s;
      });
    }));
  server.registerTool("write_outputs", { description: "Write and verify the confirmed outputs.", inputSchema: z.object(base).strict() },
    ({ target, key, expectedVersion }) => result(async () => {
      const id = identity(target), root = worktree(target);
      let files: { path: string; status: string }[] = [];
      const written = await store.mutate(id, key, expectedVersion, s => { files = write(s, id, root, options.beforeOutputCommit); return s; });
      await store.mutate(id, key, written!.version, () => null);
      return { files };
    }));
  return server;
}
