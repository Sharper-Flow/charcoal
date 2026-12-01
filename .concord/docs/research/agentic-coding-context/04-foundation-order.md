# Foundation order: settle constraints before they invalidate work

**Judgment:** Use dependency order, not a fixed document sequence. Settle a constraint before the first decision it can invalidate. Keep reversible discovery open; spend more care on choices that are expensive to reverse.

## Build the minimum foundation

The following order is **Judgment**. Each item names what must be known and what depends on it; two items can be refined together.

1. **Product intent and hard constraints.** Name users, outcome, v1 exclusions and binding limits on deployment, data, reliability, latency, cost and integrations. Mark uncertain estimates. These constrain slice selection. [Shape Up's pitch](https://basecamp.com/shapeup/1.5-chapter-06) includes problem, appetite and no-gos; [arc42](https://arc42.org/overview/) separates constraints from quality requirements.
2. **Behavior and domain meaning.** Give acceptance examples for each slice, terms, valid state transitions and invariants. Refine meaning and behavior together. Contracts and tests depend on this shared meaning. [The DDD Reference](https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf) describes a shared language within a bounded context, not a single enterprise-wide vocabulary. [SWE-bench Pro](https://arxiv.org/html/2509.16941v2) supports revealing real contracts, not prescribing private internals.
3. **Ownership and shared contracts.** Identify the authoritative writer, consumers and guarantees for errors, consistency and compatibility. Stabilize the public seam before other teams rely on it, not every private schema. [Design by Contract](https://se.inf.ethz.ch/~meyer/publications/computer/contract.pdf) describes obligations at interfaces; [DORA](https://dora.dev/capabilities/loosely-coupled-architecture/) relates loose coupling to independent change.
4. **Implementation and executable proof.** Build a walking skeleton, state exact setup and check commands, and exercise the promised behavior. Bootstrap the check loop early enough to guide development. [OpenAI's harness account](https://openai.com/index/harness-engineering/) describes executable feedback and a repository knowledge system.
5. **Operational readiness and decision records.** Before the relevant release, identify the owner, detection, rollout and tested recovery. Write an ADR when a consequential decision is made, not a collection of hypothetical decisions at kickoff. [Nygard](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions) argues against deciding everything at the start and warns that large documents go stale.

## Constraints that jump the queue

Some constraints shape the first slice itself. These are counterexamples to a rigid “build first, decide later” rule.

- **Persistent customer data:** decide retention, deletion and an undelete path before schema or API decisions make recovery impossible. [Google SRE](https://sre.google/sre-book/data-integrity/) describes soft deletion and an undeletion interface, and reports that most account-hijack deletion incidents surface within 60 days. A project with no persistent customer data does not need this design before its first slice.
- **Shared data ownership:** identify the writer and owner before schema design when others depend on the data. [LinkedIn](https://www.linkedin.com/blog/engineering/data-management/shifting-left-on-governance-datahub-and-schema-annotations) describes ownership metadata in schemas and failing builds when it is missing; [ODCS](https://datacontract.com/) includes ownership, schema, quality and service levels in data contracts.
- **Live migrations:** rollout mechanics may determine the slice. [GitLab's compatibility guidance](https://docs.gitlab.com/development/multi_version_compatibility/), [downtime guidance](https://docs.gitlab.com/development/database/avoiding_downtime_in_migrations/) and [migration style guide](https://docs.gitlab.com/development/migration_style_guide/) describe expand, migrate and contract, staged column removal, flags and post-deploy migrations. **Judgment:** do not import a multi-release ritual into a repository with no users; avoid destructive changes in the same release as their dependents when compatibility requires staging.
- **Security boundaries:** establish subject, resource, tenant boundary, authorization enforcement and secret or regulated data before the data model makes them difficult to change. Perform threat modeling appropriate to each slice; [Microsoft SDL](https://learn.microsoft.com/en-us/azure/security/develop/secure-design) and its [threat-modeling guidance](https://www.microsoft.com/en-us/securityengineering/sdl/threatmodeling) explain secure design. **Judgment:** tenancy can be particularly expensive to retrofit.
- **External integrations:** service limits and launch dependencies can define what a viable slice is. [Google's launch checklist](https://sre.google/sre-book/launch-checklist/) prompts teams to identify operational dependencies before launch.

[AWS](https://aws.amazon.com/blogs/enterprise-strategy/mental-models-for-your-digital-transformation/) distinguishes hard-to-reverse one-way doors from reversible two-way doors; its [Well-Architected guidance](https://docs.aws.amazon.com/wellarchitected/latest/framework/ops_priorities_eval_tradeoffs.html) recommends assessing trade-offs. **Judgment:** storage engine, tenancy, authorization model and public API can be one-way doors in a particular project, not universal one-way doors.

A walking skeleton is not a disposable prototype. [Cockburn's account](https://codeclimate.com/legacy/kickstart-your-next-project-with-a-walking-skeleton) describes tested production code linking the main components; [Fowler](https://martinfowler.com/articles/programs-in-product-mode.html) discusses software in product mode. Use a disposable experiment to resolve uncertainty; use a skeleton to prove integration for the intended product.

## Gates that earn their cost

**Judgment:** Apply a gate when the next decision depends on its evidence, not as a mandatory document chain.

- **Before delivery commitment or expensive design:** outcome, scope and binding constraints; leave reversible discovery open.
- **Before implementing a slice:** acceptance examples and resolved behavior-changing ambiguity. [Ambig-SWE](https://arxiv.org/html/2502.13069v3#S4.T2) shows agents can miss the need to clarify.
- **Before others build on a shared seam:** owner, guarantees and compatibility.
- **Before merge:** executable evidence for affected behavior.
- **Before production:** operational ownership and recovery where failure warrants it. See [Microsoft SDL](https://learn.microsoft.com/en-us/azure/security/develop/secure-design), the [SRE launch checklist](https://sre.google/sre-book/launch-checklist/) and [SRE workbook service-level objectives](https://sre.google/workbook/how-sre-relates/).

Do not require every change to traverse requirements, design and tasks approvals in that order. [Kiro](https://kiro.dev/docs/specs/feature-specs/) offers requirements-first and [design-first](https://kiro.dev/docs/specs/feature-specs/tech-design-first/) paths. [Field research](https://arxiv.org/abs/2608.25202v5) reports added planning and review costs alongside perceived reliability gains.

Defer speculative service splits, generic abstractions, exhaustive diagrams, a master implementation plan and future-phase specs. [C4](https://c4model.com/diagrams) recommends only diagram levels that add value; [Shape Up](https://basecamp.com/shapeup/3.2-chapter-11) describes vertical integration. Give weaker models smaller slices, a concrete neighboring example and faster feedback; stronger models may explore more without relaxing acceptance.

At project start, decide whether personal or regulated data is in scope, whether the first path becomes production code, which choices are hard to reverse, and whether a one-team project needs an ownership map. These are project decisions, not findings of a benchmark.

## Gaps and uncertainty

The sequence and gates are synthesis, not a controlled comparison. The examples have different operational contexts; no single migration cadence applies to all products. The inaccessible Google SRE Workbook data-ownership chapter was not used as evidence. See [sources](sources.md).
