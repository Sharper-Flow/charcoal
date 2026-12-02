import { createHash, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import path from "node:path";
import { Refusal } from "./errors.js";
import { withSubjectLock } from "./lock.js";
import { initialRecords } from "./engine.js";
import { currentWindowsSid, parseIcacls, resolveWindowsSids, windowsAclProtected } from "./windows-acl.js";

export interface Subject {
  schemaVersion: 1;
  version: string;
  key: string;
  name: string;
  command: "coal" | "sear";
  phase: string;
  createdAt: string;
  updatedAt: string;
  records: Record<string, unknown>;
}

export function subjectKey(name: string): string {
  const key = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  if (!key) throw new Refusal("invalid_name", "Name must contain an ASCII letter or digit.");
  if (key.length > 128) throw new Refusal("invalid_name", "Subject keys may not exceed 128 characters.");
  return key;
}

function keyValid(key: string): void {
  if (key.length > 128 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key)) throw new Refusal("invalid_key", "Invalid subject key.");
}

export class Store {
  private readonly windows = process.platform === "win32";
  private windowsRootReady = false;
  constructor(readonly root: string, private now: () => Date = () => new Date(), private staleMs = 30_000) {}

  private windowsAcl(dir: string, create: boolean): void {
    try {
      const sid = currentWindowsSid();
      if (create) execFileSync("icacls", [dir, "/inheritance:r", "/grant:r", `*${sid}:(OI)(CI)F`], { stdio: "pipe" });
      const output = execFileSync("icacls", [dir], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
      const entries = parseIcacls(output, dir);
      const sids = resolveWindowsSids(entries.map((entry) => entry.principal));
      if (!windowsAclProtected(dir) || !entries.length || entries.length !== sids.length ||
          entries.some((entry) => entry.permissions.includes("(I)") || entry.permissions.includes("(DENY)")) ||
          sids.some((entry) => entry.toUpperCase() !== sid.toUpperCase()) ||
          !entries.some((entry) => ["(F)", "(OI)", "(CI)"].every((flag) => entry.permissions.includes(flag)))) {
        throw new Error("State directory ACL is not restricted to the current user.");
      }
    } catch (error) {
      throw new Refusal("state_acl_failed", `Cannot establish user-only state access: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  private windowsRoot(): void {
    if (this.windowsRootReady) return;
    const missing: string[] = [];
    let dir = path.resolve(this.root);
    while (!fs.existsSync(dir)) {
      missing.push(dir);
      const parent = path.dirname(dir);
      if (parent === dir) throw new Refusal("state_acl_failed", "Cannot locate an existing parent for the state root.");
      dir = parent;
    }
    for (const created of missing.reverse()) {
      try {
        fs.mkdirSync(created);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
        this.windowsAcl(created, false);
        continue;
      }
      this.windowsAcl(created, true);
    }
    if (!missing.length) this.windowsAcl(path.resolve(this.root), false);
    this.windowsRootReady = true;
  }

  private directory(dir: string): void {
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    if (process.platform !== "win32") fs.chmodSync(dir, 0o700);
  }

  private async write(file: string, data: unknown): Promise<void> {
    const temp = `${file}.${randomUUID()}.tmp`;
    try {
      fs.writeFileSync(temp, JSON.stringify(data), { mode: 0o600, flag: "wx" });
      for (let i = 0; ; i++) {
        try { fs.renameSync(temp, file); break; }
        catch (error) {
          if (process.platform !== "win32" || i >= 4 || !["EPERM", "EBUSY"].includes((error as NodeJS.ErrnoException).code ?? "")) throw error;
          await new Promise(resolve => setTimeout(resolve, 20 * (i + 1)));
        }
      }
      if (process.platform !== "win32") fs.chmodSync(file, 0o600);
    } finally {
      try { fs.unlinkSync(temp); } catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
    }
  }

  private repoDir(identity: string): string {
    return path.join(this.root, "repos", createHash("sha256").update(identity).digest("hex").slice(0, 16));
  }

  private prepare(identity: string): string {
    const repos = path.join(this.root, "repos");
    const dir = this.repoDir(identity);
    if (this.windows) this.windowsRoot();
    for (const d of [this.root, repos, dir, path.join(dir, "subjects")]) this.directory(d);
    const meta = path.join(dir, "repo.json");
    const temp = `${meta}.${randomUUID()}.tmp`;
    try {
      fs.writeFileSync(temp, JSON.stringify({ schemaVersion: 1, identity }), { mode: 0o600, flag: "wx" });
      fs.linkSync(temp, meta);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      const existing = JSON.parse(fs.readFileSync(meta, "utf8")) as { identity: string };
      if (existing.identity !== identity) throw new Refusal("identity_collision", "Repository identity hash collision.");
    } finally {
      try { fs.unlinkSync(temp); } catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
    }
    if (process.platform !== "win32") fs.chmodSync(meta, 0o600);
    return dir;
  }

  private subjectFile(identity: string, key: string): string {
    keyValid(key);
    return path.join(this.prepare(identity), "subjects", `subject-${key}.json`);
  }

  private readFile(file: string): Subject | undefined {
    try {
      if (process.platform !== "win32") fs.chmodSync(file, 0o600);
      return JSON.parse(fs.readFileSync(file, "utf8")) as Subject;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
      throw error;
    }
  }

  list(identity: string): Subject[] {
    const dir = path.join(this.prepare(identity), "subjects");
    return fs.readdirSync(dir).filter(name => name.endsWith(".json"))
      .map(name => this.readFile(path.join(dir, name))).filter((s): s is Subject => s !== undefined);
  }

  resume(identity: string, key: string): Subject {
    const subject = this.readFile(this.subjectFile(identity, key));
    if (!subject) throw new Refusal("subject_missing", "Subject does not exist.");
    return subject;
  }

  async create(identity: string, name: string, command: "coal" | "sear"): Promise<Subject> {
    const key = subjectKey(name);
    const file = this.subjectFile(identity, key);
    return withSubjectLock(file, this.staleMs, async () => {
      const existing = this.readFile(file);
      if (existing) throw new Refusal("subject_collision", "Subject exists; resume it or choose another name.", { subject: existing });
      const timestamp = this.now().toISOString();
      const subject: Subject = { schemaVersion: 1, version: randomUUID(), key, name, command, phase: command === "coal" ? "orient" : "extract", createdAt: timestamp, updatedAt: timestamp, records: initialRecords(command) };
      await this.write(file, subject);
      return subject;
    });
  }

  async mutate(identity: string, key: string, expectedVersion: string, update: (subject: Subject) => Subject | null): Promise<Subject | null> {
    const file = this.subjectFile(identity, key);
    return withSubjectLock(file, this.staleMs, async () => {
      const current = this.readFile(file);
      if (!current) throw new Refusal("subject_missing", "Subject does not exist.");
      if (current.version !== expectedVersion) throw new Refusal("stale_version", "Subject has changed.", { currentVersion: current.version, phase: current.phase });
      const changed = update(current);
      if (!changed) { fs.unlinkSync(file); return null; }
      const next = { ...changed, key: current.key, version: randomUUID(), updatedAt: this.now().toISOString() };
      await this.write(file, next);
      return next;
    });
  }

  cleanup(confirm: boolean): string[] {
    const repos = path.join(this.root, "repos");
    if (!fs.existsSync(repos)) return [];
    if (this.windows) this.windowsRoot();
    this.directory(this.root);
    this.directory(repos);
    const orphans: string[] = [];
    for (const name of fs.readdirSync(repos)) {
      const dir = path.join(repos, name);
      let meta: { identity: string };
      try { meta = JSON.parse(fs.readFileSync(path.join(dir, "repo.json"), "utf8")) as { identity: string }; }
      catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") continue;
        throw error;
      }
      let missing = false;
      try { missing = !fs.statSync(meta.identity).isDirectory(); }
      catch (error) {
        if (["ENOENT", "ENOTDIR"].includes((error as NodeJS.ErrnoException).code ?? "")) missing = true;
        else throw error;
      }
      if (missing) {
        orphans.push(meta.identity);
        if (confirm) fs.rmSync(dir, { recursive: true, force: true });
      }
    }
    return orphans;
  }
}
