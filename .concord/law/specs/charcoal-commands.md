---
{
  "id": "charcoal-commands",
  "title": "Charcoal command behaviour",
  "authority": {"tier": "derived"},
  "home_domain_id": "product-root:charcoal",
  "applies_to_domain_ids": [],
  "product_wide_rationale": "The three commands are the whole product surface and share one set of question and knowledge rules; no child Domain exists yet."
}
---

# Charcoal command behaviour

## Shared behaviour

All three commands must investigate facts the repository or conversation can establish rather than ask the user for them. Each question must concern a decision evidence cannot settle and offer a recommended answer and its consequence. When one answer shapes the next question, Charcoal must ask that question alone; Charcoal may group questions known to be independent. The [research and elicitation loop](../../docs/research/agentic-coding-context/08-research-and-elicitation-loops.md) and [elicitation methods](../../docs/research/agentic-coding-context/11-elicitation-methods.md) explain the distinction.

Charcoal must raise applicable cross-cutting concerns even when the user did not mention them. These include logging; error handling; security; observability; testing; data migration; context security (untrusted content and overshared sensitive data); and agent context cost, meaning the tool definitions, skill text and instruction text an agent host loads up front rather than on demand. Before a command closes, each applicable concern must be decided or explicitly declined.

Charcoal must record settled answers as decisions, not as a transcript, preserving the user's wording where it binds. Knowledge Charcoal helps write must give each fact one home and point other documents to it; rules must carry only their core meaning. Charcoal must not prescribe branches, worktrees or other git mechanics.

Charcoal must review outputs using the five [CAFE(S)](https://doi.org/10.1145/3847288) questions as prompts, not scores: are they clear, actionable, faithful, efficient and secure? The review must consider whether the intended reader can understand and act on each output, whether it reflects settled decisions, and whether its contents introduce unnecessary exposure or noise.

When a long session is compacted or interrupted, Charcoal must preserve its position, decisions and next step so the session can resume without re-asking settled decisions. An open decision must remain identifiable as open. The [session compaction research](../../docs/research/agentic-coding-context/16-session-compaction.md) explains the risk.

## `/charcoal`: agent infrastructure

`/charcoal` must set up agent infrastructure for a new or existing repository, including applicable instruction files, rules, checks, hooks, test setup and knowledge-base structure. It must follow these phases:

1. **Investigate.** Inspect existing instructions, documentation, checks, hooks, tests and CI. Establish whether needed knowledge is written down, reachable and findable; distinguish absent knowledge from knowledge that exists but cannot readily be found.
2. **Ask.** Ask only for decisions evidence cannot settle. For an empty repository, the interview must cover stack and setup choices needed for the plan.
3. **Plan.** Produce a full, ranked setup plan listing every applicable item with a recommended change or the user's recorded reason for declining it. Trace each recommendation to a research document. The plan must show enough of each proposed change for the user to decide whether to accept, change or decline it.
4. **Decide.** Let the user accept, change or decline the items. Record each item's disposition and the user's reason for a decline; do not treat a recommendation as acceptance.
5. **Apply.** After the user accepts the plan, `/charcoal` itself may write only document boilerplate and scaffolding, such as instruction-file, requirement and knowledge-base document skeletons and templates. The plan may recommend improvements to repository structure, including layout, module boundaries and test setup. The local system and agents implement the remaining accepted items, including accepted structural improvements, however they choose.
6. **Re-run.** After accepted items are implemented, a re-run must find every accepted item present. It must retain a declined item's recorded disposition and reason rather than flagging that same decline as an unaddressed item.

The setup plan is done when every applicable item has a disposition and the user has accepted the plan. The re-run, not this point, checks that accepted items exist.

## `/coal`: requirements and design

`/coal` must take an idea for a new application, major feature or refactor to confirmed requirements and design. It must work through the following phases, revisiting earlier outputs when a later answer changes them:

1. **Orient.** Examine the request, repository, existing contracts and relevant examples.
2. **Draft.** Set out the problem, affected users, goals, constraints, exclusions, assumptions and candidate acceptance criteria.
3. **Clarify.** Resolve consequential decisions in dependency order, using the shared question rules.
4. **Specify.** Express requirements as obligations, using EARS-style wording where useful. Provide Given/When/Then examples for important behaviour, edge cases and failure handling.
5. **Design shape.** State boundaries, data ownership, binding constraints and decisions with rationale. Express quality attributes as measurable scenarios.
6. **Challenge and confirm.** Examine contradictions, hidden assumptions, testability and scope, then obtain the user's confirmation of the requirements and design.

`/coal` is done only when no unresolved decision could materially change scope or behaviour, every critical requirement has an observable acceptance check, remaining unknowns and their impact are named, and the user has confirmed the requirements and design. It must not produce an implementation plan; the user's own agents and tools plan implementation.

In `/coal` and `/sear`, before a choice of an interface another agent loads (MCP tools, skills, instruction text or commands) settles, Charcoal must show the relevant findings from its research. Findings are advisory and separate from the user's answer; they do not settle the choice. Charcoal must also raise concerns specific to the subject when it finds them; those concerns follow the same rules as the cross-cutting concerns.

## `/sear`: the current subject

`/sear` uses the same engine as `/coal`, entered mid-conversation and scoped to the subject under discussion. It must extract what the conversation already settled and present those decisions for the user to confirm, identify gaps, then continue from `/coal`'s clarify phase for that subject. It must not restart the conversation or re-ask a settled decision as though it were unknown.

`/sear` is done when `/coal`'s done conditions hold for that subject. Like `/coal`, it must not produce an implementation plan.

## Acceptance examples

1. **Given** a repository contains the supported language version, **when** `/coal` needs that fact, **then** it looks it up; asking the user for it is a violation.
2. **Given** a decision changes which question comes next, **when** Charcoal asks it, **then** it asks that decision alone, with a recommendation and consequence.
3. **Given** `/coal` has confirmed requirements and design, **when** it closes, **then** it does not emit an implementation plan; emitting one is a violation.
4. **Given** a conversation settled a decision, **when** `/sear` starts, **then** it presents the decision for confirmation rather than re-asking it as unknown.
5. **Given** an empty repository, **when** `/charcoal` runs, **then** its interview covers the stack and setup choices needed for its plan.
6. **Given** an always-loaded instruction file contains a rule for one rarely touched file, **when** `/charcoal` plans the setup, **then** it recommends moving the rule to where that file's work happens.
7. **Given** the user declines an applicable setup item and gives a reason, **when** `/charcoal` records and later re-runs the plan, **then** it retains the reason and does not flag that same decline as unaddressed.
8. **Given** the user accepts a setup plan, **when** `/charcoal` applies it, **then** every file `/charcoal` writes is document boilerplate or scaffolding for an accepted item, and it prescribes no git mechanics for the remaining items.
9. **Given** a session is interrupted during clarification, **when** it resumes, **then** Charcoal returns to the open decision without re-asking settled decisions.
10. **Given** untrusted content is applicable to the work but the user has not raised it, **when** a command prepares to close, **then** Charcoal raises the concern and records a decision or explicit decline.
11. **Given** investigation finds repository structure that hinders agents, **when** `/charcoal` produces the plan, **then** it recommends the structural change with its research trace and does not make the change itself.
12. **Given** `/sear` extracts a choice of MCP tools and finds a subject-specific concern, **when** it presents the choice for confirmation, **then** it shows the relevant findings as advice separate from the user's answer before the choice settles, and raises the concern for a decision or explicit decline under the cross-cutting concern rules.

## Out of scope

This specification does not decide the engine form, artifact layout in target repositories, where session state lives, install route, command naming per host, licence or measurement. Those decisions require their own work; none is implied by the command outcomes above.
