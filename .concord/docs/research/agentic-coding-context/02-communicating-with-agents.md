# Communicating with coding agents

**Judgment:** Tell the agent the user outcome, the evidence for completion and the facts the repository cannot reveal. Separate a requirement from a preference and an instruction to edit from permission to deploy.

## What to convey

This order is **Judgment**, based on the cost of an incorrect assumption.

1. **Goal, reason and done.** Name affected users, what must keep working, and whether the requested output is diagnosis, a proposal or a patch. “Users should keep unsaved edits when their session expires” gives a stronger target than “fix token refresh.” “Users on unstable connections need to resume interrupted uploads” states a goal; “add retries” assumes a solution. [Codex](https://developers.openai.com/codex/learn/best-practices), [Copilot](https://docs.github.com/en/copilot/tutorials/cloud-agent/get-the-best-results) and [Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) recommend clear task context.
2. **A way to check the result.** Give a reproduction, a test or a screen to inspect. Ask for results and what was not verified. **Vendor guidance:** [Anthropic's long-running-agent experiments](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) found even Opus 4.5 marked features done without adequate end-to-end testing. [Willison's red/green advice](https://simonwillison.net/guides/agentic-engineering-patterns/red-green-tdd/) and [working-code account](https://simonwillison.net/2025/dec/18/code-proven-to-work/) distinguish code produced from code exercised.
3. **What the repository cannot tell the agent.** Supply business rules, prior decisions and failed attempts with their outcomes. Label a suspected cause as a suspicion, not a fact. Point to the authoritative log or example. [Claude Code](https://code.claude.com/docs/en/best-practices#tell-claude-what-it-cant-see) explicitly recommends sharing what the agent cannot see. [Aider](https://aider.chat/docs/faq.html#how-do-i-turn-on-the-repository-map) cautions that repository maps can overwhelm weaker models; [Ronacher](https://lucumr.pocoo.org/2025/7/30/things-that-didnt-work/) describes practical failures.
4. **Requirements, preferences and permissions separately.** “Use the existing API” can be a requirement; a preferred library may be negotiable. Permission to edit locally is not permission to push, migrate production data or deploy. Use sandbox, deny rules or branch protection for limits that cannot have exceptions; [Claude Code's guidance](https://code.claude.com/docs/en/best-practices#enforce-the-rules-that-cant-have-exceptions) makes the same distinction between instructions and enforcement.
5. **One verifiable increment.** Split long work at observable boundaries. [METR's revised task-horizon study](https://arxiv.org/html/2503.14499v4) finds reliable task length varies by model and setting; [Aider](https://aider.chat/docs/usage/tips.html) recommends manageable tasks. A horizon is not a guarantee for a particular repository.
6. **Proceed, ask or stop.** Allow reversible local choices with stated assumptions; require escalation for material uncertainty or authority boundaries. For ambiguous work, review a plan or first slice. [Codex](https://developers.openai.com/codex/learn/best-practices#plan-first-for-difficult-tasks), [ClarifyGPT](https://arxiv.org/abs/2310.10996) and [Cursor](https://cursor.com/blog/agent-best-practices#using-plan-mode) discuss planning or clarification.

Put the current goal, evidence, exceptions and handoff in the request. Put recurring commands, gotchas and non-obvious conventions in scoped standing instructions, and prune them; [Claude Code](https://code.claude.com/docs/en/memory#write-effective-instructions) recommends focused instructions.

### Specificity has a boundary

**Measured:** A [small reasoning study](https://arxiv.org/abs/2512.02246) found specificity helped smaller models more, while a [code-generation study](https://arxiv.org/abs/2602.15228) found added specificity did not reliably improve correctness. [Ambiguity experiments](https://arxiv.org/html/2507.20439) found mixed model-size effects. **Judgment:** add details that remove a consequential ambiguity, not detail for its own sake. The studies measure different tasks and should not be averaged into a universal rule.

## Habits with little or negative value

This ordering is **Judgment**, from lowest net value upward.

1. **Conflicting rules and always-on exceptions.** State each trigger and which rule wins. [Copilot CLI](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-custom-instructions) combines instruction files without a general precedence rule. **Measured:** [IFScale](https://arxiv.org/abs/2507.11538) reports declining compliance as requirements accumulate.
2. **Long histories and stale warnings.** A retired workaround can look current. Keep “older clients still call this endpoint” if it remains binding. **Judgment:** this risk follows from [context-rot experiments](https://research.trychroma.com/context-rot), not a direct measurement of stale warnings.
3. **Repeated uppercase warnings.** Anthropic [recommended emphasis in 2025](https://www.anthropic.com/research/claude-code-best-practices), but its later [system-prompt guidance](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/system-prompts) warns that Opus 4.5/4.6 may overuse tools and skills under such instructions. The advice differs by model and context.
4. **Prestige personas.** **Measured:** [Zheng et al.](https://aclanthology.org/2024.findings-emnlp.888/) found no general factual-accuracy gain from personas. A role that defines authority remains useful.
5. **Praise or excessive politeness.** [Yin et al.](https://aclanthology.org/2024.sicon-1.2/) found rudeness often hurt and extra politeness did not reliably help; [Dobariya and Kumar](https://arxiv.org/abs/2510.04950) found the reverse on one GPT-4o quiz set. If “looks good” is approval, identify exactly what was approved.
6. **Generic quality advice and reasoning rituals.** Replace “write clean code” with an example or check. A [2026 coding study](https://aclanthology.org/2026.acl-srw.13/) found a reasoning prompt helped a small base Qwen model but hurt its instruction-tuned counterpart. “Reproduce the failure before editing” is a concrete checkpoint, not a generic ritual.
7. **Discoverable facts and standard conventions.** Include a fact when it saves a costly search or corrects a misleading default. [HumanLayer](https://www.humanlayer.dev/blog/writing-a-good-claude-md), [Cursor](https://cursor.com/docs/rules) and [Aider](https://aider.chat/docs/usage/conventions.html) favor focused conventions; [Copilot onboarding](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/add-custom-instructions/add-repository-instructions) recommends a map. That differs from [Gloaguen et al.'s](https://arxiv.org/html/2602.11988v3) result for always-loaded repository overviews.

## What senior engineers must state

**Measured:** [Ambig-SWE table 2](https://arxiv.org/html/2502.13069v3#S4.T2) reports that, under a neutral prompt, Sonnet 4, Sonnet 3.5 and Haiku 3.5 missed the need to clarify within the first three turns on 44%, 81% and 97% of underspecified issues. Qwen 3 Coder missed 100% under every prompt despite SWE-bench performance comparable to Sonnet 4. With strong encouragement to ask, Sonnet 4's miss rate fell to 18%; Haiku 3.5 still missed 66%. The [limitations](https://arxiv.org/html/2502.13069v3#S7) caution against equating coding ability with clarification skill. In [SWE-Clar](https://arxiv.org/html/2610.31854v1#S3.SS3), GPT-5.6 Luna and GLM-5.3 Flash scored about 5–6% on 100 paid greenfield commissions without client interaction, 39–49% with simulated clarification and 71–75% with complete requirements.

**Judgment:** state these in order of the likely cost of guessing wrong:

1. Invariants, compatibility, dependents and why unusual code exists.
2. Production conditions and authority: deployment order, flags, migration and rollback, data shape and security limits.
3. Hard performance and cost budgets, workload and measurement method, such as peak-load p95 latency. [Devin](https://docs.devin.ai/essential-guidelines/instructing-devin-effectively.md) recommends explicit constraints.
4. Proof beyond “tests pass”: reproduction, authoritative checks, known flakes and whether done means reviewed, deployed or verified in production. See [Copilot](https://docs.github.com/en/copilot/tutorials/cloud-agent/get-the-best-results) and the [Amp guide](https://ampcode.com/docs/prompting).
5. Scope, dead ends and stops: excluded refactors, dependency limits, rejected approaches and decisions requiring a person. See [Codex prompting](https://learn.chatgpt.com/docs/prompting) and [Reed's spec-first workflow](https://harper.blog/2025/02/16/my-llm-codegen-workflow-atm/).

Keep invariants, rationale, owner and runbook links, approved dependencies, review rules, checks and escalation triggers in standing context. Give affected consumers, current rollout conditions, budgets, failed attempts, proof and sign-off in the task. [Codex](https://learn.chatgpt.com/docs/agent-configuration/agents-md) and [Amp](https://ampcode.com/docs/customize/agents-md) describe standing instruction files.

## Gaps and uncertainty

Clarification results depend on benchmark conditions and the first-turn window; they do not predict every conversation. Ambig-SWE miss rates change with prompt wording. Studies of politeness and specificity conflict across tasks. The Cursor rules URL now redirects to another vendor's page; its cited guidance rests on a cached copy. See [sources](sources.md).
