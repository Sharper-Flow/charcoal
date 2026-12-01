# Planning decisions: settle intent before the plan depends on it

**Judgment:** Before an agent plans, the people who own the intent must settle success, interpretation, scope and appetite, acceptable quality and risk, escalation boundaries, and operational ownership. An agent can investigate facts and propose options; it cannot supply missing preferences or accept risk on a person's behalf. Settle each decision before the plan relies on it, not every detail before any exploration.

## Decisions the user and team own

The order is **Judgment**, ranked by likely downstream rework cost, not by a measured frequency. Product owner and senior engineer describe responsibilities, not universal job titles; a team may assign them differently.

1. **Success and proof.** The product owner defines the outcome and who benefits. The senior engineer turns that outcome into executable checks; the agent can propose examples and commands for review. **Measured:** [HumanEvalComm](https://arxiv.org/abs/2406.00215) reports that, across 762 ambiguous tasks, more than 60% of responses generated code instead of asking, and incomplete instructions had the worst pass rates. **Vendor guidance:** [Codex best practices](https://developers.openai.com/codex/learn/best-practices/) call for a goal and an explicit “Done when.”

2. **Intended interpretation and outcome.** The intent owner resolves material ambiguity. The senior engineer and agent investigate repository facts and feasibility; the agent can frame alternatives, but should not invent a preference. **Measured:** [Learning to Ask](https://aclanthology.org/2025.emnlp-main.1104/) reports that 56% of 1,000 real queries lacked key information, leaving agents to fill gaps arbitrarily. **Vendor guidance:** The [Codex plan template](https://github.com/openai/codex/blob/main/codex-rs/collaboration-mode-templates/templates/plan.md) separates discoverable facts from preferences and trade-offs and defers planning while high-impact ambiguity remains.

3. **Exclusions and appetite.** The product owner sets the time or resource budget and no-gos. The senior engineer advises on fit and cuts; the agent may suggest smaller slices within those boundaries. **Practitioner:** Shape Up treats [appetite](https://basecamp.com/shapeup/1.2-chapter-03) and [no-gos](https://basecamp.com/shapeup/1.5-chapter-06) as inputs to shaping work, not a promise that every possible feature fits.

4. **Acceptable quality and risk.** The product owner ranks user-visible qualities and accepts applicable risk; the senior engineer proposes measurable thresholds and explains trade-offs. The agent may surface missing latency, reliability, security, privacy, compliance or observability constraints before architecture depends on them. **Measured:** [Eckhardt et al.](https://www.computer.org/csdl/proceedings-article/re/2016/4121a046/12OmNxH9XfB) report 68% of industrial performance requirements were incomplete, including context, load, measurement or timing. **Vendor guidance:** [Google Cloud](https://cloud.google.com/docs/cloud-approach-to-change) calls for business, technical, cost and maintenance requirements and senior reliability and security review for major changes.

5. **Escalation and approvals.** The team sets approval boundaries. The senior engineer identifies choices that are hard to reverse, such as data migrations, public interfaces or vendor lock-in; their reversibility depends on context. The agent may propose options and decide reversible details within its authority. **Vendor guidance:** [AWS](https://docs.aws.amazon.com/wellarchitected/latest/operational-excellence-pillar/ops_priorities_eval_tradeoffs.html) recommends evaluating operational trade-offs. See [foundation order](04-foundation-order.md) for decision dependencies and one-way doors.

6. **Operational ownership and exit.** The maintenance owner and accountable team decide who operates the change, how rollout and monitoring work, which measures indicate success, and when to stop or roll back. The agent can draft a plan but cannot choose the team's risk tolerance or accept its operational burden. **Vendor guidance:** [Google's ADR overview](https://docs.cloud.google.com/architecture/architecture-decision-records) describes recording architectural decisions; the [Codex plan template](https://github.com/openai/codex/blob/main/codex-rs/collaboration-mode-templates/templates/plan.md) includes rollout and monitoring.

## Details commonly missed

Frequency evidence is strongest for quality requirements. The remaining order is **Judgment**, a risk ranking rather than a measured omission ranking.

1. **Quality requirements that need numbers.** **Observational:** In [Robiolo et al.](https://arxiv.org/abs/1909.12716), 398 responses showed that maintainability, reliability, usability and performance were each documented by no more than 22% of respondents who considered the quality important. **Judgment:** Missing workload, thresholds or measurement methods can force architecture or infrastructure rework.

2. **Failure and alternate states.** Consider empty and loading states, permission denial, partial failure, rate limits, conflicts and recovery. **Vendor guidance:** The [Spec Kit checklist](https://github.com/github/spec-kit/blob/main/templates/commands/clarify.md) scans for alternate and failure states, accessibility and localization. **Judgment:** Omissions cost more when they affect core journeys or authorization.

3. **Existing data and external consumers.** Identify migrations, compatibility, import and export, API consumers and deprecation of old paths. **Vendor guidance:** [Spec Kit](https://github.com/github/spec-kit/blob/main/templates/commands/clarify.md) prompts for data lifecycle and integrations; the [Codex plan template](https://github.com/openai/codex/blob/main/codex-rs/collaboration-mode-templates/templates/plan.md) includes migration and compatibility. **Judgment:** A locally correct change can still break users or systems outside the implementation scope.

4. **Operational limits and stop conditions.** Name applicable cost ceilings, observability, rollout, rollback and kill criteria. **Vendor guidance:** [Spec Kit](https://github.com/github/spec-kit/blob/main/templates/commands/clarify.md) prompts for cost trade-offs, observability and completion signals. **Measured:** [MAST](https://arxiv.org/abs/2503.13657) identifies missed termination conditions and incomplete verification among multi-agent failures. Those agent failures do not measure the frequency of missing production rollout plans. See [multi-agent failures](18-multi-agent-failures.md) for the taxonomy and study limits.

5. **Accessibility, localization and abuse cases.** **Judgment:** Ask explicitly whether each applies and what constraints follow; do not assume that every task has the same requirements. The cited evidence does not quantify their omission frequency.

See [communicating with agents](02-communicating-with-agents.md) for additional items a senior engineer must state when an agent does not ask.

## A compact decision record

**Judgment:** Use this list as a recommendation, not a research finding. Record decisions and unresolved assumptions alongside the requirements; omit fields that do not apply. It complements the [elicitation loop and spec skeleton](11-elicitation-methods.md), rather than replacing either.

- Goal / affected users:
- Success measures and runnable checks:
- In scope / no-gos:
- Quality targets, cost ceiling, and risk limits:
- Existing data, consumers, migration, and deprecation:
- Rollout, monitoring, rollback, and stop conditions:
- Decided by the user/team:
- Agent may decide; report rationale:
- Ask before deciding:
- Assumptions to verify:

**Vendor guidance:** The [Codex plan template](https://github.com/openai/codex/blob/main/codex-rs/collaboration-mode-templates/templates/plan.md) and [Kiro specs](https://kiro.dev/docs/specs/) converge on explicit intent, constraints, assumptions and review before implementation; they do not establish a universal format. Use the [research and elicitation loop](08-research-and-elicitation-loops.md) to inspect, ask and revise as evidence changes.

## Gaps and uncertainty

No cited study ranks product-owner decisions by frequency or assigns decision rights by job title. The ordering is judgment, using requirements and agent-failure studies as proxies; rework cost depends on context. A joint Ameller–Eckhardt paper could not be identified, so this review uses separate sources only. Vendor documentation changes over time. [MAST](18-multi-agent-failures.md) was read from its primary text; the other findings are reviewer-reported and not rechecked against their sources. See [sources](sources.md).
