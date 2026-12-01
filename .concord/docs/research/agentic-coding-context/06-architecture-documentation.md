# Architecture documentation: explain where to change and what must remain true

**Judgment:** The most useful architecture reference helps an agent locate a change, identify its dependents and invariants, and choose evidence that exercises them. A file inventory alone cannot answer those questions.

## What to write first

The priority is **Judgment**, not a measured ranking.

1. **Boundaries and ownership.** State what each domain owns and does not own, its authoritative writer, the interfaces callers use and a few entry symbols.
2. **Invariants and shared contracts.** Explain what must remain true under retries, concurrency, failures and version changes; link the schema or contract test that enforces the rule. [matklad](https://matklad.github.io/2021/02/06/ARCHITECTURE.md.html) notes that important invariants can be defined by the absence of something and are hard to infer from code. [rust-analyzer's architecture](https://github.com/rust-analyzer/rust-analyzer/blob/d7c99931d05e3723d878bea5dc26766791fa4e69/docs/dev/architecture.md) uses explicit architecture invariants.
3. **Representative runtime flows.** Trace one important request or state change through writes, asynchronous boundaries and failure paths. Add another only if it answers a different question.
4. **Non-obvious decisions and constraints.** Explain why a tempting alternative would fail. [Nygard](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions) proposes short decision records made as decisions occur.
5. **A short system map and glossary.** Keep the overview shorter than the explanation of consequential boundaries. [C4](https://c4model.com/diagrams) recommends drawing only useful levels; [matklad](https://matklad.github.io/2021/02/06/ARCHITECTURE.md.html) distinguishes a map from an atlas and recommends naming symbols rather than relying on fragile path links.

For example, replace “The billing subsystem uses event-driven architecture” with: “Billing owns invoice status. Checkout requests a transition through the billing API; it never writes invoice rows. Retries with the same request ID must not create another invoice. See the invoice transition contract test.” This is illustrative, not a claim about an existing system.

## Keep surfaces distinct

**Judgment:** Use executable contracts for rules that must always hold; use on-demand prose to explain the intent and exceptions. Keep ADRs for consequential decisions, reference for navigation, always-loaded instructions for short task-independent guidance, and runbooks for operations. Enforced contracts need no prompt tokens, although the agent must still discover and run the relevant check. [OpenAI](https://openai.com/index/harness-engineering/) describes enforcing invariants rather than micromanaging implementation. [Diátaxis](https://diataxis.fr/) distinguishes types of documentation; [arc42](https://arc42.org/overview/) offers tailorable sections. [SRE on-call guidance](https://sre.google/workbook/on-call/) favors durable playbooks for operational response.

**Judgment:** Map each must-hold architecture rule to its enforcing check and owner, or name the review owner when no executable check exists. See [static checks](13-static-checks.md) for arc42 placement and architectural fitness functions.

### Illustrative domain rewrite

Before:

```text
Ingest contains parser.py, writer.py and helpers.py.
Use four spaces. Never import storage internals.
See architecture.md.
```

After:

```text
Ingest accepts external records and owns validation before persistence.
Start at IngestService.accept. Call StoragePort; never write the storage
tables directly, because storage owns deduplication. The boundary check
test_ingest_uses_storage_port enforces that dependency. See the storage
ownership decision record for the reason and exceptions.
```

The symbols, check and decision in the example are illustrative. A real document must point to existing, runnable evidence. The second version removes a derivable file list and formatting rule, states purpose and ownership, and connects the non-obvious boundary to its proof and rationale.

## What the evidence says

**Observational:** [Ghimire and Damian](https://arxiv.org/abs/2611.29916), v1, studied 41,090 path claims and 184 dependency rules in 3,602 context files across 3,346 projects. About 5% of path claims pointed to paths the authors could not find, with an estimated 2.2% real errors, similar to 3.5% for READMEs. When code moved, 61% of claims that became stale were fixed, most in the same commit. Of dependency rules, 33/184 (18%) were confirmed broken on the day written, usually by older code, and nearly all stayed broken. In an exploratory comparison of 7,480 commits, agent-assisted commits broke rules at 0.29% versus 0.16% for other commits, based on 14 breaks and not statistically significant. These are associations, not proof that agents caused the difference. The paper characterizes context files as better maps than rulebooks.

**Observational:** [dos Santos et al.](https://arxiv.org/abs/2606.15828), v5, studied 100 popular repositories and report Lint Leakage in 62%, Context Bloat in 42% and Skill Leakage in 35%; smells co-occur. Additional figures reported from the paper body, **not located in the rendered text**, are conflicting instructions at 28%, init fossilization at 24%, blind references at 16%, and a context-bloat threshold of at least 200 lines. The three percentages are consistent with the 207 smell instances the introduction reports.

**Measured:** [Gloaguen et al.](https://arxiv.org/html/2602.11988v3#S4.SS2) ran 438 existing-repository Python tasks (300 SWE-bench Lite, 138 from repositories with developer-written context files) with four agent-model pairs, including GPT-5.1 mini and Qwen3-30B-coder. LLM-generated context files raised average inference cost by 20–23% without a significant success gain. Developer-written files beat generated files, but their 2.4% gain over no file was not significant. Agents followed the instructions, yet reached files in the eventual patch no sooner, so always-loaded repository overviews did not help discovery. **Observational:** [Lulla et al.](https://arxiv.org/html/2601.20404v2#S4.T1) report 28.6% faster median runtime and 16.6% fewer output tokens with context files across 10 repositories and 124 PRs, without grading correctness. The two designs measure different outcomes; neither cancels the other. [REALM](https://arxiv.org/abs/2607.27250) reports 288 runs, 17 tasks, three repositories and two agents without a correctness change. [Chatlatanagulchai et al.](https://arxiv.org/abs/2511.12884) report architecture in 68.1%, security in 14.8% and performance in 14.5% of 2,303 files. [Mohsenimofidi et al.](https://arxiv.org/abs/2510.21413) report no established structure across 466 projects and mean lengths of roughly 106–310 lines by file type.

The sources conflict in application: [C4](https://c4model.com/diagrams), [arc42](https://arc42.org/overview/) and [matklad](https://matklad.github.io/2021/02/06/ARCHITECTURE.md.html) favor useful maps, while Gloaguen measured no benefit from always-loaded overviews. [Ghimire and Damian](https://arxiv.org/abs/2611.29916) cite Cervantes et al. as finding that an architecture document improved design conformance; that is a **secondary report**, not directly verified here. No cited experiment isolates an on-demand architecture reference.

## Remove bloat and stop

**Judgment:** Remove file trees and class inventories that code can regenerate, copied schemas, diagrams of every layer, abandoned plans, duplicated rules, lint and skill leakage, blind links and aspirational dependency rules. Label intended architecture as intended; verify a dependency rule holds before presenting it as current, and enforce it where practical.

Stop when a fresh agent with a representative task can answer without guessing: Where do I edit? What must not change? Who depends on it? What proves the change safe? If the agent guesses wrong, add the missing fact where it belongs; if the rule must hold, add a check.

For each statement, ask whether it is not derivable from code, not already enforced, and capable of changing a decision. These are **Judgment** retention tests, not absolute rules: a short pointer to an enforcing check can still be useful. Editorial targets are root instructions under 200 lines, a system overview around 800 words, and a domain or cross-cutting topic up to 1,200 words. Split by reader question, not by a mandatory word count.

## Gaps and uncertainty

The mining studies do not prove a particular document caused an outcome. The additional configuration-smell figures come from the paper body and were not located in the rendered text. No cited study isolates on-demand architecture references; the Cervantes finding is secondary. See [sources](sources.md).
