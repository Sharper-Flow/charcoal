# Session compaction: keep what exists nowhere else

**Judgment:** A compaction summary should carry only what exists nowhere else and point to everything the agent can re-read. Write state to disk before compaction so the summary can point to it. Quote exact wording where a paraphrase could change authority. The ranking below is synthesis.

## What must survive

The order is **Judgment**, by the cost of losing the item.

1. **Binding decisions, permissions, prohibitions and scope exclusions.** Form: verbatim, plus a pointer to the durable source. Record who decided, the exact permitted or forbidden action, its scope, the fallback and the owner of the next decision. **Measured:** [Salle et al.](https://arxiv.org/abs/2610.31778) had an LLM judge compare 269 user constraints from 44 real Claude Code sessions in the SWE-chat dataset with the next compaction summary. Summaries dropped 19% overall (24.5% under a second judge): 35.9% of process instructions against 6.2% of feature requirements, with scope exclusions also dropped well above average. On ProgramBench, run in OpenCode, the first summary dropped about a third of the anti-cheating rules, and losses rose with each further compaction. The authors argue that agents can recover most of what compaction discards from disk, "except constraints that don't exist anywhere else". **Measured:** In [Chen's ConstraintRot benchmark](https://arxiv.org/abs/2606.22528), 1,323 episodes across seven model families, prohibited tool actions rose from 0% with the policy in context to 30% after compaction. The rate was 0% when the summary kept the constraint and 38% when it dropped it. Keeping constraints out of lossy compaction, which the author calls Constraint Pinning, restored 0%. It is a single-author preprint on synthetic scenarios. [Constraints by role](12-constraints-by-role.md) gives Sun et al.'s related finding that a compressed constraint can keep its topic and lose its binding force.

2. **Goal and acceptance criteria.** Form: a short structured summary linked to the canonical task record. **Vendor guidance:** Anthropic's [context engineering](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) recommends high-fidelity compaction, structured note-taking and clearing redundant tool results. **Measured:** On AppWorld, OfficeBench and multi-objective QA, [ACON](https://arxiv.org/abs/2510.00615) cut peak tokens by 26–54% while improving task success over other compression baselines, by refining the compressor's guidelines from analysis of agent failures.

3. **Execution position and next safe action.** Form: a structured summary of what is complete, what remains, the phase, blockers and the next action. **Vendor guidance:** The OpenHands [LLMSummarizingCondenser](https://docs.openhands.dev/sdk/guides/context-condenser) keeps the initial task events and recent messages and summarises the middle. **Judgment:** State what remains, not a chronology.

4. **Live repository state and write boundary.** Form: exact identifiers plus a pointer to fresh state: worktree or branch, modified files, staged or uncommitted changes, the write set and protected paths. **Vendor guidance:** [Claude Code](https://code.claude.com/docs/en/context-window) re-reads the root `CLAUDE.md` after compaction, refreshes git status if the session started with a snapshot, and re-reads up to five of the files Claude read or edited, most recently modified first. That behaviour is product-specific and no substitute for re-checking. **Judgment:** The write set should list [protected acceptance tests](15-test-strategy.md) as files the implementer can run but not edit.

5. **Open questions, blockers and failed approaches.** Form: a structured summary naming who can answer and what is blocked. **Judgment:** Keep a failed approach and its cause only when it prevents a likely repeat. Keep exact error text when diagnosis depends on it; otherwise link the log.

6. **Identifiers needed to resume.** Form: verbatim branch, commit, pull request, issue and test names and the approved version. **Judgment:** ACON's authors state, as motivation rather than a measured result, that losing a single file path or API parameter can derail a workflow.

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

**Judgment:** Before an expected compaction, write a concise task-local progress note with exact decisions and pointers to state. Verify that it saved, then point the summary to it. A pre-compaction hook can trigger or check that write. Confirm a hook can write state safely before relying on it; not every vendor hook can. **Vendor guidance:** Claude Code's [PreCompact hook](https://code.claude.com/docs/en/hooks#precompact) can block compaction, and its output becomes instructions for the summary.

## What to leave out

**Judgment:** Leave out re-fetchable tool output, exploration transcripts, repeated rationale and durable instructions the harness reloads. **Measured:** In multi-document question answering and key-value retrieval, [Liu et al.](https://arxiv.org/abs/2307.03172) found that models did worse when the needed information sat in the middle of a long context than at its start or end; the study did not examine compaction. **Judgment:** Applying it here is inference: a shorter summary buries less. If a source is not reliably reloadable, keep the decisive excerpt or identifier rather than a bare pointer.

## Smaller models

**Judgment:** Give a smaller model a shorter summary with fixed fields. Put binding constraints and the next action first, separate facts from guesses, and direct the model to re-read linked instructions and verify repository state. **Measured:** With ACON's optimised compression, smaller agents such as Qwen3-14B improved by 32% on AppWorld, 20% on OfficeBench and 46% on multi-objective QA. Those are not coding tasks; the result supports concise, task-aware context, not a compaction guarantee for coding.

## Failure modes

**Judgment:** Avoid these:

- Telling an agent to "continue where you left off" with no recorded position.
- Recording a constraint without its authority or owner.
- Paraphrasing an approval.
- Keeping a stale claim about git state.
- Copying transcripts.
- Relying on a summary to enforce a safety rule.

## Gaps and uncertainty

The Codex CLI local auto-compact prompt and current Cursor, Cline and Amp behaviour were not verified. Vendor behaviour is version-sensitive. Salle et al. measured which constraints summaries dropped, not whether agents then broke them; ConstraintRot measured violations only in its synthetic scenarios. No study tests this template. The Claude Code, OpenAI, OpenHands and Anthropic pages and the Salle, ConstraintRot, ACON and Liu papers were checked against their text; LangGraph is reviewer-reported; see [sources](sources.md).
