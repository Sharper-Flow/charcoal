import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import * as fs from "node:fs";
import path from "node:path";
import { Refusal } from "./errors.js";
import { ensureDecisionKeys, type Records } from "./engine.js";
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
const within = (root: string, child: string) => {
  const relative = path.relative(root, child);
  return relative === "" || (relative !== ".." && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative));
};
export function worktree(target: string): string {
  const env = { ...process.env };
  delete env.GIT_DIR; delete env.GIT_WORK_TREE; delete env.GIT_COMMON_DIR;
  return fs.realpathSync.native(execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: target, env, encoding: "utf8" }).replace(/\r?\n$/, ""));
}
function safePath(root: string, relative: string): string {
  if (!relative || path.isAbsolute(relative) || path.win32.isAbsolute(relative) || relative.split(/[\\/]/).some(x => x === ".." || x.toLowerCase() === ".git")) {
    throw new Refusal("invalid_output_path", "Output paths must be relative and outside .git.");
  }
  const absolute = path.resolve(root, relative);
  if (!within(root, absolute)) throw new Refusal("invalid_output_path", "Output path escapes the worktree.");
  let cursor = root;
  for (const part of path.relative(root, absolute).split(path.sep).filter(Boolean)) {
    cursor = path.join(cursor, part);
    try {
      const stat = fs.lstatSync(cursor);
      if (stat.isSymbolicLink() && !fs.existsSync(cursor)) throw new Refusal("invalid_output_path", "Output path contains a dangling symlink.");
      const resolved = fs.realpathSync.native(cursor);
      if (!within(root, resolved) || path.relative(root, resolved).split(path.sep).some(x => x.toLowerCase() === ".git")) {
        throw new Refusal("invalid_output_path", "Output path escapes the worktree or enters .git.");
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  return absolute;
}
function existing(root: string, relative: string): Buffer | null {
  try { return fs.readFileSync(safePath(root, relative)); }
  catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return null; throw error; }
}
function canonicalDestination(root: string, relative: string): string {
  const absolute = safePath(root, relative);
  let ancestor = absolute;
  while (!fs.existsSync(ancestor)) ancestor = path.dirname(ancestor);
  return path.resolve(fs.realpathSync.native(ancestor), path.relative(ancestor, absolute));
}
function detect(root: string, explicit: string | undefined, candidates: string[], fallback: string): string {
  if (explicit !== undefined) { safePath(root, explicit); return explicit; }
  for (const candidate of candidates) {
    const absolute = safePath(root, candidate);
    try { if (fs.statSync(absolute).isDirectory()) return candidate; }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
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
  return decisions.length ? `## Decisions\n\n${decisions.map(d => `- [${d.key}](${path.posix.relative(path.posix.dirname(from), d.path)})`).join("\n")}\n` : "";
}
function recordsHash(subject: Subject): string {
  const { proposal: _proposal, ...records } = subject.records;
  return hash(canonical(records));
}
function digest(subject: Subject, proposal: Omit<Proposal, "bindingDigest" | "status">): string {
  return hash(canonical({ subjectKey: subject.key, identity: proposal.identity, worktree: proposal.worktree, files: proposal.files.map(({ path, sha256, priorSha256 }) => ({ path, sha256, priorSha256 })), stateVersion: proposal.stateVersion, recordsVersion: proposal.recordsVersion }));
}
export function propose(subject: Subject, identity: string, root: string, locations: Locations): { proposal: Proposal; files: unknown[] } {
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
        chain.push(previous); current = previous;
      }
      return { path: file, key, content: header + `# Decision: ${present(decision.question)}\n\n` + chain.map((d, i) => `${i ? "## Superseded choice" : "## Choice"}\n\n${present(d.choice)}\n\n${section("Rationale", d.rationale)}\n${section("Quoted wording", d.quotedWording)}`).join("\n") };
    })];
  if (new Set(rendered.map(f => canonicalDestination(root, f.path))).size !== rendered.length) throw new Refusal("output_path_collision", "Output paths collide.");
  const shown: unknown[] = [];
  const files = rendered.map(f => {
    const prior = existing(root, f.path);
    const priorText = prior?.toString("utf8");
    if (prior !== null && !priorText!.startsWith(`${outputMarker(subject.key)}\n`)) throw new Refusal("output_ownership", "Output file is not owned by this subject.", { path: f.path });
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
    const old = existing(root, f.path);
    if ((old === null ? null : hash(old)) !== f.priorSha256) throw new Refusal("stale_proposal", "A proposed output has changed.", { path: f.path });
  }
  proposal.status = "confirmed";
}
export function write(subject: Subject, identity: string, root: string, writer?: (file: string, content: string) => void): { path: string; status: string }[] {
  const proposal = subject.records.proposal as Proposal | undefined;
  if (!proposal || !["confirmed", "written"].includes(proposal.status) || proposal.identity !== identity || proposal.worktree !== root || proposal.recordsVersion !== recordsHash(subject) || proposal.files.some(f => hash(f.content) !== f.sha256) || digest(subject, proposal) !== proposal.bindingDigest) throw new Refusal("not_confirmed", "A matching confirmed proposal is required.");
  const reports: { path: string; status: string }[] = [];
  for (const f of proposal.files) {
    try {
      const old = existing(root, f.path);
      const oldHash = old === null ? null : hash(old);
      if (oldHash !== f.sha256 && oldHash !== f.priorSha256) throw new Refusal("output_changed", "An output changed after confirmation.");
      if (oldHash !== f.sha256) {
        const absolute = safePath(root, f.path);
        fs.mkdirSync(path.dirname(absolute), { recursive: true });
        safePath(root, f.path);
        if (writer) writer(absolute, f.content);
        else atomicWrite(absolute, f.content, oldHash);
      }
      if (hash(fs.readFileSync(safePath(root, f.path))) !== f.sha256) throw new Error("Output verification failed.");
      reports.push({ path: f.path, status: oldHash === f.sha256 ? "already_written" : "written" });
    } catch (error) {
      const reason = error instanceof Refusal ? error.reason : "output_write_failed";
      throw new Refusal(reason, error instanceof Error ? error.message : "Output write failed.", { files: [...reports, { path: f.path, status: "refused", reason }] });
    }
  }
  for (const f of proposal.files) {
    try {
      if (hash(fs.readFileSync(safePath(root, f.path))) !== f.sha256) throw new Error("Output verification failed.");
    } catch (error) {
      throw new Refusal("output_write_failed", error instanceof Error ? error.message : "Output verification failed.", { files: [...reports, { path: f.path, status: "refused", reason: "output_write_failed" }] });
    }
  }
  proposal.status = "written";
  return reports;
}
function atomicWrite(file: string, content: string, expected: string | null): void {
  const temp = `${file}.${randomUUID()}.tmp`;
  try {
    fs.writeFileSync(temp, content, { encoding: "utf8", flag: "wx" });
    if (expected === null) {
      try { fs.linkSync(temp, file); }
      catch (error) {
        if ((error as NodeJS.ErrnoException).code === "EEXIST") throw new Refusal("output_changed", "An output appeared after confirmation.");
        throw error;
      }
    } else {
      let current: Buffer;
      try { current = fs.readFileSync(file); }
      catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") throw new Refusal("output_changed", "An output disappeared after confirmation.");
        throw error;
      }
      if (hash(current) !== expected) throw new Refusal("output_changed", "An output changed after confirmation.");
      fs.renameSync(temp, file);
    }
  } finally {
    try { fs.unlinkSync(temp); } catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
  }
}
