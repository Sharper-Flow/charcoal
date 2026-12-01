# Constraints by role: design drivers and local obligations

**Judgment:** An architecture agent needs enough constraints to choose among viable designs; an implementation agent needs the selected design's local obligations, exceptions and checks at the point of change. Passing the same long list to both obscures the different decisions each makes. Settle constraints before decisions depend on them; [foundation order](04-foundation-order.md) explains the sequence.

## Planner and architect constraints

This order is **Judgment**, based on the potential cost of designing around an unstated constraint. The methods cited support identifying constraints; their impact on agents is an application, not a measured ranking.

1. **Measurable quality scenarios.** Name the source, stimulus, environment, artifact, response and measure. **Practitioner:** [arc42](https://docs.arc42.org/section-10/) describes specific, measurable quality scenarios as acceptance criteria; [SEI's Quality Attribute Workshop](https://www.sei.cmu.edu/library/quality-attribute-workshops-qaws-third-edition/) uses scenarios to elicit quality attributes. **Judgment:** For example, under normal load, when a user submits a valid reservation, the reservation service confirms it within two seconds for 95% of requests. This is an illustrative threshold, not a recommendation. See [planning decisions](07-planning-decisions.md) for ownership of quality targets.

2. **Data ownership and consistency.** Identify the system of record, transaction boundaries, allowed staleness, invariants and partial-failure behavior. **Practitioner:** The [Google SRE book](https://sre.google/sre-book/table-of-contents/) covers related distributed-system and data-integrity concerns in chapters 22 and 26. **Judgment:** These constraints narrow viable designs before data flows or storage boundaries harden.

3. **Security, tenancy and compliance.** Name protected assets, actors, isolation boundaries, applicable rules and residency regions when relevant. **Vendor guidance:** The [AWS framework](https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html) provides security and reliability pillars. **Judgment:** A planner should surface these boundaries before choosing a design; no cited source establishes agent-specific effects for this item.

4. **Runtime, integration and organizational topology.** Name deployment targets, network and rate limits, external service-level agreements and owning teams. **Vendor guidance:** The [AWS framework](https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html) covers operational and reliability concerns. **Judgment:** Team boundaries can shape viable interfaces and coordination; a Conway-style effect here is an inference, not an agent experiment.

5. **Compatibility, migration, reversibility and budget.** Identify supported clients and versions, migration stages, rollback and spending limits. **Vendor guidance:** [Prisma](https://www.prisma.io/dataguide/types/relational/expand-and-contract-pattern) describes expand-and-contract migration; [AWS](https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html) includes a cost pillar. **Judgment:** The planner must compare feasible paths against these limits rather than assume every change is reversible.

**Judgment:** Architecture research gives reasons to make constraints explicit rather than request “a good architecture.” [Dhar et al.](https://arxiv.org/abs/2403.01709) study LLM-generated design decisions; [Su et al.](https://arxiv.org/abs/2602.07609) study ADR violation detection across 980 ADRs and 109 repositories. [Cervantes et al.](https://arxiv.org/abs/2506.22688), a 2025 preprint, describe LLM-assisted Attribute-Driven Design with structured iteration and human review. These studies do not prove one constraint list transfers to every agent or system.

## Implementation-agent constraints

The order and presentation advice are **Judgment**. Each obligation needs an enforcement mechanism where practical; prose explains purpose, scope and exceptions.

1. **Touched-module contracts and invariants.** Put preconditions, postconditions, ownership and forbidden behavior beside the code or in the task, with a test or property. **Measured:** [Onagh and Nayebi](https://arxiv.org/abs/2611.20195) report fewer hidden-test failures and invariant violations with explicit obligations; [elicitation methods](11-elicitation-methods.md) gives the failure figure. Prose states intent; executable tests exercise it.

2. **Layering, dependencies and reuse.** Name allowed and forbidden dependencies at the affected boundary and enforce them in CI where possible. [ArchUnit](https://www.archunit.org/userguide/html/000_Index.html), [import-linter](https://import-linter.readthedocs.io/en/stable/contract_types/) and [dependency-cruiser](https://github.com/sverweij/dependency-cruiser/blob/main/doc/cli.md) document ways to express dependency rules. **Observational:** [Li et al.](https://arxiv.org/abs/2603.26664) report agent PRs rejected for ignoring conventions or duplicating existing functionality despite functional correctness. [Architecture documentation](06-architecture-documentation.md) describes dependency rules already broken when written: verify a rule before calling it current.

3. **Failure semantics.** At the affected operation, state which errors can be retried, what must be idempotent, what is atomic and the consistency level. Prose conveys intent; targeted tests or runtime controls check it. **Practitioner:** [Google SRE](https://sre.google/sre-book/addressing-cascading-failures/) explains how retries can amplify overload. **Vendor guidance:** [Stripe](https://docs.stripe.com/api/idempotent_requests) documents API-specific idempotency semantics; do not assume all APIs behave alike.

4. **Security, compatibility, migration and hot-path budgets.** Present authorization and validation boundaries, compatibility promises, migration order and measurable thresholds beside the change. Enforce them through suitable checks where available; assign explicit review obligations otherwise. **Vendor guidance:** [Pact can-i-deploy](https://docs.pact.io/pact_broker/can_i_deploy) checks deployment compatibility for its supported contracts.

5. **Write set and ownership.** State files or areas in scope, exclusions, the owner of unresolved decisions and an authorized fallback. Use permissions for hard boundaries where available; prose alone cannot enforce them. **Measured:** [Sun et al.](https://arxiv.org/abs/2608.24569) report that constraint summaries can retain a blocker's topic while losing its binding force unless status, authority, fallback and owner survive compression.

**Measured:** [DevIntent](https://arxiv.org/abs/2608.07614) reports substantial hidden-constraint violations among solutions passing stated tests. [Irion et al.](https://arxiv.org/abs/2605.04973) report tools lack awareness of infrastructure and organizational constraints. **Judgment:** Functional tests alone do not prove intent adherence; keep a separate architecture or compliance check. See [agent rules](09-agent-rules.md) for prose versus enforcement and [agent tooling](10-agent-tooling.md) for check wiring.

## Role contrast

| | Planner / architect | Implementation agent |
| --- | --- | --- |
| Decision | Which design and migration path meet the goal? | How can this bounded change preserve the chosen design? |
| Needs | Cross-system drivers, trade-offs, constraints, options and unresolved decisions. | Local contracts, invariants, allowed dependencies, failure semantics and write set. |
| Representation | Measurable scenarios; decisions with rationale and consequences. | Short point-of-change obligations linked to executable checks. |
| Should not receive by default | Premature module-level prescriptions. | The whole architecture debate or irrelevant global principles. |

## Planner-to-implementer handoff

**Judgment:** This recommended handoff adapts the [task brief template](01-task-briefs.md); omit inapplicable fields rather than filling them with assumptions.

```text
Outcome: [observable behavior/change]
Decision: [chosen design and why]
Binding constraints: [must / must not; status and authority]
Quality scenarios: [stimulus, conditions, response, measure]
Ownership: [system of record, module/team owner]
Contracts: [interfaces, invariants, compatibility]
Failure semantics: [transaction, retry, idempotency, concurrency]
Migration/rollback: [ordered steps and stop conditions]
Write set: [files/areas in scope; explicit exclusions]
Acceptance: [tests, architecture checks, reviewer/owner for unchecked items]
```

## Smaller models and failure modes

**Judgment:** Give smaller and non-frontier models shorter, ranked, local instructions. Do not rely on them to reconcile many competing rules; preserve exact must/must-not wording, status, fallback and owner, and place checks near the edit. **Measured:** [Tsuchida et al.](https://arxiv.org/abs/2611.04367) report policy compliance varying by model and harness, with weaker models more sensitive to wording. [Zhao et al.](https://arxiv.org/abs/2610.32131) report substantial harness-dependent differences for lightweight models.

**Judgment:** Avoid “fast,” “secure” or “scalable” without a threshold; a design prescription without its driver; and inferred constraints presented as facts. Do not bury implementation obligations in a planning document the implementer never sees, use one large context file as the only enforcement, or treat agent-authored tests as independent proof.

## Gaps and uncertainty

Little direct comparative evidence tests planner versus implementer constraint sets. “Soliman & Keim 2025” was not verified; the specific “Yu et al. 2026” and “Zhu et al. 2026” claims cited secondarily elsewhere were not located under those author/year combinations. Evidence on tenancy, residency, reversibility and small-model architecture planning is thin. Percentages are not production forecasts. Except for Onagh and Nayebi, the findings here are reviewer-reported and not rechecked against their sources; see [sources](sources.md).
