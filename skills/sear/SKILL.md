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
Charcoal tools; never start or script the server directly. Call `start` to list
open subjects and their update times. For an existing subject call `resume`
with its `key`; restore its phase, settled decisions, open items and next step, including after
compaction or interruption. Do not re-ask a settled decision as unknown.

For a new subject, propose a short name and obtain the user's agreement; call
`create_subject` with `command: "sear"`. If the key collides, offer to resume
or choose another name. Use the latest returned `version` as `expectedVersion`
for each mutation. On a stale-version refusal, resume and reconcile the state
before continuing; do not overwrite another session's work. Follow other
refusals and report what remains unmet. If the user requests a rename, use
`rename`; if the user requests abandonment, use `abandon`. `cleanup` first
reports missing repository entries with `confirm: false`; remove them with
`confirm: true` only on the user's request.

## Extract and clarify

Extract what the conversation supports for problem, affected users, goals,
constraints, exclusions, assumptions and candidate acceptance checks. Call
`record_draft` once per `field`: `problem`, `users`, `goals`, `constraints`,
`exclusions`, `assumptions` and `candidateChecks`, with its `text`, or with
`gap: true` where the conversation does not support it. Keep draft material
distinct from decisions.
Call `submit_candidate` for each extracted decision with its question, choice,
rationale and the user's exact `quotedWording`. Present the candidates and
draft material to the user for agreement or correction. Use `agree` on accepted
candidates; for a correction pass the corrected choice and quoted wording to
`agree`, not acceptance of the original. Preserve wording that binds.

Use `sear_enter_clarify` after extraction and review. Turn gaps and uncertain
material into clarify items. Investigate what evidence can establish instead
of asking the user. For a decision that evidence cannot settle, ask one
question at a time in dependency order, with a recommendation and its
consequence. Use `record_question` with dependency IDs; record the answer with
`answer_question`, preserving the user's wording. Settle only after agreement:
pass `settle: true` with `quotedWording` when the answer is the user's own
agreement, otherwise call `agree` with the question `id` once the user accepts.
Leave unanswered questions open. If a later answer conflicts with an agreed
decision, show the conflict and use `revisit` before changing it; record the
new answer with `answer_question`, or with `record_question` using the
decision's question text, and `revisitDecision` set to its ID. Do not silently
replace it.

## Specify and design

After consequential decisions are resolved, `advance` to `specify`. Use
`record_requirement` for obligations, with observable checks for critical
requirements. Use EARS-style wording where useful and Given/When/Then examples
for important behavior, edges and failures. Use `record_unknown` to name each
remaining unknown and its impact.

`advance` to `design`, then use `record_design` to capture boundaries,
ownership, constraints, rationale and measurable quality scenarios. When a
later answer changes an earlier output, use `revisit` to return to the affected
phase and identify the settled decision IDs. Update the affected material and
rework downstream records before advancing again: use each record's own update
tool where available, or `rework_record` for eligible questions, decisions and
concerns. Never discard an agreed decision silently.

## Concerns and challenge

Consider every catalogue concern: logging, error handling, security,
observability, testing, data migration and context security, including untrusted
content and overshared sensitive data. Raise applicable concerns even if the
user did not. For each concern `id` returned by `resume`, use `record_concern`
with a `reason` and either `applicability: "applicable"` and `disposition`
`"decided"` or `"declined"`, or `applicability: "not-applicable"` and
`disposition: "not-applicable"`. A not-applicable judgment is not a decline.
Show the user each concern judged not applicable with a one-line reason and
allow reinstatement via `record_concern` with `reinstate: true`; resolve a
reinstated concern.

`advance` to `challenge`. Examine contradictions, hidden assumptions,
testability and scope. Review requirements and design using CAFE(S): are they
clear, actionable, faithful, efficient and secure? Check that the intended
reader can understand and act, that outputs reflect settled decisions, and
that they introduce neither unnecessary exposure nor noise. Record decisions
rather than a transcript; give each fact one home and link other documents to
it; keep each rule to its core meaning. Prescribe no branches, worktrees or
other Git mechanics. Resolve any material decision that could change scope or behavior, give
every critical requirement an observable check, and name remaining unknowns
and their impact. Use `check_confirmation` to find recorded gaps; also judge
semantic completeness yourself and have the user review the requirements and
design.

## Confirm and write

Inspect repository instructions for explicitly designated output locations.
If explicit locations conflict, show the conflict and ask the user to choose.
Pass agreed explicit directories, if any, as `locations` to
`propose_outputs`; otherwise let the server detect or default them. Show the
returned paths and proposed contents or diffs to the user before any write.
If an unmarked index would need an entry, show the user the line to add rather
than editing it. Never use host edit tools to write these outputs.

Obtain explicit user confirmation of the shown requirements, design, paths and
contents. Only then call `confirm_final` with `userConfirmed: true`, the
returned `bindingDigest` and the latest version; call `write_outputs` with
the resulting version. A changed state, content, path or target working tree
requires a new proposal and confirmation. Report each written or refused file.
If writing or verification fails, report the failure and retain recovery state.
On resume of a confirmed write, use `write_outputs` to complete and verify
missing files without asking for agreement again; report conflicts and do not
overwrite unexpected changes. Claim completion only after verified writing and
state removal. Never produce an implementation plan, in files or replies;
the user's own agents and tools plan implementation.
