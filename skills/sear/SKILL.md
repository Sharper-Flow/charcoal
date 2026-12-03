---
name: sear
description: Use /sear to refine the subject under discussion into confirmed requirements and design.
disable-model-invocation: true
---

# Sear

## Start or resume

Work on the subject under discussion, not a new interview. Investigate the
request, repository instructions, existing contracts, examples and conversation
before asking for facts. Find the target repository directory and use it as
`target` on every Charcoal tool call. Call Charcoal only through the host's
Charcoal tools; never start or script the server directly. Call `subject` with
`op: "list"` to list open subjects and their update times. For an existing subject call `subject` with `op: "resume"`
with its `key`. If the returned `phase` is `orient` or `draft`, stop and tell the user to resume the subject with `/coal` instead;
do not continue it under `/sear`. Do the same when a revisit returns the subject to `orient` or `draft`.
Otherwise, restore its phase, settled decisions, open items and next step, including after
compaction or interruption. Do not re-ask a settled decision as unknown.

For a new subject, propose a short name and obtain the user's agreement; call
`record` with `op: "create"`, the agreed `name` and `command: "sear"`. If the key collides, offer to resume
or choose another name. Use the latest returned `version` as `expectedVersion`
for each mutation. Pass the subject `key` on every mutation except create and cleanup.
On a stale-version refusal, resume and reconcile the state
before continuing; do not overwrite another session's work. Follow other
refusals and report what remains unmet. If the user requests a rename, use
`record` with `op: "rename"` and the new `name`; if the user requests abandonment, use `record`
with `op: "abandon"`. `subject` with `op: "cleanup"` first
reports missing repository entries with `confirm: false`; remove them with
`record`, `op: "cleanup"`, and `confirm: true` only on the user's request.

## Extract and clarify

Extract what the conversation supports for problem, affected users, goals,
constraints, exclusions, assumptions and candidate acceptance checks. Call
`record` with `op: "draft"` once per `field`: `problem`, `users`, `goals`, `constraints`,
`exclusions`, `assumptions` and `candidateChecks`, with its `text`, or with
`gap: true` where the conversation does not support it. Keep draft material
distinct from decisions.
Call `record` with `op: "candidate"` for each extracted decision with its question, choice,
rationale and the user's exact `quotedWording`. Pass `decisionKind:
"agent-interface"` on a candidate that chooses an interface another agent loads
and show its returned `findings` with it, as in Agent-interface decisions.
Present the candidates and draft material to the user for agreement or correction. Use `record` with `op: "agree"` on accepted
candidates; for a correction pass the corrected choice and quoted wording to
`record` with `op: "agree"`, not acceptance of the original. Preserve wording that binds.

Use `record` with `op: "enter_clarify"` after extraction and review.

## Clarify

Turn gaps and uncertain material into clarify items. Investigate what evidence can establish instead
of asking the user. For a decision that evidence cannot settle, ask one
question at a time in dependency order, with a recommendation and its
consequence. Use `record` with `op: "question"`, question `text` and dependency IDs in
`dependsOn`; record the answer with `record` with `op: "answer"`, question `id` and
`answer`, preserving the user's wording. Settle only after agreement:
pass `settle: true` with `quotedWording` when the answer is the user's own
agreement, otherwise call `record` with `op: "agree"` with the question `id` once the user accepts.
Leave unanswered questions open. If a later answer conflicts with an agreed
decision, show the conflict and use `record` with `op: "revisit"`, an earlier `destination`
and the affected `decisionIds` before changing it; record the
new answer with `record` with `op: "answer"`, or with `record` with `op: "question"` using the
decision's question text. Include the new `answer` and `revisitDecision` set to
the decision's ID in the same call. Do not silently replace it.

## Agent-interface decisions

Before asking the user to choose an interface another agent loads (MCP tools,
skills, instruction text or commands), call `record` with `op: "question"`,
`decisionKind: "agent-interface"` and no `answer` or `settle`, in clarify,
specify or design and before `op: "design"` records the boundary. Show the
returned `findings` with the question as advisory evidence, separate from the
user's answer; findings never settle the choice. Compare at least two viable
surfaces on tool count, definition size and host deferral, and mark each figure
as an estimate or a measurement. Record the user's choice with a later `answer`
or `agree`, citing the finding IDs that mattered in its `rationale`.

On resume, show each `staleFindings` entry to the user. To keep its record,
call `record` with `op: "rework"`, `collection` `"questions"` or `"decisions"`,
the entry's `recordId` as `id` and the reason to keep it as `text`; otherwise
revisit the decision. An open question or pending decision takes current
versions when answered or agreed. If a finding conflicts with an agreed
decision, show the conflict and revisit it; never change it silently. When you
find a concern specific to the subject, raise it with `record`, `op: "concern"`,
`add: true`, a kebab-case `id`, `reason` and optional `link`.

Before disposing `agent-context-cost`, check every agreed agent-interface
decision for `findingRefs`. For one without, revisit it with `destination:
"clarify"`, call `record` with `op: "question"`, the decision's question text,
`decisionKind: "agent-interface"` and no `answer`, show the findings, then
record the user's choice with `op: "answer"` and `revisitDecision`. Other
revisit questions carry no `decisionKind`.

## Specify and design

After consequential decisions are resolved, use `record` with `op: "advance"` and `destination: "specify"`. Use
`record` with `op: "requirement"` and `text` for obligations, with observable `check` for critical
requirements. Use EARS-style wording where useful and Given/When/Then examples
for important behavior, edges and failures. Use `record` with `op: "unknown"`, `text` and `impact` to name each
remaining unknown and its impact.

Use `record` with `op: "advance"` and `destination: "design"`, then `record` with `op: "design"` to capture
`boundaries`, `ownership`, `constraints`, `rationale` and measurable `qualityScenarios` together. When a
later answer changes an earlier output, use `record` with `op: "revisit"` to return to the affected
phase with `destination` and identify the settled `decisionIds`. Update the affected material and
rework downstream records before advancing again: use each record's own update
operation where available, or `record` with `op: "rework"`, `collection`, `id` and `text` for eligible
questions, decisions and concerns. Never discard an agreed decision silently.

## Concerns and challenge

Consider every catalogue concern: logging; error handling; security;
observability; testing; data migration; context security (untrusted content and
overshared sensitive data); and agent context cost, meaning the tool definitions,
skill text and instruction text an agent host loads up front rather than on
demand.
Raise applicable concerns even if the user did not. Raise agent context cost before
settling a choice of interface another agent will load, such as a tool surface,
skill text or instruction files. For each concern `id` returned by `subject` with `op: "resume"`, use `record` with `op: "concern"`
with a `reason` and either `applicability: "applicable"` and `disposition`
`"decided"` or `"declined"`, or `applicability: "not-applicable"` and
`disposition: "not-applicable"`. A not-applicable judgment is not a decline.
Show the user each concern judged not applicable with a one-line reason and
allow reinstatement via `record` with `op: "concern"` and `reinstate: true`; resolve a
reinstated concern.

Use `record` with `op: "advance"` and `destination: "challenge"`. Examine contradictions, hidden assumptions,
testability and scope. Review requirements and design using CAFE(S): are they
clear, actionable, faithful, efficient and secure? Check that the intended
reader can understand and act, that outputs reflect settled decisions, and
that they introduce neither unnecessary exposure nor noise. Record decisions
rather than a transcript; give each fact one home and link other documents to
it; keep each rule to its core meaning. Prescribe no branches, worktrees or
other Git mechanics. Resolve any material decision that could change scope or behavior, give
every critical requirement an observable check, and name remaining unknowns
and their impact. Use `subject` with `op: "check_confirmation"` to find recorded gaps; also judge
semantic completeness yourself and have the user review the requirements and
design.

## Confirm and write

Inspect repository instructions for explicitly designated output locations.
If explicit locations conflict, show the conflict and ask the user to choose.
Pass agreed explicit directories, if any, as `locations` to
`output` with `op: "propose"`; otherwise let the server detect or default them. Show the
returned paths and proposed contents or diffs to the user before any write.
If an unmarked index would need an entry, show the user the line to add rather
than editing it. Never use host edit tools to write these outputs.

Obtain explicit user confirmation of the shown requirements, design, paths and
contents. Only then call `output` with `op: "confirm"` and `userConfirmed: true`, the
returned `bindingDigest` and the latest version; call `output` with `op: "write"` and
the resulting version. A changed state, content, path or target working tree
requires a new proposal and confirmation. Report each written or refused file.
If writing or verification fails, report the failure and retain recovery state.
On resume of a confirmed write, use `output` with `op: "write"` to complete and verify
missing files without asking for agreement again; report conflicts and do not
overwrite unexpected changes. Claim completion only after verified writing and
state removal. Never produce an implementation plan, in files or replies;
the user's own agents and tools plan implementation.
