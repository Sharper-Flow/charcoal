# Task briefs: make the outcome and proof explicit

**Judgment:** If only two details improve, state the expected behavior and give a runnable check. A capable agent can discover much of the code, but it cannot reliably infer an unstated contract or know what proof the requester will accept.

## Rank the details by consequence

The ranking is **Judgment**, not a controlled comparison of individual brief fields.

1. **Observable acceptance and binding interfaces.** Say what happens for a normal case and a consequential edge case, what must remain unchanged, and which callers rely on exact shapes, signatures or errors. **Measured:** [SWE-bench Pro v2, table 3](https://arxiv.org/html/2509.16941v2) reports resolution rising from 8.4% to 25.9% for GPT-5 (high) and 8.2% to 22.7% for Opus 4.1 after requirements and interface details were added. These are frontier models; the additions were bundled, and some gain reflects tests expecting particular signatures. The result does not show that every internal signature belongs in a brief.
2. **Runnable verification and a minimal reproduction.** Supply the command, working directory, fixture and expected result. For a defect, establish the failure before the fix and the pass after it; a lint-only check does not exercise behavior. **Vendor guidance:** [SWE-bench Verified](https://openai.com/index/introducing-swe-bench-verified/) describes benchmark tests that demand behavior absent from issue descriptions. **Vendor guidance:** [Anthropic's Haiku 5.5 guide](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-haiku-5-5) reports that explicit verification increased checking and performance at a token cost.
3. **One bounded outcome.** Name real non-goals and write limits, and split work into independently checkable slices. A suggested starting file is not a write limit. [GitHub's Copilot guidance](https://docs.github.com/en/copilot/tutorials/cloud-agent/get-the-best-results) recommends clear, scoped tasks. **Measured:** [SWE-bench Pro](https://arxiv.org/html/2509.16941v2) reports a widening gap between smaller and frontier models beyond three changed files. **Judgment:** reduce cross-file coordination for weaker models; that result does not establish a hard file cap.
4. **A starting point and settled decisions.** Link a representative implementation or test and label it either “required pattern” or “example.” State why any required pattern matters. [Devin's guidance](https://docs.devin.ai/essential-guidelines/instructing-devin-effectively.md) recommends useful context; [Amp's prompting guide](https://ampcode.com/docs/prompting) asks for the files and commands the requester already knows, and notes that models can find relevant files on their own.
5. **Non-obvious setup and stop conditions.** Name required runtime, services and setup, when the agent can proceed, when it must escalate, and what it should return if blocked. Setup rises to the top if no check can run without it. **Vendor guidance:** [Anthropic's Haiku guide](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-haiku-5-5) reports early handbacks under long system prompts at low effort.

Resolve contradictions before dispatch: [Claude Code's memory documentation](https://code.claude.com/docs/en/memory) warns that Claude may choose arbitrarily between conflicting instructions. Keep binding decisions in the assignment; link supporting reference. [Anthropic's context-engineering guidance](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) recommends a few representative examples rather than an exhaustive list.

## Omit low-value detail

The order below runs from least useful upward and is **Judgment**. A detail can still matter in a particular task. [Communicating with agents](02-communicating-with-agents.md#habits-with-little-or-negative-value) holds the evidence on personas, politeness, stale history and conflicting rules.

1. **Persona and tone filler.** A prestige persona adds little; a role that changes authority, such as “review only; do not edit,” is different. [Anthropic's prompting guidance](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) treats roles as task context, not a substitute for instructions.
2. **Project history and abandoned alternatives.** History can give obsolete paths authority. Keep the one fact that still constrains the work. [Cognition's account of multi-agent context](https://cognition.ai/blog/dont-build-multi-agents) discusses the cost of losing or mishandling useful context.
3. **Restated, enforced standards.** Link the rule and name its check instead of duplicating it; a stale copy can conflict with the check. [Codex's AGENTS.md guide](https://developers.openai.com/codex/guides/agents-md) recommends instructions that help agents navigate actual work.
4. **Discoverable inventories.** A list of every file can anchor attention on the wrong place. **Measured:** [Gloaguen et al.](https://arxiv.org/html/2602.11988v3) found that repository overviews did not speed discovery of relevant files in their tasks.
5. **Obvious mechanics and generic motivation.** Keep a sequence when order matters, and keep a one-line rationale when it decides a trade-off. Do not dictate each obvious edit.

## A reusable brief

```text
Outcome: Change X so Y happens; preserve Z.
Acceptance: Given A, observe B; on failure C, observe D.
Scope: May change X; do not change Y. Start at path:symbol.
       Follow pattern P because R. [Mark P as required or illustrative.]
Verify: From directory D, run command C with fixture F; expect R.
Stop/report: Escalate if X; return changed paths, check results and gaps.
```

Replace each placeholder with an actual condition. In particular, distinguish an empty result from an error if callers depend on that distinction. A verification command must be runnable in the stated environment; if a service is unavailable, the handoff should say which evidence is missing rather than claim success.

## Feedback is more than prompt length

**Practitioner:** [Jain's October 2026 harness experiment](https://martinfowler.com/articles/are-harnesses-worth-the-cost.html) reports accepted runs rising from 3/10 to 10/10 for a cost-optimized model, while a frontier model scored 10/10 with or without the harness. The experiment covered one greenfield Java service and added contracts, examples and executable feedback together. **Judgment:** the result supports investing in feedback for the tested setting, not simply writing a longer prompt or attributing the gain to one component.

## Gaps and uncertainty

The ranking is an engineering judgment. SWE-bench Pro combines several changes and tests frontier models; it does not measure each brief element independently. The harness case has ten runs per condition on one service. See [sources](sources.md) for verification status.
