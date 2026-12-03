export const decisionKinds = ["agent-interface"] as const;
export type DecisionKind = typeof decisionKinds[number];
export const findingSummaryMaxCharacters = 400;

export interface Finding {
  readonly id: string;
  readonly decisionKind: DecisionKind;
  readonly version: number;
  readonly sourceDigest: string;
  readonly source: string;
  readonly anchor: string;
  readonly summary: string;
  readonly limits: string;
}

export const findings: readonly Finding[] = Object.freeze([
  Object.freeze({
    id: "minimal-task-shaped-surface",
    decisionKind: "agent-interface",
    version: 1,
    sourceDigest: "38c27f22a66b9038b544901081b155eed08cc2e263a157526958447db4f25850",
    source: ".concord/docs/research/agentic-coding-context/10-agent-tooling.md",
    anchor: "design-the-tool-surface",
    summary: "Prefer a small set of task-shaped tools over mirroring an entire API; overlapping tools can make selection ambiguous.",
    limits: "Vendor guidance and judgment; one function-selection benchmark measured accuracy falling as function count grows, especially for smaller models. No cited source sets a numeric ceiling for coding tools.",
  }),
  Object.freeze({
    id: "deferred-definitions-and-hosts",
    decisionKind: "agent-interface",
    version: 1,
    sourceDigest: "15de62520a8041c6b7b859417f4e85effab52fcf5f23e1ab05e31b5bb4c0d0bf",
    source: ".concord/docs/research/charcoal-tool-surface.md",
    anchor: "context-cost-and-host-behavior",
    summary: "Host configuration decides whether tool definitions load upfront: Claude Code defers MCP definitions by default, while OpenCode defaults to Code Mode and loads every definition when tools are exposed directly.",
    limits: "Claude Code deferral has exceptions; actual loaded context varies by host configuration. The cited OpenCode direct-exposure configuration was specific to the measured branch.",
  }),
  Object.freeze({
    id: "context-cost-estimate-versus-measurement",
    decisionKind: "agent-interface",
    version: 1,
    sourceDigest: "464df9cb73d78091b05111385af84eb085ea848a1f575fab42278896921a3fcf",
    source: ".concord/docs/research/charcoal-tool-surface.md",
    anchor: "context-cost-and-host-behavior",
    summary: "Report serialized tool-definition size as a measurement and token cost as an estimate; neither measures the context a host actually loads.",
    limits: "Measured on the server built at PR #3 commit 8c6973b: the 23-tool tools/list response was 11,670 serialized characters; roughly 2,900 tokens is a four-characters-per-token estimate, not a tokenizer or host-context measurement.",
  }),
]);

export function findingsFor(kind: DecisionKind): readonly Finding[] {
  return findings.filter(finding => finding.decisionKind === kind);
}

export function findingById(id: string): Finding | undefined {
  return findings.find(finding => finding.id === id);
}
