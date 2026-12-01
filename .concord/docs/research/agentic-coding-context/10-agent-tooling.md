# Agent tooling: make essential actions automatic

**Judgment:** Give a small model a compact, well-described tool set and make essential actions automatic. Do not assume the model will notice a missing tool, select a specialized tool reliably or verify its own work. **Measured:** [Zhao et al.](https://arxiv.org/abs/2610.32131) report resolution rates differing by up to 44 percentage points for the same model across six coding harnesses and three lightweight models. The model and harness are a pairing, not independent performance guarantees.

## Tools by phase

### Elicitation

Use a structured ask-user tool, then record the resulting requirements concisely. **Measured:** [Ambig-SWE](https://arxiv.org/abs/2502.13069) found that models often failed to detect underspecification; Qwen 3 Coder never asked under any prompt, leaving it at chance-level 0.50 accuracy. With interaction, Deepseek-v2 and Llama 3.1 70B recovered 59% and 54% of full-information performance against 89% for Claude Sonnet 4. Prompting helped some models, while others over- or under-interacted. A tool alone does not ensure an agent asks.

**Judgment:** For consequential ambiguity, have the harness pause or require an explicit choice to proceed with an assumption. **Vendor guidance:** Claude Code documents [AskUserQuestion](https://code.claude.com/docs/en/tools-reference); its existence is not comparative evidence. See [research and elicitation loops](08-research-and-elicitation-loops.md) for asking rules and recording answers.

### Architecture and planning

Use bounded file and symbol search, read-only inspection and a small plan or todo tool. **Measured:** [Agentless](https://arxiv.org/abs/2407.01489) reported correct localization on SWE-bench Lite of 20.7% at line level, 50.3% at function level and 69.7% at file level. [AutoCodeRover](https://arxiv.org/abs/2404.05427) used AST-backed class, method and code search and resolved 19% of SWE-bench Lite. [RepoGraph](https://arxiv.org/abs/2410.14684) reported modest gains, with flattened multi-hop information sometimes worse.

**Judgment:** Prefer targeted symbol and reference search and a compact map to a sprawling graph or repository dump. **Measured:** [Fan et al.](https://arxiv.org/abs/2609.20804) found planning mainly saved cost for stronger models, with little change in accuracy. A plan tool is a coordination aid, not proof that a design is sound.

### Implementation

Provide file read, bounded search, a model-compatible edit tool and shell for the rest. **Measured:** [SWE-agent](https://arxiv.org/html/2405.15793) reported GPT-4 Turbo resolving 18% of 300 SWE-bench Lite issues with its full interface versus 11% with shell alone. Edit-time linting and concise file views contributed in single-run ablations. Its iterative search tool performed worse than no search tool in one ablation: a poorly shaped tool can hurt.

**Vendor guidance:** The [Codex prompting guide](https://developers.openai.com/cookbook/examples/gpt-5/codex_prompting_guide) recommends the trained `apply_patch` format and shell; custom tools such as semantic search need more tuning. **Judgment:** Separate read from write and use the edit format the model handles best.

### Verification

Run a focused test first, then lint or type checks and inspect the diff. **Measured:** In [SWE-agent](https://arxiv.org/html/2405.15793), 51.7% of trajectories had at least one linter-rejected edit; eventual edit success fell from 90.5% to 57.2% after a prior failed edit. [To Run or Not to Run](https://arxiv.org/abs/2606.26978) reports that a Qwen2.5-Coder-32B agent ran validation in only 52.3% of failing cases.

**Practitioner:** In the small [LSP-for-LLMs experiment](https://github.com/ianbarber/lsps-for-llms/blob/main/REPORT.md), language-server tools were mostly unused without instructions. A type-checker gate at turn end raised accepted outcomes from 1 to 11 of 12 seeded defects, while automatic diagnostic delivery did not help. **Measured:** [A patch validation study](https://arxiv.org/abs/2503.15223) reports patches that passed agent-run validation but failed developer tests. A pass is not proof of correctness.

**Judgment:** Run focused checks through hooks and return concise failures with a file, location and actionable text. A completion gate should report failures, not hide them. See [agent rules](09-agent-rules.md) for prose versus enforcement.

**Judgment:** Separate fast edit-time diagnostics from the affected-package completion gate and whole-graph CI checks. See [static checks](13-static-checks.md) for setup, timing and suppression control.

## Which tools need harness wiring?

There is no reliable universal “always used” set. Familiar file read, shell and edit tools are sensible defaults, not guarantees. **Measured:** A [study of sub-2B models](https://arxiv.org/abs/2609.07370) found only 5 of 1,000 raw responses directly parseable as JSON. [Bellam et al.](https://arxiv.org/abs/2610.33958) report that small models called semantic search less often when more tools competed. Evidence that models notice a tool's absence is thin: non-use does not directly test that counterfactual.

The following wiring is **Judgment**; observed behaviors are limited to the sources above and do not establish universal tool-use rates.

| Tool | Typical small-model behaviour | Harness wiring that makes it reliable |
| --- | --- | --- |
| File read, search, edit, shell | Used if familiar; protocol failures are possible. | Use a model-compatible edit format and structured output. |
| Test runner | Often skipped. | Run on edit or gate completion. |
| Lint and type check | Can be left uncalled. | Run on edit and gate at turn end. |
| Symbol/reference search and LSP | May go unused without instruction. | Name the tool in the brief or checklist; expose few tools. |
| Ask-user | Can be under- or over-used. | Pause on consequential ambiguity. |
| Versioned docs lookup | No general usage rate established. | Add when the task depends on a library or platform API. |
| Git diff/status/history | No general usage rate established. | Include diff and status in completion review; use history when needed. |
| Browser/screenshot for UI | No general small-model evidence. | Capture rendered evidence that source inspection cannot provide. |
| Todo/plan | Cost benefit was mainly observed for stronger models. | Keep a compact plan for tasks that need coordination. |

**Vendor guidance:** [Claude Code hooks](https://code.claude.com/docs/en/hooks-guide) provide deterministic actions, unlike instructions that a model [may ignore](https://code.claude.com/docs/en/best-practices). A harness must still choose when to run a hook and how to handle its result.

## Design the tool surface

**Vendor guidance:** [Anthropic](https://www.anthropic.com/engineering/writing-tools-for-agents) recommends a minimal viable set because overlapping tools make choices ambiguous. Use descriptive names, semantic identifiers, concise filtered or paginated output, and errors that explain recovery. **Judgment:** Expose a few task-shaped commands rather than mirroring an entire API. **Measured:** [LongFuncEval](https://arxiv.org/abs/2505.10570) reports large selection-accuracy drops as the number of functions grows, especially for smaller models. No cited source establishes a numeric ceiling for coding tools.

Defer rarely used definitions rather than loading every tool at once. **Vendor guidance:** In one [MCP code-execution example](https://www.anthropic.com/engineering/code-execution-with-mcp), Anthropic reports cutting tool-definition context from 150,000 to 2,000 tokens through code execution and progressive disclosure. That example does not establish a general performance gain.

For MCP tools, provide `outputSchema` where appropriate and report tool failures with `isError: true` and actionable feedback; see the [MCP tools specification](https://modelcontextprotocol.io/specification/2026-07-28/server/tools). Separate reads from writes as described in [OpenAI tool guidance](https://developers.openai.com/plugins/plan/tools). Validate input and sanitize output. Treat annotations as untrusted hints: the [MCP schema](https://github.com/modelcontextprotocol/specification/blob/main/schema/2026-07-28/schema.ts) defines pessimistic defaults, including `readOnlyHint: false` and `destructiveHint: true`. **Judgment:** add MCP when it provides a bounded capability a CLI does not, not as another mandatory layer. See [repository structure](05-repository-structure.md) for where tool entry points and MCP configuration live.

## Recommended minimum

**Judgment:** This is a synthesis, not an evaluated bundle: file read; bounded text and symbol/reference search; a model-compatible edit tool; shell; a focused test runner; lint and type checks; diff, status and history; and a compact todo or plan. Add versioned documentation lookup when the task depends on an external API. Run required tests and checks automatically, and reserve structured user questions for genuine ambiguity.

## Gaps and uncertainty

No cited primary study sweeps coding-agent tool-set size with model and harness held constant. Several sources are preprints or narrow experiments; vendor documentation describes intended behavior, not independent efficacy. Except for Ambig-SWE, the findings here are reviewer-reported and not rechecked against their sources; see [sources](sources.md). Evidence supports harness enforcement and careful tool design more strongly than a universal ranking of tools.
