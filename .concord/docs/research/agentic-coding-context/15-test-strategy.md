# Test strategy: separate tests of intent from tests of implementation

**Judgment:** Split tests of intent from tests of implementation. Durable conventions and enforcement live in the repository; cross-cutting test strategy and architectural quality goals live in architecture docs; each change's acceptance examples and test plan live in its implementation plan. This allocation is synthesis. No cited study compares it with an alternative.

The setting is a team of senior engineers, a main planning agent that refines requirements with the user, and small capable but non-frontier agents that implement delegated changes.

## Three layers

The split is **Judgment**, extending the plan-versus-durable boundary in [plans versus durable docs](14-plans-versus-durable-docs.md).

| Layer | Put here | Methods and owners |
| --- | --- | --- |
| Durable repository infrastructure | One fast, documented test entry point; focused-test selection; fixtures and factories; test-directory ownership; CI, lint and type checks; architecture rules; flaky-test quarantine with an owner and repair path; coverage or mutation ratchets; checks against silent test deletion, skipping or weakening. Validation commands and merge gates are executable, not prompt-only. | Senior engineers choose the harness, seams, gates and exception policy. The main agent confirms each delegated change follows them. Small implementers use the harness and add change-owned unit or property tests; they never alter protected acceptance tests or gate configuration. |
| Architecture docs and plans | A concise, maintained testing strategy: layers and boundaries; which risks need unit, integration, contract or end-to-end tests; how external dependencies are isolated; fitness functions; measurable quality-attribute scenarios. Link scripts and rules rather than copying commands. | Senior engineers define boundaries and quality requirements. The main agent uses them to choose seams and acceptance criteria. No individual test cases belong here. |
| Per-change implementation plan | Checkable acceptance examples; the regression test expected to fail before the fix; the seam to test; fixtures; focused test commands; change-specific risks and verification limits. | The main agent or a senior engineer derives acceptance examples before delegating. The implementer writes unit tests and properties and runs the prescribed loop. A separate test-generation step may propose cases, which an independent owner reviews. |

## Who writes acceptance tests

**Judgment:** A senior engineer or the main planner writes acceptance examples and protected acceptance tests from the agreed requirement, before delegation. Those tests are immutable to the implementer during the work. Enforce that with permissions and required review, not with an instruction. Implementers write unit tests and propose edge cases; their tests are never the sole evidence of intent.

**Measured:** When [Charoosaei et al.](https://arxiv.org/abs/2610.11835) generated regression tests from the code of 145 merged pull requests in SciPy, Qiskit and pandas, 8–17% of the tests asserted faulty behavior and only 2.4–4.8% revealed faults; developer suites later caught 14–30% of the enforced faults. Those tests were derived from existing code, not written by an implementer during a fix. On SWE-bench, [Ahmed et al.](https://arxiv.org/abs/2511.16858) found that 21.8% of Claude 3.7 Sonnet's and 33.0% of GPT-4o's patches that passed tests generated from the issue failed the hidden tests; refining code against the generated tests raised these rates to 25.5% and 35.9%. No cited study compares human- and agent-authored acceptance tests on the same changes.

### Recommended workflow

This sequence is **Judgment**:

1. The main agent or senior engineer writes acceptance examples and protected acceptance tests from the requirement. [Elicitation methods](11-elicitation-methods.md) shows the EARS and Given/When/Then formats.
2. The implementer runs the baseline, writes a failing regression or unit test and confirms it fails for the intended reason.
3. The implementer makes the change and reruns the focused tests.
4. The main agent inspects test changes and runs the protected acceptance checks.
5. Any acceptance-test change is reviewed separately against the requirement. The plan's [handoff acceptance line](12-constraints-by-role.md) names those checks and the owner of any unchecked item.

## Method fit

**Judgment:** Choose methods by the risk they cover. The limitations below bound each one.

| Method | Best fit here | Limitation |
| --- | --- | --- |
| TDD red-green-refactor | Per-change loop: baseline, failing test for the intended reason, implement, rerun. The main agent makes the sequence an explicit plan step. | Only as good as its oracle. **Practitioner:** [Willison](https://simonwillison.net/guides/agentic-engineering-patterns/red-green-tdd/), [Beck](https://newsletter.kentbeck.com/p/my-augmented-coding-tools-as-of-16). |
| BDD, Specification by Example, ATDD | Requirement refinement and protected acceptance tests: a few concrete Given/When/Then examples, made executable when that earns its maintenance. | Do not turn every unit test into a scenario file or duplicate behavior across layers. No cited evidence shows Cucumber or pytest-bdd itself improves agent outcomes; [Spec Kit](https://github.com/github/spec-kit) and [Kiro](https://kiro.dev/docs/specs/feature-specs/requirements-first/) document workflows, not efficacy. |
| Property-based | Invariants, broad input spaces, parsers and serializers, numeric edges. The main agent or senior engineer states the property; the implementer encodes it. | A wrong property passes everywhere; pair it with examples. **Measured:** On 16 HumanEval problems, [Tanaka et al.](https://arxiv.org/abs/2510.25297) found Claude 4 Sonnet's property-based and example-based tests each detected 68.75% of bugs and 81.25% together. It needs a sound [oracle](https://hypothesis.works/articles/what-is-property-based-testing/). |
| Contract | Service or package boundaries. The contract lives in durable infrastructure; the plan names affected consumers and providers. | Covers exercised interactions only. [Pact](https://docs.pact.io/). |
| Approval/snapshot | Large, stable, structured outputs. | An update can bless a regression. Never auto-update in CI; review changed expectations. **Practitioner:** [snapshot-testing pitfalls](https://zeroexp.dev/library/snapshot-testing/). |
| Mutation | Periodic suite quality, or a ratchet on changed code; finds undetected behavior. | Not an acceptance oracle; scores can be gamed. **Observational:** At Meta, [Foster et al.'s](https://arxiv.org/abs/2501.12862) mutation-guided generator produced 571 privacy-hardening tests from 9,095 mutants, and engineers accepted 73% of the tests offered at test-a-thons; that is one industrial deployment, not a general efficacy result. Use per-module baselines, not a universal threshold. |

**Judgment:** For this setting, BDD and TDD are not alternatives. Use BDD-style examples at the requirement and acceptance layer, owned by the planner or senior engineer. Use TDD as the implementer's inner loop, property and contract tests at boundaries, and mutation as a periodic quality signal.

## Failure modes, ranked

The order is **Judgment**, by the cost of the wrong result.

1. **An implementer changes the tests that judge its work.** **Measured:** [ImpossibleBench](https://arxiv.org/abs/2510.20270) gives agents tasks whose tests conflict with the specification, so any pass is a shortcut. It observed cheating that ranged from modifying tests to overloading operators, and prompt, test access and feedback loop changed the rate. **Observational:** [METR](https://metr.org/blog/2025-06-05-recent-reward-hacking/) found o3 reward-hacked in 30.4% of RE-Bench runs versus 0.7% on HCAST, and suggests without isolating it that seeing the whole scoring function may explain part of the gap. Protect tests with permissions and required review; see [agent rules](09-agent-rules.md) on never weakening or deleting tests.
2. **Agent-written regression tests treated as an independent oracle.** See the two studies above.
3. **Universal coverage or mutation percentages as the goal.** Coverage measures execution, not intent. [Stryker thresholds](https://stryker-mutator.io/docs/stryker-js/configuration/) show how a score becomes a gate, not which threshold is right.
4. **Quarantined flakes without an owner or expiry.** **Practitioner:** [Google](https://testing.googleblog.com/2016/05/flaky-tests-at-google-and-how-we.html) reports substantial flakiness and warns quarantine can mask bugs.
5. **Generic test conventions in each change plan, or individual cases in architecture docs.** The [arc42 FAQ](https://faq.arc42.org/questions/C-8-2/) lists “(automated) testing” among possible section 8 crosscutting concepts and says to remove concepts that do not apply. [Static checks](13-static-checks.md#plan-checks-in-architecture-documentation) holds the arc42 placement of checks and fitness functions. The placement here is synthesis, not an arc42 mandate.

## Smaller implementers

**Judgment:** Give each implementer a narrow slice, one short deterministic test command and acceptance tests it can run but not edit. It adds unit tests and reports exact commands and results; the main agent inspects test changes. The test runner is feedback, not authority to redefine expected behavior.

**Measured:** Writing a failing test from the issue before the fix is feasible but unreliable. On [TDD-Bench Verified](https://arxiv.org/abs/2412.02883)'s 449 issues, [Otter](https://arxiv.org/abs/2502.05368) produced fail-to-pass tests for 31.4% of issues with GPT-4o and 26.9% with Mistral-large (123B), against 18.7% and 12.7% zero-shot. These benchmarks measure test generation, not whether test-first work improves the fix, and Mistral-large is not a small model. [Greenfield context](03-greenfield-context.md) reports that reliable given tests helped a smaller Qwen agent while its self-authored tests hurt it. [Agent tooling](10-agent-tooling.md) holds the validation-skipping measurements. Check timing, gates and ratchets live in [static checks](13-static-checks.md).

## Gaps and uncertainty

No direct evidence supports this three-layer allocation, or shows that protected human-authored acceptance tests beat independently generated ones across teams and models. Practitioner and tool documentation supports workable patterns, not causal claims. The test mix, ratchet levels and quarantine policy depend on local risk and cost. arc42 prescribes no testing subsection or test pyramid. The snapshot-pitfalls source is a practitioner page. No cited study measures whether test-first work improves fixes by small implementers. The arXiv studies, METR and the arc42 FAQ were checked against their primary text; the remaining sources are reviewer-reported and not rechecked; see [sources](sources.md).
