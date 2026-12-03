import { randomUUID } from "node:crypto";
import { Refusal } from "./errors.js";
import type { Subject } from "./store.js";
import { findingById, findingsFor, type DecisionKind, type Finding } from "./findings.js";

export type FindingIndex = { forKind: (kind: DecisionKind) => readonly Finding[]; byId: (id: string) => Finding | undefined };
export const defaultFindingIndex: FindingIndex = { forKind: findingsFor, byId: findingById };
type FindingRef = { id: string; version: number };
function references(record: Item): FindingRef[] {
  return (record.findingRefs as FindingRef[] | undefined) ?? [];
}
function refresh(index: FindingIndex, ...records: (Item | undefined)[]): FindingRef[] {
  const ids = new Set(records.flatMap(record => record ? references(record).map(ref => ref.id) : []));
  return [...ids].flatMap(id => {
    const finding = index.byId(id);
    return finding ? [{ id: finding.id, version: finding.version }] : [];
  });
}
function publicFinding({ id, version, summary, limits, source, anchor }: Finding) {
  return { id, version, summary, limits, source, anchor };
}
function withFindings(record: Item, index: FindingIndex): Item {
  const findings = references(record).flatMap(ref => {
    const finding = index.byId(ref.id);
    return finding ? [publicFinding(finding)] : [];
  });
  return findings.length ? { ...record, findings } : record;
}

export const phases = ["orient", "draft", "clarify", "specify", "design", "challenge"] as const;
export type Phase = typeof phases[number] | "extract";
const fields = ["problem", "users", "goals", "constraints", "exclusions", "assumptions", "candidateChecks"] as const;
const catalogue = ["logging", "error-handling", "security", "observability", "testing", "data-migration", "context-security", "agent-context-cost"];
type Item = { id: string; phase: Phase; needsRework: boolean; [key: string]: unknown };
export interface Records extends Record<string, unknown> {
  visited: Phase[];
  draft: Record<string, Item>;
  decisions: Item[];
  questions: Item[];
  concerns: Item[];
  requirements: Item[];
  unknowns: Item[];
  design: Item | null;
}

export function initialRecords(command: "coal" | "sear"): Records {
  return {
    visited: [command === "coal" ? "orient" : "extract"],
    draft: {}, decisions: [], questions: [], requirements: [], unknowns: [], design: null,
    concerns: catalogue.map(id => ({ id, phase: "clarify", needsRework: false, applicability: "proposed-applicable", disposition: "open", reason: "" })),
  };
}
function recordsFor(subject: Subject): Records {
  return subject.records as Records;
}

function fail(code: string, message: string): never { throw new Refusal(code, message); }
function text(value: unknown): value is string { return typeof value === "string" && value.trim().length > 0; }
function item(phase: Phase, values: Record<string, unknown>): Item {
  return { id: randomUUID(), phase, needsRework: false, ...values };
}
function decisionChain(r: Records, current: Item): Item[] {
  const chain: Item[] = [];
  const seen = new Set<string>();
  for (let d: Item | undefined = current; d; d = r.decisions.find(previous => previous.id === d!.replaces)) {
    if (seen.has(d.id)) fail("invalid_record", "Decision chain contains a cycle.");
    seen.add(d.id);
    chain.push(d);
  }
  return chain;
}
function validKey(value: unknown): value is string {
  return typeof value === "string" && value.length <= 123 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}
function decisionKey(r: Records, question: unknown, supplied: unknown, previous?: Item, checkCollision = true): string {
  if (supplied !== undefined && !validKey(supplied)) {
    fail("invalid_key", "Decision keys must be kebab case and at most 123 characters.");
  }
  const locked = previous && decisionChain(r, previous).find(d => d.status === "settled" || d.status === "revisiting")?.decisionKey;
  if (locked && supplied !== undefined && supplied !== locked) fail("decision_key_conflict", "A replacement must retain its decision key.");
  const derived = String(question ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "") || "decision";
  const key = (locked ?? supplied ?? previous?.decisionKey ?? derived) as string;
  if (checkCollision) {
    const existing = r.decisions.find(d => d.status === "settled" && !d.supersededBy && d.id !== previous?.id && d.decisionKey === key);
    if (existing) throw new Refusal("decision_key_collision", "Decision key is already in use. Choose another key.", { decision: existing });
  }
  return key;
}
export function ensureDecisionKeys(subject: Subject): void {
  const r = recordsFor(subject);
  for (const current of r.decisions.filter(d => d.status === "settled" && !d.supersededBy)) {
    const key = decisionKey(r, current.question, current.decisionKey, current);
    for (const decision of decisionChain(r, current)) decision.decisionKey = key;
  }
}
function get(records: Records, collection: "decisions" | "questions" | "concerns" | "requirements" | "unknowns", id: unknown): Item {
  const found = records[collection].find(v => v.id === id);
  if (!found) fail("record_missing", "The requested record does not exist.");
  return found;
}
function requirePhase(subject: Subject, records: Records, phase: Phase): void {
  if (subject.phase !== phase && !records.visited.includes(phase)) fail("wrong_phase", `The ${phase} phase has not been visited.`);
}
function allItems(r: Records): Item[] {
  return [...Object.values(r.draft), ...r.decisions, ...r.questions, ...r.concerns, ...r.requirements, ...r.unknowns, ...(r.design ? [r.design] : [])];
}
function rank(phase: Phase): number { return phase === "extract" ? -1 : phases.indexOf(phase as typeof phases[number]); }

function staleReferences(record: Item, index: FindingIndex) {
  return references(record).flatMap(ref => {
    const current = index.byId(ref.id);
    if (current?.version === ref.version) return [];
    return [{ recordId: record.id, findingId: ref.id, storedVersion: ref.version,
      currentVersion: current?.version ?? "removed", ...(current ? { summary: current.summary } : {}) }];
  });
}
function staleRecords(r: Records): Item[] {
  return [...r.questions.filter(q => q.status === "open"), ...r.decisions.filter(d => !d.supersededBy)];
}
function reworkIds(r: Records, index: FindingIndex): string[] {
  const stale = new Set(staleRecords(r).filter(x => staleReferences(x, index).length).map(x => x.id));
  return allItems(r).filter(x => !x.supersededBy && (x.needsRework || stale.has(x.id))).map(x => x.id);
}
function requireReworkResolved(ids: string[]): void {
  if (!ids.length) return;
  const more = ids.length > 5 ? ` and ${ids.length - 5} more in outstanding.rework` : "";
  fail("rework_required", `Affected records need rework: ${ids.slice(0, 5).join(", ")}${more}.`);
}

export function outstanding(subject: Subject, index: FindingIndex = defaultFindingIndex): Record<string, unknown> {
  const r = recordsFor(subject);
  return {
    draft: fields.filter(f => !r.draft[f] || (!text(r.draft[f].text) && r.draft[f].gap !== true)),
    questions: r.questions.filter(q => q.status === "open"),
    decisions: r.decisions.filter(d => !d.supersededBy && (d.status === "pending" || d.status === "revisiting")),
    concerns: r.concerns.filter(c => c.disposition === "open"),
    requirements: r.requirements.length === 0 ? ["requirement_required"] : r.requirements.filter(x => x.critical === true && !text(x.check)).map(x => x.id),
    design: !r.design,
    rework: reworkIds(r, index),
  };
}
export function view(subject: Subject, index: FindingIndex = defaultFindingIndex): Subject & { outstanding: Record<string, unknown>; settledDecisions: Item[]; staleFindings: ReturnType<typeof staleReferences> } {
  const r = recordsFor(subject);
  const shown = { ...r,
    questions: r.questions.map(q => q.status === "open" ? withFindings(q, index) : q),
    decisions: r.decisions.map(d => !d.supersededBy && (d.status === "pending" || d.status === "revisiting") ? withFindings(d, index) : d),
  };
  return { ...subject, records: shown, outstanding: outstanding(subject, index), staleFindings: staleRecords(r).flatMap(x => staleReferences(x, index)), settledDecisions: shown.decisions.filter(d => d.status === "settled" && !d.supersededBy) };
}

export function assertConfirmable(subject: Subject, index: FindingIndex = defaultFindingIndex): void {
  const r = recordsFor(subject);
  if (subject.phase !== "challenge") fail("confirmation_phase", "Final confirmation is only allowed in challenge and confirm.");
  requireReworkResolved(reworkIds(r, index));
  if (r.questions.some(q => q.status === "open") || r.decisions.some(d => !d.supersededBy && d.material !== false && (d.status === "pending" || d.status === "revisiting"))) fail("decision_open", "Resolve unanswered questions and open material decisions.");
  if (r.requirements.some(x => x.critical === true && !text(x.check))) fail("check_required", "A critical requirement needs a check.");
  if (r.unknowns.some(x => !text(x.impact))) fail("impact_required", "Name the impact of each unknown.");
  if (r.concerns.some(c => c.disposition === "open" || !text(c.reason))) fail("concern_undisposed", "Every concern needs a disposition and reason.");
}

export function operate(subject: Subject, action: string, a: Record<string, any>, index: FindingIndex = defaultFindingIndex): Subject {
  const r = recordsFor(subject);
  subject.records = r;
  const phase = subject.phase as Phase;
  switch (action) {
    case "draft": {
      if (phase !== "extract") requirePhase(subject, r, "draft");
      if (!fields.includes(a.field)) fail("invalid_record", "Unknown draft field.");
      r.draft[a.field] = { id: a.field, phase: "draft", needsRework: false, text: a.text ?? "", gap: a.gap === true };
      break;
    }
    case "candidate": {
      if (phase !== "extract") fail("wrong_phase", "Candidates can only be submitted during extraction.");
      if (!text(a.quotedWording)) fail("wording_required", "Quoted wording is required.");
      if (a.decisionKey !== undefined) decisionKey(r, a.question, a.decisionKey, undefined, false);
      r.decisions.push(item("clarify", { question: a.question, choice: a.choice, rationale: a.rationale, quotedWording: a.quotedWording, decisionKey: a.decisionKey, status: "pending", material: a.material ?? true, ...(a.decisionKind ? { findingRefs: index.forKind(a.decisionKind).map(({ id, version }) => ({ id, version })) } : {}) }));
      break;
    }
    case "agree": {
      const linked = r.questions.find(x => x.id === a.id)?.decisionId;
      if (r.decisions.some(x => (x.id === a.id || x.id === linked) && x.status === "revisiting" && !x.supersededBy)) {
        fail("answer_missing", "Answer the decision's question with revisitDecision set to the decision ID.");
      }
      let d = r.decisions.find(x => x.id === a.id && x.status === "pending" && !x.supersededBy);
      if (!d) {
        const q = r.questions.find(x => x.id === a.id && x.status === "answered");
        d = r.decisions.find(x => x.id === q?.decisionId && x.status === "pending");
      }
      if (!d) fail("answer_missing", "A pending candidate or answer is required.");
      const wording = a.quotedWording ?? d.quotedWording;
      if (!text(wording)) fail("wording_required", "Quoted wording is required to settle a decision.");
      if (a.choice !== undefined && a.choice !== d.choice && !text(a.quotedWording)) fail("wording_required", "A corrected choice needs its quoted wording.");
      const key = decisionKey(r, d.question, a.decisionKey ?? d.decisionKey, d);
      for (const previous of decisionChain(r, d)) previous.decisionKey = key;
      if (a.choice !== undefined || a.rationale !== undefined) {
        const replacement = item("clarify", { question: d.question, choice: a.choice ?? d.choice, rationale: a.rationale ?? d.rationale, quotedWording: wording, decisionKey: key, status: "settled", material: d.material, replaces: d.id, ...(d.findingRefs ? { findingRefs: refresh(index, d) } : {}) });
        d.supersededBy = replacement.id;
        d.status = "pending";
        r.decisions.push(replacement);
        for (const q of r.questions) if (q.decisionId === d.id) q.decisionId = replacement.id;
      } else { d.status = "settled"; d.quotedWording = wording; d.needsRework = false; if (d.findingRefs) d.findingRefs = refresh(index, d); }
      break;
    }
    case "question": {
      requirePhase(subject, r, "clarify");
      if (!text(a.text)) fail("invalid_record", "Question text is required.");
      if (a.decisionKind !== undefined && (a.answer !== undefined || a.settle !== undefined)) fail("findings_first", "Review findings before answering or settling.");
      if (a.revisitDecision !== undefined && !text(a.answer)) fail("answer_missing", "A revision needs the answer in the same call.");
      if (a.answer === undefined && r.decisions.some(d => d.question === a.text && d.status === "settled" && !d.supersededBy)) fail("decision_conflict", "The question already has an agreed decision.");
      const dependencies = a.dependsOn ?? [];
      if (dependencies.some((id: string) => !r.questions.some(q => q.id === id) && !r.decisions.some(d => d.id === id))) fail("unknown_dependency", "A dependency does not exist.");
      const q = item("clarify", { text: a.text, dependsOn: dependencies, status: "open", ...(a.decisionKind ? { findingRefs: index.forKind(a.decisionKind).map(({ id, version }) => ({ id, version })) } : {}) });
      r.questions.push(q);
      if (a.answer !== undefined) answer(r, q, a, index);
      break;
    }
    case "answer": {
      requirePhase(subject, r, "clarify");
      answer(r, get(r, "questions", a.id), a, index);
      break;
    }
    case "concern": {
      if (a.add === true) {
        if (a.disposition !== undefined || a.applicability !== undefined || a.reinstate === true) fail("invalid_record", "A new concern cannot be dispositioned or reinstated in the same call.");
        if (!validKey(a.id)) fail("invalid_key", "Concern IDs must be kebab case and at most 123 characters.");
        if (catalogue.includes(a.id) || r.concerns.some(c => c.id === a.id)) fail("concern_exists", "The concern ID is already in use.");
        if (!text(a.reason)) fail("reason_required", "A reason is required.");
        r.concerns.push({ id: a.id, phase, needsRework: false, applicability: "proposed-applicable", disposition: "open", reason: "", raisedReason: a.reason, ...(a.link !== undefined ? { link: a.link } : {}) });
        break;
      }
      if (a.link !== undefined) fail("invalid_record", "A link is only accepted when adding a concern.");
      const c = get(r, "concerns", a.id);
      if (a.reinstate) { c.disposition = "open"; c.reason = ""; c.needsRework = false; break; }
      if (!["decided", "declined", "not-applicable"].includes(a.disposition)) fail("disposition_required", "A concern disposition is required.");
      if (!text(a.reason)) fail("reason_required", "A reason is required.");
      if (!["proposed-applicable", "proposed-not-applicable", "applicable", "not-applicable"].includes(a.applicability)) fail("invalid_record", "A concern applicability is required.");
      if ((a.disposition === "not-applicable") !== (a.applicability === "not-applicable")) fail("invalid_record", "Disposition and applicability must agree.");
      Object.assign(c, { disposition: a.disposition, applicability: a.applicability, reason: a.reason, needsRework: false, phase });
      break;
    }
    case "requirement":
    case "unknown": {
      requirePhase(subject, r, "specify");
      if (!text(a.text)) fail("invalid_record", "Text is required.");
      if (action === "requirement" && a.critical && !text(a.check)) fail("check_required", "A critical requirement needs a check.");
      const collection = action === "requirement" ? "requirements" : "unknowns";
      const data = action === "requirement" ? { text: a.text, critical: a.critical ?? false, check: a.check ?? "" } : { text: a.text, impact: a.impact ?? "" };
      if (a.id) Object.assign(get(r, collection, a.id), data, { needsRework: false });
      else r[collection].push(item("specify", data));
      break;
    }
    case "design": {
      requirePhase(subject, r, "design");
      if (!["boundaries", "ownership", "constraints", "rationale", "qualityScenarios"].every(f => text(a[f]))) fail("invalid_record", "Every design field is required.");
      r.design = { id: r.design?.id ?? randomUUID(), phase: "design", needsRework: false, boundaries: a.boundaries, ownership: a.ownership, constraints: a.constraints, rationale: a.rationale, qualityScenarios: a.qualityScenarios };
      break;
    }
    case "rework": {
      if (!text(a.text)) fail("invalid_record", "Reworked text is required.");
      if (!["questions", "decisions", "concerns"].includes(a.collection)) fail("invalid_record", "This record must be reworked with its own operation.");
      const x = get(r, a.collection, a.id);
      const stale = staleRecords(r).includes(x) && staleReferences(x, index).length > 0;
      if (x.supersededBy || (!x.needsRework && !stale) || x.status === "revisiting") fail("invalid_record", "The record is not eligible for this rework.");
      const field = "reworkContext";
      if (x[field] === a.text) fail("invalid_record", "Rework must change the record.");
      x[field] = a.text;
      if (x.findingRefs) x.findingRefs = refresh(index, x);
      x.needsRework = false;
      break;
    }
    case "enter_clarify": {
      if (phase !== "extract" || Object.keys(r.draft).length === 0 || !Object.values(r.draft).some(d => text(d.text) || d.gap === true)) fail("invalid_transition", "Extraction needs draft material or a gap.");
      subject.phase = "clarify";
      for (const p of ["orient", "draft", "clarify"] as Phase[]) if (!r.visited.includes(p)) r.visited.push(p);
      break;
    }
    case "advance": {
      const idx = rank(phase);
      if (idx < 0 || idx >= phases.length - 1 || a.destination !== phases[idx + 1]) fail("invalid_transition", "Advance must move exactly one phase.");
      const o = outstanding(subject, index);
      requireReworkResolved(o.rework as string[]);
      if (phase === "draft" && (o.draft as string[]).length) fail("draft_incomplete", "Complete or mark each draft field as a gap.");
      if (phase === "clarify" && ((o.questions as Item[]).length || (o.decisions as Item[]).length)) fail("clarify_incomplete", "Resolve open questions and decisions.");
      if (phase === "specify" && (o.requirements as string[]).length) fail("specify_incomplete", "A requirement and checks for critical requirements are required.");
      if (phase === "design" && o.design) fail("design_incomplete", "A design record is required.");
      subject.phase = a.destination;
      if (!r.visited.includes(a.destination)) r.visited.push(a.destination);
      break;
    }
    case "revisit": {
      if (a.destination === "extract" || !r.visited.includes(a.destination) || rank(a.destination) >= rank(phase)) fail("invalid_transition", "Revisit requires an earlier visited phase.");
      for (const id of a.decisionIds) {
        const d = get(r, "decisions", id);
        if (d.status !== "settled" || d.supersededBy) fail("invalid_record", "Only a current settled decision can be revisited.");
        d.status = "revisiting";
        d.needsRework = true;
      }
      for (const x of allItems(r)) if (rank(x.phase) > rank(a.destination) && x.disposition !== "open") x.needsRework = true;
      subject.phase = a.destination;
      break;
    }
    default: fail("invalid_record", "Unknown engine operation.");
  }
  return subject;
}

function answer(r: Records, q: Item, a: Record<string, any>, index: FindingIndex): void {
  if (!text(a.answer)) fail("answer_missing", "Answer text is required.");
  const old = q.decisionId ? get(r, "decisions", q.decisionId) :
    r.decisions.find(d => d.question === q.text && !d.supersededBy && (d.status === "settled" || d.status === "revisiting"));
  if (old?.status === "settled") fail("decision_conflict", "Revisit the agreed decision before changing its answer.");
  if (old?.status === "revisiting" && a.revisitDecision !== old.id) fail("decision_conflict", "Name the revisited decision.");
  if (a.settle && !text(a.quotedWording)) fail("wording_required", "Quoted wording is required to settle a decision.");
  const key = decisionKey(r, q.text, a.decisionKey, old, a.settle === true);
  const d = item("clarify", { question: q.text, choice: a.answer, rationale: a.rationale ?? "", quotedWording: a.quotedWording ?? "", decisionKey: key, status: a.settle ? "settled" : "pending", material: a.material ?? true, ...(old ? { replaces: old.id } : {}), ...(q.findingRefs || old?.findingRefs ? { findingRefs: refresh(index, q, old) } : {}) });
  if (old) {
    for (const previous of decisionChain(r, old)) previous.decisionKey = key;
    if (old.status === "revisiting") old.status = "settled";
    old.supersededBy = d.id;
    old.needsRework = false;
  }
  r.decisions.push(d);
  q.status = "answered";
  q.decisionId = d.id;
  q.needsRework = false;
}
