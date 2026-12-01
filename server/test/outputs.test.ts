import { Client } from "@modelcontextprotocol/client";
import { InMemoryTransport } from "@modelcontextprotocol/server";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { createServer } from "../src/server.js";

let tmp: string, repo: string, version: string;
let client: Client, server: ReturnType<typeof createServer>;
let writer: (file: string, content: string) => void;
const call = async (name: string, args: Record<string, unknown> = {}) => {
  const response = await client.callTool({ name, arguments: { target: repo, key: "subject", expectedVersion: version, ...args } });
  const value = response.structuredContent as any;
  if (value?.result?.version) version = value.result.version;
  return value;
};
beforeEach(async () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "charcoal-outputs-"));
  repo = path.join(tmp, "repo"); fs.mkdirSync(repo);
  execFileSync("git", ["init", "-q", repo]);
  writer = (file, content) => fs.writeFileSync(file, content);
  server = createServer({ stateRoot: path.join(tmp, "state"), outputWriter: (file, content) => writer(file, content) });
  client = new Client({ name: "test", version: "1" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await server.connect(a); await client.connect(b);
  version = (await call("create_subject", { name: "Subject", command: "sear" })).result.version;
});
afterEach(async () => { await client.close(); await server.close(); fs.rmSync(tmp, { recursive: true, force: true }); });

it("refuses output proposal outside challenge", async () => {
  expect((await call("propose_outputs")).reason).toBe("wrong_phase");
});

const stored = () => {
  const dirs = fs.readdirSync(path.join(tmp, "state", "repos"));
  return path.join(tmp, "state", "repos", dirs[0], "subjects", "subject-subject.json");
};
async function challenge() {
  await call("record_draft", { field: "problem", text: "A problem" });
  await call("sear_enter_clarify");
  await call("record_question", { text: "Which storage?", answer: "Files", rationale: "Simple", quotedWording: "Use files", settle: true });
  for (const id of ["logging", "error-handling", "security", "observability", "testing", "data-migration", "context-security"]) {
    await call("record_concern", { id, applicability: "applicable", disposition: "declined", reason: "Not needed" });
  }
  await call("advance", { destination: "specify" });
  await call("record_requirement", { text: "Save it", critical: true, check: "Read it back" });
  await call("record_unknown", { text: "Scale", impact: "Capacity" });
  await call("advance", { destination: "design" });
  await call("record_design", { boundaries: "Client", ownership: "Server", constraints: "Local", rationale: "Simple", qualityScenarios: "Fast" });
  expect((await call("advance", { destination: "challenge" })).result.phase).toBe("challenge");
}
const proposal = async (locations?: Record<string, string>) => (await call("propose_outputs", locations ? { locations } : {})).result;
const confirm = async (bindingDigest: string) => call("confirm_final", { bindingDigest, userConfirmed: true });
const mkdir = (relative: string) => fs.mkdirSync(path.join(repo, relative), { recursive: true });

it("uses defaults and renders every settled decision with one exact marker", async () => {
  await challenge();
  const p = await proposal();
  expect(p.files.map((f: any) => [f.key, f.path])).toEqual([
    ["requirements", "docs/specs/subject/requirements.md"],
    ["design", "docs/specs/subject/design.md"],
    ["which-storage", "docs/decisions/subject-which-storage.md"],
  ]);
  for (const file of p.files) expect(file.content.startsWith("<!-- Charcoal: subject -->\n")).toBe(true);
  expect(p.files[0].content).toContain("Read it back");
  expect(p.files[0].content).toContain("../../decisions/subject-which-storage.md");
  expect(p.files[2].content).toContain("Use files");
  expect(JSON.parse(fs.readFileSync(stored(), "utf8")).records.proposal.bindingDigest).toBe(p.bindingDigest);
});
it("detects directories in order independently by output kind", async () => {
  await challenge();
  for (const dir of ["docs/specs", "specs", "docs/design", "docs/architecture", "design", "docs/adr", "docs/decisions", "doc/architecture/decisions"]) mkdir(dir);
  const p = await proposal();
  expect(p.files.map((f: any) => f.path)).toEqual(["docs/specs/subject/requirements.md", "docs/design/subject/design.md", "docs/adr/subject-which-storage.md"]);
});
it("uses later detected directories when earlier ones do not exist", async () => {
  await challenge();
  for (const dir of ["specs", "docs/architecture", "doc/architecture/decisions"]) mkdir(dir);
  const p = await proposal();
  expect(p.files.map((f: any) => f.path)).toEqual(["specs/subject/requirements.md", "docs/architecture/subject/design.md", "doc/architecture/decisions/subject-which-storage.md"]);
});
it("allows explicitly designated directories to override detection", async () => {
  await challenge(); mkdir("docs/adr");
  const p = await proposal({ requirements: "custom/req", design: "custom/design", decisions: "custom/decisions" });
  expect(p.files.map((f: any) => f.path)).toEqual(["custom/req/subject/requirements.md", "custom/design/subject/design.md", "custom/decisions/subject-which-storage.md"]);
});
it("refuses absolute, parent, Git and escaping symlink locations", async () => {
  await challenge();
  fs.symlinkSync(tmp, path.join(repo, "escape"), "dir");
  for (const value of ["/absolute", "a/../b", ".git/objects", "escape/outside"]) {
    for (const kind of ["requirements", "design", "decisions"]) {
      expect((await call("propose_outputs", { locations: { [kind]: value } })).reason).toBe("invalid_output_path");
    }
  }
});
it("returns a unified diff for a marked file with changed content", async () => {
  await challenge(); mkdir("docs/specs/subject");
  fs.writeFileSync(path.join(repo, "docs/specs/subject/requirements.md"), "<!-- Charcoal: subject -->\nOld\n");
  const p = await proposal();
  expect(p.files[0].diff).toContain("--- a/docs/specs/subject/requirements.md");
  expect(p.files[0].diff).toContain("-Old");
  expect(p.files[0].diff).toContain("+A problem");
});
it("updates a confirmed marked file only when the original bytes still match", async () => {
  await challenge(); mkdir("docs/specs/subject");
  const file = path.join(repo, "docs/specs/subject/requirements.md");
  fs.writeFileSync(file, "<!-- Charcoal: subject -->\nOld\n");
  const p = await proposal(); await confirm(p.bindingDigest);
  await client.close(); await server.close();
  server = createServer({ stateRoot: path.join(tmp, "state") });
  client = new Client({ name: "test", version: "1" });
  const [a, b] = InMemoryTransport.createLinkedPair(); await server.connect(a); await client.connect(b);
  expect((await call("write_outputs")).refused).toBe(false);
  expect(fs.readFileSync(file, "utf8")).toContain("A problem");
});
it.each(["User text\n", "<!-- Charcoal: other -->\nOther\n"])("refuses output owned by someone else: %s", async content => {
  await challenge(); mkdir("docs/specs/subject");
  fs.writeFileSync(path.join(repo, "docs/specs/subject/requirements.md"), content);
  expect((await call("propose_outputs")).reason).toBe("output_ownership");
});
it("derives decision keys and refuses a collision with an existing decision", async () => {
  await call("record_draft", { field: "problem", gap: true }); await call("sear_enter_clarify");
  const first = await call("record_question", { text: "WHAT storage?", answer: "Files", quotedWording: "Files", settle: true });
  expect(first.result.settledDecisions[0].decisionKey).toBe("what-storage");
  const collision = await call("record_question", { text: "What storage!", answer: "Db", quotedWording: "Db", settle: true });
  expect(collision).toMatchObject({ reason: "decision_key_collision", decision: { choice: "Files" } });
  const supplied = await call("record_question", { text: "What storage!", answer: "Db", quotedWording: "Db", settle: true, decisionKey: "other-storage" });
  expect(supplied.result.settledDecisions[1].decisionKey).toBe("other-storage");
  expect((await call("record_question", { text: "New", answer: "Db", settle: true, quotedWording: "Db", decisionKey: "../bad" })).reason).toBe("invalid_key");
});
it("shares a key across a superseded decision chain", async () => {
  await call("record_draft", { field: "problem", gap: true }); await call("sear_enter_clarify");
  const r = (await call("record_question", { text: "Which?", answer: "A", quotedWording: "A", settle: true, decisionKey: "choice" })).result;
  await call("advance", { destination: "specify" });
  await call("revisit", { destination: "clarify", decisionIds: [r.settledDecisions[0].id] });
  const changed = (await call("answer_question", { id: r.records.questions[0].id, answer: "B", quotedWording: "B", settle: true, revisitDecision: r.settledDecisions[0].id })).result;
  expect(changed.records.decisions.map((d: any) => d.decisionKey)).toEqual(["choice", "choice"]);
  for (const c of changed.records.concerns) await call("record_concern", { id: c.id, applicability: "applicable", disposition: "declined", reason: "Not needed" });
  await call("advance", { destination: "specify" });
  await call("record_requirement", { text: "Works" });
  await call("advance", { destination: "design" });
  await call("record_design", { boundaries: "a", ownership: "b", constraints: "c", rationale: "d", qualityScenarios: "e" });
  await call("advance", { destination: "challenge" });
  const p = await proposal();
  const decision = p.files.find((f: any) => f.key === "choice");
  expect(decision.content.indexOf("\nB\n")).toBeLessThan(decision.content.indexOf("\nA\n"));
});
it("refuses mismatched or stale confirmation and applies confirmation gates", async () => {
  await challenge();
  let p = await proposal();
  expect((await confirm("wrong")).reason).toBe("stale_proposal");
  expect((await call("confirm_final", { bindingDigest: p.bindingDigest, userConfirmed: false })).reason).toBe("confirmation_required");
  await call("record_unknown", { text: "Another" });
  expect((await confirm(p.bindingDigest)).reason).toBe("impact_required");
  const unknown = (await call("resume")).result.records.unknowns.find((u: any) => u.text === "Another");
  await call("record_unknown", { id: unknown.id, text: "Another", impact: "Risk" });
  expect((await confirm(p.bindingDigest)).reason).toBe("stale_proposal");
  p = await proposal(); mkdir("docs/specs/subject");
  fs.writeFileSync(path.join(repo, p.files[0].path), "unexpected");
  expect((await confirm(p.bindingDigest)).reason).toBe("stale_proposal");
});
it("writes the bound files, verifies them and removes recovery state without changing Git index or HEAD", async () => {
  execFileSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", "commit", "--allow-empty", "-qm", "initial"], { cwd: repo });
  const git = (...args: string[]) => execFileSync("git", args, { cwd: repo, encoding: "utf8" });
  const head = git("rev-parse", "HEAD"), index = git("ls-files", "--stage");
  await challenge(); const p = await proposal();
  expect((await confirm(p.bindingDigest)).refused).toBe(false);
  await client.close(); await server.close();
  server = createServer({ stateRoot: path.join(tmp, "state") });
  client = new Client({ name: "test", version: "1" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await server.connect(a); await client.connect(b);
  const done = await call("write_outputs");
  expect(done.result.files).toHaveLength(p.files.length);
  for (const file of p.files) expect(fs.readFileSync(path.join(repo, file.path), "utf8")).toBe(file.content);
  expect(fs.existsSync(stored())).toBe(false);
  expect(git("rev-parse", "HEAD")).toBe(head);
  expect(git("ls-files", "--stage")).toBe(index);
});
it("retains confirmation after a write failure and resumes missing files without confirmation", async () => {
  await challenge(); const p = await proposal(); await confirm(p.bindingDigest);
  let count = 0;
  writer = (file, content) => { if (++count === 2) throw new Error("disk error"); fs.writeFileSync(file, content); };
  const failed = await call("write_outputs");
  expect(failed).toMatchObject({ reason: "output_write_failed", files: [{ status: "written" }, { status: "refused" }] });
  expect(JSON.parse(fs.readFileSync(stored(), "utf8")).records.proposal.status).toBe("confirmed");
  writer = (file, content) => fs.writeFileSync(file, content);
  const completed = await call("write_outputs");
  expect(completed.result.files[0].status).toBe("already_written");
  for (const file of p.files) expect(fs.readFileSync(path.join(repo, file.path), "utf8")).toBe(file.content);
});
it("retains confirmation when written bytes fail verification", async () => {
  await challenge(); const p = await proposal(); await confirm(p.bindingDigest);
  writer = file => fs.writeFileSync(file, "incorrect bytes");
  expect((await call("write_outputs")).reason).toBe("output_write_failed");
  expect(JSON.parse(fs.readFileSync(stored(), "utf8")).records.proposal.status).toBe("confirmed");
});
it("refuses a stale expected version at final confirmation", async () => {
  await challenge(); const before = version; const p = await proposal();
  expect((await call("confirm_final", { expectedVersion: before, bindingDigest: p.bindingDigest, userConfirmed: true })).reason).toBe("stale_version");
});
it("derives fallback and bounded keys for candidate and question decisions", async () => {
  const candidate = (await call("submit_candidate", { question: "Candidate?", choice: "Yes", rationale: "Good", quotedWording: "Yes", decisionKey: "supplied" })).result.records.decisions[0];
  const agreed = await call("agree", { id: candidate.id });
  expect(agreed.result.settledDecisions[0].decisionKey).toBe("supplied");
  await call("record_draft", { field: "problem", gap: true }); await call("sear_enter_clarify");
  const fallback = await call("record_question", { text: "☃", answer: "Yes", settle: true, quotedWording: "Yes" });
  expect(fallback.result.settledDecisions[1].decisionKey).toBe("decision");
  const long = await call("record_question", { text: "a".repeat(45), answer: "Yes", settle: true, quotedWording: "Yes" });
  expect(long.result.settledDecisions[2].decisionKey).toBe("a".repeat(40));
});
it("refuses writing before explicit confirmation", async () => {
  await challenge(); await proposal();
  expect((await call("write_outputs")).reason).toBe("not_confirmed");
});
it("refuses stored output bytes that no longer match the confirmed digest", async () => {
  await challenge(); const p = await proposal(); await confirm(p.bindingDigest);
  const subject = JSON.parse(fs.readFileSync(stored(), "utf8"));
  subject.records.proposal.files[0].content = "unconfirmed replacement";
  fs.writeFileSync(stored(), JSON.stringify(subject));
  expect((await call("write_outputs")).reason).toBe("not_confirmed");
  expect(fs.existsSync(path.join(repo, p.files[0].path))).toBe(false);
});
it("refuses a changed file during recovery", async () => {
  await challenge(); const p = await proposal(); await confirm(p.bindingDigest);
  let count = 0;
  writer = (file, content) => { if (++count === 2) throw new Error("disk error"); fs.writeFileSync(file, content); };
  await call("write_outputs");
  fs.writeFileSync(path.join(repo, p.files[0].path), "<!-- Charcoal: subject -->\nchanged\n");
  expect((await call("write_outputs")).reason).toBe("output_changed");
  expect(fs.existsSync(stored())).toBe(true);
});
it("refuses arbitrary output kinds or supplied Markdown", async () => {
  await challenge();
  const response = await client.callTool({ name: "propose_outputs", arguments: { target: repo, key: "subject", expectedVersion: version, kind: "plan", content: "text" } });
  expect(response.isError).toBe(true);
});
