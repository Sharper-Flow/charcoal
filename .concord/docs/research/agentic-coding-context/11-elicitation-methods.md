# Elicitation methods: turn decisions into checkable requirements

**Judgment:** Draft a short requirements document early, investigate facts the repository can answer, and ask only about decisions that could change the result. Record answers as requirements or decisions, not as a transcript. Finish with observable acceptance checks and an independent challenge. Interviewing can expose omissions; it cannot by itself prove the resulting specification is complete.

## What grill-me does

**Practitioner:** Matt Pocock's [grill-me](https://raw.githubusercontent.com/mattpocock/skills/main/skills/productivity/grill-me/SKILL.md) is a five-line launcher for the separate [grilling](https://raw.githubusercontent.com/mattpocock/skills/main/skills/productivity/grilling/SKILL.md) skill. Grilling maps a design tree and asks the frontier of decisions whose prerequisites are settled. Each round numbers questions and recommends an answer for each. It defers dependent questions, looks up facts rather than asking, stops when the frontier is empty and waits for user confirmation of shared understanding before acting.

The mechanics have changed: the older version asked one question at a time; the current version batches independent questions into rounds, according to its [changelog](https://raw.githubusercontent.com/mattpocock/skills/main/CHANGELOG.md). The [workflow](https://github.com/mattpocock/skills/blob/main/docs/engineering/to-spec.md) separates clarification from specification and delivery: grill-with-docs, to-spec, to-tickets, implement, code-review and retro. The [to-spec skill](https://raw.githubusercontent.com/mattpocock/skills/main/skills/engineering/to-spec/SKILL.md) synthesizes a spec after exploring the repository and checking seams with the user; it does not interview again.

**Judgment:** A good interview and a good requirements document are different outputs. These are practitioner methods, not comparative evidence; popularity would not establish effectiveness.

## Related methods

- **Practitioner:** [Superpowers brainstorming](https://github.com/obra/superpowers/blob/main/skills/brainstorming/SKILL.md) reads project context first, asks one question at a time and proposes a reasoned solution when no genuine question remains.
- **Vendor guidance:** [Spec Kit clarify](https://raw.githubusercontent.com/github/spec-kit/main/templates/commands/clarify.md) uses a fixed ambiguity checklist, prioritized questions and a five-question session cap, then writes answers into the spec.
- **Vendor guidance:** [Kiro requirements-first](https://kiro.dev/docs/specs/feature-specs/requirements-first/) uses [EARS](https://ieeexplore.ieee.org/document/5328509)-style acceptance criteria, including edge cases and error handling.
- **Practitioner:** Matt Wynne's [Example Mapping](https://medium.com/@mattwynne/introducing-example-mapping-42ccd15f8adf) separates a story, rules, examples and questions onto cards in a time-boxed discussion.

## Ranked patterns

The order is **Judgment**; the evidence tags qualify each supporting claim.

1. **Make a checkable document, not a transcript.** **Measured:** [ReqClarifyBench](08-research-and-elicitation-loops.md) found that clarification did not guarantee a complete resulting specification; that page holds the study details. In [Onagh and Nayebi's](https://arxiv.org/pdf/2611.20195) ICSE 2026 experiment, 72 participants implemented Python tasks with an LLM. Requiring explicit behavioral obligations, including invariants, negative requirements, edge cases and exception handling, cut hidden-test failures by 47.2%; lightweight structure alone cut them by 8.7%. **Judgment:** Draft early and use questions to repair omissions and contradictions.

2. **Ask only outcome-changing questions; investigate facts.** **Measured:** [CLARITI](https://arxiv.org/abs/2604.14624) reports an 8B clarification model matching GPT-5's resolution rate with 41% fewer questions. [Prism](https://arxiv.org/abs/2601.08653) found batching worked best when independent questions were grouped and dependent ones deferred, but studied web intent rather than software requirements. **Judgment:** Ask one at a time when trade-offs are hard or an answer reshapes the next question. Batch only questions known to be independent.

3. **Order decisions by dependency, recommend an answer and expose assumptions.** **Practitioner:** [Grilling](https://raw.githubusercontent.com/mattpocock/skills/main/skills/productivity/grilling/SKILL.md) uses a decision frontier; [Spec Kit](https://raw.githubusercontent.com/github/spec-kit/main/templates/commands/clarify.md) prioritizes questions and records answers. **Judgment:** Ask a decision only after its prerequisites are settled; offer a reasoned default without presenting it as an answer already given. The measured work above supports question targeting more directly than any particular sequencing algorithm.

4. **Pair rules with examples, counterexamples and acceptance checks.** **Measured:** [Onagh and Nayebi](https://arxiv.org/pdf/2611.20195) support explicit obligations; invariant violations fell by 66.1%. **Practitioner:** [Example Mapping](https://medium.com/@mattwynne/introducing-example-mapping-42ccd15f8adf) supplies an example-based format; [EARS](https://ieeexplore.ieee.org/document/5328509) and [Kiro](https://kiro.dev/docs/specs/feature-specs/requirements-first/) supply structured obligations. **Judgment:** Use EARS for concise system obligations and Given/When/Then for observable scenarios. Examples can expose disagreements hidden by abstract wording. Neither template makes a requirement set complete.

5. **Stop on sufficiency, then get an independent challenge.** **Judgment:** A second reader can test contradictions, hidden assumptions and whether acceptance checks actually distinguish success from failure. More questions after those risks are resolved can delay work without changing the result.

## Recommended loop

This is **Judgment**, not a validated protocol. Adapt the order to the task; [research and elicitation loops](08-research-and-elicitation-loops.md) discusses loop order and the underlying clarification study.

1. **Orient.** Read the request, repository, existing contracts and examples. Ask only for decisions that available evidence cannot settle.
2. **Draft.** Write a short requirements document before or alongside questions: problem, affected users, goals, constraints, out of scope, assumptions and candidate acceptance criteria.
3. **Clarify.** Ask one consequential, dependency-ready question with a recommended answer and rationale. Group only independent questions. Record answers as decisions rather than dialogue.
4. **Specify.** Use EARS-style obligations where useful and Given/When/Then examples for important behavior, edge cases and failures.
5. **Challenge and confirm.** Check contradictions, hidden assumptions, testability and scope. Have the user confirm understanding before implementation.

Stop when no unresolved decision could materially change scope or behavior, every critical requirement has an observable acceptance check, and remaining unknowns have named impacts. An unknown can remain open if its impact is understood; do not silently turn it into a decision. The [task brief template](01-task-briefs.md) helps carry the resulting constraints and checks to an implementer. The [tooling review](10-agent-tooling.md) covers the structured ask-user tool and why its presence does not ensure a question is asked.

### Compact output

The following is a **Judgment** starting point, not a complete template for every task:

```markdown
# Problem and affected users
...
## Requirements
...
## Examples and acceptance criteria
...
## Settled decisions and assumptions
...
## Open questions and impact
...
## Out of scope
...
```

Illustrative EARS-style obligation: **When** a user submits a valid reservation, **the system shall** display a confirmation.

Illustrative scenario:

```text
Given a reservation has the required details
When the user submits it
Then the system displays a confirmation
```

**Judgment:** A real specification would also define validity, persistence and relevant failures where those change the outcome. The example demonstrates syntax, not completeness.

## Failure modes and smaller models

**Judgment:** Avoid asking what the repository can answer, sending dozens of unrelated questions at once, or asking without a proposed default. Do not treat a long interview as proof of a complete spec, leave decisions only in a transcript, mistake a template for completeness or continue questioning without a stopping rule.

For a weaker model, use a tighter scaffold: a small question budget, an explicit “fact or decision?” classification, one decision per turn when dependency is uncertain, a fixed spec template and a requirement-to-example checklist. **Measured:** [CLARITI](https://arxiv.org/abs/2604.14624) shows an 8B model can be effective at clarification under its evaluated setup; [ClarifyCodeBench](https://arxiv.org/abs/2607.00711) reports that clarification skill varies independently of coding strength and performance falls as ambiguity accumulates. **Judgment:** These guardrails do not replace checking the final document.

## Gaps and uncertainty

No cited study compares one-at-a-time with batched questions for software requirements. Recent LLM clarification benchmarks have little human-user replication; several sources are preprints or use simulated users. Harper Reed's spec loop, BMAD, Amazon working-backwards, pre-mortems and Shape Up were in scope, but no verified findings about them were available. The recommended loop is a synthesis, not a validated protocol. Except for ReqClarifyBench and Onagh and Nayebi, the findings here are reviewer-reported and not rechecked against their sources; see [sources](sources.md).
