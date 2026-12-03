import { Client } from "@modelcontextprotocol/client";
import { InMemoryTransport } from "@modelcontextprotocol/server";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { repositoryIdentity, stateRoot } from "../src/repository.js";
import { createServer } from "../src/server.js";
import { Store } from "../src/store.js";
import { findings, type Finding } from "../src/findings.js";

let tmp: string;
let repo: string;
let root: string;
let client: Client;
let server: ReturnType<typeof createServer>;
let now: Date;
const git = (cwd: string, ...args: string[]) => execFileSync("git", args, { cwd, stdio: "pipe", encoding: "utf8" });
const call = async (name: string, args: Record<string, unknown>) =>
  (await client.callTool({ name, arguments: args })).structuredContent as any;
const repoDir = (id: string) => path.join(root, "repos", createHash("sha256").update(id).digest("hex").slice(0, 16));
const subjectFile = (id: string, key: string) => path.join(repoDir(id), "subjects", `subject-${key}.json`);

function gate() {
  let open!: () => void;
  const wait = new Promise<void>(resolve => { open = resolve; });
  return { wait, open };
}

beforeEach(async () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "charcoal-test-"));
  repo = path.join(tmp, "repo");
  root = path.join(tmp, "state");
  fs.mkdirSync(repo);
  git(repo, "init");
  git(repo, "-c", "user.name=Test", "-c", "user.email=test@example.com", "commit", "--allow-empty", "-m", "init");
  now = new Date("2026-01-02T03:04:05.000Z");
  server = createServer({ stateRoot: root, now: () => now });
  client = new Client({ name: "test", version: "1" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await server.connect(a);
  await client.connect(b);
});

afterEach(async () => {
  await client.close();
  await server.close();
  fs.rmSync(tmp, { recursive: true, force: true });
});

async function challengeWithFinding() {
  await client.close(); await server.close();
  let entries: Finding[] = [...findings];
  server = createServer({ stateRoot: root, findingIndex: {
    forKind: kind => entries.filter(f => f.decisionKind === kind),
    byId: id => entries.find(f => f.id === id),
  } });
  client = new Client({ name: "test", version: "1" });
  const [a, b] = InMemoryTransport.createLinkedPair(); await server.connect(a); await client.connect(b);
  let version = (await call("record", { op: "create", target: repo, name: "Subject", command: "sear" })).result.version;
  const record = async (op: string, args: Record<string, unknown> = {}) => {
    const response = await call("record", { target: repo, key: "subject", expectedVersion: version, op, ...args });
    expect(response.refused).toBe(false);
    version = response.result.version;
    return response.result;
  };
  await record("draft", { field: "problem", text: "Problem" });
  await record("enter_clarify");
  const q = (await record("question", { text: "Interface?", decisionKind: "agent-interface" })).records.questions[0];
  const d = (await record("answer", { id: q.id, answer: "A", quotedWording: "A", settle: true })).settledDecisions[0];
  for (const id of ["logging", "error-handling", "security", "observability", "testing", "data-migration", "context-security", "agent-context-cost"])
    await record("concern", { id, applicability: "applicable", disposition: "decided", reason: "Handled" });
  await record("advance", { destination: "specify" });
  await record("requirement", { text: "Works" });
  await record("advance", { destination: "design" });
  await record("design", { boundaries: "a", ownership: "b", constraints: "c", rationale: "d", qualityScenarios: "e" });
  await record("advance", { destination: "challenge" });
  return {
    d, bump: () => { entries = entries.map(f => ({ ...f, version: f.version + 1 })); },
    output: async (op: string, args: Record<string, unknown> = {}) => {
      const response = await call("output", { target: repo, key: "subject", expectedVersion: version, op, ...args });
      if (!response.refused && response.result?.version) version = response.result.version;
      return response;
    },
  };
}

it("refuses confirmation of stale findings while allowing proposal and cleanup", async () => {
  const { d, bump, output } = await challengeWithFinding();
  bump();
  const proposal = await output("propose");
  expect(proposal.refused).toBe(false);
  const checked = await call("subject", { op: "check_confirmation", target: repo, key: "subject" });
  expect(checked.reason).toBe("rework_required");
  expect(checked.message).toContain(d.id);
  const confirmed = await output("confirm", { bindingDigest: proposal.result.bindingDigest, userConfirmed: true });
  expect(confirmed.reason).toBe("rework_required");
  expect(confirmed.message).toContain(d.id);
  expect((await call("subject", { op: "cleanup", target: repo })).refused).toBe(false);
  expect((await call("record", { op: "cleanup", target: repo, confirm: true })).refused).toBe(false);
}, 15_000);

it("refuses output confirmation when a finding becomes stale", async () => {
  const { d, bump, output } = await challengeWithFinding();
  const proposal = await output("propose");
  bump();
  const confirmed = await output("confirm", { bindingDigest: proposal.result.bindingDigest, userConfirmed: true });
  expect(confirmed.reason).toBe("rework_required");
  expect(confirmed.message).toContain(d.id);
}, 15_000);

it("writes confirmed outputs and allows cleanup after a finding changes", async () => {
  const { bump, output } = await challengeWithFinding();
  const proposal = await output("propose");
  expect(proposal.refused).toBe(false);
  expect((await output("confirm", { bindingDigest: proposal.result.bindingDigest, userConfirmed: true })).refused).toBe(false);
  bump();
  expect((await call("subject", { op: "cleanup", target: repo })).refused).toBe(false);
  expect((await output("write")).refused).toBe(false);
}, 15_000);

describe("state roots", () => {
  it("selects platform-specific paths and rejects missing Windows data", () => {
    expect(stateRoot("linux", { XDG_STATE_HOME: "/state" }, "/home/a")).toBe("/state/charcoal");
    expect(stateRoot("linux", { XDG_STATE_HOME: "relative" }, "/home/a")).toBe("/home/a/.local/state/charcoal");
    expect(stateRoot("freebsd", {}, "/home/a")).toBe("/home/a/.local/state/charcoal");
    expect(stateRoot("darwin", {}, "/Users/a")).toBe("/Users/a/Library/Application Support/charcoal");
    expect(stateRoot("win32", { LOCALAPPDATA: "C:\\Users\\a\\AppData\\Local" }, "C:\\Users\\a")).toBe("C:\\Users\\a\\AppData\\Local\\charcoal");
    expect(() => stateRoot("win32", {}, "C:\\Users\\a")).toThrow("LOCALAPPDATA");
    expect(() => stateRoot("win32", { LOCALAPPDATA: "relative" }, "C:\\Users\\a")).toThrow("LOCALAPPDATA");
  });
});

describe("repository identity", () => {
  it("shares state across worktrees but not clones, without a remote", async () => {
    const worktree = path.join(tmp, "worktree");
    const clone = path.join(tmp, "clone");
    git(repo, "worktree", "add", "-b", "second", worktree);
    git(tmp, "clone", repo, clone);
    expect(git(repo, "remote").trim()).toBe("");
    await call("record", { op: "create", target: repo, name: "Shared", command: "sear" });
    expect((await call("subject", { op: "list", target: worktree })).result.subjects).toMatchObject([{ key: "shared" }]);
    expect((await call("subject", { op: "list", target: clone })).result.subjects).toEqual([]);
  });

  it("stores the native canonical Git common directory as the repository identity", async () => {
    const alias = path.join(tmp, "git-alias");
    const common = path.join(repo, ".git");
    const linked = path.join(tmp, "linked");
    fs.symlinkSync(common, alias, process.platform === "win32" ? "junction" : "dir");
    fs.mkdirSync(linked);
    fs.writeFileSync(path.join(linked, ".git"), `gitdir: ${alias}\n`);
    const reported = git(linked, "rev-parse", "--path-format=absolute", "--git-common-dir").trimEnd();
    const identity = fs.realpathSync.native(reported);
    expect(identity).toBe(fs.realpathSync.native(common));
    await call("record", { op: "create", target: linked, name: "One", command: "sear" });
    expect(JSON.parse(fs.readFileSync(path.join(repoDir(identity), "repo.json"), "utf8"))).toEqual({ schemaVersion: 1, identity });
    expect(JSON.parse(fs.readFileSync(subjectFile(identity, "one"), "utf8"))).toMatchObject({ schemaVersion: 1, key: "one" });
  });

  it.skipIf(process.platform === "win32")("preserves spaces in Git directory and worktree paths", async () => {
    const separate = path.join(tmp, "git data ");
    const target = path.join(tmp, "other ");
    fs.mkdirSync(target);
    git(target, "init", "--separate-git-dir", separate);
      expect((await call("subject", { op: "list", target })).result.subjects).toEqual([]);
    expect(fs.existsSync(path.join(repoDir(fs.realpathSync.native(separate)), "repo.json"))).toBe(true);
  });

  it("refuses missing, file, non-repository, bare and Git directory targets", async () => {
    const file = path.join(tmp, "file");
    const bare = path.join(tmp, "bare");
    fs.writeFileSync(file, "");
    git(tmp, "init", "--bare", bare);
    for (const [target, reason] of [[path.join(tmp, "missing"), "invalid_target"], [file, "invalid_target"], [tmp, "not_repository"], [bare, "bare_repository"], [path.join(repo, ".git"), "inside_git_dir"]]) {
      expect(await call("subject", { op: "list", target })).toMatchObject({ refused: true, reason, message: expect.any(String) });
    }
    for (const args of [{}, { target: "" }]) {
      const response = await client.callTool({ name: "subject", arguments: { ...args, op: "list" } });
      expect(response).toMatchObject({ isError: true, structuredContent: { refused: true, reason: "invalid_target", message: expect.any(String) } });
    }
  });

  it("refuses an explicit GIT_DIR and reports missing Git", async () => {
    const oldGitDir = process.env.GIT_DIR;
    const oldPath = process.env.PATH;
    try {
      process.env.GIT_DIR = "elsewhere";
      expect((await call("subject", { op: "list", target: repo })).reason).toBe("ambiguous_git_dir");
      delete process.env.GIT_DIR;
      process.env.PATH = path.join(tmp, "empty");
      expect((await call("subject", { op: "list", target: repo })).reason).toBe("git_missing");
    } finally {
      if (oldGitDir === undefined) delete process.env.GIT_DIR; else process.env.GIT_DIR = oldGitDir;
      process.env.PATH = oldPath;
    }
  });

  it("strips Git worktree overrides", () => {
    const identity = repositoryIdentity(repo);
    const previous = process.env.GIT_WORK_TREE;
    const common = process.env.GIT_COMMON_DIR;
    try {
      process.env.GIT_WORK_TREE = tmp;
      process.env.GIT_COMMON_DIR = tmp;
      expect(repositoryIdentity(repo)).toBe(identity);
    } finally {
      if (previous === undefined) delete process.env.GIT_WORK_TREE; else process.env.GIT_WORK_TREE = previous;
      if (common === undefined) delete process.env.GIT_COMMON_DIR; else process.env.GIT_COMMON_DIR = common;
    }
  });

  it.each(["worktree", "separate Git directory"])("refuses state inside the %s", async (location) => {
    const common = path.join(tmp, "common");
    if (location === "separate Git directory") git(repo, "init", "--separate-git-dir", common);
    const embedded = createServer({ stateRoot: path.join(location === "worktree" ? repo : common, "state") });
    const c = new Client({ name: "test", version: "1" });
    const [a, b] = InMemoryTransport.createLinkedPair();
    await embedded.connect(a);
    await c.connect(b);
    const response = await c.callTool({ name: "subject", arguments: { target: repo, op: "list" } });
    expect(response.structuredContent).toMatchObject({ refused: true, reason: "state_inside_repository" });
    await c.close();
    await embedded.close();
  });
});

describe("subject tools", () => {
  it("advertises a flat typed schema for every tool operation field", async () => {
    const fields: Record<string, Record<string, string>> = {
      subject: { op: "string", target: "string", key: "string", confirm: "boolean" },
      record: {
        op: "string", target: "string", key: "string", expectedVersion: "string",
        name: "string", command: "string", confirm: "boolean", field: "string", text: "string",
        gap: "boolean", question: "string", choice: "string", rationale: "string", quotedWording: "string",
        material: "boolean", decisionKey: "string", decisionKind: "string", id: "string", dependsOn: "array", answer: "string",
        settle: "boolean", revisitDecision: "string", applicability: "string", disposition: "string",
        reason: "string", reinstate: "boolean", add: "boolean", link: "string", critical: "boolean", check: "string", impact: "string",
        boundaries: "string", ownership: "string", constraints: "string", qualityScenarios: "string",
        collection: "string", destination: "string", decisionIds: "array",
      },
      output: { op: "string", target: "string", key: "string", expectedVersion: "string", locations: "object", bindingDigest: "string", userConfirmed: "boolean" },
    };
    const tools = (await client.listTools()).tools;
    const assertNoDefaults = (value: unknown): void => {
      if (Array.isArray(value)) { value.forEach(assertNoDefaults); return; }
      if (value === null || typeof value !== "object") return;
      expect(value).not.toHaveProperty("default");
      Object.values(value).forEach(assertNoDefaults);
    };
    for (const tool of tools) {
      const schema = tool.inputSchema as { type?: string; properties?: Record<string, { type?: string; enum?: string[] }>; required?: string[]; oneOf?: unknown; anyOf?: unknown; allOf?: unknown };
      expect(schema.type).toBe("object");
      expect(schema.oneOf).toBeUndefined();
      expect(schema.anyOf).toBeUndefined();
      expect(schema.allOf).toBeUndefined();
      expect(schema.required).toEqual(["op"]);
      expect(schema.properties?.op.enum).toBeInstanceOf(Array);
      assertNoDefaults(schema.properties);
      expect(Object.keys(schema.properties ?? {}).sort()).toEqual(Object.keys(fields[tool.name]).sort());
      for (const [field, type] of Object.entries(fields[tool.name])) expect(schema.properties?.[field].type, `${tool.name}.${field}`).toBe(type);
    }
    const properties = (name: string) => (tools.find(t => t.name === name)?.inputSchema as { properties: Record<string, any> }).properties;
    expect(properties("record").decisionKind.enum).toEqual(["agent-interface"]);
    expect(tools.find(t => t.name === "record")?.description).toContain("Question and candidate accept decisionKind");
    for (const field of ["dependsOn", "decisionIds"]) expect(properties("record")[field].items, `record.${field}`).toEqual({ type: "string" });
    expect(properties("output").locations).toMatchObject({ additionalProperties: false, properties: { requirements: { type: "string" }, design: { type: "string" }, decisions: { type: "string" } } });
  });

  it("separates effect families and validates operation-specific fields", async () => {
    const tools = (await client.listTools()).tools;
    expect(tools.find(t => t.name === "subject")?.annotations).toMatchObject({ destructiveHint: false, idempotentHint: true, openWorldHint: false });
    expect(tools.find(t => t.name === "subject")?.annotations?.readOnlyHint).not.toBe(true);
    expect(tools.find(t => t.name === "record")?.annotations).toMatchObject({ destructiveHint: true, openWorldHint: false });
    expect(tools.find(t => t.name === "output")?.annotations).toMatchObject({ destructiveHint: true, idempotentHint: false, openWorldHint: false });
    const invalid = [
      { name: "subject", arguments: { op: "cleanup", target: repo, confirm: true } },
      { name: "record", arguments: { op: "cleanup", target: repo, confirm: false } },
      { name: "record", arguments: { op: "rename", target: repo, key: "one", name: "Two" } },
      { name: "output", arguments: { op: "confirm", target: repo, key: "one", expectedVersion: "v" } },
      { name: "record", arguments: { op: "record_draft", target: repo, key: "one", expectedVersion: "v", field: "problem" } },
      { name: "subject", arguments: { op: "advance", target: repo, key: "one" } },
      { name: "subject", arguments: { target: repo } },
    ];
    for (const request of invalid) expect((await client.callTool(request)).isError).toBe(true);
    const created = await client.callTool({ name: "record", arguments: { op: "create", target: repo, name: "One", command: "sear" } });
    const resumed = await client.callTool({ name: "subject", arguments: { op: "resume", target: repo, key: "one" } });
    for (const response of [created, resumed]) {
      const text = response.content as { type: string; text: string }[];
      expect(JSON.parse(text[0].text)).toEqual(response.structuredContent);
    }
    const refusal = await client.callTool({ name: "output", arguments: { op: "write", target: repo, key: "one", expectedVersion: (created.structuredContent as any).result.version } });
    expect(refusal.structuredContent).toMatchObject({ refused: true, reason: expect.any(String), message: expect.any(String) });
    expect(JSON.parse((refusal.content as { text: string }[])[0].text)).toEqual(refusal.structuredContent);
  });

  it("returns specific structured refusals for invalid operation fields", async () => {
    const invalid = [
      { tool: "subject", args: { op: "resume", target: repo }, op: "resume", field: "key" },
      { tool: "subject", args: { op: "resume", target: repo, key: "one", expectedVersion: "v" }, op: "resume", field: "expectedVersion" },
      { tool: "record", args: { op: "rename", target: repo, key: "one", name: "Two" }, op: "rename", field: "expectedVersion" },
      { tool: "record", args: { op: "question", target: repo, key: "one", expectedVersion: "v", text: "Why?", settle: "True" }, op: "question", field: "settle" },
      { tool: "record", args: { op: "concern", target: repo, key: "one", expectedVersion: "v", id: "risk", add: "true" }, op: "concern", field: "add" },
      { tool: "record", args: { op: "concern", target: repo, key: "one", expectedVersion: "v", id: "risk", link: 4 }, op: "concern", field: "link" },
      { tool: "record", args: { op: "draft", target: repo, key: "one", expectedVersion: "v", field: "problem", add: true }, op: "draft", field: "add" },
      { tool: "record", args: { op: "draft", target: repo, key: "one", expectedVersion: "v", field: "problem", link: "x" }, op: "draft", field: "link" },
      { tool: "record", args: { op: "draft", target: repo, key: "one", expectedVersion: "v", field: "problem", decisionKind: "agent-interface" }, op: "draft", field: "decisionKind" },
      { tool: "record", args: { op: "candidate", target: repo, key: "one", expectedVersion: "v", question: "Why?", choice: "Yes", rationale: "Needed", material: "True" }, op: "candidate", field: "material" },
      { tool: "output", args: { op: "confirm", target: repo, key: "one", expectedVersion: "v", bindingDigest: "x", userConfirmed: "True" }, op: "confirm", field: "userConfirmed" },
    ];
    for (const { tool, args, op, field } of invalid) {
      const response = await client.callTool({ name: tool, arguments: args });
      expect(response).toMatchObject({ isError: true, structuredContent: { refused: true, reason: "invalid_input", message: expect.stringContaining(op) } });
      expect((response.structuredContent as { message: string }).message).toContain(field);
      expect(JSON.parse((response.content as { text: string }[])[0].text)).toEqual(response.structuredContent);
    }
  });

  it.each([
    ["success", "record", { op: "create", name: "Visible", command: "sear" }, { refused: false, result: { key: "visible", version: expect.any(String) } }],
    ["refusal", "subject", { op: "resume", key: "missing" }, { refused: true, reason: "subject_missing" }],
  ])("returns the structured %s result as JSON text", async (_case, name, args, expected) => {
    const response = await client.callTool({ name: name as string, arguments: { target: repo, ...(args as object) } });
    expect(response.structuredContent).toMatchObject(expected);
    const content = response.content as { type: string; text: string }[];
    expect(content).toHaveLength(1);
    expect(content[0].type).toBe("text");
    expect(JSON.parse(content[0].text)).toEqual(response.structuredContent);
  });

  it("registers the tools and creates both command phases", async () => {
    expect((await client.listTools()).tools.map(t => t.name).sort()).toEqual(["output", "record", "subject"]);
    const coal = await call("record", { op: "create", target: repo, name: "Build This 42!", command: "coal" });
    const sear = await call("record", { op: "create", target: repo, name: "Second", command: "sear" });
    expect(coal.result).toMatchObject({ key: "build-this-42", phase: "orient", version: expect.any(String) });
    expect(sear.result.phase).toBe("extract");
  });

  it("stores keys that are reserved as Windows filenames", async () => {
    const created = await call("record", { op: "create", target: repo, name: "CON", command: "sear" });
    expect(created).toMatchObject({ refused: false, result: { key: "con" } });
    expect((await call("subject", { op: "resume", target: repo, key: "con" })).result).toMatchObject(created.result);
  });

  it("refuses invalid names, collisions, invalid keys and missing subjects", async () => {
    expect((await call("record", { op: "create", target: repo, name: "☃", command: "sear" })).reason).toBe("invalid_name");
    await call("record", { op: "create", target: repo, name: "Hello World", command: "coal" });
    const collision = await call("record", { op: "create", target: repo, name: "Hello---World", command: "sear" });
    expect(collision).toMatchObject({ refused: true, reason: "subject_collision", message: expect.stringMatching(/resume.*choose another name/i), subject: { key: "hello-world" } });
    expect((await call("subject", { op: "resume", target: repo, key: "../x" })).reason).toBe("invalid_key");
    expect((await call("subject", { op: "resume", target: repo, key: "missing" })).reason).toBe("subject_missing");
  });

  it("lists and resumes subjects, renames without changing the key and abandons", async () => {
    const created = await call("record", { op: "create", target: repo, name: "First", command: "coal" });
    now = new Date("2026-01-02T04:00:00.000Z");
    const renamed = await call("record", { op: "rename", target: repo, key: "first", name: "Changed", expectedVersion: created.result.version });
    expect(renamed.result).toMatchObject({ key: "first", name: "Changed" });
    expect(renamed.result.version).not.toBe(created.result.version);
    const list = await call("subject", { op: "list", target: repo });
    expect(list.result.subjects).toEqual([{ key: "first", name: "Changed", phase: "orient", updatedAt: "2026-01-02T04:00:00.000Z" }]);
    expect((await call("subject", { op: "resume", target: repo, key: "first" })).result).toMatchObject({ version: renamed.result.version, phase: "orient", records: { concerns: expect.any(Array) } });
    const abandon = { target: repo, key: "first", expectedVersion: renamed.result.version };
    expect((await call("record", { op: "abandon", ...abandon })).refused).toBe(false);
    expect((await call("record", { op: "abandon", ...abandon })).reason).toBe("subject_missing");
    expect(git(repo, "status", "--porcelain")).toBe("");
    expect(fs.readdirSync(path.dirname(subjectFile(repositoryIdentity(repo), "first")))).toEqual([]);
  });

  it("refuses stale writes, including versions from an abandoned subject with the same key", async () => {
    const first = await call("record", { op: "create", target: repo, name: "First", command: "coal" });
    await call("record", { op: "abandon", target: repo, key: "first", expectedVersion: first.result.version });
    const recreated = await call("record", { op: "create", target: repo, name: "First", command: "sear" });
    const file = subjectFile(repositoryIdentity(repo), "first");
    const before = fs.readFileSync(file, "utf8");
    expect(await call("record", { op: "rename", target: repo, key: "first", name: "Changed", expectedVersion: first.result.version }))
      .toMatchObject({ refused: true, reason: "stale_version", currentVersion: recreated.result.version, phase: "extract" });
    expect(fs.readFileSync(file, "utf8")).toBe(before);
  });

  it.skipIf(process.platform === "win32")("restricts and corrects directory and file modes", async () => {
    await call("record", { op: "create", target: repo, name: "First", command: "coal" });
    const repos = path.join(root, "repos");
    const dir = path.join(repos, fs.readdirSync(repos)[0]);
    const subjects = path.join(dir, "subjects");
    const file = subjectFile(repositoryIdentity(repo), "first");
    const meta = path.join(dir, "repo.json");
    for (const d of [root, repos, dir, subjects]) expect(fs.statSync(d).mode & 0o777).toBe(0o700);
    for (const f of [file, meta]) expect(fs.statSync(f).mode & 0o777).toBe(0o600);
    for (const d of [root, repos, dir, subjects]) fs.chmodSync(d, 0o755);
    for (const f of [file, meta]) fs.chmodSync(f, 0o644);
    await call("subject", { op: "resume", target: repo, key: "first" });
    for (const d of [root, repos, dir, subjects]) expect(fs.statSync(d).mode & 0o777).toBe(0o700);
    for (const f of [file, meta]) expect(fs.statSync(f).mode & 0o777).toBe(0o600);
  });

  it("reports and deletes only missing repository entries", async () => {
    const other = path.join(tmp, "other");
    fs.mkdirSync(other);
    git(other, "init");
    await call("record", { op: "create", target: repo, name: "Keep", command: "coal" });
    await call("record", { op: "create", target: other, name: "Remove", command: "sear" });
    const identity = repositoryIdentity(other);
    const unfinished = path.join(root, "repos", "unfinished");
    fs.mkdirSync(unfinished);
    fs.rmSync(other, { recursive: true });
    expect((await call("subject", { op: "cleanup", target: repo })).result.orphans).toEqual([identity]);
    expect(fs.existsSync(repoDir(identity))).toBe(true);
    expect((await call("record", { op: "cleanup", target: repo, confirm: true })).result.orphans).toEqual([identity]);
    expect(fs.existsSync(repoDir(identity))).toBe(false);
    expect(fs.existsSync(unfinished)).toBe(true);
    expect((await call("subject", { op: "resume", target: repo, key: "keep" })).refused).toBe(false);
  });
});

describe("store concurrency", () => {
  it("retries a Windows removal conflict when a replacement lock appears", async () => {
    const id = repositoryIdentity(repo);
    const store = new Store(root, () => now, 1);
    const created = await store.create(id, "One", "coal");
    const lock = `${subjectFile(id, "one")}.lock`;
    const owner = path.join(lock, `${process.pid}-00000000-0000-4000-8000-000000000000`);
    fs.mkdirSync(lock);
    const platform = Object.getOwnPropertyDescriptor(process, "platform")!;
    const rmdir = fs.promises.rmdir;
    const readdir = fs.promises.readdir;
    const rename = fs.promises.rename;
    let injected = false;
    const publication = vi.spyOn(fs.promises, "rename").mockImplementation(async (from, to) => {
      if (to === lock && fs.existsSync(lock)) throw Object.assign(new Error("lock exists"), { code: "EEXIST" });
      return rename(from, to);
    });
    const removal = vi.spyOn(fs.promises, "rmdir").mockImplementation(async (file, options) => {
      if (file === lock && !injected) {
        injected = true;
        fs.writeFileSync(owner, "");
        throw Object.assign(new Error("injected removal conflict"), { code: "EPERM" });
      }
      return rmdir(file, options);
    });
    const listing = vi.spyOn(fs.promises, "readdir").mockImplementation(async (...args: Parameters<typeof readdir>) => {
      const entries = await readdir(...args);
      if (args[0] === lock && injected && fs.existsSync(owner)) {
        fs.unlinkSync(owner);
        fs.rmdirSync(lock);
      }
      return entries;
    });
    Object.defineProperty(process, "platform", { value: "win32" });
    try {
      await expect(store.mutate(id, "one", created.version, s => ({ ...s, name: "Updated" })))
        .resolves.toMatchObject({ name: "Updated" });
      expect(store.resume(id, "one").name).toBe("Updated");
    } finally {
      Object.defineProperty(process, "platform", platform);
      listing.mockRestore();
      removal.mockRestore();
      publication.mockRestore();
    }
  });

  it("propagates a Windows removal permission error for an empty lock", async () => {
    const id = repositoryIdentity(repo);
    const store = new Store(root, () => now, 1);
    const created = await store.create(id, "One", "coal");
    const lock = `${subjectFile(id, "one")}.lock`;
    fs.mkdirSync(lock);
    const platform = Object.getOwnPropertyDescriptor(process, "platform")!;
    const rmdir = fs.promises.rmdir;
    const rename = fs.promises.rename;
    const denied = Object.assign(new Error("injected permission failure"), { code: "EPERM" });
    const publication = vi.spyOn(fs.promises, "rename").mockImplementation(async (from, to) => {
      if (to === lock && fs.existsSync(lock)) throw Object.assign(new Error("lock exists"), { code: "EEXIST" });
      return rename(from, to);
    });
    const removal = vi.spyOn(fs.promises, "rmdir").mockImplementation(async (file, options) => {
      if (file === lock) throw denied;
      return rmdir(file, options);
    });
    Object.defineProperty(process, "platform", { value: "win32" });
    try {
      await expect(store.mutate(id, "one", created.version, s => ({ ...s, name: "Updated" })))
        .rejects.toBe(denied);
      expect(store.resume(id, "one").name).toBe("One");
    } finally {
      Object.defineProperty(process, "platform", platform);
      removal.mockRestore();
      publication.mockRestore();
    }
  });

  it("two recoverers cannot remove the replacement lock or both commit", async () => {
    const id = repositoryIdentity(repo);
    const a = new Store(root, () => now, 1);
    const b = new Store(root, () => now, 1);
    const original = await a.create(id, "One", "coal");
    const lock = `${subjectFile(id, "one")}.lock`;
    const exited = spawnSync(process.execPath, ["-e", ""]);
    expect(exited.status).toBe(0);
    const stale = path.join(lock, `${exited.pid}-00000000-0000-4000-8000-000000000000`);
    fs.mkdirSync(lock);
    fs.writeFileSync(stale, "");
    fs.utimesSync(stale, new Date(0), new Date(0));

    const firstStaleRemoval = gate();
    const allowFirstRemoval = gate();
    const firstRemovalFinished = gate();
    const replacementReleasing = gate();
    const allowReplacementRelease = gate();
    const unlink = fs.promises.unlink;
    let staleAttempts = 0;
    let replacement: string | undefined;
    // Delay the first stale unlink until the second recoverer owns the replacement lock.
    const interleave = vi.spyOn(fs.promises, "unlink").mockImplementation(async file => {
      if (file === stale && ++staleAttempts === 1) {
        firstStaleRemoval.open();
        await allowFirstRemoval.wait;
        try { await unlink(file); }
        finally { firstRemovalFinished.open(); }
        return;
      }
      if (typeof file === "string" && path.basename(file).startsWith(`${process.pid}-`)) {
        replacement = file;
        replacementReleasing.open();
        await allowReplacementRelease.wait;
      }
      await unlink(file);
    });
    const pending = [a.mutate(id, "one", original.version, s => ({ ...s, name: "Delayed" }))];
    try {
      await Promise.race([
        firstStaleRemoval.wait,
        pending[0].then(() => { throw new Error("First recoverer committed before stale-owner removal."); }),
      ]);
      pending.push(b.mutate(id, "one", original.version, s => ({ ...s, name: "Winner" })));
      await Promise.race([
        replacementReleasing.wait,
        pending[1].then(() => { throw new Error("Second recoverer committed without releasing its lock."); }),
      ]);
      allowFirstRemoval.open();
      await firstRemovalFinished.wait;
      expect(fs.readdirSync(lock)).toEqual([path.basename(replacement!)]);
      allowReplacementRelease.open();
      await expect(pending[1]).resolves.toMatchObject({ name: "Winner" });
      await expect(pending[0]).rejects.toMatchObject({ reason: "stale_version" });
      expect(a.resume(id, "one").name).toBe("Winner");
      expect(fs.readdirSync(repoDir(id)).sort()).toEqual(["repo.json", "subjects"]);
      expect(fs.readdirSync(path.dirname(lock))).toEqual([path.basename(subjectFile(id, "one"))]);
    } finally {
      allowFirstRemoval.open();
      allowReplacementRelease.open();
      await Promise.allSettled(pending);
      interleave.mockRestore();
    }
  }, 8_000);

  it("allows exactly one of two stores to commit version N", async () => {
    const id = repositoryIdentity(repo);
    const a = new Store(root);
    const b = new Store(root);
    const created = await a.create(id, "One", "coal");
    const one = a.resume(id, "one");
    const two = b.resume(id, "one");
    const outcomes = await Promise.allSettled([
      a.mutate(id, "one", one.version, s => ({ ...s, name: "A" })),
      b.mutate(id, "one", two.version, s => ({ ...s, name: "B" })),
    ]);
    expect(outcomes.filter(o => o.status === "fulfilled")).toHaveLength(1);
    const rejected = outcomes.find(o => o.status === "rejected") as PromiseRejectedResult;
    const error: unknown = rejected.reason;
    expect(error, error instanceof Error ? error.stack : String(error)).toMatchObject({ reason: "stale_version" });
    const winner = outcomes.find(o => o.status === "fulfilled") as PromiseFulfilledResult<Awaited<ReturnType<Store["mutate"]>>>;
    expect(a.resume(id, "one")).toEqual(winner.value);
    expect(winner.value?.version).not.toBe(created.version);
  });
});
