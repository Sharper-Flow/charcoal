import { Client } from "@modelcontextprotocol/client";
import { InMemoryTransport } from "@modelcontextprotocol/server";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { createServer } from "../src/server.js";
import type { Finding } from "../src/findings.js";

let tmp: string, repo: string, version: string;
let client: Client, server: ReturnType<typeof createServer>;
let beforeOutputCommit: ((file: string) => void) | undefined;
let entries: Finding[];
async function connect() {
  server = createServer({ stateRoot: path.join(tmp, "state"), beforeOutputCommit: file => beforeOutputCommit?.(file),
    findingIndex: { forKind: kind => entries.filter(f => f.decisionKind === kind), byId: id => entries.find(f => f.id === id) } });
  client = new Client({ name: "test", version: "1" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await server.connect(a); await client.connect(b);
}
const call = async (name: string, args: Record<string, unknown> = {}) => {
  const defaults = name === "subject" ? { key: "subject" }
    : name === "record" && args.op === "create" ? {}
      : { key: "subject", expectedVersion: version };
  const response = await client.callTool({ name, arguments: { ...defaults, target: repo, ...args } });
  const value = response.structuredContent as any;
  if (value?.result?.version) version = value.result.version;
  return value;
};
beforeEach(async () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "charcoal-outputs-"));
  repo = path.join(tmp, "repo"); fs.mkdirSync(repo);
  execFileSync("git", ["init", "-q", repo]);
  beforeOutputCommit = undefined;
  entries = [{ id: "test-finding", version: 2, decisionKind: "agent-interface", sourceDigest: "test",
    source: "research/tooling.md", anchor: "tool-surface", summary: "Summary", limits: "Limits" }];
  await connect();
  version = (await call("record", { op: "create", name: "Subject", command: "sear" })).result.version;
});
afterEach(async () => { await client.close(); await server.close(); fs.rmSync(tmp, { recursive: true, force: true }); });

it("refuses output proposal outside challenge", async () => {
  expect((await call("output", { op: "propose" })).reason).toBe("wrong_phase");
});

const stored = () => {
  const dirs = fs.readdirSync(path.join(tmp, "state", "repos"));
  return path.join(tmp, "state", "repos", dirs[0], "subjects", "subject-subject.json");
};
const updateStored = (update: (subject: any) => void) => {
  const file = stored();
  const subject = JSON.parse(fs.readFileSync(file, "utf8"));
  update(subject);
  fs.writeFileSync(file, JSON.stringify(subject));
};
// Phase transitions are proved separately in engine.test.ts.
function challenge() {
  updateStored(s => {
    const record = (id: string, phase: string, fields: object) => ({ id, phase, needsRework: false, ...fields });
    s.phase = "challenge";
    s.records.visited = ["extract", "orient", "draft", "clarify", "specify", "design", "challenge"];
    s.records.draft.problem = record("problem", "draft", { text: "A problem" });
    s.records.requirements = [record("requirement", "specify", { text: "Save it", critical: true, check: "Read it back" })];
    s.records.unknowns = [record("unknown", "specify", { text: "Scale", impact: "Capacity" })];
    s.records.design = record("design", "design", { boundaries: "Client", ownership: "Server", constraints: "Local", rationale: "Simple", qualityScenarios: "Fast" });
    if (!s.records.decisions.length) s.records.decisions = [record("storage", "clarify", { question: "Which storage?", choice: "Files", rationale: "Simple", quotedWording: "Use files", decisionKey: "which-storage", status: "settled", material: true })];
    for (const c of s.records.concerns) Object.assign(c, { applicability: "applicable", disposition: "declined", reason: "Not needed" });
  });
}
const proposal = async (locations?: Record<string, string>) => (await call("output", { op: "propose", ...(locations ? { locations } : {}) })).result;
const confirm = async (bindingDigest: string) => call("output", { op: "confirm", bindingDigest, userConfirmed: true });
const mkdir = (relative: string) => fs.mkdirSync(path.join(repo, relative), { recursive: true });

it("renders finding references from the injected index in the written decision", async () => {
  challenge();
  updateStored(s => { s.records.decisions[0].findingRefs = [{ id: "test-finding", version: 2 }]; });
  const p = await proposal();
  const decision = p.files.find((f: any) => f.key === "which-storage");
  expect(decision.content).toContain("## Finding references\n\n- test-finding (version 2) — Charcoal repository: research/tooling.md#tool-surface\n");
  expect((await confirm(p.bindingDigest)).refused).toBe(false);
  expect((await call("output", { op: "write" })).refused).toBe(false);
  expect(fs.readFileSync(path.join(repo, decision.path), "utf8")).toBe(decision.content);
});

it("renders only id and version for a removed finding", async () => {
  challenge();
  updateStored(s => { s.records.decisions[0].findingRefs = [{ id: "removed-finding", version: 3 }]; });
  const decision = (await proposal()).files.find((f: any) => f.key === "which-storage");
  expect(decision.content).toContain("## Finding references\n\n- removed-finding (version 3)\n");
});

it("keeps decisions without finding references byte-identical", async () => {
  challenge();
  const decision = (await proposal()).files.find((f: any) => f.key === "which-storage");
  expect(decision.content).toBe("<!-- Charcoal: subject -->\n\n# Decision: Which storage?\n\n## Choice\n\nFiles\n\n## Rationale\n\nSimple\n\n## Quoted wording\n\nUse files\n");
});

it("writes the shown reference when index metadata changes after proposal", async () => {
  challenge();
  updateStored(s => { s.records.decisions[0].findingRefs = [{ id: "test-finding", version: 2 }]; });
  const p = await proposal();
  const decision = p.files.find((f: any) => f.key === "which-storage");
  expect(decision.content).toContain("research/tooling.md#tool-surface");
  entries = entries.map(f => ({ ...f, source: "research/changed.md", anchor: "changed" }));
  expect((await confirm(p.bindingDigest)).refused).toBe(false);
  expect((await call("output", { op: "write" })).refused).toBe(false);
  expect(fs.readFileSync(path.join(repo, decision.path), "utf8")).toBe(decision.content);
});

// About thirty tool calls, each spawning Git to resolve the repository; Windows runners exceed the 5 s default.
it("takes a coal subject through every phase to verified outputs", async () => {
  const create = await call("record", { op: "create", name: "Idea", command: "coal" });
  expect(create.result.phase).toBe("orient");
  const step = async (name: string, args: Record<string, unknown>) => {
    const response = await call(name, { key: "idea", ...args });
    expect(response, `${name} ${args.op}`).toMatchObject({ refused: false });
    return response.result;
  };
  expect((await step("record", { op: "advance", destination: "draft" })).phase).toBe("draft");
  for (const field of ["problem", "users", "goals", "constraints", "exclusions", "assumptions", "candidateChecks"]) {
    await step("record", { op: "draft", field, ...(field === "assumptions" ? { gap: true } : { text: `Draft ${field}` }) });
  }
  expect((await step("record", { op: "advance", destination: "clarify" })).phase).toBe("clarify");
  const question = (await step("record", { op: "question", text: "Where to store?", dependsOn: [] })).records.questions[0];
  await step("record", { op: "answer", id: question.id, answer: "Files", quotedWording: "Use files", settle: true });
  const state = await step("subject", { op: "resume" });
  for (const concern of state.records.concerns) {
    await step("record", { op: "concern", id: concern.id, applicability: "applicable", disposition: "declined", reason: "No further work needed" });
  }
  await step("record", { op: "advance", destination: "specify" });
  await step("record", { op: "requirement", text: "Save the idea", critical: true, check: "Read it back" });
  await step("record", { op: "advance", destination: "design" });
  await step("record", { op: "design", boundaries: "Client", ownership: "Server", constraints: "Local", rationale: "Simple", qualityScenarios: "Read promptly" });
  await step("record", { op: "advance", destination: "challenge" });
  const p = await step("output", { op: "propose" });
  expect(p.files).toHaveLength(3);
  await step("output", { op: "confirm", bindingDigest: p.bindingDigest, userConfirmed: true });
  const written = await step("output", { op: "write" });
  expect(written.files.map((f: { status: string }) => f.status)).toEqual(p.files.map(() => "written"));
  for (const file of p.files) expect(fs.readFileSync(path.join(repo, file.path), "utf8")).toBe(file.content);
  expect(await call("subject", { op: "resume", key: "idea" })).toMatchObject({ refused: true });
}, 30_000);

it("uses defaults and renders every settled decision with one exact marker", async () => {
  challenge();
  updateStored(s => s.records.decisions.push({ ...s.records.decisions[0], id: "retention", question: "How long?", choice: "One week", quotedWording: "Keep for a week", decisionKey: "retention" }));
  const p = await proposal();
  expect(p.files.map((f: any) => [f.key, f.path])).toEqual([
    ["requirements", "docs/specs/subject/requirements.md"],
    ["design", "docs/specs/subject/design.md"],
    ["which-storage", "docs/decisions/subject-which-storage.md"],
    ["retention", "docs/decisions/subject-retention.md"],
  ]);
  for (const file of p.files) {
    expect(file.content.startsWith("<!-- Charcoal: subject -->\n")).toBe(true);
    expect(file.content.match(/<!-- Charcoal: subject -->/g)).toHaveLength(1);
  }
  expect(p.files[0].content).toContain("Read it back");
  for (const file of p.files.slice(0, 2)) {
    expect(file.content).toContain("../../decisions/subject-which-storage.md");
    expect(file.content).toContain("../../decisions/subject-retention.md");
    expect(file.content).not.toMatch(/Use files|Keep for a week/);
  }
  expect(p.files[2].content).toContain("Use files");
  expect(p.files[3].content).toContain("Keep for a week");
  expect(JSON.parse(fs.readFileSync(stored(), "utf8")).records.proposal.bindingDigest).toBe(p.bindingDigest);
});
it("detects directories in order independently by output kind", async () => {
  await challenge();
  for (const dir of ["docs/specs", "specs", "docs/design", "docs/architecture", "design", "docs/adr", "docs/decisions", "doc/architecture/decisions"]) mkdir(dir);
  const p = await proposal();
  expect(p.files.map((f: any) => f.path)).toEqual(["docs/specs/subject/requirements.md", "docs/design/subject/design.md", "docs/adr/subject-which-storage.md"]);
});
it.each([
  { dirs: ["specs", "docs/architecture", "design", "docs/decisions", "doc/architecture/decisions"], expected: ["specs", "docs/architecture", "docs/decisions"] },
  { dirs: ["design", "doc/architecture/decisions"], expected: ["docs/specs", "design", "doc/architecture/decisions"] },
])("detects later directories in order: $expected", async ({ dirs, expected: [req, des, adr] }) => {
  challenge();
  for (const dir of dirs) mkdir(dir);
  const p = await proposal();
  expect(p.files.map((f: any) => f.path)).toEqual([`${req}/subject/requirements.md`, `${des}/subject/design.md`, `${adr}/subject-which-storage.md`]);
});
it("allows explicitly designated directories to override detection", async () => {
  challenge(); mkdir("docs/adr");
  const p = await proposal({ requirements: "custom\\req", design: "custom/design", decisions: "custom/team decisions" });
  expect(p.files.map((f: any) => f.path)).toEqual(["custom/req/subject/requirements.md", "custom/design/subject/design.md", "custom/team decisions/subject-which-storage.md"]);
  expect(p.files[0].content).toContain("](<../../team%20decisions/subject-which-storage.md>)");
});
it.each(["/absolute", "a/../b", ".git/objects", "escape/outside", "C:relative", ".git./objects"])("refuses unsafe output location %s", async value => {
  challenge();
  if (value === "escape/outside") fs.symlinkSync(tmp, path.join(repo, "escape"), "junction");
  for (const kind of ["requirements", "design", "decisions"]) {
    expect((await call("output", { op: "propose", locations: { [kind]: value } })).reason).toBe("invalid_output_path");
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
  fs.writeFileSync(file, "<!-- Charcoal: subject -->\r\nOld\r\n");
  const p = await proposal(); await confirm(p.bindingDigest);
  expect((await call("output", { op: "write" })).refused).toBe(false);
  expect(fs.readFileSync(file, "utf8")).toContain("A problem");
});
it("refuses replacing a new file identity even if its bytes match the prior output", async () => {
  challenge(); mkdir("docs/specs/subject");
  const file = path.join(repo, "docs/specs/subject/requirements.md");
  const prior = "<!-- Charcoal: subject -->\nPrior\n";
  fs.writeFileSync(file, prior);
  await confirm((await proposal()).bindingDigest);
  beforeOutputCommit = target => {
    if (target !== fs.realpathSync.native(file)) return;
    fs.renameSync(file, `${file}.old`);
    fs.writeFileSync(file, prior);
  };
  expect(await call("output", { op: "write" })).toMatchObject({ reason: "output_changed", files: [{ status: "refused" }] });
  expect(fs.readFileSync(file, "utf8")).toBe(prior);
  expect(fs.existsSync(stored())).toBe(true);
});
it("refuses a directory swapped during publication and does not touch the other directory", async () => {
  challenge(); mkdir("docs/specs/subject");
  const dir = path.join(repo, "docs/specs/subject");
  const outside = fs.mkdtempSync(path.join(tmp, "other-"));
  await confirm((await proposal()).bindingDigest);
  beforeOutputCommit = file => {
    if (path.basename(file) !== "requirements.md") return;
    fs.renameSync(dir, `${dir}-old`);
    fs.symlinkSync(outside, dir, "junction");
  };
  expect(await call("output", { op: "write" })).toMatchObject({ reason: "invalid_output_path", files: [{ status: "refused" }] });
  expect(fs.readdirSync(outside)).toEqual([]);
  expect(fs.existsSync(stored())).toBe(true);
});
it.each(["User text\n", "<!-- Charcoal: other -->\nOther\n"])("refuses output owned by someone else: %s", async content => {
  await challenge(); mkdir("docs/specs/subject");
  fs.writeFileSync(path.join(repo, "docs/specs/subject/requirements.md"), content);
  expect((await call("output", { op: "propose" })).reason).toBe("output_ownership");
});
it("derives decision keys and refuses a collision with an existing decision", async () => {
  await call("record", { op: "draft", field: "problem", gap: true }); await call("record", { op: "enter_clarify" });
  const first = await call("record", { op: "question", text: "WHAT storage?", answer: "Files", quotedWording: "Files", settle: true });
  expect(first.result.settledDecisions[0].decisionKey).toBe("what-storage");
  const collision = await call("record", { op: "question", text: "What storage!", answer: "Db", quotedWording: "Db", settle: true });
  expect(collision).toMatchObject({ reason: "decision_key_collision", decision: { choice: "Files" } });
  const supplied = await call("record", { op: "question", text: "What storage!", answer: "Db", quotedWording: "Db", settle: true, decisionKey: "other-storage" });
  expect(supplied.result.settledDecisions[1].decisionKey).toBe("other-storage");
  expect((await call("record", { op: "question", text: "New", answer: "Db", settle: true, quotedWording: "Db", decisionKey: "../bad" })).reason).toBe("invalid_key");
});
it("shares a key across a superseded decision chain", async () => {
  await call("record", { op: "draft", field: "problem", gap: true }); await call("record", { op: "enter_clarify" });
  const r = (await call("record", { op: "question", text: "Which?", answer: "A", quotedWording: "A", settle: true, decisionKey: "choice" })).result;
  await call("record", { op: "advance", destination: "specify" });
  await call("record", { op: "revisit", destination: "clarify", decisionIds: [r.settledDecisions[0].id] });
  expect((await call("record", { op: "answer", id: r.records.questions[0].id, answer: "B", quotedWording: "B", settle: true, revisitDecision: r.settledDecisions[0].id, decisionKey: "different" })).reason).toBe("decision_key_conflict");
  const changed = (await call("record", { op: "answer", id: r.records.questions[0].id, answer: "B", quotedWording: "B", settle: true, revisitDecision: r.settledDecisions[0].id })).result;
  expect(changed.records.decisions.map((d: any) => d.decisionKey)).toEqual(["choice", "choice"]);
  challenge();
  const p = await proposal();
  const decision = p.files.find((f: any) => f.key === "choice");
  expect(decision.content).toContain("## Choice\n\nB\n");
  expect(decision.content).toContain("## Superseded choice\n\nA\n");
});
it("renders the correction but not a candidate the user did not accept", async () => {
  const original = (await call("record", { op: "candidate", question: "Which?", choice: "Unaccepted", rationale: "A suggestion", quotedWording: "Maybe" })).result.records.decisions[0];
  expect((await call("record", { op: "agree", id: original.id, choice: "Accepted", rationale: "Less work", quotedWording: "Use this" })).refused).toBe(false);
  challenge();
  const p = await proposal();
  expect(p.files[2].content).toContain("Accepted");
  expect(p.files[2].content).not.toMatch(/Unaccepted|A suggestion|Maybe/);
});
it("lets a pending candidate choose a new key after a collision", async () => {
  const submit = (question: string) => call("record", { op: "candidate", question, choice: "Example", rationale: "Simple", quotedWording: "Example", decisionKey: "choice" });
  const first = (await submit("First?")).result.records.decisions[0];
  const second = (await submit("Second?")).result.records.decisions[1];
  await call("record", { op: "agree", id: first.id });
  expect((await call("record", { op: "agree", id: second.id })).reason).toBe("decision_key_collision");
  expect(await call("record", { op: "agree", id: second.id, decisionKey: "second" })).toMatchObject({
    refused: false, result: { settledDecisions: [{ decisionKey: "choice" }, { decisionKey: "second" }] },
  });
});
it("refuses confirmation without the shown digest and explicit user confirmation", async () => {
  challenge();
  const p = await proposal();
  expect((await confirm("wrong")).reason).toBe("stale_proposal");
  expect((await call("output", { op: "confirm", bindingDigest: p.bindingDigest, userConfirmed: false })).reason).toBe("confirmation_required");
});
it.each([
  ["confirmation_phase", (s: any) => { s.phase = "design"; }],
  ["decision_open", (s: any) => { s.records.decisions[0].status = "pending"; }],
  ["check_required", (s: any) => { s.records.requirements[0].check = ""; }],
  ["impact_required", (s: any) => { s.records.unknowns[0].impact = ""; }],
  ["concern_undisposed", (s: any) => { s.records.concerns[0].disposition = "open"; }],
  ["concern_undisposed", (s: any) => { s.records.concerns[0].reason = ""; }],
  ["rework_required", (s: any) => { s.records.requirements[0].needsRework = true; }],
] as const)("applies the %s gate at final confirmation", async (reason, change) => {
  challenge();
  const p = await proposal();
  updateStored(change);
  expect((await confirm(p.bindingDigest)).reason).toBe(reason);
});
it("refuses final confirmation for an unanswered question added during challenge", async () => {
  challenge();
  await call("record", { op: "question", text: "Can we support larger files?" });
  const p = await proposal();
  expect((await confirm(p.bindingDigest)).reason).toBe("decision_open");
});
it("invalidates a proposal on both a record edit and a change to a bound prior file", async () => {
  challenge();
  let p = await proposal();
  expect((await call("record", { op: "concern", id: "logging", applicability: "applicable", disposition: "declined", reason: "New reason not used in rendering" })).refused).toBe(false);
  expect((await confirm(p.bindingDigest)).reason).toBe("stale_proposal");
  p = await proposal(); mkdir("docs/specs/subject");
  fs.writeFileSync(path.join(repo, p.files[0].path), "unexpected");
  expect((await confirm(p.bindingDigest)).reason).toBe("stale_proposal");
});
it("writes the bound files, verifies them and removes recovery state without changing Git index, HEAD or refs", async () => {
  execFileSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", "commit", "--allow-empty", "-qm", "initial"], { cwd: repo });
  const git = (...args: string[]) => execFileSync("git", args, { cwd: repo, encoding: "utf8" });
  const head = git("rev-parse", "HEAD"), index = git("ls-files", "--stage"), refs = git("for-each-ref");
  await challenge(); const p = await proposal();
  expect((await confirm(p.bindingDigest)).refused).toBe(false);
  await client.close(); await server.close();
  await connect();
  const done = await call("output", { op: "write" });
  expect(done.result.files).toHaveLength(p.files.length);
  for (const file of p.files) expect(fs.readFileSync(path.join(repo, file.path), "utf8")).toBe(file.content);
  expect(fs.existsSync(stored())).toBe(false);
  expect(git("rev-parse", "HEAD")).toBe(head);
  expect(git("ls-files", "--stage")).toBe(index);
  expect(git("for-each-ref")).toBe(refs);
});
it("refuses confirmation and writing in another worktree of the same repository", async () => {
  const git = (...args: string[]) => execFileSync("git", args, { cwd: repo });
  git("-c", "user.name=Test", "-c", "user.email=test@example.com", "commit", "--allow-empty", "-qm", "initial");
  const other = path.join(tmp, "other");
  git("worktree", "add", "--quiet", "--detach", other);
  challenge();
  const p = await proposal();
  expect((await call("output", { op: "confirm", target: other, bindingDigest: p.bindingDigest, userConfirmed: true })).reason).toBe("stale_proposal");
  expect((await confirm(p.bindingDigest)).refused).toBe(false);
  expect((await call("output", { op: "write", target: other })).reason).toBe("not_confirmed");
  expect(fs.existsSync(path.join(other, p.files[0].path))).toBe(false);
  expect((await call("output", { op: "write" })).refused).toBe(false);
});
it("retains confirmation after a write failure and resumes missing files without confirmation", async () => {
  await challenge(); const p = await proposal(); await confirm(p.bindingDigest);
  beforeOutputCommit = file => { if (path.basename(file) === "design.md") throw new Error("disk error"); };
  const failed = await call("output", { op: "write" });
  expect(failed).toMatchObject({ reason: "output_write_failed", files: [{ status: "written" }, { status: "refused" }] });
  expect(JSON.parse(fs.readFileSync(stored(), "utf8")).records.proposal.status).toBe("confirmed");
  beforeOutputCommit = undefined;
  await client.close(); await server.close();
  await connect();
  const completed = await call("output", { op: "write" });
  expect(completed.result.files[0].status).toBe("already_written");
  for (const file of p.files) expect(fs.readFileSync(path.join(repo, file.path), "utf8")).toBe(file.content);
  expect(fs.existsSync(stored())).toBe(false);
});
it("retains confirmation when written bytes fail verification", async () => {
  await challenge(); const p = await proposal(); await confirm(p.bindingDigest);
  beforeOutputCommit = file => {
    if (path.basename(file) === "design.md") fs.writeFileSync(path.join(repo, p.files[0].path), "incorrect bytes");
  };
  const failed = await call("output", { op: "write" });
  expect(failed.reason).toBe("output_write_failed");
  expect(failed.files.filter((f: any) => f.path === p.files[0].path)).toEqual([{ path: p.files[0].path, status: "refused", reason: "output_write_failed" }]);
  expect(JSON.parse(fs.readFileSync(stored(), "utf8")).records.proposal.status).toBe("confirmed");
});
it("refuses a stale expected version at final confirmation", async () => {
  await challenge(); const before = version; const p = await proposal();
  expect((await call("output", { op: "confirm", expectedVersion: before, bindingDigest: p.bindingDigest, userConfirmed: true })).reason).toBe("stale_version");
});
it("derives fallback and bounded keys for candidate and question decisions", async () => {
  const candidate = (await call("record", { op: "candidate", question: "Candidate?", choice: "Yes", rationale: "Good", quotedWording: "Yes", decisionKey: "supplied" })).result.records.decisions[0];
  const agreed = await call("record", { op: "agree", id: candidate.id });
  expect(agreed.result.settledDecisions[0].decisionKey).toBe("supplied");
  await call("record", { op: "draft", field: "problem", gap: true }); await call("record", { op: "enter_clarify" });
  const fallback = await call("record", { op: "question", text: "☃", answer: "Yes", settle: true, quotedWording: "Yes" });
  expect(fallback.result.settledDecisions[1].decisionKey).toBe("decision");
  const long = await call("record", { op: "question", text: "a".repeat(45), answer: "Yes", settle: true, quotedWording: "Yes" });
  expect(long.result.settledDecisions[2].decisionKey).toBe("a".repeat(40));
});
it("refuses writing before explicit confirmation", async () => {
  await challenge(); await proposal();
  expect((await call("output", { op: "write" })).reason).toBe("not_confirmed");
});
it("refuses stored output bytes that no longer match the confirmed digest", async () => {
  await challenge(); const p = await proposal(); await confirm(p.bindingDigest);
  const subject = JSON.parse(fs.readFileSync(stored(), "utf8"));
  subject.records.proposal.files[0].content = "unconfirmed replacement";
  fs.writeFileSync(stored(), JSON.stringify(subject));
  expect((await call("output", { op: "write" })).reason).toBe("not_confirmed");
  expect(fs.existsSync(path.join(repo, p.files[0].path))).toBe(false);
});
it("refuses a changed file during recovery", async () => {
  await challenge(); const p = await proposal(); await confirm(p.bindingDigest);
  beforeOutputCommit = file => { if (path.basename(file) === "design.md") throw new Error("disk error"); };
  await call("output", { op: "write" });
  fs.writeFileSync(path.join(repo, p.files[0].path), "<!-- Charcoal: subject -->\nchanged\n");
  expect((await call("output", { op: "write" })).reason).toBe("output_changed");
  expect(fs.existsSync(stored())).toBe(true);
});
it("refuses arbitrary output kinds or supplied Markdown", async () => {
  await challenge();
  const response = await client.callTool({ name: "output", arguments: { op: "propose", target: repo, key: "subject", expectedVersion: version, kind: "plan", content: "text" } });
  expect(response.isError).toBe(true);
});
