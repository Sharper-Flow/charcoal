# Agentic coding context: research index

**Judgment:** Give coding agents explicit outcomes, binding constraints and fast executable feedback, not a larger general-purpose prompt. Keep always-loaded instructions short and move reference material to places an agent can load when needed. Settle decisions before they can invalidate work, but leave reversible implementation choices open. Evidence is mixed and often comes from frontier models or existing repositories; this synthesis is not a measured recipe for every model. This review is current as of November 2026.

## Questions and reading guide

### Working with agents

- [Task briefs](01-task-briefs.md): Which details most improve an implementation assignment, and what can be left out?
- [Communicating with agents](02-communicating-with-agents.md): What should a user say, what habits distract, and what will an agent fail to ask?
- [Research and elicitation loops](08-research-and-elicitation-loops.md): When should an agent inspect, ask, research and implement?
- [Elicitation methods](11-elicitation-methods.md): Which interviewing skills and loops build good requirements and acceptance criteria?
- [Session compaction](16-session-compaction.md): What must survive when an agent's context is summarised, and in what form?
- [Multi-agent failures](18-multi-agent-failures.md): How do planner and implementer agent systems fail, and what prevents it?

### Planning and requirements

- [Planning decisions](07-planning-decisions.md): What must the user decide before an agent plans, and what gets missed?
- [Foundation order](04-foundation-order.md): Which constraints must precede which decisions, and which gates earn their cost?
- [Greenfield context](03-greenfield-context.md): What does a new project need before an agent starts, and what can wait?

### Repository and architecture

- [Repository structure](05-repository-structure.md): Where should instructions, skills, tools, contracts and reference material live?
- [Architecture documentation](06-architecture-documentation.md): What helps an agent change a system safely, and when should writing stop?
- [Constraints by role](12-constraints-by-role.md): Which constraints should planning agents weigh, and which must implementation agents see at the point of change?
- [Plans versus durable docs](14-plans-versus-durable-docs.md): What belongs only in an implementation plan, and what belongs in the repository's architecture docs?
- [Context quality (CAFE(S))](17-context-quality-cafes.md): How do you judge whether the context handed to an agent is fit for the task?

### Rules and tooling

- [Agent rules](09-agent-rules.md): Which standing rules prevent costly failures, and which waste attention?
- [Agent tooling](10-agent-tooling.md): Which tools improve agent results, and which must the harness force?
- [Static checks](13-static-checks.md): How should type, lint, formatting and architecture checks give agents useful feedback?
- [Test strategy](15-test-strategy.md): Where should test requirements live, who writes which tests, and which methods fit agent teams?

- [Sources](sources.md): Source scope and verification status.

## Evidence strength

- **Measured:** controlled study or benchmark with numbers. Results apply to the tested population and setup.
- **Observational:** mining study or case study; associations do not establish causation.
- **Vendor guidance:** a product maker's guidance or experience, not an independent experiment.
- **Practitioner:** a named practitioner's experience or advice.
- **Judgment:** synthesis or recommendation not directly tested by the cited source.

## Cross-cutting principles

1. State what must be true and how to prove it; prescribe how only when the choice carries a real constraint.
2. Executable checks beat prose: enforce must-hold rules in CI, contract tests, hooks or permissions; prose explains why.
3. Give a weaker model less to guess, not more to read: one slice, one concrete example, one runnable check.
4. Always-loaded context should be a short map; detail loads on demand.
5. Supply what the repository cannot tell the agent: intent, invariants, consumers, failed attempts and risk boundaries.
6. Settle a constraint before the first decision it can invalidate: distinguish hard-to-reverse decisions from reversible ones, rather than using a fixed stage.
7. Remove history, duplicates and stale or aspirational rules; they mislead agents that treat text as true.
8. Draft requirements before coding and fold every answer back into them; a better question does not guarantee a better specification.
9. Harness beats instruction: run checks, formatting and required questions automatically instead of relying on the model to remember them.

## Gaps and uncertainty

This is a synthesis of reviewer-gathered research, not a systematic review. The [source register](sources.md) marks which sources were checked against their primary text and which remain reviewer-reported. It also records unavailable sources and client-specific uncertainties. None of the recommendations establishes a universal prompt length or model-independent performance gain.
