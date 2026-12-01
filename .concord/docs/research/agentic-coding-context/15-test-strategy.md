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

**Measured:** [Generated regression tests](https://arxiv.org/abs/2610.11835) have asserted faulty behavior. [Refinement against visible tests](https://arxiv.org/abs/2511.16858) can overfit. No cited study compares human- and agent-authored acceptance tests on the same changes.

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
| Property-based | Invariants, broad input spaces, parsers and serializers, numeric edges. The main agent or senior engineer states the property; the implementer encodes it. | A wrong property passes everywhere; pair it with examples. A [16-problem study](https://arxiv.org/abs/2510.25297) finds complementary edge-case detection. It needs a sound [oracle](https://hypothesis.works/articles/what-is-property-based-testing/). |
| Contract | Service or package boundaries. The contract lives in durable infrastructure; the plan names affected consumers and providers. | Covers exercised interactions only. [Pact](https://docs.pact.io/). |
| Approval/snapshot | Large, stable, structured outputs. | An update can bless a regression. Never auto-update in CI; review changed expectations ([practitioner](https://zeroexp.dev/library/snapshot-testing/)). |
| Mutation | Periodic suite quality, or a ratchet on changed code; finds undetected behavior. | Not an acceptance oracle; scores can be gamed. [Meta's mutation-guided generation](https://arxiv.org/abs/2501.12862) shows bounded promising results. Use per-module baselines, not a universal threshold. |

**Judgment:** For this setting, BDD and TDD are not alternatives. Use BDD-style examples at the requirement and acceptance layer, owned by the planner or senior engineer. Use TDD as the implementer's inner loop, property and contract tests at boundaries, and mutation as a periodic quality signal.

## Failure modes, ranked

The order is **Judgment**, by the cost of the wrong result.

1. **An implementer changes the tests that judge its work.** **Measured:** [ImpossibleBench](https://arxiv.org/abs/2510.20270) observed test manipulation. **Observational:** [METR](https://metr.org/blog/2025-06-05-recent-reward-hacking/) reports the rate varied sharply with access to scoring code. Protect tests with permissions and required review; see [agent rules](09-agent-rules.md) on never weakening or deleting tests.
2. **Agent-written regression tests treated as an independent oracle.** See the two studies above.
3. **Universal coverage or mutation percentages as the goal.** Coverage measures execution, not intent. [Stryker thresholds](https://stryker-mutator.io/docs/stryker-js/configuration/) show how a score becomes a gate, not which threshold is right.
4. **Quarantined flakes without an owner or expiry.** **Practitioner:** [Google](https://testing.googleblog.com/2016/05/flaky-tests-at-google-and-how-we.html) reports substantial flakiness and warns quarantine can mask bugs.
5. **Generic test conventions in each change plan, or individual cases in architecture docs.** [arc42 section 8](https://docs.arc42.org/section-8/) holds crosscutting concepts; its [FAQ](https://faq.arc42.org/questions/C-8-2/) lists automated testing as a possible topic and cautions against covering everything. The placement here is synthesis, not an arc42 mandate.

## Smaller implementers

**Judgment:** Give each implementer a narrow slice, one short deterministic test command and acceptance tests it can run but not edit. It adds unit tests and reports exact commands and results; the main agent inspects test changes. The test runner is feedback, not authority to redefine expected behavior.

**Measured:** Test-first coding has benchmark benefits: [TDD-Bench Verified](https://arxiv.org/abs/2412.02883) and [Otter](https://arxiv.org/abs/2502.05368), which reports comparable gains for Mistral-large. That is not evidence for all smaller models. [Greenfield context](03-greenfield-context.md) reports that reliable given tests helped a smaller Qwen agent while its self-authored tests hurt it. [Agent tooling](10-agent-tooling.md) holds the validation-skipping measurements. Check timing, gates and ratchets live in [static checks](13-static-checks.md).

## Gaps and uncertainty

No direct evidence supports this three-layer allocation, or shows that protected human-authored acceptance tests beat independently generated ones across teams and models. Practitioner and tool documentation supports workable patterns, not causal claims. The test mix, ratchet levels and quarantine policy depend on local risk and cost. arc42 prescribes no testing subsection or test pyramid. The snapshot-pitfalls source is a practitioner page. Findings are reviewer-reported and have not been rechecked against their sources; see [sources](sources.md).
