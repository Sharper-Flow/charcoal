# Session compaction: keep what exists nowhere else

**Judgment:** A compaction summary should carry only what exists nowhere else and point to everything the agent can re-read. Write state to disk before compaction so the summary can point to it. Quote exact wording where a paraphrase could change authority. The ranking below is synthesis.

## What must survive

The order is **Judgment**, by the cost of losing the item.

1. **Binding decisions, permissions, prohibitions and scope exclusions.** Form: verbatim, plus a pointer to the durable source. Record who decided, the exact permitted or forbidden action, its scope, the fallback and the owner of the next decision. **Secondary report; primary not read.** A [roundup](https://dbggr.dev/articles/agent-rules-context-compaction/) reports a 2026 study of real Claude Code sessions (Salle et al.) and the ConstraintRot preprint. In the first, process instructions and scope exclusions were among the most often dropped constraint types. In the second, constraints omitted from summaries were more often violated. [Constraints by role](12-constraints-by-role.md) gives Sun et al.'s related finding that a compressed constraint can keep its topic and lose its binding force.

2. **Goal and acceptance criteria.** Form: a short structured summary linked to the canonical task record. **Vendor guidance:** Anthropic's [context engineering](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) recommends high-fidelity compaction, structured note-taking and clearing redundant tool results. **Measured:** [ACON](https://arxiv.org/html/2510.00615) found that optimised compression can preserve task performance, while compression can lose details a task needs.

3. **Execution position and next safe action.** Form: a structured summary of what is complete, what remains, the phase, blockers and the next action. **Vendor guidance:** The OpenHands [LLMSummarizingCondenser](https://docs.openhands.dev/sdk/guides/context-condenser) keeps the initial task events and recent messages and summarises the middle. **Judgment:** State what remains, not a chronology.

4. **Live repository state and write boundary.** Form: exact identifiers plus a pointer to fresh state: worktree or branch, modified files, staged or uncommitted changes, the write set and protected paths. **Vendor guidance:** [Claude Code](https://code.claude.com/docs/en/context-window) re-reads the root `CLAUDE.md`, may refresh git status and re-reads up to five recently accessed files after compaction. That behaviour is product-specific and no substitute for re-checking. **Judgment:** The write set should list [protected acceptance tests](15-test-strategy.md) as files the implementer can run but not edit.

5. **Open questions, blockers and failed approaches.** Form: a structured summary naming who can answer and what is blocked. **Judgment:** Keep a failed approach and its cause only when it prevents a likely repeat. Keep exact error text when diagnosis depends on it; otherwise link the log.

6. **Identifiers needed to resume.** Form: verbatim branch, commit, pull request, issue and test names and the approved version. **Measured:** ACON found that losing a file path or API parameter can derail a task.

## A resumable note

**Judgment:** This template is a recommendation, not a tested format. Keep only the fields that apply; leave out a field rather than guess its value.

```text
Goal:
Acceptance check:
Binding decision / approval (quote; owner; scope):
Prohibitions and exclusions (quote or exact boundary):
Write set:
Current repository / branch:
Changed files and working-tree state (verify; pointer):
Completed:
Current position:
Next safe action:
Blockers / open decision (owner; consequence):
Failures worth not repeating (cause; exact error or log pointer):
```

## Point, do not copy

**Judgment:** Never copy instruction files the harness reloads, architecture docs, ADRs, the glossary, the test strategy or the check map. Quote one binding sentence only when it governs the current step. [Plans versus durable docs](14-plans-versus-durable-docs.md) shows the matching "applies here" block for a plan.

## What tools do at compaction

This is **Vendor guidance** and changes with versions.

| Tool | Mechanism | What reloads or persists |
| --- | --- | --- |
| [Claude Code](https://code.claude.com/docs/en/context-window) | `/compact` with focus instructions; a [PreCompact hook](https://code.claude.com/docs/en/hooks#precompact) runs first | The root `CLAUDE.md` and unscoped rules are re-injected; [nested and path-scoped rules](https://code.claude.com/docs/en/memory) reload only when matching files are accessed |
| [OpenAI Responses API](https://developers.openai.com/api/docs/guides/compaction) | Compaction into an encrypted, opaque item | Prior state persists inside the item and is not human-readable |
| [OpenHands](https://docs.openhands.dev/sdk/guides/context-condenser) | Configurable summarising condenser | Initial task events and recent messages persist; the middle is summarised |
| [LangGraph](https://docs.langchain.com/oss/python/langgraph/add-memory) | Thread-level short-term memory, separate from long-term memory | Task state and reusable knowledge have different homes |

**Judgment:** An opaque item is not a readable handoff note, so write one anyway. **Vendor guidance:** Claude Code treats `CLAUDE.md` as guidance, not enforced configuration, so use hooks for anything that must be blocked. See [agent rules](09-agent-rules.md) on rules versus enforcement and [agent tooling](10-agent-tooling.md) on hooks.

## Design for safe compaction

**Judgment:** Before an expected compaction, write a concise task-local progress note with exact decisions and pointers to state. Verify that it saved, then point the summary to it. A pre-compaction hook can trigger or check that write. Confirm a hook can write state safely before relying on it; not every vendor hook can.

## What to leave out

**Judgment:** Leave out re-fetchable tool output, exploration transcripts, repeated rationale and durable instructions the harness reloads. **Measured:** [Lost in the Middle](https://arxiv.org/abs/2307.03172) found that models do worse when needed information sits mid-context; it did not study compaction. **Judgment:** Applying it here is inference: a shorter summary buries less. If a source is not reliably reloadable, keep the decisive excerpt or identifier rather than a bare pointer.

## Smaller models

**Judgment:** Give a smaller model a shorter summary with fixed fields. Put binding constraints and the next action first, separate facts from guesses, and direct the model to re-read linked instructions and verify repository state. **Measured:** ACON reports up to 46% improvement for smaller agents with optimised concise context on its evaluated tasks. That supports concise, task-aware context, not a compaction guarantee for coding. **Judgment:** Hard prohibitions belong in harness enforcement, not in memory.

## Failure modes

**Judgment:** Avoid these:

- Telling an agent to "continue where you left off" with no recorded position.
- Recording a constraint without its authority or owner.
- Paraphrasing an approval.
- Keeping a stale claim about git state.
- Copying transcripts.
- Relying on a summary to enforce a safety rule.

## Gaps and uncertainty

The Codex CLI local auto-compact prompt and current Cursor, Cline and Amp behaviour were not verified. Vendor behaviour is version-sensitive. The constraint-loss findings come through a secondary roundup whose primary texts were not read. No study tests this template. The findings are reviewer-reported and have not been rechecked against their sources; see [sources](sources.md).
