# Standing agent rules: prevent costly failures, enforce hard limits

**Judgment:** Write down a few concrete rules that prevent costly, unsafe or hard-to-detect failures. Enforce what must not slip. [Anthropic](https://code.claude.com/docs/en/best-practices) says `CLAUDE.md` instructions are non-deterministic, while hooks and permission rules apply regardless of the model's choice. Prose is not a guarantee.

## Rules worth stating

This ranking is **Judgment**. Each rule names an enforcement mode because a prompt alone cannot provide the same guarantee as a mechanism.

1. **Scope and safety guardrails.** State “do not refactor unrelated code or files,” protect secrets, and name restrictions on destructive data changes and migrations. **Measured:** [Zhang et al.](https://arxiv.org/abs/2604.11088) found that removing “do not refactor unrelated code” cut pass rates by 20 points, the only individually significant rule in their ablation (p = 0.016), though it would not survive strict multiple-comparison correction. Every individually beneficial rule was a negative constraint. The same study found random rules helped as much as curated ones (both +13.8 points), which the authors read as context priming rather than rule content. All runs used Claude Code with Opus 4.6 on 58 Python SWE-bench Verified tasks, and the authors scope their claims to that configuration. **Enforce** secret access, protected paths and irreversible operations with permissions, hooks or CI; prose explains exceptions. No cited controlled comparison measures enforcement against prose.
2. **Verification and honest completion.** Name actual check commands; require observed results and gaps before a completion claim. [Codex](https://developers.openai.com/codex/agent-configuration/agents-md) recommends command-shaped instructions and reserving formatting and lint for CI. [Aider](https://aider.chat/docs/llms.html) reports less capable models can fail an edit protocol despite returning code. **Enforce** repeatable checks through CI or hooks; review whether reported results match observed evidence.
3. **Do not weaken tests to get a pass.** Tell the agent not to delete, skip or weaken a failing test merely to make checks pass. **Judgment:** doing so can conceal the defect instead of fixing it. **Enforce** through review and CI; neither automatically proves a test remains meaningful.
4. **Project-specific boundaries and gotchas.** State a module boundary when code or tests actually enforce or depend on it. Name a path or canonical example; explain unusual error handling, logging, migration and compatibility only when nearby code does not make the constraint clear. [Claude memory](https://code.claude.com/docs/en/memory) recommends focused instructions. **Enforce** boundaries with tests or lint; put subsystem rules in path-scoped files or skills. [Architecture documentation](06-architecture-documentation.md) discusses an observational study where 18% of sampled dependency rules were already broken when written.
5. **Workflow rules with material consequences.** Name approval, commit and PR constraints that differ from defaults. “Ask before adding a production dependency” is more actionable than “be careful with dependencies.” **Enforce** approvals mechanically where possible.

## Rules not worth stating

This order is **Judgment**, not a universal model ranking.

1. **Generic best practices.** “Use SOLID,” “write clean code,” “be careful” and “handle edge cases” lack a decision boundary. **Measured:** [Zhang et al.](https://arxiv.org/abs/2604.11088) found several positive directives, including “follow code style” and “handle edge cases,” hurt in per-rule ablations. None of those harmful effects was individually significant, and all are specific to their setup.
2. **Rules already enforced by tooling.** Repeating linter output wastes standing context and risks a stale copy. A command that tells an agent how to run the check locally remains useful. The check, not the prose, enforces the constraint.
3. **Language idioms and visible patterns.** An agent can usually inspect adjacent code. Link a canonical example when the wrong choice would matter.
4. **Aspirational architecture, long prohibition lists, personas and repeated emphasis.** Verify a rule against actual code before calling it current. Evidence on instruction count conflicts: [Zhang et al.](https://arxiv.org/abs/2604.11088) saw no degradation up to 50 rules for Opus 4.6, while [VeyraBench](https://arxiv.org/abs/2607.19257) reports perfect-response rates falling to zero by 80 instructions across tested models on synthetic tasks. Different tasks and models do not establish a universal cutoff. [Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/system-prompts) warns all-caps emphasis may cause over-application for current Claude models; do not generalize that result across vendors.

See [communication habits](02-communicating-with-agents.md) for task-level overlap, [repository structure](05-repository-structure.md) for placement, and [architecture documentation](06-architecture-documentation.md) for aspirational dependency rules.

## Adapt the rules for smaller models

Evidence specific to local 7–35B coding models is thin. [IFScale](https://arxiv.org/abs/2507.11538) reports faster instruction-count degradation for Llama 4 Scout, but did not test coding agents. [Mistral](https://mistral.ai/news/devstral) reports that 24B Devstral beat much larger models under the same scaffold; tool fit matters, but that result does not show that adding instructions helps.

**Judgment:** Use fewer, higher-priority rules. Keep each concrete and local. Give a short checklist and one canonical example; let scripts and hooks perform mechanical work. Name stop conditions. Load subsystem procedures on demand rather than adding every exception to the root. [Anthropic](https://code.claude.com/docs/en/memory) and [Codex](https://developers.openai.com/codex/agent-configuration/agents-md) document scoped instruction mechanisms, whose exact behavior depends on the client.

### Starting point to adapt

This block is a starting point, not a tested artifact:

```text
1. Change only what the request requires.
2. Do not refactor unrelated code or files.
3. Follow the nearest existing example for the affected module.
4. Do not read, print, or commit secrets.
5. Do not make destructive data or migration changes without approval.
6. Ask before adding a production dependency.
7. Do not delete, skip, or weaken a failing test to make checks pass.
8. Run the relevant project checks before claiming completion.
9. If a check fails, report the command and result; do not hide it.
10. If scope, safety, or required approval is unclear, stop and ask.
11. Use the project's documented error-handling and logging pattern.
12. Do not claim a check passed unless you observed its result.
```

When adopting this block, replace rule 8 with the project's actual command and rule 11 with a named example file.

## Gaps and uncertainty

No cited study compares these rules on local 7–35B coding models or tests the same rule as prose, a hook and a path-scoped instruction. Polarity evidence comes from one frontier-model setup, and only one rule reached individual significance there. Instruction-count studies differ in tasks and models, so neither yields a universal rule budget. See [sources](sources.md).
