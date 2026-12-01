import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { Refusal } from "./errors.js";
import { defaultStateRoot, repositoryIdentity } from "./repository.js";
import { Store } from "./store.js";

export function createServer(options: { stateRoot?: string; now?: () => Date } = {}): McpServer {
  const server = new McpServer({ name: "charcoal", version: "0.1.0" });
  const store = new Store(options.stateRoot ?? defaultStateRoot(), options.now);
  const identity = (target: string) => repositoryIdentity(target, store.root);
  const result = async (operation: () => unknown | Promise<unknown>) => {
    try {
      const value = await operation();
      return { content: [{ type: "text" as const, text: "Completed." }], structuredContent: { refused: false, result: value } };
    } catch (error) {
      if (!(error instanceof Refusal)) throw error;
      return { isError: true, content: [{ type: "text" as const, text: error.message }], structuredContent: { refused: true, reason: error.reason, message: error.message, ...error.details } };
    }
  };
  const target = z.string().default("").describe("Target repository directory (required).");
  const key = z.string();
  const expectedVersion = z.string().describe("Version returned by the last read or mutation.");
  server.registerTool("start", { description: "List open subjects for a repository.", inputSchema: z.object({ target }) },
    ({ target }) => result(() => ({ subjects: store.list(identity(target)).map(({ key, name, phase, updatedAt }) => ({ key, name, phase, updatedAt })) })));
  server.registerTool("create_subject", { description: "Create a subject after its name is agreed.", inputSchema: z.object({ target, name: z.string(), command: z.enum(["coal", "sear"]) }) },
    ({ target, name, command }) => result(() => store.create(identity(target), name, command)));
  server.registerTool("resume", { description: "Resume a subject.", inputSchema: z.object({ target, key }) },
    ({ target, key }) => result(() => store.resume(identity(target), key)));
  server.registerTool("rename", { description: "Rename a subject without changing its key.", inputSchema: z.object({ target, key, name: z.string(), expectedVersion }) },
    ({ target, key, name, expectedVersion }) => result(() => store.mutate(identity(target), key, expectedVersion, s => {
      if (!name.trim()) throw new Refusal("invalid_name", "Name cannot be empty.");
      return { ...s, name };
    })));
  server.registerTool("abandon", { description: "Remove a subject.", inputSchema: z.object({ target, key, expectedVersion }) },
    ({ target, key, expectedVersion }) => result(() => store.mutate(identity(target), key, expectedVersion, () => null)));
  server.registerTool("cleanup", { description: "List or remove entries for missing repositories.", inputSchema: z.object({ target, confirm: z.boolean().default(false) }) },
    ({ target, confirm }) => result(() => { identity(target); return { orphans: store.cleanup(confirm) }; }));
  return server;
}
