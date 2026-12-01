import { Client } from "@modelcontextprotocol/client";
import { InMemoryTransport } from "@modelcontextprotocol/server";
import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { repositoryIdentity, stateRoot } from "../src/repository.js";
import { createServer } from "../src/server.js";
import { Store } from "../src/store.js";

let tmp: string;
let repo: string;
let root: string;
let client: Client;
let server: ReturnType<typeof createServer>;
const git = (cwd: string, ...args: string[]) => execFileSync("git", args, { cwd, stdio: "pipe", encoding: "utf8" });
const call = async (name: string, args: Record<string, unknown>) =>
  (await client.callTool({ name, arguments: args })).structuredContent as any;

beforeEach(async () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "charcoal-test-"));
  repo = path.join(tmp, "repo");
  root = path.join(tmp, "state");
  fs.mkdirSync(repo);
  git(repo, "init");
  git(repo, "-c", "user.name=Test", "-c", "user.email=test@example.com", "commit", "--allow-empty", "-m", "init");
  server = createServer({ stateRoot: root, now: () => new Date("2026-01-02T03:04:05.000Z") });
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

describe("state roots", () => {
  it("selects platform-specific paths and rejects missing Windows data", () => {
    expect(stateRoot("linux", { XDG_STATE_HOME: "/state" }, "/home/a")).toBe("/state/charcoal");
    expect(stateRoot("linux", { XDG_STATE_HOME: "relative" }, "/home/a")).toBe("/home/a/.local/state/charcoal");
    expect(stateRoot("freebsd", {}, "/home/a")).toBe("/home/a/.local/state/charcoal");
    expect(stateRoot("darwin", {}, "/Users/a")).toBe("/Users/a/Library/Application Support/charcoal");
    expect(stateRoot("win32", { LOCALAPPDATA: "C:\\Users\\a\\AppData\\Local" }, "C:\\Users\\a")).toBe("C:\\Users\\a\\AppData\\Local\\charcoal");
    expect(() => stateRoot("win32", {}, "C:\\Users\\a")).toThrow("LOCALAPPDATA");
  });
});

describe("repository identity", () => {
  it("shares a worktree identity but not a clone, without a remote", () => {
    const worktree = path.join(tmp, "worktree");
    const clone = path.join(tmp, "clone");
    git(repo, "worktree", "add", "-b", "second", worktree);
    git(tmp, "clone", repo, clone);
    expect(repositoryIdentity(worktree)).toBe(repositoryIdentity(repo));
    expect(repositoryIdentity(clone)).not.toBe(repositoryIdentity(repo));
    expect(git(repo, "remote").trim()).toBe("");
  });

  it("refuses missing, file, non-repository, bare and Git directory targets", async () => {
    const file = path.join(tmp, "file");
    const bare = path.join(tmp, "bare");
    fs.writeFileSync(file, "");
    git(tmp, "init", "--bare", bare);
    for (const [target, reason] of [[path.join(tmp, "missing"), "invalid_target"], [file, "invalid_target"], [tmp, "not_repository"], [bare, "bare_repository"], [path.join(repo, ".git"), "inside_git_dir"]]) {
      expect((await call("start", { target })).reason).toBe(reason);
    }
  });

  it("refuses an explicit GIT_DIR and reports missing Git", async () => {
    const oldGitDir = process.env.GIT_DIR;
    const oldPath = process.env.PATH;
    try {
      process.env.GIT_DIR = "elsewhere";
      expect((await call("start", { target: repo })).reason).toBe("ambiguous_git_dir");
      delete process.env.GIT_DIR;
      process.env.PATH = path.join(tmp, "empty");
      expect((await call("start", { target: repo })).reason).toBe("git_missing");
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

  it("refuses state inside the target repository", async () => {
    const embedded = createServer({ stateRoot: path.join(repo, "state") });
    const c = new Client({ name: "test", version: "1" });
    const [a, b] = InMemoryTransport.createLinkedPair();
    await embedded.connect(a);
    await c.connect(b);
    const response = await c.callTool({ name: "start", arguments: { target: repo } });
    expect(response.structuredContent).toMatchObject({ refused: true, reason: "state_inside_repository" });
    await c.close();
    await embedded.close();
  });
});

describe("subject tools", () => {
  it("registers the tools and creates both command phases", async () => {
    expect((await client.listTools()).tools.map(t => t.name).sort()).toEqual(["abandon", "cleanup", "create_subject", "rename", "resume", "start"]);
    const coal = await call("create_subject", { target: repo, name: "Build This 42!", command: "coal" });
    const sear = await call("create_subject", { target: repo, name: "Second", command: "sear" });
    expect(coal.result).toMatchObject({ key: "build-this-42", phase: "orient", version: 1 });
    expect(sear.result.phase).toBe("extract");
  });

  it("refuses invalid names, collisions, invalid keys and missing subjects", async () => {
    expect((await call("create_subject", { target: repo, name: "☃", command: "sear" })).reason).toBe("invalid_name");
    await call("create_subject", { target: repo, name: "Hello World", command: "coal" });
    const collision = await call("create_subject", { target: repo, name: "Hello---World", command: "sear" });
    expect(collision).toMatchObject({ refused: true, reason: "subject_collision", subject: { key: "hello-world" } });
    expect((await call("resume", { target: repo, key: "../x" })).reason).toBe("invalid_key");
    expect((await call("resume", { target: repo, key: "missing" })).reason).toBe("subject_missing");
  });

  it("lists and resumes subjects, renames without changing the key and abandons", async () => {
    await call("create_subject", { target: repo, name: "First", command: "coal" });
    const list = await call("start", { target: repo });
    expect(list.result.subjects).toEqual([{ key: "first", name: "First", phase: "orient", updatedAt: "2026-01-02T03:04:05.000Z" }]);
    const renamed = await call("rename", { target: repo, key: "first", name: "Changed", expectedVersion: 1 });
    expect(renamed.result).toMatchObject({ key: "first", name: "Changed", version: 2 });
    expect((await call("resume", { target: repo, key: "first" })).result).toMatchObject({ version: 2, phase: "orient", records: {} });
    expect((await call("abandon", { target: repo, key: "first", expectedVersion: 2 })).refused).toBe(false);
    expect((await call("abandon", { target: repo, key: "first", expectedVersion: 2 })).reason).toBe("subject_missing");
  });

  it("refuses stale writes without changing the file", async () => {
    await call("create_subject", { target: repo, name: "First", command: "coal" });
    const dir = fs.readdirSync(path.join(root, "repos"))[0];
    const file = path.join(root, "repos", dir, "subjects", "first.json");
    const before = fs.readFileSync(file, "utf8");
    expect(await call("rename", { target: repo, key: "first", name: "Changed", expectedVersion: 0 })).toMatchObject({ reason: "stale_version", currentVersion: 1, phase: "orient" });
    expect(fs.readFileSync(file, "utf8")).toBe(before);
  });

  it("restricts and corrects directory and file modes", async () => {
    if (process.platform === "win32") return;
    await call("create_subject", { target: repo, name: "First", command: "coal" });
    const repos = path.join(root, "repos");
    const dir = path.join(repos, fs.readdirSync(repos)[0]);
    const subjects = path.join(dir, "subjects");
    const file = path.join(subjects, "first.json");
    const meta = path.join(dir, "repo.json");
    for (const d of [root, repos, dir, subjects]) fs.chmodSync(d, 0o755);
    for (const f of [file, meta]) fs.chmodSync(f, 0o644);
    await call("resume", { target: repo, key: "first" });
    for (const d of [root, repos, dir, subjects]) expect(fs.statSync(d).mode & 0o777).toBe(0o700);
    for (const f of [file, meta]) expect(fs.statSync(f).mode & 0o777).toBe(0o600);
  });

  it("reports and deletes only missing repository entries", async () => {
    const other = path.join(tmp, "other");
    fs.mkdirSync(other);
    git(other, "init");
    await call("create_subject", { target: repo, name: "Keep", command: "coal" });
    await call("create_subject", { target: other, name: "Remove", command: "sear" });
    const identity = repositoryIdentity(other);
    fs.rmSync(other, { recursive: true });
    expect((await call("cleanup", { target: repo })).result.orphans).toEqual([identity]);
    expect(fs.readdirSync(path.join(root, "repos"))).toHaveLength(2);
    expect((await call("cleanup", { target: repo, confirm: true })).result.orphans).toEqual([identity]);
    expect(fs.readdirSync(path.join(root, "repos"))).toHaveLength(1);
    expect((await call("resume", { target: repo, key: "keep" })).refused).toBe(false);
  });
});

describe("store concurrency", () => {
  it("allows exactly one of two stores to commit version N", async () => {
    const id = repositoryIdentity(repo);
    const a = new Store(root);
    const b = new Store(root);
    await a.create(id, "One", "coal");
    const one = a.resume(id, "one");
    const two = b.resume(id, "one");
    const outcomes = await Promise.allSettled([
      a.mutate(id, "one", one.version, s => ({ ...s, name: "A" })),
      b.mutate(id, "one", two.version, s => ({ ...s, name: "B" })),
    ]);
    expect(outcomes.filter(o => o.status === "fulfilled")).toHaveLength(1);
    const rejected = outcomes.find(o => o.status === "rejected") as PromiseRejectedResult;
    expect(rejected.reason.reason).toBe("stale_version");
    expect(a.resume(id, "one").version).toBe(2);
  });

  it("recovers a stale lock and leaves only state files", async () => {
    const id = repositoryIdentity(repo);
    const store = new Store(root, () => new Date(), 1);
    await store.create(id, "One", "coal");
    const dir = path.join(root, "repos", fs.readdirSync(path.join(root, "repos"))[0]);
    const lock = path.join(dir, "subjects", "one.json.lock");
    fs.writeFileSync(lock, JSON.stringify({}));
    fs.utimesSync(lock, new Date(0), new Date(0));
    await store.mutate(id, "one", 1, s => ({ ...s, name: "Updated" }));
    expect(fs.readdirSync(dir).sort()).toEqual(["repo.json", "subjects"]);
    expect(fs.readdirSync(path.join(dir, "subjects"))).toEqual(["one.json"]);
  });
});
