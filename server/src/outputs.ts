import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import * as fs from "node:fs";
import path from "node:path";
import { Refusal } from "./errors.js";
import { ensureDecisionKeys, type FindingIndex, type Records } from "./engine.js";
import type { Subject } from "./store.js";

export const outputMarker = (key: string): string => `<!-- Charcoal: ${key} -->`;
type OutputFile = { path: string; key: string; content: string; sha256: string; priorSha256: string | null };
export type Proposal = { identity: string; worktree: string; stateVersion: string; recordsVersion: string; files: OutputFile[]; bindingDigest: string; status: "proposed" | "confirmed" | "written" };
type Locations = { requirements?: string; design?: string; decisions?: string };
const hash = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    const object = value as Record<string, unknown>;
    return `{${Object.keys(object).filter(key => object[key] !== undefined).sort().map(key => `${JSON.stringify(key)}:${canonical(object[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}
export function worktree(target: string): string {
  const env = { ...process.env };
  delete env.GIT_DIR; delete env.GIT_WORK_TREE; delete env.GIT_COMMON_DIR;
  return fs.realpathSync.native(execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: target, env, encoding: "utf8" }).replace(/\r?\n$/, ""));
}
function invalidPath(message: string): never { throw new Refusal("invalid_output_path", message); }
function changed(): never { throw new Refusal("output_changed", "An output changed after confirmation."); }
function pathParts(relative: string): string[] {
  if (!relative || path.posix.isAbsolute(relative) || path.win32.isAbsolute(relative)) invalidPath("Output paths must be relative.");
  const parts = relative.split(/[\\/]/).filter(part => part && part !== ".");
  if (parts.some(part => part === ".." || part.toLowerCase() === ".git" || /[<>:"|?*\u0000-\u001f]|[. ]$/.test(part) ||
    /^(?:con|prn|aux|nul|(?:com|lpt)[1-9¹²³])(?: *\.|$)/i.test(part))) {
    invalidPath("Output paths must use portable names outside .git.");
  }
  return parts;
}
const statAt = (file: string) => fs.lstatSync(file, { bigint: true, throwIfNoEntry: false });
const sameFile = (a: fs.BigIntStats, b: fs.BigIntStats) => a.dev === b.dev && a.ino === b.ino;
function dirsAt(root: string, parts: string[], create = false): fs.BigIntStats[] | undefined {
  const dirs: fs.BigIntStats[] = [];
  let cursor = root;
  for (const part of ["", ...parts]) {
    cursor = path.join(cursor, part);
    let stat = statAt(cursor);
    if (!stat && part && create) {
      try { fs.mkdirSync(cursor); }
      catch (error) { if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error; }
      stat = statAt(cursor);
    }
    if (!stat && part && !create) return undefined;
    if (!stat?.isDirectory() || path.relative(cursor, fs.realpathSync.native(cursor)) !== "") {
      invalidPath("Output parents must be real directories inside the worktree, not symbolic links or junctions.");
    }
    dirs.push(stat);
  }
  return dirs;
}
function requireSameDirs(root: string, parts: string[], before: fs.BigIntStats[]): void {
  const current = dirsAt(root, parts);
  if (!current || current.some((dir, i) => !sameFile(dir, before[i]))) changed();
}
function readRegular(file: string): { stat: fs.BigIntStats; bytes: Buffer } | null {
  const before = statAt(file);
  if (!before) return null;
  if (!before.isFile()) invalidPath("An output must be a regular file, not a symbolic link.");
  const { O_RDONLY, O_NOFOLLOW, O_NONBLOCK } = fs.constants;
  const fd = fs.openSync(file, O_RDONLY | (O_NOFOLLOW ?? 0) | (O_NONBLOCK ?? 0));
  try {
    const opened = fs.fstatSync(fd, { bigint: true });
    if (!opened.isFile() || !sameFile(before, opened)) changed();
    const bytes = fs.readFileSync(fd);
    const after = statAt(file);
    if (!after?.isFile() || !sameFile(opened, after) || after.mtimeNs !== opened.mtimeNs || after.ctimeNs !== opened.ctimeNs) changed();
    return { stat: after, bytes };
  } finally { fs.closeSync(fd); }
}
function output(root: string, relative: string, create = false) {
  const parts = pathParts(relative);
  const parents = parts.slice(0, -1);
  const file = path.join(root, ...parts);
  const dirs = dirsAt(root, parents, create);
  const prior = dirs ? readRegular(file) : null;
  if (dirs) requireSameDirs(root, parents, dirs);
  return { file, parents, dirs, prior };
}
function detect(root: string, explicit: string | undefined, candidates: string[], fallback: string): string {
  if (explicit !== undefined) {
    const parts = pathParts(explicit);
    dirsAt(root, parts);
    return parts.join("/");
  }
  for (const candidate of candidates) {
    try {
      if (fs.statSync(path.join(root, candidate)).isDirectory() && dirsAt(root, pathParts(candidate))) return candidate;
    } catch (error) {
      if (!["ENOENT", "ENOTDIR"].includes((error as NodeJS.ErrnoException).code ?? "")) throw error;
    }
  }
  return fallback;
}
function diff(file: string, before: string, after: string): string {
  const oldLines = before.replace(/\n$/, "").split("\n");
  const newLines = after.replace(/\n$/, "").split("\n");
  return [`--- a/${file}`, `+++ b/${file}`, `@@ -1,${oldLines.length} +1,${newLines.length} @@`, ...oldLines.map(x => `-${x}`), ...newLines.map(x => `+${x}`), ""].join("\n");
}
function present(value: unknown): string { return typeof value === "string" && value ? value : "(not provided)"; }
function section(title: string, value: unknown): string { return `## ${title}\n\n${present(value)}\n`; }
function links(from: string, decisions: { key: string; path: string }[]): string {
  return decisions.length ? `## Decisions\n\n${decisions.map(d => {
    const target = path.posix.relative(path.posix.dirname(from), d.path).split("/").map(encodeURIComponent).join("/");
    return `- [${d.key}](<${target}>)`;
  }).join("\n")}\n` : "";
}
function recordsHash(subject: Subject): string {
  const { proposal: _proposal, ...records } = subject.records;
  return hash(canonical({ name: subject.name, command: subject.command, phase: subject.phase, records }));
}
function digest(subject: Subject, proposal: Omit<Proposal, "bindingDigest" | "status">): string {
  return hash(canonical({ subjectKey: subject.key, identity: proposal.identity, worktree: proposal.worktree, files: proposal.files.map(({ path, sha256, priorSha256 }) => ({ path, sha256, priorSha256 })), stateVersion: proposal.stateVersion, recordsVersion: proposal.recordsVersion }));
}
export function propose(subject: Subject, identity: string, root: string, locations: Locations, index: FindingIndex): { proposal: Proposal; files: unknown[] } {
  if (subject.phase !== "challenge") throw new Refusal("wrong_phase", "Output proposal requires the challenge phase.");
  ensureDecisionKeys(subject);
  const requirements = path.posix.join(detect(root, locations.requirements, ["docs/specs", "specs"], "docs/specs"), subject.key, "requirements.md");
  const design = path.posix.join(detect(root, locations.design, ["docs/design", "docs/architecture", "design"], "docs/specs"), subject.key, "design.md");
  const decisionDir = detect(root, locations.decisions, ["docs/adr", "docs/decisions", "doc/architecture/decisions"], "docs/decisions");
  const records = subject.records as Records;
  const active = records.decisions.filter(d => d.status === "settled" && !d.supersededBy);
  const decisions = active.map(d => ({ key: String(d.decisionKey), path: path.posix.join(decisionDir, `${subject.key}-${d.decisionKey}.md`), decision: d }));
  const header = `${outputMarker(subject.key)}\n\n`;
  const req = header + `# Requirements: ${subject.name}\n\n` + ["problem", "users", "goals", "constraints", "exclusions", "assumptions"].map(f => section(f[0].toUpperCase() + f.slice(1), records.draft[f]?.text)).join("\n") +
    `\n## Requirements\n\n${records.requirements.map(r => `- ${r.critical ? "**Critical:** " : ""}${present(r.text)}${r.check ? ` — Check: ${r.check}` : ""}`).join("\n")}\n\n## Unknowns\n\n${records.unknowns.map(u => `- ${present(u.text)} — Impact: ${present(u.impact)}`).join("\n")}\n\n${links(requirements, decisions)}`;
  const des = header + `# Design: ${subject.name}\n\n` + ["boundaries", "ownership", "constraints", "rationale", "qualityScenarios"].map(f => section(f === "qualityScenarios" ? "Quality scenarios" : f[0].toUpperCase() + f.slice(1), records.design?.[f])).join("\n") + `\n${links(design, decisions)}`;
  const rendered = [{ path: requirements, key: "requirements", content: req }, { path: design, key: "design", content: des },
    ...decisions.map(({ path: file, key, decision }) => {
      const chain = [decision];
      let current = decision;
      while (current.replaces) {
        const previous = records.decisions.find(d => d.id === current.replaces);
        if (!previous) break;
        if (previous.status === "settled") chain.push(previous);
        current = previous;
      }
      return { path: file, key, content: header + `# Decision: ${present(decision.question)}\n\n` + chain.map((d, i) => {
        const refs = (d.findingRefs as { id: string; version: number }[] | undefined) ?? [];
        const findings = refs.length ? `\n## Finding references\n\n${refs.map(ref => {
          const finding = index.byId(ref.id);
          return `- ${ref.id} (version ${ref.version})${finding ? ` — Charcoal repository: ${finding.source}#${finding.anchor}` : ""}`;
        }).join("\n")}\n` : "";
        return `${i ? "## Superseded choice" : "## Choice"}\n\n${present(d.choice)}\n\n${section("Rationale", d.rationale)}\n${section("Quoted wording", d.quotedWording)}${findings}`;
      }).join("\n") };
    })];
  const shown: unknown[] = [];
  const files = rendered.map(f => {
    const prior = output(root, f.path).prior?.bytes ?? null;
    const priorText = prior?.toString("utf8");
    if (priorText !== undefined && priorText.split(/\r?\n/, 1)[0] !== outputMarker(subject.key)) throw new Refusal("output_ownership", "Output file is not owned by this subject.", { path: f.path });
    shown.push(prior !== null && !prior.equals(Buffer.from(f.content)) ? { path: f.path, key: f.key, diff: diff(f.path, priorText!, f.content) } : f);
    return { ...f, sha256: hash(f.content), priorSha256: prior === null ? null : hash(prior) };
  });
  const base = { identity, worktree: root, files, stateVersion: subject.version, recordsVersion: recordsHash(subject) };
  return { proposal: { ...base, bindingDigest: digest(subject, base), status: "proposed" }, files: shown };
}
export function confirm(subject: Subject, identity: string, root: string, bindingDigest: string): void {
  const proposal = subject.records.proposal as Proposal | undefined;
  if (!proposal || proposal.status !== "proposed" || proposal.bindingDigest !== bindingDigest || proposal.identity !== identity || proposal.worktree !== root || proposal.recordsVersion !== recordsHash(subject) || proposal.files.some(f => hash(f.content) !== f.sha256) || digest(subject, proposal) !== bindingDigest) {
    throw new Refusal("stale_proposal", "The proposal is stale or does not match.");
  }
  for (const f of proposal.files) {
    const old = output(root, f.path).prior?.bytes ?? null;
    if ((old === null ? null : hash(old)) !== f.priorSha256) throw new Refusal("stale_proposal", "A proposed output has changed.", { path: f.path });
  }
  proposal.status = "confirmed";
}
export function write(subject: Subject, identity: string, root: string, beforeCommit?: (file: string) => void): { path: string; status: string }[] {
  const proposal = subject.records.proposal as Proposal | undefined;
  if (!proposal || !["confirmed", "written"].includes(proposal.status) || proposal.identity !== identity || proposal.worktree !== root || proposal.recordsVersion !== recordsHash(subject) || proposal.files.some(f => hash(f.content) !== f.sha256) || digest(subject, proposal) !== proposal.bindingDigest) throw new Refusal("not_confirmed", "A matching confirmed proposal is required.");
  const reports: { path: string; status: string }[] = [];
  for (const f of proposal.files) {
    try {
      const found = output(root, f.path);
      const oldHash = found.prior ? hash(found.prior.bytes) : null;
      if (oldHash !== f.sha256 && oldHash !== f.priorSha256) changed();
      if (oldHash !== f.sha256) {
        const destination = found.dirs ? found : output(root, f.path, true);
        if (!destination.dirs || (!found.dirs && destination.prior)) changed();
        atomicWrite(root, destination, destination.dirs, f, beforeCommit);
      }
      verify(root, f);
      reports.push({ path: f.path, status: oldHash === f.sha256 ? "already_written" : "written" });
    } catch (error) {
      const reason = error instanceof Refusal ? error.reason : "output_write_failed";
      throw new Refusal(reason, error instanceof Error ? error.message : "Output write failed.", { files: [...reports, { path: f.path, status: "refused", reason }] });
    }
  }
  for (const f of proposal.files) {
    try {
      verify(root, f);
    } catch (error) {
      const reason = "output_write_failed";
      throw new Refusal(reason, error instanceof Error ? error.message : "Output verification failed.", { files: reports.map(r => r.path === f.path ? { path: r.path, status: "refused", reason } : r) });
    }
  }
  proposal.status = "written";
  return reports;
}
function verify(root: string, f: OutputFile): void {
  const verified = output(root, f.path).prior;
  if (!verified || hash(verified.bytes) !== f.sha256) throw new Error("Output verification failed.");
}
function atomicWrite(root: string, destination: ReturnType<typeof output>, dirs: fs.BigIntStats[], f: OutputFile, beforeCommit?: (file: string) => void): void {
  const { file, parents, prior } = destination;
  const temp = path.join(path.dirname(file), `.charcoal-${randomUUID()}.tmp`);
  let staged: fs.BigIntStats | undefined;
  try {
    requireSameDirs(root, parents, dirs);
    const fd = fs.openSync(temp, "wx", prior ? Number(prior.stat.mode & 0o777n) : 0o666);
    try {
      staged = fs.fstatSync(fd, { bigint: true });
      requireSameDirs(root, parents, dirs);
      if (prior && process.platform !== "win32") fs.fchmodSync(fd, Number(prior.stat.mode & 0o777n));
      fs.writeFileSync(fd, f.content, "utf8");
    } finally { fs.closeSync(fd); }
    beforeCommit?.(file);
    requireSameDirs(root, parents, dirs);
    const ready = readRegular(temp);
    if (!ready || !sameFile(ready.stat, staged) || hash(ready.bytes) !== f.sha256) changed();
    const current = readRegular(file);
    if (prior ? !current || !sameFile(current.stat, prior.stat) || hash(current.bytes) !== f.priorSha256 : current !== null) changed();
    requireSameDirs(root, parents, dirs);
    // Node cannot condition link/rename on directory and file identities.
    if (!prior) {
      try { fs.linkSync(temp, file); }
      catch (error) {
        if ((error as NodeJS.ErrnoException).code === "EEXIST") changed();
        throw error;
      }
    } else {
      fs.renameSync(temp, file);
    }
  } finally {
    if (staged) removeTemp(root, parents, dirs, temp, staged);
  }
}
function removeTemp(root: string, parents: string[], dirs: fs.BigIntStats[], temp: string, staged: fs.BigIntStats): void {
  try { requireSameDirs(root, parents, dirs); }
  catch (error) {
    // If the directory moved, do not follow its replacement to clean up.
    if (error instanceof Refusal || (error as NodeJS.ErrnoException).code === "ENOENT") return;
    throw error;
  }
  const current = statAt(temp);
  if (current?.isFile() && sameFile(current, staged)) fs.unlinkSync(temp);
}
