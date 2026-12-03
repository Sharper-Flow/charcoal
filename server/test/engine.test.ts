import { Client } from "@modelcontextprotocol/client";
import { InMemoryTransport } from "@modelcontextprotocol/server";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeEach, afterEach, expect, it } from "vitest";
import { createServer } from "../src/server.js";
import { findings, type Finding } from "../src/findings.js";

let tmp: string, repo: string, version: string, repoBefore: string[];
const snapshot = (dir: string): string[] => fs.readdirSync(dir, { recursive: true, withFileTypes: true })
  .map(e => path.join(e.parentPath, e.name))
  .map(p => `${path.relative(dir, p)}:${fs.statSync(p).isFile() ? createHash("sha256").update(fs.readFileSync(p)).digest("hex") : "dir"}`).sort();
const storedSubject = (key = "subject"): string => {
  const repos = fs.readdirSync(path.join(tmp, "state", "repos"));
  expect(repos).toHaveLength(1);
  return path.join(tmp, "state", "repos", repos[0], "subjects", `subject-${key}.json`);
};
let client: Client, server: ReturnType<typeof createServer>;
let indexEntries: Finding[];
const call = async (name: string, args: Record<string, unknown> = {}) => {
  const defaults = name === "subject" ? { key: "subject" }
    : name === "record" && args.op === "create" ? {}
      : { key: "subject", expectedVersion: version };
  const result = (await client.callTool({ name, arguments: { ...defaults, target: repo, ...args } })).structuredContent as any;
  if (!result.refused && result.result?.version) version = result.result.version;
  return result;
};
const draft = async () => {
  for (const field of ["problem", "users", "goals", "constraints", "exclusions", "assumptions", "candidateChecks"])
    await call("record", { op: "draft", field, text: "value" });
};
const toClarify = async () => { await call("record", { op: "advance", destination: "draft" }); await draft(); await call("record", { op: "advance", destination: "clarify" }); };
const toSpecify = async () => { await toClarify(); await call("record", { op: "advance", destination: "specify" }); };

it("accepts rework on a stale-only decision and drops removed findings", async () => {
  await toClarify();
  const q = (await call("record", { op: "question", text: "Interface?", decisionKind: "agent-interface" })).result.records.questions[0];
  const d = (await call("record", { op: "answer", id: q.id, answer: "A", settle: true, quotedWording: "A" })).result.settledDecisions[0];
  indexEntries = indexEntries.slice(0, 1).map(f => ({ ...f, version: 2 }));
  const kept = await call("record", { op: "rework", collection: "decisions", id: d.id, text: "Keep" });
  expect(kept.refused).toBe(false);
  expect(kept.result.settledDecisions[0].findingRefs).toEqual([{ id: q.findingRefs[0].id, version: 2 }]);
  expect((await call("record", { op: "advance", destination: "specify" })).result.phase).toBe("specify");
});

it("reports and reworks a stale open question, including removed findings", async () => {
  await toClarify();
  const q = (await call("record", { op: "question", text: "Interface?", decisionKind: "agent-interface" })).result.records.questions[0];
  const first = indexEntries[0];
  indexEntries = [{ ...first, version: 2, summary: "Updated summary" }];
  const resumed = (await call("subject", { op: "resume" })).result;
  expect(resumed.outstanding.rework).toEqual([q.id]);
  expect(resumed.staleFindings).toContainEqual({ recordId: q.id, findingId: first.id, storedVersion: 1, currentVersion: 2, summary: "Updated summary" });
  expect(resumed.staleFindings).toContainEqual({ recordId: q.id, findingId: q.findingRefs[1].id, storedVersion: 1, currentVersion: "removed" });
  const refusal = await call("record", { op: "advance", destination: "specify" });
  expect(refusal.reason).toBe("rework_required");
  expect(refusal.message).toContain(q.id);
  const kept = (await call("record", { op: "rework", collection: "questions", id: q.id, text: "Still appropriate" })).result;
  expect(kept.records.questions[0]).toMatchObject({ findingRefs: [{ id: first.id, version: 2 }], reworkContext: "Still appropriate", needsRework: false });
  expect(kept.staleFindings).toEqual([]);
  expect(kept.outstanding.rework).toEqual([]);
  expect((await call("record", { op: "rework", collection: "questions", id: q.id, text: "Again" })).reason).toBe("invalid_record");
  indexEntries = indexEntries.map(f => ({ ...f, version: 3 }));
  expect((await call("record", { op: "rework", collection: "questions", id: q.id, text: "Still appropriate" })).reason).toBe("invalid_record");
});

it("blocks advance on a stale settled decision and accepts stale-only rework", async () => {
  await toClarify();
  const q = (await call("record", { op: "question", text: "Interface?", decisionKind: "agent-interface" })).result.records.questions[0];
  const d = (await call("record", { op: "answer", id: q.id, answer: "A", settle: true, quotedWording: "A" })).result.settledDecisions[0];
  indexEntries = indexEntries.map(f => ({ ...f, version: 2 }));
  const resumed = (await call("subject", { op: "resume" })).result;
  expect(resumed.outstanding.rework).toEqual([d.id]);
  const refusal = await call("record", { op: "advance", destination: "specify" });
  expect(refusal.reason).toBe("rework_required");
  expect(refusal.message).toContain(d.id);
  expect((await call("record", { op: "rework", collection: "questions", id: q.id, text: "Keep" })).reason).toBe("invalid_record");
  const kept = (await call("record", { op: "rework", collection: "decisions", id: d.id, text: "Keep after review" })).result;
  expect(kept.settledDecisions[0]).toMatchObject({ reworkContext: "Keep after review", needsRework: false, findingRefs: q.findingRefs.map((ref: any) => ({ ...ref, version: 2 })) });
  expect(kept.staleFindings).toEqual([]);
  expect((await call("record", { op: "advance", destination: "specify" })).result.phase).toBe("specify");
});

it("ignores stale superseded decisions after correction", async () => {
  await toClarify();
  const q = (await call("record", { op: "question", text: "Interface?", decisionKind: "agent-interface" })).result.records.questions[0];
  await call("record", { op: "answer", id: q.id, answer: "A", quotedWording: "A" });
  indexEntries = indexEntries.map(f => ({ ...f, version: 2 }));
  const corrected = (await call("record", { op: "agree", id: q.id, choice: "B", quotedWording: "B" })).result;
  expect(corrected.records.decisions[0].findingRefs[0].version).toBe(1);
  expect(corrected.staleFindings).toEqual([]);
  expect(corrected.outstanding.rework).toEqual([]);
  expect((await call("record", { op: "advance", destination: "specify" })).result.phase).toBe("specify");
});

it("refreshes finding references on plain agree", async () => {
  await toClarify();
  const q = (await call("record", { op: "question", text: "Interface?", decisionKind: "agent-interface" })).result.records.questions[0];
  await call("record", { op: "answer", id: q.id, answer: "A", quotedWording: "A" });
  indexEntries = indexEntries.slice(0, 1).map(f => ({ ...f, version: 2 }));
  const agreed = (await call("record", { op: "agree", id: q.id })).result;
  expect(agreed.settledDecisions[0].findingRefs).toEqual([{ id: q.findingRefs[0].id, version: 2 }]);
  expect(agreed.staleFindings).toEqual([]);
  expect(agreed.outstanding.rework).toEqual([]);
});

it("delivers findings before a tagged question can settle", async () => {
  await toClarify();
  const before = (await call("subject", { op: "resume" })).result;
  for (const extra of [{ answer: "A" }, { settle: true }]) {
    expect((await call("record", { op: "question", text: "Interface?", decisionKind: "agent-interface", ...extra })).reason).toBe("findings_first");
    expect((await call("subject", { op: "resume" })).result).toEqual(before);
  }
  expect((await call("record", { op: "question", text: "Interface?", decisionKind: "unknown" })).reason).toBe("invalid_input");
  const tagged = (await call("record", { op: "question", text: "Interface?", decisionKind: "agent-interface" })).result;
  const q = tagged.records.questions[0];
  expect(q.findingRefs).toHaveLength(3);
  expect(q.findings).toHaveLength(3);
  expect(tagged.outstanding.questions[0]).toEqual({ ...q, findings: undefined });
  expect(q.findings[0]).toMatchObject({ id: "minimal-task-shaped-surface", version: 1, summary: expect.any(String), limits: expect.any(String), source: expect.any(String), anchor: expect.any(String) });
  const pending = (await call("record", { op: "answer", id: q.id, answer: "A", quotedWording: "A" })).result;
  expect(pending.records.decisions[0].findingRefs).toEqual(q.findingRefs);
  expect(pending.records.decisions[0].findings).toHaveLength(3);
  const settled = (await call("record", { op: "agree", id: q.id, choice: "B", quotedWording: "B" })).result;
  expect(settled.settledDecisions[0].findingRefs).toEqual(q.findingRefs);
  expect(settled.settledDecisions[0].findings).toBeUndefined();
  expect(settled.records.decisions[0].findings).toBeUndefined();
  const plain = (await call("record", { op: "question", text: "Unrelated?" })).result.records.questions.at(-1);
  expect(plain.findingRefs).toBeUndefined();
  expect(plain.findings).toBeUndefined();
});

it("retains extracted candidate references through clarify and correction", async () => {
  await call("record", { op: "create", name: "Extracted", command: "sear" });
  const key = "extracted";
  const args = { key, question: "Interface?", choice: "A", rationale: "R", quotedWording: "A" };
  expect((await call("record", { op: "candidate", ...args, decisionKind: "unknown" })).reason).toBe("invalid_input");
  const plain = (await call("record", { op: "candidate", ...args, question: "Unrelated?" })).result.records.decisions[0];
  expect(plain.findingRefs).toBeUndefined();
  expect(plain.findings).toBeUndefined();
  const tagged = (await call("record", { op: "candidate", ...args, decisionKind: "agent-interface" })).result.records.decisions[1];
  expect(tagged.findings).toHaveLength(3);
  expect(tagged.findingRefs).toHaveLength(3);
  await call("record", { op: "draft", key, field: "problem", text: "Problem" });
  const entered = (await call("record", { op: "enter_clarify", key })).result;
  expect(entered.records.decisions[1].findingRefs).toEqual(tagged.findingRefs);
  indexEntries = indexEntries.slice(0, 1).map(f => ({ ...f, version: 2 }));
  const corrected = (await call("record", { op: "agree", key, id: tagged.id, choice: "B", quotedWording: "B" })).result;
  expect(corrected.settledDecisions[0].findingRefs).toEqual([{ id: tagged.findingRefs[0].id, version: 2 }]);
});

it.each(["specify", "design"])("delivers tagged question findings in %s", async phase => {
  await toSpecify();
  if (phase === "design") {
    await call("record", { op: "requirement", text: "Works" });
    await call("record", { op: "advance", destination: "design" });
  }
  const result = (await call("record", { op: "question", text: "Interface?", decisionKind: "agent-interface" })).result;
  expect(result.records.questions[0].findings).toHaveLength(3);
  expect(result.records.questions[0].findingRefs).toHaveLength(3);
});

it("refreshes references on answer and revisit while showing only active findings", async () => {
  await toClarify();
  const q = (await call("record", { op: "question", text: "Interface?", decisionKind: "agent-interface" })).result.records.questions[0];
  indexEntries = indexEntries.slice(0, 2).map(f => ({ ...f, version: 2 }));
  const shown = (await call("subject", { op: "resume" })).result;
  expect(shown.records.questions[0].findings.map((f: any) => f.version)).toEqual([2, 2]);
  const answered = (await call("record", { op: "answer", id: q.id, answer: "A", settle: true, quotedWording: "A" })).result;
  expect(answered.settledDecisions[0].findingRefs).toEqual(q.findingRefs.slice(0, 2).map((f: any) => ({ ...f, version: 2 })));
  expect(answered.records.questions[0].findings).toBeUndefined();
  await call("record", { op: "advance", destination: "specify" });
  const revisiting = (await call("record", { op: "revisit", destination: "clarify", decisionIds: [answered.settledDecisions[0].id] })).result;
  expect(revisiting.records.decisions[0].findings).toHaveLength(2);
  indexEntries = indexEntries.slice(0, 1).map(f => ({ ...f, version: 3 }));
  expect((await call("record", { op: "rework", collection: "decisions", id: answered.settledDecisions[0].id, text: "Keep" })).reason).toBe("invalid_record");
  const revised = (await call("record", { op: "answer", id: q.id, answer: "B", settle: true, quotedWording: "B", revisitDecision: answered.settledDecisions[0].id })).result;
  expect(revised.settledDecisions[0].findingRefs).toEqual([{ id: q.findingRefs[0].id, version: 3 }]);
  expect(revised.records.decisions[0].findings).toBeUndefined();
  expect(revised.staleFindings).toEqual([]);
  expect(revised.outstanding.rework).toEqual([]);
});

it("carries references through an untagged revision question and the tagged backstop", async () => {
  await toClarify();
  const q = (await call("record", { op: "question", text: "Interface?", decisionKind: "agent-interface" })).result.records.questions[0];
  const first = (await call("record", { op: "answer", id: q.id, answer: "A", settle: true, quotedWording: "A" })).result.settledDecisions[0];
  await call("record", { op: "advance", destination: "specify" });
  await call("record", { op: "revisit", destination: "clarify", decisionIds: [first.id] });
  indexEntries = indexEntries.slice(1).map(f => ({ ...f, version: 2 }));
  const revised = (await call("record", { op: "question", text: "Interface?", answer: "B", settle: true, quotedWording: "B", revisitDecision: first.id })).result.settledDecisions[0];
  expect(revised.findingRefs).toEqual(q.findingRefs.slice(1).map((f: any) => ({ ...f, version: 2 })));

  await call("record", { op: "advance", destination: "specify" });
  await call("record", { op: "revisit", destination: "clarify", decisionIds: [revised.id] });
  const asked = (await call("record", { op: "question", text: "Interface?", decisionKind: "agent-interface" })).result.records.questions.at(-1);
  expect(asked.findings.map((f: any) => f.id)).toEqual(indexEntries.map(f => f.id));
  const backstop = (await call("record", { op: "answer", id: asked.id, answer: "C", settle: true, quotedWording: "C", revisitDecision: revised.id })).result;
  expect(backstop.settledDecisions.map((d: any) => d.choice)).toEqual(["C"]);
  expect(backstop.settledDecisions[0].findingRefs).toEqual(revised.findingRefs);
  expect(backstop.records.questions.at(-1).findings).toBeUndefined();
});

beforeEach(async () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "charcoal-engine-"));
  repo = path.join(tmp, "repo"); fs.mkdirSync(repo);
  execFileSync("git", ["init", "-q", repo]);
  repoBefore = snapshot(repo);
  indexEntries = [...findings];
  server = createServer({ stateRoot: path.join(tmp, "state"), findingIndex: {
    forKind: kind => indexEntries.filter(f => f.decisionKind === kind),
    byId: id => indexEntries.find(f => f.id === id),
  } });
  client = new Client({ name: "test", version: "1" });
  const [a, b] = InMemoryTransport.createLinkedPair(); await server.connect(a); await client.connect(b);
  version = (await call("record", { op: "create", name: "Subject", command: "coal" })).result.version;
});
afterEach(async () => {
  expect(snapshot(repo), "engine tools must not touch the target repository").toEqual(repoBefore);
  await client.close(); await server.close(); fs.rmSync(tmp, { recursive: true, force: true }); });

it("seeds eight concerns and reports undisposed concerns", async () => {
  const r = (await call("subject", { op: "resume" })).result;
  expect(r.records.concerns.map((c: any) => c.id)).toEqual(["logging", "error-handling", "security", "observability", "testing", "data-migration", "context-security", "agent-context-cost"]);
  expect(r.outstanding.concerns).toHaveLength(8);
  expect(r.records.concerns).toContainEqual(expect.objectContaining({ id: "agent-context-cost", disposition: "open" }));
  expect(r.outstanding.concerns).toContainEqual(expect.objectContaining({ id: "agent-context-cost" }));
});
it("adds a subject concern and preserves its origin through disposition and reinstatement", async () => {
  const added = await call("record", { op: "concern", id: "vendor-risk", add: true, reason: "Vendor dependency", link: "https://example.com/risk" });
  expect(added.refused).toBe(false);
  expect(added.result.records.concerns).toContainEqual(expect.objectContaining({ id: "vendor-risk", phase: "orient", disposition: "open", applicability: "proposed-applicable", raisedReason: "Vendor dependency", link: "https://example.com/risk" }));
  await call("record", { op: "concern", id: "vendor-risk", disposition: "declined", applicability: "applicable", reason: "Deferred" });
  await call("record", { op: "concern", id: "vendor-risk", reinstate: true });
  const resumed = (await call("subject", { op: "resume" })).result;
  expect(resumed.outstanding.concerns).toContainEqual(expect.objectContaining({ id: "vendor-risk", disposition: "open", reason: "", raisedReason: "Vendor dependency", link: "https://example.com/risk" }));
});
it("refuses invalid subject concern additions without changing state", async () => {
  const before = (await call("subject", { op: "resume" })).result;
  for (const [args, reason] of [
    [{ id: "logging", add: true, reason: "Duplicate" }, "concern_exists"],
    [{ id: "Bad_ID", add: true, reason: "Invalid" }, "invalid_key"],
    [{ id: "x".repeat(124), add: true, reason: "Invalid" }, "invalid_key"],
    [{ id: "vendor-risk", add: true }, "reason_required"],
    [{ id: "vendor-risk", add: true, reason: "Risk", disposition: "declined" }, "invalid_record"],
    [{ id: "logging", link: "https://example.com" }, "invalid_record"],
  ] as const) expect((await call("record", { op: "concern", ...args })).reason).toBe(reason);
  expect((await call("subject", { op: "resume" })).result).toEqual(before);
  await call("record", { op: "concern", id: "vendor-risk", add: true, reason: "Risk" });
  expect((await call("record", { op: "concern", id: "vendor-risk", add: true, reason: "Duplicate" })).reason).toBe("concern_exists");
  const file = storedSubject();
  const stored = JSON.parse(fs.readFileSync(file, "utf8"));
  stored.records.concerns = stored.records.concerns.filter((c: any) => c.id !== "agent-context-cost");
  fs.writeFileSync(file, JSON.stringify(stored));
  expect((await call("record", { op: "concern", id: "agent-context-cost", add: true, reason: "Catalogue" })).reason).toBe("concern_exists");
});
it.each([false, true])("revisits a concern added during extraction, dispositioned in clarify: %s", async (dispositioned) => {
  await call("record", { op: "create", name: "Extracted", command: "sear" });
  const key = "extracted";
  const added = await call("record", { op: "concern", key, id: "vendor-risk", add: true, reason: "Risk" });
  expect(added.refused).toBe(false);
  expect(added.result.records.concerns.find((c: any) => c.id === "vendor-risk").phase).toBe("extract");
  await call("record", { op: "draft", key, field: "problem", text: "Problem" });
  await call("record", { op: "enter_clarify", key });
  if (dispositioned) await call("record", { op: "concern", key, id: "vendor-risk", disposition: "decided", applicability: "applicable", reason: "Handled" });
  const revisited = (await call("record", { op: "revisit", key, destination: "draft", decisionIds: [] })).result;
  const concern = revisited.records.concerns.find((c: any) => c.id === "vendor-risk");
  expect(concern.needsRework).toBe(dispositioned);
  expect(concern.phase).toBe(dispositioned ? "clarify" : "extract");
  if (dispositioned) {
    expect((await call("record", { op: "advance", key, destination: "clarify" })).reason).toBe("rework_required");
    expect((await call("record", { op: "rework", key, collection: "concerns", id: "vendor-risk", text: "Still handled" })).result.records.concerns.find((c: any) => c.id === "vendor-risk").needsRework).toBe(false);
  }
});
it("starts coal at orient and refuses skipped phases", async () => {
  expect((await call("subject", { op: "resume" })).result.phase).toBe("orient");
  expect((await call("record", { op: "advance", destination: "clarify" })).reason).toBe("invalid_transition");
});
it("requires quoted candidate wording and keeps extracted draft material as draft", async () => {
  await call("record", { op: "create", name: "Extracted", command: "sear" });
  const key = "extracted";
  expect((await call("record", { op: "candidate", key, question: "How?", choice: "A", rationale: "R" })).reason).toBe("wording_required");
  const candidate = await call("record", { op: "candidate", key, question: "How?", choice: "A", rationale: "R", quotedWording: "A" });
  expect(candidate.result.records.decisions[0].status).toBe("pending");
  await call("record", { op: "draft", key, field: "problem", text: "Problem" });
  const r = (await call("subject", { op: "resume", key })).result;
  expect(r.records.draft.problem.text).toBe("Problem");
  expect(r.records.decisions).toHaveLength(1);
  const agreed = await call("record", { op: "agree", key, id: r.records.decisions[0].id });
  expect(agreed.result.settledDecisions).toMatchObject([{ choice: "A" }]);
  expect(execFileSync("git", ["status", "--porcelain"], { cwd: repo, encoding: "utf8" })).toBe("");
});
it("enters clarify from extraction after a draft field or gap", async () => {
  await call("record", { op: "create", name: "Extracted", command: "sear" });
  const key = "extracted";
  expect((await call("record", { op: "enter_clarify", key })).reason).toBe("invalid_transition");
  await call("record", { op: "draft", key, field: "problem", gap: true });
  const r = (await call("record", { op: "enter_clarify", key })).result;
  expect(r.phase).toBe("clarify");
  expect(r.records.visited).toEqual(expect.arrayContaining(["orient", "draft", "clarify"]));
});
it("requires every draft item or gap before advancing", async () => {
  await call("record", { op: "advance", destination: "draft" });
  expect((await call("record", { op: "advance", destination: "clarify" })).reason).toBe("draft_incomplete");
  await draft();
  expect((await call("record", { op: "advance", destination: "clarify" })).result.phase).toBe("clarify");
});
it("keeps questions open and refuses clarify until answered and agreed", async () => {
  await toClarify();
  const q = (await call("record", { op: "question", text: "Which?", dependsOn: [] })).result.records.questions[0];
  expect(q.status).toBe("open");
  expect((await call("record", { op: "advance", destination: "specify" })).reason).toBe("clarify_incomplete");
  await call("record", { op: "answer", id: q.id, answer: "A", quotedWording: "A" });
  expect((await call("record", { op: "advance", destination: "specify" })).reason).toBe("clarify_incomplete");
  await call("record", { op: "agree", id: q.id });
  expect((await call("record", { op: "advance", destination: "specify" })).result.phase).toBe("specify");
});
it("refuses unknown question dependencies", async () => {
  await toClarify();
  expect((await call("record", { op: "question", text: "Which?", dependsOn: ["missing"] })).reason).toBe("unknown_dependency");
});
it("refuses out-of-phase and invalid records without changing state", async () => {
  const before = version;
  expect((await call("record", { op: "requirement", text: "A" })).reason).toBe("wrong_phase");
  expect((await call("record", { op: "concern", id: "missing", disposition: "decided" })).reason).toBe("record_missing");
  expect((await call("record", { op: "concern", id: "logging" })).reason).toBe("disposition_required");
  expect((await call("record", { op: "concern", id: "logging", disposition: "decided", applicability: "not-applicable", reason: "x" })).reason).toBe("invalid_record");
  expect(version).toBe(before);
});
it("refuses absent answers and requires quoted wording to settle", async () => {
  await toClarify();
  expect((await call("record", { op: "agree", id: "missing" })).reason).toBe("answer_missing");
  const q = (await call("record", { op: "question", text: "Which?", answer: "A" })).result.records.questions[0];
  expect((await call("record", { op: "agree", id: q.id })).reason).toBe("wording_required");
});
it("corrects rather than accepting the original answer and writes no repository files", async () => {
  await toClarify();
  const q = (await call("record", { op: "question", text: "Which?", answer: "A", quotedWording: "A" })).result.records.questions[0];
  const r = (await call("record", { op: "agree", id: q.id, choice: "B", quotedWording: "B" })).result;
  expect(r.settledDecisions).toMatchObject([{ choice: "B", quotedWording: "B" }]);
  expect(r.records.decisions[0]).toMatchObject({ choice: "A", supersededBy: r.settledDecisions[0].id });
  expect(execFileSync("git", ["status", "--porcelain"], { cwd: repo, encoding: "utf8" })).toBe("");
});
it("requires a revisit before a changed answer", async () => {
  await toClarify();
  const r = (await call("record", { op: "question", text: "Which?", answer: "A", settle: true, quotedWording: "A" })).result;
  const q = r.records.questions[0], d = r.settledDecisions[0];
  expect((await call("record", { op: "answer", id: q.id, answer: "B" })).reason).toBe("decision_conflict");
  await call("record", { op: "advance", destination: "specify" });
  await call("record", { op: "revisit", destination: "clarify", decisionIds: [d.id] });
  const updated = (await call("record", { op: "answer", id: q.id, answer: "B", revisitDecision: d.id, settle: true, quotedWording: "B" })).result;
  expect(updated.records.decisions).toMatchObject([{ choice: "A", supersededBy: expect.any(String) }, { choice: "B", replaces: d.id }]);
});
it("refuses a revision question without its answer in the same call", async () => {
  await toClarify();
  const original = (await call("record", { op: "question", text: "Which?", answer: "A", settle: true, quotedWording: "A" })).result;
  const decision = original.settledDecisions[0];
  await call("record", { op: "advance", destination: "specify" });
  const before = (await call("record", { op: "revisit", destination: "clarify", decisionIds: [decision.id] })).result;
  for (const answer of [undefined, "", "  "]) {
    const refusal = await call("record", { op: "question", text: "Which?", revisitDecision: decision.id, ...(answer === undefined ? {} : { answer }) });
    expect(refusal).toMatchObject({ refused: true, reason: "answer_missing", message: "A revision needs the answer in the same call." });
    expect((await call("subject", { op: "resume" })).result).toEqual(before);
  }
  const revised = (await call("record", { op: "question", text: "Which?", answer: "B", revisitDecision: decision.id, settle: true, quotedWording: "B" })).result;
  expect(revised.settledDecisions).toMatchObject([{ choice: "B", replaces: decision.id }]);
});
it("explains how to answer a revisiting decision instead of agreeing", async () => {
  await toClarify();
  const original = (await call("record", { op: "question", text: "Which?", answer: "A", settle: true, quotedWording: "A" })).result;
  const decision = original.settledDecisions[0], question = original.records.questions[0];
  await call("record", { op: "advance", destination: "specify" });
  const before = (await call("record", { op: "revisit", destination: "clarify", decisionIds: [decision.id] })).result;
  for (const id of [decision.id, question.id]) {
    expect(await call("record", { op: "agree", id })).toMatchObject({
      refused: true, reason: "answer_missing",
      message: "Answer the decision's question with revisitDecision set to the decision ID.",
    });
    expect((await call("subject", { op: "resume" })).result).toEqual(before);
  }
  const revised = (await call("record", { op: "answer", id: question.id, answer: "B", revisitDecision: decision.id, settle: true, quotedWording: "B" })).result;
  expect(revised.settledDecisions).toMatchObject([{ choice: "B", replaces: decision.id }]);
});
it("refuses a conflicting answer to a second instance of an agreed question", async () => {
  await toClarify();
  await call("record", { op: "question", text: "Which?", answer: "A", settle: true, quotedWording: "A" });
  expect((await call("record", { op: "question", text: "Which?" })).reason).toBe("decision_conflict");
  expect((await call("record", { op: "question", text: "Which?", answer: "B" })).reason).toBe("decision_conflict");
});
it("reworks downstream questions and decisions with recorded context", async () => {
  await toClarify();
  const r = (await call("record", { op: "question", text: "Which?", answer: "A", quotedWording: "A", settle: true })).result;
  await call("record", { op: "advance", destination: "specify" });
  await call("record", { op: "revisit", destination: "draft", decisionIds: [r.records.decisions[0].id] });
  expect((await call("record", { op: "advance", destination: "clarify" })).reason).toBe("rework_required");
  await call("record", { op: "rework", collection: "questions", id: r.records.questions[0].id, text: "Which now?" });
  await call("record", { op: "answer", id: r.records.questions[0].id, answer: "B", revisitDecision: r.records.decisions[0].id, quotedWording: "B", settle: true });
  expect((await call("record", { op: "advance", destination: "clarify" })).result.phase).toBe("clarify");
});
it("flags dispositioned concerns, not open ones, on revisit", async () => {
  await toClarify();
  await call("record", { op: "concern", id: "logging", applicability: "applicable", disposition: "decided", reason: "Structured logs" });
  const r = (await call("record", { op: "revisit", destination: "draft", decisionIds: [] })).result;
  expect(r.records.concerns.filter((c: any) => c.needsRework).map((c: any) => c.id)).toEqual(["logging"]);
  expect((await call("record", { op: "advance", destination: "clarify" })).reason).toBe("rework_required");
  await call("record", { op: "rework", collection: "concerns", id: "logging", text: "Still decided" });
  expect((await call("record", { op: "advance", destination: "clarify" })).result.phase).toBe("clarify");
});
it("refuses to advance past a decision under revisit until it is answered", async () => {
  await toClarify();
  const r = (await call("record", { op: "question", text: "Which?", answer: "A", quotedWording: "A", settle: true })).result;
  const q = r.records.questions[0], d = r.settledDecisions[0];
  await call("record", { op: "advance", destination: "specify" });
  await call("record", { op: "requirement", text: "Works" });
  await call("record", { op: "advance", destination: "design" });
  await call("record", { op: "revisit", destination: "specify", decisionIds: [d.id] });
  expect((await call("record", { op: "advance", destination: "design" })).reason).toBe("rework_required");
  await call("record", { op: "answer", id: q.id, answer: "A", revisitDecision: d.id, quotedWording: "A again", settle: true });
  expect((await call("record", { op: "advance", destination: "design" })).result.phase).toBe("design");
});
it("refuses revisiting extraction, which would bypass rework", async () => {
  await call("record", { op: "create", name: "Extracted", command: "sear" });
  const key = "extracted";
  await call("record", { op: "draft", key, field: "problem", text: "Problem" });
  await call("record", { op: "enter_clarify", key });
  expect((await call("record", { op: "revisit", key, destination: "extract", decisionIds: [] })).reason).toBe("invalid_transition");
});
it("refuses every record tool before its phase is visited", async () => {
  expect((await call("record", { op: "draft", field: "problem", text: "P" })).reason).toBe("wrong_phase");
  expect((await call("record", { op: "question", text: "Q?" })).reason).toBe("wrong_phase");
  expect((await call("record", { op: "answer", id: "x", answer: "A" })).reason).toBe("wrong_phase");
  expect((await call("record", { op: "unknown", text: "U" })).reason).toBe("wrong_phase");
  expect((await call("record", { op: "design", boundaries: "a", ownership: "b", constraints: "c", rationale: "d", qualityScenarios: "e" })).reason).toBe("wrong_phase");
  expect((await call("record", { op: "candidate", question: "Q", choice: "A", rationale: "R", quotedWording: "A" })).reason).toBe("wrong_phase");
  expect((await call("record", { op: "enter_clarify" })).reason).toBe("invalid_transition");
  await call("record", { op: "create", name: "Extracted", command: "sear" });
  expect((await call("record", { op: "question", key: "extracted", text: "Q?" })).reason).toBe("wrong_phase");
});
it("refuses final confirmation until every completion condition and concern holds", async () => {
  const check = async () => (await client.callTool({ name: "subject", arguments: { op: "check_confirmation", target: repo, key: "subject" } })).structuredContent as any;
  await toClarify();
  await call("record", { op: "question", text: "Scope?", answer: "Small", quotedWording: "small" });
  expect((await check()).reason).toBe("confirmation_phase");
  const file = storedSubject();
  const stored = JSON.parse(fs.readFileSync(file, "utf8"));
  stored.phase = "challenge";
  fs.writeFileSync(file, JSON.stringify(stored));
  expect((await check()).reason).toBe("decision_open");
  stored.records.decisions[0].material = false;
  stored.records.requirements.push({ id: "r", phase: "specify", needsRework: false, text: "Works", critical: true, check: "" });
  fs.writeFileSync(file, JSON.stringify(stored));
  expect((await check()).reason).toBe("check_required");
  stored.records.requirements[0].check = "It works";
  stored.records.unknowns.push({ id: "u", phase: "specify", needsRework: false, text: "Load", impact: "" });
  fs.writeFileSync(file, JSON.stringify(stored));
  expect((await check()).reason).toBe("impact_required");
  stored.records.unknowns[0].impact = "Sizing";
  fs.writeFileSync(file, JSON.stringify(stored));
  expect((await check()).reason).toBe("concern_undisposed");
  for (const c of stored.records.concerns) Object.assign(c, { disposition: "declined", applicability: "applicable", reason: "Out of scope" });
  stored.records.concerns[0].reason = "";
  fs.writeFileSync(file, JSON.stringify(stored));
  expect((await check()).reason).toBe("concern_undisposed");
  stored.records.concerns[0].reason = "Out of scope";
  stored.records.requirements[0].needsRework = true;
  fs.writeFileSync(file, JSON.stringify(stored));
  expect((await check()).reason).toBe("rework_required");
  stored.records.requirements[0].needsRework = false;
  fs.writeFileSync(file, JSON.stringify(stored));
  expect((await check())).toMatchObject({ refused: false, result: { phase: "challenge" } });
});
it("requires agent context cost disposition for final confirmation through the tools alone", async () => {
  const key = "extracted";
  await call("record", { op: "create", name: "Extracted", command: "sear" });
  const sear = (op: string, args: Record<string, unknown> = {}) => call("record", { op, key, ...args });
  const extracted = (await sear("draft", { field: "problem", text: "Preserve data" })).result;
  expect(extracted.records.concerns).toContainEqual(expect.objectContaining({ id: "agent-context-cost", disposition: "open" }));
  expect(extracted.outstanding.concerns).toContainEqual(expect.objectContaining({ id: "agent-context-cost" }));
  await sear("enter_clarify");
  await sear("question", { text: "Scope?", answer: "Small", quotedWording: "small", settle: true });
  for (const id of ["logging", "error-handling", "security", "observability", "testing", "data-migration", "context-security"])
    await sear("concern", { id, applicability: "applicable", disposition: "decided", reason: "Handled" });
  await sear("advance", { destination: "specify" });
  await sear("requirement", { text: "Works", critical: true, check: "It works" });
  const unknown = (await sear("unknown", { text: "Load" })).result.records.unknowns[0];
  await sear("advance", { destination: "design" });
  await sear("design", { boundaries: "a", ownership: "b", constraints: "c", rationale: "d", qualityScenarios: "e" });
  await sear("advance", { destination: "challenge" });
  const check = async () => (await client.callTool({ name: "subject", arguments: { op: "check_confirmation", target: repo, key } })).structuredContent as any;
  expect((await check()).reason).toBe("impact_required");
  await sear("unknown", { id: unknown.id, text: "Load", impact: "Sizing" });
  expect((await check()).reason).toBe("concern_undisposed");
  await sear("concern", { id: "agent-context-cost", applicability: "applicable", disposition: "decided", reason: "Handled" });
  await sear("concern", { id: "vendor-risk", add: true, reason: "Vendor dependency" });
  expect((await check()).reason).toBe("concern_undisposed");
  await sear("concern", { id: "vendor-risk", applicability: "applicable", disposition: "declined", reason: "Deferred" });
  expect((await check()).refused).toBe(false);
  await sear("concern", { id: "vendor-risk", reinstate: true });
  expect((await check()).reason).toBe("concern_undisposed");
});
it("requires reason for each concern disposition and reinstates concerns", async () => {
  expect((await call("record", { op: "concern", id: "logging", applicability: "applicable", disposition: "declined" })).reason).toBe("reason_required");
  expect((await call("record", { op: "concern", id: "logging", applicability: "not-applicable", disposition: "not-applicable" })).reason).toBe("reason_required");
  await call("record", { op: "concern", id: "logging", applicability: "not-applicable", disposition: "not-applicable", reason: "No logging" });
  expect((await call("record", { op: "concern", id: "logging", reinstate: true })).result.outstanding.concerns).toHaveLength(8);
});
it("requires requirements and checks before leaving specify", async () => {
  await toSpecify();
  expect((await call("record", { op: "advance", destination: "design" })).reason).toBe("specify_incomplete");
  expect((await call("record", { op: "requirement", text: "Must work", critical: true })).reason).toBe("check_required");
  await call("record", { op: "requirement", text: "Must work", critical: true, check: "A works" });
  expect((await call("record", { op: "advance", destination: "design" })).result.phase).toBe("design");
});
it("refuses to leave specify when stored critical requirements lack checks", async () => {
  await toSpecify();
  const file = storedSubject();
  const subject = JSON.parse(fs.readFileSync(file, "utf8"));
  subject.records.requirements.push({ id: "legacy", phase: "specify", needsRework: false, text: "Works", critical: true, check: "" });
  fs.writeFileSync(file, JSON.stringify(subject));
  expect((await call("record", { op: "advance", destination: "design" })).reason).toBe("specify_incomplete");
});
it("requires design before challenge and never advances out of challenge", async () => {
  await toSpecify(); await call("record", { op: "requirement", text: "Works" }); await call("record", { op: "advance", destination: "design" });
  expect((await call("record", { op: "advance", destination: "challenge" })).reason).toBe("design_incomplete");
  await call("record", { op: "design", boundaries: "a", ownership: "b", constraints: "c", rationale: "d", qualityScenarios: "e" });
  expect((await call("record", { op: "advance", destination: "challenge" })).result.phase).toBe("challenge");
  expect((await call("record", { op: "advance", destination: "done" })).reason).toBe("invalid_transition");
});
it("returns phase, open items and settled decisions on resume", async () => {
  await toClarify();
  await call("record", { op: "question", text: "Settled?", answer: "yes", quotedWording: "yes", settle: true });
  await call("record", { op: "question", text: "Open?" });
  const r = (await call("subject", { op: "resume" })).result;
  expect(r.phase).toBe("clarify");
  expect(r.outstanding.questions).toMatchObject([{ text: "Open?" }]);
  expect(r.settledDecisions).toMatchObject([{ choice: "yes" }]);
});
it("rejects revisit forward until downstream requirements are reworked", async () => {
  await toSpecify();
  const req = (await call("record", { op: "requirement", text: "Works" })).result.records.requirements[0];
  await call("record", { op: "advance", destination: "design" });
  const r = (await call("record", { op: "revisit", destination: "clarify", decisionIds: [] })).result;
  expect(r.records.requirements[0].needsRework).toBe(true);
  expect((await call("record", { op: "advance", destination: "specify" })).reason).toBe("rework_required");
  await call("record", { op: "requirement", id: req.id, text: "Still works" });
  expect((await call("record", { op: "advance", destination: "specify" })).result.phase).toBe("specify");
});

it("keeps the rework refusal short when many records need rework", async () => {
  await toSpecify();
  for (let i = 0; i < 40; i++) await call("record", { op: "requirement", text: `Works ${i}` });
  await call("record", { op: "advance", destination: "design" });
  const flagged = (await call("record", { op: "revisit", destination: "clarify", decisionIds: [] })).result.outstanding.rework;
  expect(flagged).toHaveLength(40);
  const refusal = await call("record", { op: "advance", destination: "specify" });
  expect(refusal.reason).toBe("rework_required");
  expect(refusal.message).toContain(flagged[0]);
  expect(refusal.message.length).toBeLessThan(400);
});
