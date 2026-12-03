---
{
  "id": "elicitation-engine",
  "title": "Elicitation engine",
  "authority": {"tier": "derived"},
  "home_domain_id": "product-root:charcoal",
  "applies_to_domain_ids": [],
  "product_wide_rationale": "The engine serves both elicitation commands on both hosts; no child Domain exists."
}
---

# Elicitation engine

## Scope

The engine serves `/coal` and `/sear` under the [command specification](charcoal-commands.md). Shared skills carry the conversational method. As [the engine decision](../decisions/CHD-0004-engine-form.md) requires, an MCP server holds session state, enforces phases and the confirmation gate, and writes confirmed outputs. The model extracts and submits conversation content; the server never reads the conversation.

**Agree** means the user accepts an extracted or answered decision. It becomes settled in the store and writes nothing to the repository. **Final confirmation** means the user confirms the subject's requirements and design. Only this act authorizes repository writes, through the server. Neither act authorizes an implementation plan.

## Session operations

Every session operation takes a target directory and resolves repository identity as [state identity](../decisions/CHD-0009-state-identity.md) requires. A missing, non-repository or ambiguous target is refused. A mutation checks the state version and refuses a stale write without changing the state. Operations return the current position or a refusal that identifies the unmet condition.

- **Start or resume:** Given a target, list its open subjects and last-updated times. For a new subject, propose a short name, obtain user agreement and create its key and initial phase. For an existing subject, restore position, settled decisions, open decisions and next step. A key collision refuses creation and offers resume or another name. Both commands can resume a subject; renaming retains its key.
- **Submit extracted candidates:** During `/sear` entry, submit conversation-derived candidates and the user's quoted wording for each. The server records them as pending, not settled, and refuses candidates without that wording. Draft material that is not a decision remains identifiable as a draft.
- **Agree or correct:** Given a pending candidate or answer and the user's acceptance or correction, record the resulting decision as settled, preserving wording where it binds. A correction must not be treated as acceptance of the original. Refuse an absent candidate or answer; neither operation writes repository files.
- **Record a question and answer:** Given the question, its dependencies and the user's answer, keep the decision and its status, not a transcript. Unanswered questions remain open. Do not silently replace an agreed decision; revisit it when a later answer changes it.
- **Record a concern:** Add a subject concern with a kebab-case ID, reason and optional link. Start it open and proposed-applicable; preserve its raised reason and link through disposition and reinstatement. Refuse a missing reason and malformed, duplicate or catalogue IDs. Given a catalogue or subject concern, record it as decided, declined, or not applicable, with a reason. Refuse a missing disposition or reason. The user can reinstate a concern, returning it to open until decided or declined.
- **Advance or revisit:** Given a destination and the current state, move only as the phase rules allow. Return the new phase and outstanding work; refuse an invalid move without altering state.
- **Final confirmation:** Given the user's confirmation of the presented requirements and design, refuse unless the completion conditions and concern dispositions hold. Bind confirmation to the shown contents, paths, target working tree and state version. A change to any of these requires a fresh confirmation.
- **Write confirmed outputs:** Given that confirmation, write only the bound output through the server, following [output ownership](../decisions/CHD-0008-output-layout.md). Refuse an unconfirmed, stale or mismatched output and any path that violates ownership. Report each written or refused file.
- **Abandon:** Given an open subject, remove its entry without writing to the repository. Refuse an absent subject. **Cleanup:** inspect stored repository identities, report and remove entries whose repository no longer exists; do not touch repository files.

## Phase machine

The phases are orient, draft, clarify, specify, design shape, and challenge and confirm, in that order. `/coal` starts at orient. `/sear` starts with extraction, which fills draft, and then enters clarify; that entry is an allowed transition. Advance one phase at a time after its required work is recorded: orientation examines the request, repository, contracts and examples; draft captures problem, users, goals, constraints, exclusions, assumptions and candidate checks; clarify resolves consequential decisions.

Specify expresses obligations and important behavior, edges and failures as observable examples. Design shape records boundaries, ownership, constraints, rationale and measurable quality scenarios. Challenge and confirm examines contradictions, assumptions, testability and scope before seeking final confirmation.

When a later answer changes an earlier output, revisit the affected earlier phase, update it and rework affected downstream outputs before advancing again. The server refuses skipped forward phases, final confirmation outside challenge and confirm, and a return to a later phase while affected earlier work remains unresolved. A revisit never silently discards an agreed decision.

## `/sear` entry

The skill extracts the current subject rather than restarting the conversation. It fills the draft outputs the conversation supports: problem, affected users, goals, constraints, exclusions, assumptions and candidate acceptance criteria. It presents extracted decisions and draft material for the user to agree to or correct. It preserves the user's quoted wording where it binds and records agreed decisions in the store.

Missing or uncertain material becomes clarify items. After extraction and review, the subject continues at clarify, then follows the common phases. Never re-ask an agreed decision as unknown. If a later answer changes it, show the conflict and revisit the decision instead.

## Concerns

The starting catalogue contains logging; error handling; security; observability; testing; data migration; context security (untrusted content and overshared sensitive data); and agent context cost, meaning the tool definitions, skill text and instruction text an agent host loads up front rather than on demand. The model proposes applicability; it does not silently omit a concern. Before final confirmation, the user sees concerns judged not applicable, each with a one-line reason, and can reinstate any.

Subject concerns follow the same applicability, disposition, reinstatement and rework rules as catalogue concerns.

The server refuses final confirmation while a concern lacks a disposition. Every applicable concern must be decided or explicitly declined. A not-applicable judgment is not a decline and must retain its reason. This records the review; it does not prove that the model identified every concern.

## Decision findings

A question or extracted candidate tagged as an agent-interface decision returns matching findings and stores references to their IDs and versions. A tagged question cannot include an answer or settlement in the same call. On answer, agree or a revisit answer, references carry to the resulting decision at current versions; references to removed findings are dropped. Resume returns current findings for referenced open questions and pending or revisiting decisions.

The server computes stale references when a finding's version has changed or the finding has been removed, for open questions and non-superseded decisions. Stale references count as outstanding rework and block advance and confirmation, not output proposal, a confirmed write or cleanup. Rework to keep the record refreshes its references and records changed rework context; a revisit answer refreshes the replacement's references. Neither route silently changes an agreed choice.

## Final confirmation and writing

Refuse final confirmation until no unresolved decision could materially change scope or behavior, every critical requirement has an observable acceptance check, remaining unknowns and their impact are named, and the user has reviewed the requirements and design. The skill challenges the outputs and reviews them with the five CAFE(S) questions: clarity, actionability, fidelity, efficiency and security. It checks the intended reader, faithfulness to settled decisions, unnecessary exposure and noise.

Before the first write, show detected or default locations and the proposed contents or changes. After final confirmation, write files, verify their contents, mark the subject confirmed, then remove its store entry. If a write or verification fails, retain recovery state and report the failure; do not claim completion. On retry after a crash, compare the bound output with files already written, complete only missing writes, and verify before removing state. Refuse unexpected changes or ownership conflicts found by the final check before replacement rather than overwrite them. A change saved after that check and before replacement can be overwritten. Recovery must not duplicate facts or ask the user to agree again to already settled decisions.

Confirmed decisions and specifications move to repository documents; after successful verification the store no longer holds them. Outputs are decisions and requirements, not a transcript, and each fact has one home with links from other documents. The engine produces no implementation plan.

Written decision documents list finding references with their IDs and stored versions, and, when the finding exists, its Charcoal repository source path and anchor. A removed finding is listed by ID and version only.

## Gate

[Confirmation-gate enforcement](../decisions/CHD-0005-confirmation-gate.md) sets the same server-side gate on both hosts: refuse out-of-phase transitions and artifact writes and check outputs against the command obligations. Charcoal adds no host tool permission, hook or veto for the agent's other tools; the host and the user own those permissions. The server gate is Charcoal's only enforcement. Skills forbid writing these outputs with host edit tools.

Neither host can block reply text. The server cannot prevent an implementation plan or premature completion claim in a reply; skills still forbid both. Semantic judgments and user intent cannot be proven merely by recording a status.

## Host entry points

[Distribution and command names](../decisions/CHD-0002-distribution-and-commands.md) requires bare `/coal` and `/sear` on Claude Code CLI and OpenCode v2 CLI. Install instructions register the server at user scope. Host references describe [Claude skills](https://code.claude.com/docs/en/skills), [Claude MCP](https://code.claude.com/docs/en/mcp), [OpenCode commands](https://opencode.ai/docs/commands), [OpenCode skills](https://opencode.ai/docs/skills) and [OpenCode MCP servers](https://opencode.ai/docs/mcp-servers).

On Claude Code, user-scope skills provide bare `/coal` and `/sear`, and a `SessionStart` compact hook restores context. These entries follow the vendor documentation for [skills](https://code.claude.com/docs/en/skills) and [hooks](https://code.claude.com/docs/en/hooks); no run has yet verified them.

On OpenCode, the user installs the skills and a plugin restores context on compaction. The `/sear` command file tells the model to load the `sear` skill with the skill tool because OpenCode 2.4.1 does not resolve `@` mentions in stored command templates. The `/sear` entry was verified through the command route on OpenCode 2.4.1.

On OpenCode, the `/coal` command file tells the model to load the `coal` skill with the skill tool because OpenCode 2.4.1 does not resolve `@` mentions in stored command templates. This entry was verified through the command route on OpenCode 2.4.1.

## Traceability

The server checks recorded state at its operation seam; a recorded assertion alone does not prove a semantic claim.

| Command obligation | Check or limit |
| --- | --- |
| Example 1: investigate repository facts | Skill-only: the server cannot know whether the repository answers a question. |
| Example 2: dependency-ordered questions | Skill-only: the server cannot reliably judge question dependence or what the user sees; it retains supplied dependencies. |
| Example 3: no implementation plan | The write operation accepts only requirements, design and decision outputs at mapped paths and refuses any other output kind. Plan content inside those outputs and reply text remain skill-only. |
| Example 4: present extracted decisions | Submit candidates as pending; agree or correct settles them. Presentation itself is skill-only. |
| Example 9: resume without re-asking | Resume returns phase, open items and settled decisions; avoiding repeated questions is skill-only. |
| Example 10 and concerns | Refuse confirmation for missing dispositions; raising an applicable untrusted-content concern remains a skill judgment. |
| Subject concerns | Example 12's concern: add a subject concern with its origin; apply concern disposition, reinstatement and rework rules. Raising a subject concern remains a skill judgment. |
| Decision findings and reference delivery | Example 12's findings: return findings for tagged questions and candidates and refuse a tagged question answered or settled in the same call; retain and refresh references through answer, agree and revisit. Tagging a choice and presenting findings to the user remain skill-only. |
| Decision finding references in outputs | Render stored references in decision documents, including source path and anchor for findings still in the index. |
| Stale findings and rework | Compute stale references and block advance until reworked; refresh or remove references during rework or revisit. |
| Stale finding confirmation and output | Refuse confirmation for stale references; allow proposal, confirmed write and cleanup. |
| Decisions, not transcript; one home | Check stored decision status and verified transfer before state removal; semantic duplication and transcript detection need skill review. |
| CAFE(S) review | Skill-only: clarity, fidelity and exposure require judgment; a server flag cannot prove review quality. |
| Revisits | Refuse skipped phases and unresolved affected work; accept a recorded return to an earlier phase. |
| Done conditions | Refuse confirmation for recorded unresolved material decisions, missing checks or unnamed impacts; semantic completeness requires skill review and user confirmation. |
