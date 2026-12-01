# Context quality: judge what an agent receives

**Judgment:** Judge context by whether an agent can interpret it, act on it, trust it, focus on it and safely receive it. [CAFE(S)](https://doi.org/10.1145/3847288) gives these properties names: clarity, actionability, fidelity, efficiency and security. It is an expert framework, not an outcome-validated score. The authors call it “a definition for high-quality context; it is not a measurement system.”

## Intent becomes context

**Practitioner:** [Houck, Kanat-Alexander, Kalliamvakou, Storey and Forsgren](https://doi.org/10.1145/3847288), ACM Queue 24(5), 24 September 2026, argue that an agent's results are bounded by the context it receives. Their pipeline is **Intent → Context → Harness → Model**. Models, harnesses and intent capture each have an engineering discipline; the translation from intent to context has received relatively little work. The article is also available as a [DX whitepaper](https://getdx.com/whitepaper/the-cafes-framework/). **Judgment:** That translation is where Charcoal works.

The authors identify three pressures. Poor context worsens developer experience when a person must notice, diagnose and re-explain; it increases cost; and it can create liability. The [article](https://doi.org/10.1145/3847288) cites the 2024 Air Canada chatbot ruling, EchoLeak (CVE-2025-32711) against Microsoft 365 Copilot, and CamoLeak (CVE-2025-59145) against GitHub Copilot Chat through hidden pull-request instructions. These incident references were not individually checked.

The article also cites vendor case studies: Notion reports roughly 90% lower cost with unchanged output quality through prompt caching, and Meta reports roughly 40% fewer tool calls and tokens after precomputing concise context files for a data pipeline spanning several repositories and more than 4,100 files. Those are case-study claims, not independent benchmarks.

## Intent debt and prerequisites

**Practitioner:** [Storey's Triple Debt Model](https://queue.acm.org/doi/10.1145/3807966), also an [arXiv preprint](https://arxiv.org/abs/2603.22106), describes intent debt as the absence or erosion of explicit rationale, goals and constraints that guide how humans and agents evolve a system. Storey argues that intent “is best captured at the moment key decisions are made, as recovering it later can be impossible.”

**Practitioner:** [CAFE(S)](https://doi.org/10.1145/3847288) sets three preconditions before its properties apply: the agent can reach the sources, can find the relevant slice, and the information exists at all. The article calls the third the hardest, because much knowledge lives only in hallway conversations, unrecorded meetings and private messages: “No amount of context engineering can retrieve what was never captured.” It advises eliminating missing, incorrect and stale context before optimizing brevity: “A slightly verbose context is usually preferable to one that is missing critical information or that contains inaccurate guidance.”

## The five properties

These questions and failure descriptions come from [CAFE(S)](https://doi.org/10.1145/3847288). **Judgment:** They are a review aid, not a scale.

| Property | Question | Typical failure |
| --- | --- | --- |
| Clarity | Can the agent interpret the request as intended? | The author cannot see their own ambiguity; the agent silently picks a reading. |
| Actionability | Can the agent proceed and know when it is done? | It never starts, never stops, or stops at an inferred target that looks like progress. |
| Fidelity | Can the agent trust the context is true? | Stale or conflicting guidance and gaps turn guesses into apparent facts. |
| Efficiency | Can the agent focus on what matters? | Relevant signal is buried in noise; efficiency is not brevity for its own sake. |
| Security | Should the agent have this context at all? | Untrusted content carries instructions, or context overshares secrets or personal data. |

**Judgment:** Fidelity depends on verification: a source of truth, freshness checks, attribution and review. Actionability can be especially costly when incorrect progress looks convincing. **Practitioner:** In a [DX podcast](https://getdx.com/podcast/cafes-framework-improving-ai-agent-effectiveness/), a co-author distinguishes clarity fixed by rewording from actionability fixed by adding a goal or constraint.

**Practitioner:** The article's independence test asks whether a property is not derivable from the others, can be acted on alone and names a failure the others miss. Timeliness and provenance belong under fidelity; cost belongs under efficiency. Accessibility is a prerequisite outside the framework's scope.

## Location changes quality

**Judgment:** Evaluate a fact where the agent receives it, not only in isolation. An instruction about one rarely touched file is noise in a root `AGENTS.md` loaded into every session, but can be useful beside that file. [Repository structure](05-repository-structure.md) discusses placement and short maps; [architecture documentation](06-architecture-documentation.md) covers stale rules. Keep one home for a fact and [point rather than copy](14-plans-versus-durable-docs.md).

## Context smells

The 18 patterns and dimensions below come from [CAFE(S), table 2](https://doi.org/10.1145/3847288): C = clarity, A = actionability, F = fidelity, E = efficiency, S = security. The names are diagnostic prompts, not measured frequencies.

| Smell | Dimension(s) | Smell | Dimension(s) |
| --- | --- | --- | --- |
| Confident Hallucination | F | Zero-Click Leak | S |
| Silent Exfiltration | S | Weekend Runaway | E + A |
| Lost in the Middle | E | Specification Ambiguity | C |
| Impossible Task | A | Contradictory Context | C + F |
| Stale Guidance | F | Cross-Channel Eavesdrop | S |
| Paste-in-the-Prompt Leak | S | Schema Drift | F |
| Negative-Constraint Fragility | A | Indirect Prompt Injection | S |
| Goal Drift | A | Lost in the Details | A + E |
| Referential Ambiguity | C | Overspecification | E + A |

Negative-Constraint Fragility says what not to do without saying what to do instead. Lost in the Details gives mechanics without rationale; Overspecification prescribes a method beyond what the task warrants. [Session compaction](16-session-compaction.md) owns the Lost in the Middle evidence; [multi-agent failures](18-multi-agent-failures.md) covers MAST, the article's source for runaway and impossible-task patterns.

## Practice at each level

**Practitioner:** The [article](https://doi.org/10.1145/3847288) recommends that an individual brief an agent as a senior engineer would brief a junior: state the goal, how to know it is solved, what is off limits and why, where the code lives if known, and when to return. The article cautions that elaborate templates and rigid formats “tend to lose their value as models improve.” **Judgment:** The [task brief](01-task-briefs.md) supplies a practical starting point.

The article adds that teams should maintain shared context like code, agree where each kind belongs, and review it in proportion to reach: a root instruction file deserves more review than a two-person note. Keep personal context out of shared files. Organizations should give each shared source a team owner and review cadence. Good context makes autonomy reasonable; it does not grant authority. [Agent rules](09-agent-rules.md) distinguishes guidance from enforcement.

## Implications for Charcoal

These are **Judgment**, not a validated CAFE(S) implementation:

1. Use the five questions as review prompts for `/charcoal` audits and `/coal` and `/sear` outputs, not weighted scores. Make written, reachable and findable explicit audit preconditions.
2. Elicit and record missing knowledge rather than prescribing retrieval fixes for information that does not exist. [Elicitation methods](11-elicitation-methods.md) addresses how to clarify.
3. Review each fact in its destination: always-loaded, on-demand or local. Add a security pass for untrusted sources and overshared sensitive data.
4. Before an implementation plan, check for ambiguous references, contradictions, stale guidance, missing stop conditions, impossible requirements and goal drift.

## Tensions and limits

**Judgment:** The article cautions against rigid templates; [elicitation methods](11-elicitation-methods.md) and [session compaction](16-session-compaction.md) recommend fixed templates for small models. A template can specify required content without fixing the format. The article does not evaluate small models, so this is a reconciliation, not a measured result.

The [product vision](../../product-vision.md#i-lean-always-loaded-context) sets a user-accepted size bound on always-loaded context. Treat that as a guardrail, not a claim that smaller is always better: completeness and correctness come first.

## Gaps and uncertainty

CAFE(S) is a definition, not a validated measurement system; no evidence here ties property levels to outcomes. The Notion and Meta figures and the incident references were checked as the article reports them, not against the original case studies or rulings. The article does not address small-model differences, and its reference list was not checked item by item. The CAFE(S) article and Storey's preprint were read in full; the DX podcast is reviewer-reported. See [sources](sources.md).
