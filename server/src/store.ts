import { createHash, randomUUID } from "node:crypto";
import * as fs from "node:fs";
import path from "node:path";
import { Refusal } from "./errors.js";

export interface Subject {
  schemaVersion: 1;
  version: number;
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
  return key;
}

function keyValid(key: string): void {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key)) throw new Refusal("invalid_key", "Invalid subject key.");
}

export class Store {
  constructor(readonly root: string, private now: () => Date = () => new Date(), private staleMs = 30_000) {}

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
    return path.join(this.prepare(identity), "subjects", `${key}.json`);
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

  private async lock<T>(file: string, action: () => Promise<T>): Promise<T> {
    const lock = `${file}.lock`;
    const start = Date.now();
    for (;;) {
      let fd: number;
      try {
        fd = fs.openSync(lock, "wx", 0o600);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
        try {
          const stat = fs.statSync(lock);
          if (Date.now() - stat.mtimeMs > this.staleMs) {
            let owner: { pid?: number } = {};
            try { owner = JSON.parse(fs.readFileSync(lock, "utf8")) as { pid?: number }; }
            catch (e) { if (!(e instanceof SyntaxError)) throw e; }
            let alive = false;
            if (owner.pid) {
              try { process.kill(owner.pid, 0); alive = true; }
              catch (e) { alive = (e as NodeJS.ErrnoException).code !== "ESRCH"; }
            }
            if (!alive && fs.statSync(lock).ino === stat.ino) fs.unlinkSync(lock);
          }
        } catch (e) {
          if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
        }
        if (Date.now() - start > this.staleMs + 5_000) throw new Refusal("locked", "Subject is locked by another operation.");
        await new Promise(resolve => setTimeout(resolve, 10));
        continue;
      }
      try {
        fs.writeFileSync(fd, JSON.stringify({ pid: process.pid }));
        return await action();
      } finally {
        fs.closeSync(fd);
        fs.unlinkSync(lock);
      }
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
    return this.lock(file, async () => {
      const existing = this.readFile(file);
      if (existing) throw new Refusal("subject_collision", "Subject exists; resume it or choose another name.", { subject: existing });
      const timestamp = this.now().toISOString();
      const subject: Subject = { schemaVersion: 1, version: 1, key, name, command, phase: command === "coal" ? "orient" : "extract", createdAt: timestamp, updatedAt: timestamp, records: {} };
      await this.write(file, subject);
      return subject;
    });
  }

  async mutate(identity: string, key: string, expectedVersion: number, update: (subject: Subject) => Subject | null): Promise<Subject | null> {
    const file = this.subjectFile(identity, key);
    return this.lock(file, async () => {
      const current = this.readFile(file);
      if (!current) throw new Refusal("subject_missing", "Subject does not exist.");
      if (current.version !== expectedVersion) throw new Refusal("stale_version", "Subject has changed.", { currentVersion: current.version, phase: current.phase });
      const changed = update(current);
      if (!changed) { fs.unlinkSync(file); return null; }
      const next = { ...changed, key: current.key, version: current.version + 1, updatedAt: this.now().toISOString() };
      await this.write(file, next);
      return next;
    });
  }

  cleanup(confirm: boolean): string[] {
    const repos = path.join(this.root, "repos");
    if (!fs.existsSync(repos)) return [];
    this.directory(this.root);
    this.directory(repos);
    const orphans: string[] = [];
    for (const name of fs.readdirSync(repos)) {
      const dir = path.join(repos, name);
      const meta = JSON.parse(fs.readFileSync(path.join(dir, "repo.json"), "utf8")) as { identity: string };
      let missing = false;
      try { fs.statSync(meta.identity); }
      catch (error) {
        if (["ENOENT", "ENOTDIR"].includes((error as NodeJS.ErrnoException).code ?? "")) missing = true;
        else throw error;
      }
      if (missing) {
        orphans.push(meta.identity);
        if (confirm) fs.rmSync(dir, { recursive: true });
      }
    }
    return orphans;
  }
}
