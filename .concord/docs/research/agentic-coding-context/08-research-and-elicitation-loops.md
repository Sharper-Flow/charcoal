# Research and elicitation: use short loops, not a fixed research phase

**Judgment:** Inspect enough local evidence to ask a useful question, resolve consequential user intent before committing to a design, and research technical unknowns as they arise. Draft requirements before coding and incorporate answers into them. Stop researching when evidence supports the next decision.

## A staged loop

This sequence is **Judgment**, not a measured universal workflow. The steps can repeat, and urgent safety or approval questions can move ahead of a local scan.

1. **Orient internally.** Read the task, applicable local instructions, affected code, neighboring tests, recorded decisions and relevant prior work. Scale the scan to the change. Its purpose is to learn current behavior and identify what the repository cannot answer. [Claude Code guidance](https://code.claude.com/docs/en/best-practices) notes agents can discover layout, conventions and tests in code; instructions are most useful for what the repository cannot reveal.
2. **Ask about intent and external constraints.** Establish the outcome, user-visible behavior, priorities and meaningful alternatives. Ask sooner if uncertainty risks irreversible work, safety or an approval boundary. Do not ask a user to choose an implementation before repository evidence narrows the choices. [ClarifyGPT](https://arxiv.org/abs/2310.10996) studies detecting ambiguity, targeted questions and feeding answers into generation.
3. **Research remaining technical unknowns.** Trace local code, tests and decisions. Consult external documentation, standards or prior art for a specific question raised by inspection. A vendor document says what a tool offers, not that the project uses it: verify local adoption in code. Prefer a small reversible experiment when it answers the question more cheaply than further reading.
4. **Draft requirements and a compact plan.** Record the outcome, constraints, affected boundary, approach, checks and explicit assumptions. Ask targeted follow-ups for material gaps, then fold each answer back into the requirements before implementation. [Kiro](https://kiro.dev/docs/specs/) separates requirements, design and tasks. The [ReqClarifyBench study](https://arxiv.org/html/2610.13022v1) below supports drafting before answers and improving that draft through clarification, within its tested setting.
5. **Implement and verify one bounded slice.** Revisit a decision when evidence contradicts an assumption. Update the plan and requirements rather than continuing with superseded assumptions. Stop researching when the next decision has adequate support; reopen research when the implementation reveals a new unknown.

Ask when an answer changes the outcome and cannot be looked up or safely tested, and ask before implementing the affected design, not after treating an assumption as settled. [Elicitation methods](11-elicitation-methods.md#ranked-patterns) covers question order, batching and recommended answers.

**Measured:** [Ambig-SWE](https://arxiv.org/abs/2502.13069) reports agents often miss underspecification and that interaction improved performance on underspecified tasks by up to 74% over non-interactive settings, depending on task and model. [SWE-Clar](https://arxiv.org/abs/2610.31854) evaluates pre-implementation clarification in greenfield client work. Neither result means every ambiguity needs a user question.

## ReqClarifyBench: requirements are a separate deliverable

**Measured:** [Chen et al., “Don't Guess, Just Ask”](https://arxiv.org/html/2610.13022v1), arXiv 2610.13022v1, 9 October 2026, evaluate 341 greenfield tasks: 100 MiniApp, 140 GameCraft and 101 WebGen. The initial intents averaged 13 tokens; human-validated reference documents averaged 2,380 tokens and 193 atomic requirements. The clarification study used GPT-5.6-Sol, Claude Opus 5, Gemini-3.1-Pro, GLM-5.3, DeepSeek-V4-Pro and Qwen3-235B-A22B.

A GPT-5.6-Sol user simulator used three SWE-chat personas: Expert Nitpicker, Vague Requester and Mind Changer. Sessions had a 20-round cap. DeepSeek-V4.1-Flash judged requirements alignment. Code generation was a separate step using Codex with GPT-5.6-Sol only; do not attribute its results to all six clarification models.

### A draft helps; answers help further

In [table 5](https://arxiv.org/html/2610.13022v1#S5.SS5), benchmark-specific code-generation metrics were:

| Benchmark | Intent alone | Draft without answers | Clarified document |
| --- | ---: | ---: | ---: |
| GameCraft | 0.012 | 0.273 | 0.418 |
| MiniApp | 0.451 | 0.543 | 0.943 |
| WebGen | 0.271 | 0.384 | 0.659 |

Compare values within a row only: each benchmark uses its own metric. Clarified results average the three personas. **Judgment:** draft a requirements document even if the user is unavailable; integrate each answer, keep the document open to revision, and review it as a deliverable before coding. The result does not establish that a long document is always better.

### Better questions do not guarantee a better document

**Measured:** In [section 5.3](https://arxiv.org/html/2610.13022v1#S5.SS3), average ReqAlign, the atomic-requirement alignment measure on a −1 to 1 scale, rose from 0.212 to 0.494 across six models. BERTScore F1 rose from 0.664 to 0.712. Per-model relative ReqAlign gains ranged from 83.8% for GLM-5.3 to 241.3% for Qwen3-235B.

In [table 4](https://arxiv.org/html/2610.13022v1#S5.SS1), question effectiveness and final document quality diverged: GPT-5.6-Sol had the lowest Effective Question Rate, 0.196, but the best ReqAlign, 0.727. Gemini-3.1-Pro had the highest rate, 0.334, but ReqAlign of 0.357. Average ReqAlign was about 0.609 with Expert Nitpicker, 0.433 with Vague Requester and 0.439 with Mind Changer; Qwen3-235B retained only 46% and 53% respectively relative to the expert persona.

[Section 5.2](https://arxiv.org/html/2610.13022v1#S5.SS2) describes short, information-dense sessions with experts, later-emerging requirements with Mind Changers and long, low-yield sessions with vague users. GPT-5.6-Sol stopped after roughly 2–3 rounds with experts, about six with Mind Changers and 14–15 with vague users. **Judgment:** ask users for concrete answers, but keep surfacing unknowns rather than guessing when answers remain vague.

In [section 5.4](https://arxiv.org/html/2610.13022v1#S5.SS4), Claude Code and Codex harnesses asked more effective questions than their base models but generally produced worse final documents. With Expert Nitpicker, ReqAlign fell 15.2% for Claude and 24.0% for GPT. More visible questioning is not proof that the agent incorporated the answers.

## Anti-patterns

This order is **Judgment**, ranked by the likely cost of a wrong decision.

1. **Guessing through consequential ambiguity.** Ambig-SWE, above, shows that agents can miss the need to clarify. An explicit uncertainty and targeted question is safer than an invented requirement.
2. **Asking for repository facts.** Inspect code and tests before asking the user what the repository already reveals. [Claude Code](https://code.claude.com/docs/en/best-practices) recommends giving agents context they cannot discover.
3. **Open-ended external research before local inspection.** **Judgment:** broad research can introduce irrelevant options or patterns that conflict with current code. Start with the local question, then use an external source to answer it.
4. **Interleaving questions and code without reconciling changed assumptions.** **Measured:** In [SWE-Clar appendix D](https://arxiv.org/html/2610.31854v1), GPT-5.6 Luna and GLM-5.3 Flash scored 23 and 26 points lower on implementation, and 12.8 and 22.3 points lower on requirement answers, when questions continued during coding than when clarification ended first. The authors suggest that interleaved replies led agents to confuse superseded assumptions with current requirements. This is a two-model greenfield comparison, not a prohibition on asking after implementation begins. Update the requirements and affected design when an answer changes them.
5. **Research dumps and long question batches.** **Judgment:** summarize the decision, evidence and remaining uncertainty instead of handing over every search result. Ask only questions that can change the next decision.

For weaker models, explicitly prescribe a short repository scan, unresolved-question list, targeted lookups, concise plan before edits, labeled assumptions and checks tied to requirements. **Judgment:** scaffolding improves visibility, not guaranteed understanding; the coding-agent harness result in section 5.4 above makes that distinction important.

## Gaps and uncertainty

ReqClarifyBench uses simulated users and reconstructed reference requirements for greenfield game, miniapp and web tasks. Human persona classification was 95.8% accurate with κ=0.892; that checks distinguishability, not realism. Its LLM judge achieved 91.5% accuracy on 200 annotated cases. Code generation used one model, so the study gives no per-model code-generation comparison; it also does not identify which requirement categories gain most or establish an optimal question count. Ambig-SWE, ReqClarifyBench and SWE-Clar all use simulated users and bounded tasks. See [sources](sources.md).
