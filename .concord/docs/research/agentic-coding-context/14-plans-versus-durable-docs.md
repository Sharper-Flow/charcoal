# Plans versus durable docs: keep knowledge with a continuing use

**Judgment:** A plan exists to complete one change; architecture documentation explains the system that exists and the decisions that govern it. Promote a plan detail only when it reveals a lasting contract, constraint, rationale or operational practice. Do not keep a plan merely because it was useful. **Practitioner:** [Diátaxis](https://diataxis.fr/reference/) distinguishes reference from [how-to guides](https://diataxis.fr/how-to-guides/); [Martraire](https://www.oreilly.com/library/view/living-documentation-continuous/9780134689418/ch09.xhtml) distinguishes stable from fast-changing knowledge. Neither prescribes this plan lifecycle.

## What survives the change?

The classification is **Judgment**. A temporary plan may point to a durable record without becoming that record. For the contents of architecture documentation, see [architecture documentation](06-architecture-documentation.md).

| Implementation plan only | Durable architecture doc | Promote at delivery? |
| --- | --- | --- |
| Slice order, task sequence, file-level touch list, assignee, handoffs, progress and checkpoints | Boundaries, ownership, invariants, interfaces and contracts | Usually no. Promote changed boundaries, ownership or contracts; discard execution mechanics. |
| Temporary scaffolding, flags, migration steps, rollout schedule and rollback steps | Long-lived runtime flows, migration constraints, recovery semantics and operational runbooks | Sometimes. Keep a runbook or migration contract governing future operations; retire temporary details. |
| Change-specific test plan, acceptance checks and risks | Quality targets, cross-cutting error, authorization and observability conventions, and a map of checks | If a standing rule changes. Update targets or check ownership; one-off test commands stay in the plan or test suite. |
| Current-to-intended delta and open questions for this change | ADRs: decision, rationale, status and consequences; glossary for shared terms | When settled knowledge lasts. Record consequential hard-to-reverse decisions; define ambiguous shared terms. |
| Options rejected only for this task | Decisions and trade-offs that constrain later work | Only if consequential beyond this change; not every brainstorm needs an ADR. |

**Practitioner:** [arc42](https://arc42.org/overview/) organizes enduring architecture concepts and gives [decisions](https://docs.arc42.org/section-9/) a home. Its [ADR tips](https://docs.arc42.org/tips/9-9/) recommend specific, immutable decisions, avoiding redundant text and superseding rather than silently rewriting an old decision. [C4](https://c4model.com/faq) models views; it does not prescribe a delivery process. **Judgment:** Architecture reference is not a file inventory or a rollout checklist. See [foundation order](04-foundation-order.md) for one-way doors and [static checks](13-static-checks.md) for check maps and fitness functions.

## Link the rule; carry the obligation

**Judgment:** Link the canonical boundary, ADR rationale, glossary or cross-cutting convention instead of restating an entire document. Name the document and section, then state the one invariant or contract that binds the change. A link should lead to a maintained source, not a copy whose authority is unclear.

Illustrative plan sentence: “Preserve the single-writer ownership invariant in Architecture §3 (link); this change must not introduce a second writer. Follow the linked error-handling and observability contracts.” The link is a placeholder for the actual canonical section, not a reference to an existing system.

If a smaller model may not open links, put a compact “applies here” block in the plan. Quote the binding sentence when exact wording matters; do not copy whole sections. Copying introduces drift and conflicting instructions consume context. [Constraints by role](12-constraints-by-role.md) explains why compressed constraints must retain authority and fallback.

```text
Applies here: [binding invariant; quote exact wording if needed]
Source: [canonical document link and heading]
Scope: [affected change or boundary]
Owner: [decision owner and authority]
If unable to comply: [authorized fallback or stop and ask owner]
```

**Judgment:** A summary is a handoff aid, not a new authority. If the source changes or the summary conflicts with it, reconcile the plan before implementation rather than silently choosing one.

## Lifecycle of a plan

1. **Create.** Record the outcome, settled decisions, applicable constraints, quality scenarios, contracts, failure semantics, migration and rollback, write set and acceptance. Link durable references; add only task-specific unknowns and proposed sequencing. Use the [planner-to-implementer handoff](12-constraints-by-role.md) and [decision record](07-planning-decisions.md) as starting points.
2. **Execute.** Track progress, changed assumptions and decisions affecting the result. Update the plan when a handoff or recovery depends on the current state. **Judgment:** Do not make a progress log the only home for a decision that will govern later work.
3. **Promote.** In the same reviewed change, update architecture reference when a boundary, contract or cross-cutting behavior changes. Write an ADR for a consequential decision and add a glossary entry for an ambiguous shared term. **Practitioner:** [Google's reviewer guide](https://google.github.io/eng-practices/review/reviewer/looking-for.html) calls for related documentation updates when changes affect building, testing, using or releasing code. [Docs as code](https://www.writethedocs.org/guide/docs-as-code/) places documentation under version control and review; [C4 tooling](https://c4model.com/tooling) describes diagram sources in Git near code, diffable in pull requests.
4. **Discard or archive.** **Judgment:** Discard completed plans by default. Retain a plan only as an active coordination or audit artifact, apart from architecture reference and subject to applicable retention requirements. **Vendor guidance:** [OpenAI's harness account](https://openai.com/index/harness-engineering/) keeps completed execution plans versioned in `docs/exec-plans/completed/`, apart from `docs/design-docs/`, which conflicts with discarding by default. That is one vendor's practice, not a universal retention rule.

## Agent workflow examples

These are documented practices, not a comparison of outcomes. Each system may change its conventions.

| System | What it keeps durable vs disposable |
| --- | --- |
| [OpenAI harness](https://openai.com/index/harness-engineering/) | **Vendor guidance:** Design docs are separate from active and completed execution plans and a technical-debt tracker, all checked in; small changes use ephemeral lightweight plans. |
| [Anthropic long-running harness](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents) | **Vendor guidance:** Feature-status JSON and session progress notes are execution aids, not an architecture reference. |
| [Spec Kit](https://github.github.io/spec-kit/how-to/persisting-specs.html) | **Vendor guidance:** The team chooses among four retention models, none default; under Living Spec, `spec.md` stays the contract and `plan.md` and `tasks.md` are disposable derivations. |
| Kiro [specs](https://kiro.dev/docs/specs/) and [plan mode](https://kiro.dev/docs/specs/plan.md) | **Vendor guidance:** Feature specs persist requirements, design and tasks in `.kiro/specs/`; plan mode keeps its plan in conversation context and generates no formal documents. |
| [Codex ExecPlan](https://developers.openai.com/cookbook/articles/codex_exec_plans) | **Vendor guidance:** An archived recipe describes a self-contained living plan with mandatory progress, surprises, decision-log and retrospective sections, from which work can restart; it is not a current product mandate. |
| [Cline Memory Bank](https://docs.cline.bot/best-practices/memory-bank) | **Vendor guidance:** Persistent project context sits alongside active context and progress; community instructions direct the agent to read and update it. |
| [Claude Code plan mode](https://code.claude.com/docs/en/permission-modes.md) | **Vendor guidance:** Read-only and conversation-scoped; the documentation names no durable plan-file location. |

## Failure modes

**Judgment:** Plans that restate architecture create stale competing copies; architecture documents filled with rollout steps or file inventories become difficult to maintain. Do not archive completed plans inside the architecture tree or let decisions disappear with a discarded plan. Preserve authority and fallback in summaries, and record only rejected options with consequences beyond the current change.

## Gaps and uncertainty

The sources describe varied practices, not a proven best lifecycle. OpenAI's internal plan files are not public, and its active/completed convention differs from the public ExecPlan recipe. No documented Claude Code plan-file path is not proof that none exists. Google's reviewer guidance is a 2022 snapshot; Diátaxis and C4 are living sites without versions. No cited study measures link-versus-inline constraint delivery for small models. The OpenAI, Spec Kit, Kiro plan-mode and Codex ExecPlan pages were checked against their text; the other sources are reviewer-reported and not rechecked; see [sources](sources.md).
