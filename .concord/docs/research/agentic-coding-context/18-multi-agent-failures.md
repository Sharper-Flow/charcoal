# Multi-agent failures: carry intent through handoffs and verification

**Judgment:** MAST supports explicit requirements, role boundaries, durable handoffs and executable checks. A clear prompt or an extra verifier is not enough: a system must carry decisions between agents and verify the actual outcome. MAST's percentages describe its studied traces, not predicted rates for a planner with small implementers.

## Paper and method

**Observational:** [Cemri et al., “Why Do Multi-Agent LLM Systems Fail?”](https://arxiv.org/html/2503.13657v3) developed the Multi-Agent System Failure Taxonomy (MAST). The paper appeared in [NeurIPS 2025 Datasets and Benchmarks](https://proceedings.neurips.cc/paper_files/paper/2025/file/b1041e52d3be19f0a9bc491657488e4a-Paper-Datasets_and_Benchmarks_Track.pdf); the figures below use arXiv v3, dated 26 October 2025. An older ar5iv rendering reports different frequencies, including 11.65% for FM-2.2 versus 6.8% in v3. Do not combine versions.

Six experts used grounded-theory analysis on 150 traces from five frameworks. Three annotators refined the taxonomy on 15 traces. **Measured:** Their agreement was Cohen's κ = 0.88. A few-shot o1 LLM-as-judge then annotated 1,642 traces from seven frameworks; against held-out human labels it achieved 94% accuracy, κ = 0.77, recall 0.77 and precision 0.83. Tasks included coding, math and general agent work, using GPT-4-series, Claude, Qwen and CodeLlama models. **Observational:** The taxonomy and frequencies characterize these traces; the paper says the taxonomy is not exhaustive.

## The fourteen failure modes

The shares are **Observational**, from the [v3 analysis](https://arxiv.org/html/2503.13657v3), not a forecast for another system.

| Mode | Definition | Share of 1,642 traces |
| --- | --- | ---: |
| **System Design Issues** | | |
| FM-1.1 Disobey task specification | Fail task constraints or requirements | 11.8% |
| FM-1.2 Disobey role specification | Act outside the assigned role | 1.5% |
| FM-1.3 Step repetition | Repeat steps without useful progress | 15.7% |
| FM-1.4 Loss of conversation history | Lose information needed from prior interaction | 2.8% |
| FM-1.5 Unaware of termination conditions | Fail to recognize when the task should stop | 12.4% |
| **Inter-Agent Misalignment** | | |
| FM-2.1 Conversation reset | Restart interaction and lose useful context | 2.2% |
| FM-2.2 Fail to ask for clarification | Continue without resolving needed information | 6.8% |
| FM-2.3 Task derailment | Move away from the assigned task | 7.4% |
| FM-2.4 Information withholding | Fail to share relevant information | 0.85% |
| FM-2.5 Ignored other agent's input | Disregard relevant input from another agent | 1.9% |
| FM-2.6 Reasoning–action mismatch | Actions do not follow stated reasoning | 13.2% |
| **Task Verification** | | |
| FM-3.1 Premature termination | Stop before completion conditions are met | 6.2% |
| FM-3.2 No or incomplete verification | Omit verification or check only part of the result | 8.2% |
| FM-3.3 Incorrect verification | Use an invalid check or interpret its result incorrectly | 9.1% |

Not knowing the stop condition (FM-1.5) differs from stopping before it is met (FM-3.1). Missing information can result from lost context, withholding or ignored input, not only an unclear initial prompt.

## What interventions changed

**Measured:** In [Appendix H](https://arxiv.org/html/2503.13657v3), AG2 MathChat ran 200 GSM-Plus problems six times. With GPT-4, an improved prompt containing a verification section raised accuracy from 84.75% to 89.75%; a new topology reached 85.50%, a non-significant change (Wilcoxon p = 0.4). With GPT-4o, both improved prompting and the new topology were significant (p = 0.03).

For ChatDev, role-specific prompts raised results from 25.0% to 34.4% on a custom 32-task programming benchmark and from 89.6% to 90.3% on HumanEval. A cyclic topology with a CTO review-completion gate reached 40.6% and 91.5%, respectively. The authors call prompt, topology and conversation changes tactical: effects were modest and variable. They identify stronger verification, explicit communication protocols, uncertainty handling and memory/state management as structural needs. These tests do not isolate every mechanism in the combined topology.

## Application to Charcoal

The following mapping is **Judgment**, not a measured effect of the proposed practices. Goal letters refer to the [product vision](../../product-vision.md#goals-with-measures). Charcoal prepares a setup and specification; it is not an implementation agent.

| Failure modes | Prevention in a planner + small-implementer setup | Charcoal goal | Research doc |
| --- | --- | --- | --- |
| 1.1, 2.2, 2.3 | Turn clarified intent into explicit requirements, examples, exclusions and assumptions before planning depends on them; stop on outcome-changing unknowns. | B, C, H | [07](07-planning-decisions.md), [08](08-research-and-elicitation-loops.md), [11](11-elicitation-methods.md) |
| 1.2, 2.4, 2.5, 2.6 | Separate planner and implementer responsibilities. Handoffs carry the decision, binding constraints and authority, local contracts, acceptance checks and blocker return path. Implementers report findings and disposition of reviewer input; enforce obligations where practical. | A, D, J | [12](12-constraints-by-role.md), [13](13-static-checks.md) |
| 1.3, 1.4, 2.1 | Keep concise rereadable state: position, decisions, completed work and next safe action. | None directly | [14](14-plans-versus-durable-docs.md), [16](16-session-compaction.md) |
| 1.5, 3.1, 3.2, 3.3 | Define completion as observable outcomes and acceptance checks; verify independently of implementer confidence. | B, C, H, J | [13](13-static-checks.md), [15](15-test-strategy.md) |

In a [MAST example](https://arxiv.org/html/2503.13657v3), a ChatDev chess program compiled and passed review but had runtime bugs, because nothing checked it against the game's rules. Compiling is not an oracle. The [handoff template](12-constraints-by-role.md) names the applicable contract and acceptance; [test strategy](15-test-strategy.md) discusses protected acceptance tests.

### Ranked takeaways

This ordering is **Judgment** for a strong planner delegating bounded work:

1. Set acceptance criteria before delegation and require task-specific executable verification.
2. Put scope, authority, open decisions and stop or escalation conditions in each handoff.
3. Keep decisions and progress in concise durable state.
4. Ask when an answer could change the outcome; see [elicitation loops](08-research-and-elicitation-loops.md).
5. Do not assume more agents, a verifier role or elaborate topology fixes a specification problem.
6. Where the host supports it, retain evidence of inputs, tool actions and handoffs for review and debugging. This is a setup concern, not runtime tracing built by Charcoal.

## Follow-up attribution research

**Measured:** [Who&When](https://arxiv.org/abs/2505.00212) collected failure logs from 127 multi-agent systems. Its best method identified the responsible agent 53.5% of the time (51–55% across settings) but the decisive step only 14.2% of the time, and all three methods declined as logs lengthened. **Judgment:** Treat automated blame as a lead, not a verdict.

**Measured:** [TraceElephant](https://arxiv.org/abs/2604.22708) reports that full execution traces, including agent inputs, improved attribution accuracy by up to 76% over output-only traces. [AgenTracer](https://arxiv.org/abs/2509.03312) labels failures through counterfactual replay and fault injection; its 8B tracer's feedback improved existing systems such as MaAS and OWL by 4.8–14.2% in its tests. Generic CRITIC reflection with GPT-4.1 degraded results, for example by 4.9% and 5.5% on MaAS with GAIA at the second and third iterations. [Who&When Pro](https://arxiv.org/abs/2607.09996) injects failures into 12,326 traces across text, image and video. Attribution models classified the failure mode correctly 17% of the time on text traces and 37% on video, and labelled more than half of the non-reasoning errors on multimodal traces as reasoning errors, from the most salient symptom rather than the root cause. Its injected labels, full traces and task mix do not make its rates comparable with MAST. [FAMAS](https://arxiv.org/abs/2509.13782) attributes failures from variation across repeated executions. **Judgment:** Do not blame a planner merely because its decisions occur in a failing trace.

## Gaps and uncertainty

No cited study tests a strong planner with small, bounded coding implementers. Interventions depend on the benchmark and model; no evidence establishes an optimal agent count or proves that a handoff template prevents these failures. The LLM judge's 0.77 recall means it misses about a quarter of human-labelled modes. MAST, Who&When, Who&When Pro and AgenTracer were checked against their text, and TraceElephant and FAMAS against their abstracts. See [sources](sources.md).
