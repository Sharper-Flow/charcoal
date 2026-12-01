# Static checks: give agents timely, actionable feedback

**Judgment:** Start a new codebase with strict typing and a quiet, automatic repair loop. Run formatters and safe autofixes automatically, offer fast diagnostics after edits, gate completion on the affected package, and run whole-graph architecture and compatibility checks in CI. Provide one documented `check` entry point, but do not make every check block every edit. Strictness is a correctness boundary, not proven by itself to raise agent success; the stronger evidence favors relevant feedback that agents actually receive.

## A practical check stack

The timing and blocking choices are **Judgment**, not an evaluated bundle.

| Check | When it runs | Output shape | Blocks? |
| --- | --- | --- | --- |
| Formatter and safe autofixes | On save or after an edit | Silent on success; diff on change | No: applied automatically |
| Fast lint and type check | After edits, as a separate feedback step | Changed-file diagnostics with rule, location and fix hint; cap displayed errors and report the remainder | Advises during editing |
| Affected-package check | Before the agent declares done | Concise summary plus machine-readable diagnostics | Yes |
| Architecture, schema and migration checks | Whole relevant graph or contract in CI | Rule ID, violated boundary or compatibility change, owner | Yes |
| Broader tests and runtime checks | Turn end or CI, by risk | Failures tied to files and cases | Yes |

**Judgment:** Editing feedback is not the final authority. A changed file can affect callers elsewhere; scope the completion check to the affected package and run graph-wide constraints where their full inputs are available. [Repository structure](05-repository-structure.md) discusses a single check entry point.

## Setup rules

The order is **Judgment**, weighted by evidence strength and practical consequence. Results depend on language, repository and harness.

1. **Wire checks into the workflow.** Do not rely on the agent to remember them. **Measured:** [Krishnamurthi and Flatt](https://arxiv.org/abs/2606.01522) report improved repair rates with richer diagnostics, including for a 14B model; their study used one language and a small set of seeded errors. **Vendor guidance:** [Pyrefly](https://pyrefly.org/blog/type-checking-agentic-workflows/) reports that type feedback helped in well-typed repositories but distracted agents in poorly typed ones, and that end-only feedback was not acted on. **Measured:** A [TypeScript/JavaScript benchmark](https://www.worldprogramming.org/posts/type-errors-cost-our-coding-agents-under-1-of-their-time-xe5han) reported typing did not reliably improve success when agents seldom ran the checker; attribution to Evil Martians is unverified because the post is hosted elsewhere. See [agent tooling](10-agent-tooling.md) for the LSP gate and validation-skipping measurements.

2. **Use strictness for new code and ratchet legacy code.** **Judgment:** Preserve a strict baseline for new work while reducing an owned legacy baseline, rather than weakening the new standard. **Vendor guidance:** [TypeScript 7](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/) enables `strict` by default; [pyright](https://github.com/microsoft/pyright/blob/main/docs/configuration.md) and [mypy](https://mypy.readthedocs.io/en/stable/config_file.html) support scoped configuration. In Rust the compiler supplies the type boundary; add [Clippy](https://doc.rust-lang.org/stable/clippy/index.html) correctness lints before broader style groups. Tool capability is not proof that a particular strictness level improves agent outcomes.

3. **Make feedback cheap; gate at package scope.** **Vendor guidance:** [TypeScript 7](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/) reports build speedups; [project references](https://www.typescriptlang.org/docs/handbook/project-references.html) support incremental builds. Mypy and Ruff use caches. **Judgment:** Use caching rather than restricting the authoritative type check to changed files. Changed-file diagnostics can help during editing but miss cross-file and layering violations; run relevant whole-graph checks in CI.

4. **Bound and structure output.** **Vendor guidance:** [Ruff](https://docs.astral.sh/ruff/settings/), [ESLint](https://eslint.org/docs/latest/use/command-line-interface), [Biome](https://biomejs.dev/reference/cli/) and [pyright](https://github.com/microsoft/pyright/blob/main/docs/command-line.md) document machine-readable output. [Oxfmt](https://oxc.rs/docs/guide/usage/formatter/editors) documents editor formatting. **Judgment:** Show the most relevant errors first, cap displayed diagnostics and state how many were omitted. Include file, line, rule and actionable hint; apply safe fixes automatically and expose unsafe fixes for review. Formatting on save reduces layout churn. The effect of this output shape on agents is not well measured.

5. **Make warnings temporary.** **Judgment:** Treat correctness and architecture violations as errors. During migration, give each warning an owner and a baseline that ratchets down, then promote the rule to an error. An unowned warning can become a permanent exception.

## Suppression control

**Judgment:** Treat new `any`, type-ignore, `noqa` and lint-disable directives as changes requiring review. Permit narrow suppressions with a reason, detect unused suppressions and compare counts with a baseline. Fail CI on new broad suppressions while allowing approved narrow exceptions; an agent should not make a checker green by hiding a finding.

**Vendor guidance:** [ESLint](https://eslint.org/docs/latest/use/suppress-violations) supports counted suppressions and stale-suppression pruning; [Ruff RUF100](https://docs.astral.sh/ruff/rules/unused-noqa/) and [Biome](https://biomejs.dev/analyzer/suppressions/) detect unused suppressions. Tool capabilities do not decide whether an exception is justified.

## Enforce architecture and contracts

The following tools enforce rules a team specifies; they do not establish that those rules reflect the intended architecture. [Architecture documentation](06-architecture-documentation.md) reports dependency rules that were already broken when written. Confirm the actual boundary and owner before enforcing it.

| Ecosystem/contract | Tool | Enforces |
| --- | --- | --- |
| JavaScript / TypeScript | [dependency-cruiser](https://github.com/sverweij/dependency-cruiser/blob/main/doc/rules-reference.md) | Configured dependency rules |
| Python | [import-linter](https://import-linter.readthedocs.io/en/stable/contract_types/layers/) | Layer and forbidden-import contracts |
| JVM | [ArchUnit](https://www.archunit.org/userguide) | Configured architecture rules |
| Protobuf | [buf breaking](https://buf.build/docs/breaking/rules/) | Selected schema compatibility rules |
| OpenAPI | [oasdiff](https://github.com/oasdiff/oasdiff/blob/main/docs/BREAKING-CHANGES.md) | Selected breaking API changes |

**Judgment:** Use whole-relevant-graph checks for dependencies and compare public contracts against an appropriate baseline. A successful static check does not replace integration tests, runtime evidence or security review. See [constraints by role](12-constraints-by-role.md) for the obligations an implementer needs at the change site and [agent rules](09-agent-rules.md) for prose versus enforcement.

## Plan checks in architecture documentation

**Practitioner:** [arc42 section 8](https://docs.arc42.org/section-8/) covers crosscutting concepts, not fitness functions. Place quality goals and measurable scenarios in [section 1](https://docs.arc42.org/section-1/) and [section 10](https://docs.arc42.org/section-10/), tool and strictness decisions in [section 9](https://docs.arc42.org/section-9/) ADRs, and relevant practices in section 8. [Ford, Parsons and Kua](https://nealford.com/books/buildingevolutionaryarchitectures.html) define an architectural fitness function as an objective integrity assessment of an architectural characteristic.

**Judgment:** Executable rules live in configuration and tests; architecture documentation states the invariant, consequence, enforcing check, owner and ratchet, not configuration syntax. The following entries are illustrative:

| Rule | Enforcing check | Owner | Ratchet / status |
| --- | --- | --- | --- |
| Domain code cannot import UI or infrastructure internals | Whole-graph dependency rule in CI | Domain architecture owner | Existing exceptions owned and reduced |
| New Python modules meet strict typing | Strict type-check gate | Python package owner | Legacy baseline ratchets down |
| Public API changes remain compatible | `buf breaking` or oasdiff against main | API owner | Breaking changes require an explicit decision |

## Smaller models

**Judgment:** Keep the path from failure to fix short: automatic formatting, one documented `check` command, a small diagnostic batch with explicit truncation and a required package check before completion. Make the fast loop advisory during editing and the bounded package check a hard gate. **Vendor guidance:** [Pyrefly](https://pyrefly.org/blog/type-checking-agentic-workflows/) reports that timely separate feedback was more useful than end-only feedback in its workflow.

Stricter diagnostics do not always help. **Measured:** [Generative Compilation](https://arxiv.org/abs/2607.13921) reports compiler-guided Rust generation reduced errors overall, but its 9B model regressed on one task. A check must still reach the agent, and the agent must act on the result.

## Gaps and uncertainty

Evidence is limited and conflicting. The TypeScript/JavaScript comparison is confounded by task labels, checker use and sample size, and its attribution is unverified. Type-constrained generation has opposing results when the constrainer is incomplete: see [PLDI 2025](https://arxiv.org/abs/2504.09246) and the [2026 analysis](https://arxiv.org/abs/2606.21619). No cited study establishes an optimal diagnostic cap, strictness level or architecture-check timing for small agents. Go and .NET options and the agent-resistance of fitness functions were not verified. The findings here are reviewer-reported and not rechecked against their sources; see [sources](sources.md).
