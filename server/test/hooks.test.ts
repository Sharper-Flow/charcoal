import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { openSubjectContext } from "../src/hooks/context.js";
import { defaultStateRoot, repositoryIdentity } from "../src/repository.js";
import { Store } from "../src/store.js";

vi.mock("@opencode/plugin", () => ({ Plugin: { define: (plugin: unknown) => plugin } }));
vi.mock("../dist/hooks/context.js", () => import("../src/hooks/context.js"));

describe("host adapters", () => {
  let base: string;
  let repo: string;
  let other: string;
  let root: string;
  let store: Store;
  let identity: string;
  beforeEach(async () => {
    base = mkdtempSync(path.join(tmpdir(), "charcoal-hook-"));
    repo = path.join(base, "repo");
    other = path.join(base, "other");
    root = path.join(base, "state");
    for (const dir of [repo, other]) {
      mkdirSync(dir);
      execFileSync("git", ["init", "-q", dir]);
    }
    store = new Store(root);
    identity = repositoryIdentity(repo, root);
    const subject = await store.create(identity, "A subject", "sear");
    await store.mutate(identity, subject.key, subject.version, current => {
      current.records.proposal = { identity, worktree: repo, status: "proposed", files: [{ path: "docs/output.md" }] };
      return current;
    });
  });
  afterEach(() => rmSync(base, { recursive: true, force: true }));
  it("omits written subjects from restored context", async () => {
    const subject = store.resume(identity, "a-subject");
    await store.mutate(identity, subject.key, subject.version, current => {
      (current.records.proposal as { status: string }).status = "written";
      return current;
    });
    expect(openSubjectContext(repo, root)).toBe("");
  });
  it("lists open subjects for compaction and is empty in another repository", () => {
    expect(openSubjectContext(repo, root)).toContain("A subject (a-subject), phase: extract, last updated:");
    expect(openSubjectContext(repo, root)).toContain('Call Charcoal subject with op: "resume" before continuing.');
    expect(openSubjectContext(other, root)).toBe("");
  });
  it("adds open subjects to the OpenCode compaction request for the session's directory", async () => {
    vi.stubEnv("XDG_STATE_HOME", base);
    vi.stubEnv("HOME", base);
    vi.stubEnv("LOCALAPPDATA", base);
    try {
      const defaultStore = new Store(defaultStateRoot());
      await defaultStore.create(repositoryIdentity(repo, defaultStateRoot()), "A subject", "sear");
      const { default: plugin } = await import("../../hosts/opencode/plugins/index.js") as { default: { setup(ctx: unknown): Promise<void> } };
      let compaction: ((event: { sessionID: string; system: { type: string; text: string }[] }) => Promise<void>) | undefined;
      await plugin.setup({
        session: {
          hook: async (name: string, handler: typeof compaction) => { if (name === "compaction") compaction = handler; },
          get: async ({ sessionID }: { sessionID: string }) => ({ id: sessionID, location: { directory: repo } }),
        },
      });
      const event = { sessionID: "s1", system: [] as { type: string; text: string }[] };
      await compaction!(event);
      expect(event.system).toEqual([{ type: "text", text: expect.stringContaining("A subject (a-subject)") }]);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
