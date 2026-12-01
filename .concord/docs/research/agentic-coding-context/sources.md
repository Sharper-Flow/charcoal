# Sources and verification

“Primary text read” means the cited numbers and claims were checked against the source text on 30 November 2026: the full text of Chen et al.; the abstract, introduction and arXiv record of Ghimire and Damian and of dos Santos et al.; and the cited tables or sections of the other entries so marked. “Reported by reviewer” means a research reviewer stated they fetched or verified the source, but the claim has not been rechecked against it; it does not assert independent replication. Where a scope description says “unspecified”, the reviewer did not report a sample or model count.

## Studies and experiments

| Source | What it measured or claims; sample/model scope | Checked |
| --- | --- | --- |
| [Ghimire and Damian, Does the Agent's Map Match the Territory?](https://arxiv.org/abs/2611.29916) | Context-file path claims and dependency rules; 3,602 files, 3,346 projects, v1. Cervantes et al. is a secondary citation through this paper. | Primary text read |
| [dos Santos et al., Configuration Smells in AGENTS.md Files](https://arxiv.org/abs/2606.15828) | Configuration smells in 100 popular repositories, v5, SCAM 2026. Abstract figures checked. The body figures for three other smells were not located in the rendered text; they sum with the abstract figures to the 207 smell instances the introduction reports. | Primary text read |
| [SWE-bench Pro v2](https://arxiv.org/html/2509.16941v2) | Resolution with added requirements and interfaces (table 3); GPT-5 (high) and Opus 4.1; also model gap by changed-file count. | Primary text read |
| [Gloaguen et al.](https://arxiv.org/html/2602.11988v3) | Context files and repository overviews; 438 existing-repository Python tasks (300 SWE-bench Lite, 138 CTXbench); Claude Code with Sonnet 4.5, Codex with GPT-5.2 and GPT-5.1 mini, Qwen Code with Qwen3-30B-coder. | Primary text read |
| [Lulla et al.](https://arxiv.org/html/2601.20404v2#S4.T1) | Context files, runtime and tokens; 10 repositories, 124 PRs; correctness not graded. | Reported by reviewer |
| [Ambig-SWE](https://arxiv.org/abs/2502.13069): [results](https://arxiv.org/html/2502.13069v3#S4.T2) and [limitations](https://arxiv.org/html/2502.13069v3#S7) | Underspecification detection and interaction; missed clarification within three turns under three prompt strengths; Sonnet 4, Sonnet 3.5, Haiku 3.5, Qwen 3 Coder 480B, Deepseek-v2 and Llama 3.1 70B; GPT-4o simulated user. | Primary text read |
| [SWE-Clar](https://arxiv.org/html/2610.31854v1#S3.SS3) | Clarification and delivery on 100 greenfield Upwork commissions of at least US$4,000; nine models in the main comparison; requirement-condition and timing comparisons used GPT-5.6 Luna and GLM-5.3 Flash; simulated client. | Primary text read |
| [METR task horizons](https://arxiv.org/html/2503.14499v4) | Task completion time horizons by model and evaluation conditions; July 2026 revision. | Reported by reviewer |
| [ClarifyGPT](https://arxiv.org/abs/2310.10996) | Clarification for programming tasks; sample unspecified. | Reported by reviewer |
| [Specificity and reasoning](https://arxiv.org/abs/2512.02246) | Specificity effects in a small reasoning study; model sizes compared. | Reported by reviewer |
| [Specificity and code generation](https://arxiv.org/abs/2602.15228) | Added specification detail did not reliably improve correctness; coding tasks, scope unspecified. | Reported by reviewer |
| [Ambiguity experiments](https://arxiv.org/html/2507.20439) | Mixed model-size effects under ambiguity; scope unspecified. | Reported by reviewer |
| [IFScale](https://arxiv.org/abs/2507.11538) | Compliance as instruction requirements accumulate; scope unspecified. | Reported by reviewer |
| [Zhang et al.](https://arxiv.org/abs/2604.11088) | Rule sources, counts and per-rule ablation; more than 5,000 runs of Claude Code with Opus 4.6 on 58 discriminative SWE-bench Verified tasks; authors scope all claims to that configuration. | Primary text read |
| [VeyraBench](https://arxiv.org/abs/2607.19257) | Instruction-count compliance on synthetic tasks across tested models; perfect-response rates fell to zero by 80 instructions. | Reported by reviewer |
| [Zheng et al., personas](https://aclanthology.org/2024.findings-emnlp.888/) | Persona effects on factual accuracy; no general gain reported. | Reported by reviewer |
| [Yin et al., politeness](https://aclanthology.org/2024.sicon-1.2/) | Prompt politeness and performance; rudeness often hurt, extra politeness did not reliably help. | Reported by reviewer |
| [Dobariya and Kumar](https://arxiv.org/abs/2510.04950) | Politeness effects on one GPT-4o quiz set; contrasting outcome. | Reported by reviewer |
| [Reasoning prompts in coding](https://aclanthology.org/2026.acl-srw.13/) | Reasoning-prompt effect on small base and instruction-tuned Qwen variants. | Reported by reviewer |
| [Laban et al.](https://arxiv.org/abs/2505.06120) | Early assumptions, recovery and model-size effects; scope unspecified. | Reported by reviewer |
| [Shi et al., irrelevant context](https://proceedings.mlr.press/v202/shi23a/shi23a.pdf) | Irrelevant context and accuracy on GSM-IC; not a coding-project study. | Reported by reviewer |
| [Chroma, context rot](https://research.trychroma.com/context-rot) and [alternate page](https://www.trychroma.com/research/context-rot) | Input-length degradation across 18 models; not specifically stale project warnings. | Reported by reviewer |
| [Chen et al., Don't Guess, Just Ask: Evaluating Interactive Requirement Clarification for Repository-Level Software Development](https://arxiv.org/html/2610.13022v1) | arXiv 2610.13022v1, 9 October 2026; 341 tasks (100 MiniApp, 140 GameCraft, 101 WebGen), six clarification models, simulated users and LLM judge. Code generation used Codex with GPT-5.6-Sol only. See [research and elicitation loops](08-research-and-elicitation-loops.md) for measurements and limits. | Primary text read |
| [Constraint Decay](https://arxiv.org/html/2605.06445v2#S5) | Architecture, database and ORM constraints on fixed API behavior; 80 greenfield and 20 feature tasks across eight web frameworks; Mini-SWE-Agent and OpenHands with several open and closed models. | Primary text read |
| [NL2Repo-Bench](https://arxiv.org/html/2512.12730v2#S4.T8) | Revealed upstream tests for 104 Python libraries; Sonnet 4.5 in Claude Code. | Primary text read |
| [Repository-repair test experiment](https://arxiv.org/html/2609.09133v1#S5.SS2.SSS1) | Reliable versus self-generated tests for a smaller Qwen agent; repository repair. | Reported by reviewer |
| [ProgramBench](https://arxiv.org/html/2605.03546v1#S4.SS1) | Explicit language restrictions and language preferences; nine models, 200 programs. | Reported by reviewer |
| [BigCodeBench spec-first study](https://iscap.us/proceedings/2026/pdf/6729.pdf) | Spec Kit-style workflow cost and pass rates; 296 pairs, programming exercises, including GPT-5.4 mini. | Reported by reviewer |
| [Field research on specification-driven development](https://arxiv.org/abs/2608.25202v5) | Reported planning and review costs and perceived reliability; scope unspecified. | Reported by reviewer |
| [REALM](https://arxiv.org/abs/2607.27250) | Context-file outcomes; 288 runs, 17 tasks, three repositories, two agents; correctness did not move. | Reported by reviewer |
| [Chatlatanagulchai et al.](https://arxiv.org/abs/2511.12884) | Content categories across 2,303 context files. Ghimire and Damian's introduction cites the same 68.1% architecture figure. | Reported by reviewer |
| [Mohsenimofidi et al.](https://arxiv.org/abs/2510.21413) | Context-file structure and mean lengths across 466 projects. | Reported by reviewer |
| [Zhao et al.](https://arxiv.org/abs/2610.32131) | Coding harness effects across three lightweight models and six harnesses; October 2026. | Reported by reviewer |
| [Agentless](https://arxiv.org/abs/2407.01489) | Repository localization at line, function and file levels on SWE-bench Lite. | Reported by reviewer |
| [AutoCodeRover](https://arxiv.org/abs/2404.05427) | AST-backed code search and SWE-bench Lite resolution. | Reported by reviewer |
| [RepoGraph](https://arxiv.org/abs/2410.14684) | Repository graph representations and coding-agent performance. | Reported by reviewer |
| [Fan et al.](https://arxiv.org/abs/2609.20804) | Planning, cost and accuracy across models of differing strengths. | Reported by reviewer |
| [SWE-agent](https://arxiv.org/html/2405.15793) | Interface ablations, edit feedback and resolution on SWE-bench Lite. | Reported by reviewer |
| [To Run or Not to Run](https://arxiv.org/abs/2606.26978) | Validation behavior of a Qwen2.5-Coder-32B agent in failing cases. | Reported by reviewer |
| [Agent validation and developer tests](https://arxiv.org/abs/2503.15223) | Patches passing agent-run validation but failing developer tests. | Reported by reviewer |
| [Sub-2B model tool responses](https://arxiv.org/abs/2609.07370) | JSON parseability of responses from models below 2B parameters. | Reported by reviewer |
| [Bellam et al.](https://arxiv.org/abs/2610.33958) | Tool competition and semantic-search use by smaller models. | Reported by reviewer |
| [LongFuncEval](https://arxiv.org/abs/2505.10570) | Function-selection accuracy as the number of functions grows. | Reported by reviewer |
| [Onagh and Nayebi, specification explicitness](https://arxiv.org/pdf/2611.20195) | Requirements content, structure and hidden-test failures; controlled experiment with 72 participants implementing Python tasks with an LLM; ICSE 2026 per its arXiv record. | Primary text read |
| [CLARITI](https://arxiv.org/abs/2604.14624) | Clarification efficiency and resolution rate, including an 8B model and GPT-5. | Reported by reviewer |
| [Prism](https://arxiv.org/abs/2601.08653) | Question batching and dependency ordering for web-intent clarification. | Reported by reviewer |
| [ClarifyCodeBench](https://arxiv.org/abs/2607.00711) | Coding-model clarification and effects of accumulated ambiguity. | Reported by reviewer |
| [HumanEvalComm](https://arxiv.org/abs/2406.00215) | Clarification and coding outcomes on 762 ambiguous tasks; 2025. | Reported by reviewer |
| [Learning to Ask](https://aclanthology.org/2025.emnlp-main.1104/) | Missing information in 1,000 real queries and agent clarification; EMNLP 2025. | Reported by reviewer |
| [Eckhardt et al.](https://www.computer.org/csdl/proceedings-article/re/2016/4121a046/12OmNxH9XfB) | Incompleteness of industrial performance requirements; IEEE RE 2016. | Reported by reviewer |
| [Robiolo et al.](https://arxiv.org/abs/1909.12716) | Documentation of quality requirements among 398 survey responses; 2019. | Reported by reviewer |
| [MAST](https://arxiv.org/abs/2503.13657) | Multi-agent failure modes, including termination and verification; NeurIPS 2025. | Reported by reviewer |
| [Dhar et al.](https://arxiv.org/abs/2403.01709) | LLM-generated architectural design decisions; 2024. | Reported by reviewer |
| [Su et al.](https://arxiv.org/abs/2602.07609) | ADR violation detection across 980 ADRs and 109 repositories; 2026. | Reported by reviewer |
| [Cervantes et al.](https://arxiv.org/abs/2506.22688) | LLM-assisted Attribute-Driven Design, structured iteration and human review; 2025 preprint. | Reported by reviewer |
| [Li et al., Learning to Commit](https://arxiv.org/abs/2603.26664) | Agent PR rejection reasons, including conventions and duplicated functionality. | Reported by reviewer |
| [Sun et al.](https://arxiv.org/abs/2608.24569) | Constraint compression and retention of binding force, status and ownership. | Reported by reviewer |
| [DevIntent](https://arxiv.org/abs/2608.07614) | Hidden-constraint violations among solutions passing stated tests; Haing et al., 2026. | Reported by reviewer |
| [Irion et al.](https://arxiv.org/abs/2605.04973) | Tool awareness of infrastructure and organizational constraints; 2026. | Reported by reviewer |
| [Tsuchida et al.](https://arxiv.org/abs/2611.04367) | Policy compliance across models, harnesses and wording; 2026. | Reported by reviewer |
| [Krishnamurthi and Flatt](https://arxiv.org/abs/2606.01522) | Diagnostic richness and repair rates, including a 14B model; one language, small seeded errors. | Reported by reviewer |
| [Generative Compilation](https://arxiv.org/abs/2607.13921) | Compiler-guided Rust generation and model-dependent results; 2026. | Reported by reviewer |
| [Type-constrained generation, PLDI 2025](https://arxiv.org/abs/2504.09246), [2026 analysis](https://arxiv.org/abs/2606.21619) | Effects of type constraints and incomplete constrainers. | Reported by reviewer |
| [TypeScript/JavaScript agent benchmark](https://www.worldprogramming.org/posts/type-errors-cost-our-coding-agents-under-1-of-their-time-xe5han) | Typing, checker use and agent success; attribution to Evil Martians unverified because the reported host differs. | Reported by reviewer |
| [Generated regression tests](https://arxiv.org/abs/2610.11835) | Generated regression tests asserting faulty behavior. | Reported by reviewer |
| [Refinement against visible tests](https://arxiv.org/abs/2511.16858) | Overfitting when code is refined against visible tests. | Reported by reviewer |
| [Property-based and example-based edge cases](https://arxiv.org/abs/2510.25297) | Complementary edge-case detection across 16 problems. | Reported by reviewer |
| [Meta mutation-guided test generation](https://arxiv.org/abs/2501.12862) | Mutation-guided test generation; bounded promising results. | Reported by reviewer |
| [ImpossibleBench](https://arxiv.org/abs/2510.20270) | Test manipulation by coding agents. | Reported by reviewer |
| [TDD-Bench Verified](https://arxiv.org/abs/2412.02883), [Otter](https://arxiv.org/abs/2502.05368) | Test-first coding benchmark benefits; Otter includes Mistral-large. | Reported by reviewer |

## Vendor documentation and case studies

| Source | What it measures or claims; sample/model scope | Checked |
| --- | --- | --- |
| [SWE-bench Verified](https://openai.com/index/introducing-swe-bench-verified/) | Benchmark verification and tests demanding unstated behavior; benchmark task review. | Reported by reviewer |
| [Anthropic Haiku 5.5 prompting](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-haiku-5-5) | Verification instructions, token cost and handback behavior; vendor guidance for Haiku 5.5. | Reported by reviewer |
| [Anthropic prompting](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) | Roles and clear instructions; vendor guidance, model scope not specified. | Reported by reviewer |
| [Anthropic context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) | Focused context and representative examples; vendor guidance. | Reported by reviewer |
| [Anthropic long-running harnesses](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents), [research page](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents) | Incomplete end-to-end checks, feature status and progress notes; includes Opus 4.5 experiments; 26 November 2025. | Reported by reviewer |
| [Anthropic Claude Code advice, April 2025](https://www.anthropic.com/research/claude-code-best-practices) | Recommends emphasis in instructions; vendor practice. | Reported by reviewer |
| [Anthropic system prompts](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/system-prompts) | Warns strong prompting can produce excessive tool or skill use; Opus 4.5/4.6. | Reported by reviewer |
| [Claude Code memory](https://code.claude.com/docs/en/memory), [effective instructions](https://code.claude.com/docs/en/memory#write-effective-instructions) | Instruction loading, conflicts, imports, compaction and concise instructions; client-version dependent. | Reported by reviewer |
| [Claude Code best practices](https://code.claude.com/docs/en/best-practices), [unseen context](https://code.claude.com/docs/en/best-practices#tell-claude-what-it-cant-see), [enforcement](https://code.claude.com/docs/en/best-practices#enforce-the-rules-that-cant-have-exceptions) | Supply unseen facts and enforce hard rules; vendor guidance. | Reported by reviewer |
| [Claude skills](https://code.claude.com/docs/en/skills), [skill best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices) | Skill discovery, progressive loading, budgets and model differences; vendor guidance. | Reported by reviewer |
| [Claude settings](https://code.claude.com/docs/en/settings), [Claude MCP](https://code.claude.com/docs/en/mcp) | Shared/local settings and MCP configuration; client documentation. | Reported by reviewer |
| [Copilot task guidance](https://docs.github.com/en/copilot/tutorials/cloud-agent/get-the-best-results) | Task scope and acceptance guidance; vendor documentation. | Reported by reviewer |
| [Copilot CLI instructions](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-custom-instructions) | Instruction combination and precedence; client-specific documentation. | Reported by reviewer |
| [Copilot onboarding](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/add-custom-instructions/add-repository-instructions), [instruction types](https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions), [support matrix](https://docs.github.com/en/copilot/reference/custom-instructions-support) | Maps, configuration types and surface support; vendor documentation. | Reported by reviewer |
| [Codex best practices](https://developers.openai.com/codex/learn/best-practices), [plan first](https://developers.openai.com/codex/learn/best-practices#plan-first-for-difficult-tasks) | Task context and planning; vendor guidance. | Reported by reviewer |
| [Codex AGENTS.md](https://developers.openai.com/codex/guides/agents-md), [agent configuration](https://learn.chatgpt.com/docs/agent-configuration/agents-md), [prompting](https://learn.chatgpt.com/docs/prompting) | Scoped instructions, checks, context limits and task prompts; version-specific vendor documentation. | Reported by reviewer |
| [Codex agent configuration: AGENTS.md](https://developers.openai.com/codex/agent-configuration/agents-md) | Concrete command-shaped instructions and formatting checks in CI; vendor guidance. | Reported by reviewer |
| [Codex goals](https://developers.openai.com/cookbook/examples/codex/using_goals_in_codex), [skills](https://learn.chatgpt.com/docs/build-skills), [tool design](https://developers.openai.com/plugins/plan/tools) | Goals, skills and tool boundaries; vendor guidance. | Reported by reviewer |
| [OpenAI harness engineering](https://openai.com/index/harness-engineering/) | Repository knowledge, executable invariants, design docs and active/completed execution plans; 11 February 2026 vendor case study, not general proof. | Reported by reviewer |
| [GitHub Spec Kit](https://github.com/github/spec-kit), [template](https://raw.githubusercontent.com/github/spec-kit/main/templates/spec-template.md), [introduction](https://github.blog/ai-and-ml/generative-ai/spec-driven-development-with-ai-get-started-with-a-new-open-source-toolkit/) | Separates requirements from technical planning; project documentation and vendor guidance. | Reported by reviewer |
| [Kiro feature specs](https://kiro.dev/docs/specs/feature-specs/), [technical design first](https://kiro.dev/docs/specs/feature-specs/tech-design-first/), [steering](https://kiro.dev/docs/steering/) | Requirements-first and design-first paths and persistent project context; vendor guidance. | Reported by reviewer |
| [Kiro specs](https://kiro.dev/docs/specs/), [plan mode](https://kiro.dev/docs/specs/plan.md) | Persistent feature specs and conversational plan mode; vendor guidance. | Reported by reviewer |
| [Devin instructions](https://docs.devin.ai/essential-guidelines/instructing-devin-effectively.md) | Useful context, paths and constraints; vendor guidance. | Reported by reviewer |
| [Amp prompting](https://ampcode.com/docs/prompting), [Amp AGENTS.md](https://ampcode.com/docs/customize/agents-md) | Paths, verification and standing instructions; vendor guidance. The prompting page rendered and supports the cited claims; the AGENTS.md page was not rechecked. | Primary text read (prompting page) |
| [Cursor agent practices](https://cursor.com/blog/agent-best-practices#using-plan-mode) | Plan mode; vendor guidance. The page rendered Cursor content on 30 November 2026. | Primary text read |
| [Cursor rules](https://cursor.com/docs/rules) | Project rules in `.cursor/rules`, `AGENTS.md` support and “Keep rules under 500 lines”. On 30 November 2026 this URL and `cursor.com/docs/context/rules` both redirected to a Grok-branded rules page at `docs.grok.com`; the Cursor wording was read only from a cached copy. | Cached copy read; live URL unreliable |
| [Aider FAQ](https://aider.chat/docs/faq.html#how-do-i-turn-on-the-repository-map), [tips](https://aider.chat/docs/usage/tips.html), [conventions](https://aider.chat/docs/usage/conventions.html) | Repository-map limits, task size and concrete conventions; tool documentation. | Reported by reviewer |
| [Aider model support](https://aider.chat/docs/llms.html) | Less capable models can fail editing protocols despite returning code; tool documentation. | Reported by reviewer |
| [Mistral Devstral](https://mistral.ai/news/devstral) | Vendor reports a 24B model outperforming much larger models under the same coding scaffold; not a test of instruction counts. | Reported by reviewer |
| [Cognition, multi-agent context](https://cognition.ai/blog/dont-build-multi-agents) | Context and multi-agent coordination; vendor practitioner account. | Reported by reviewer |
| [Basis monorepo](https://www.getbasis.ai/blogs/how-we-made-our-monorepo-ergonomic-for-agents) | More than 100 nested agent instruction files; one company case study. | Reported by reviewer |
| [LinkedIn data governance](https://www.linkedin.com/blog/engineering/data-management/shifting-left-on-governance-datahub-and-schema-annotations) | Schema ownership metadata and build checks; company case study. | Reported by reviewer |
| [Claude Code tools reference](https://code.claude.com/docs/en/tools-reference) | AskUserQuestion and other available tools; product documentation. | Reported by reviewer |
| [Claude Code hooks](https://code.claude.com/docs/en/hooks-guide) | Deterministic hooks for lifecycle events; product documentation. | Reported by reviewer |
| [Codex prompting guide](https://developers.openai.com/cookbook/examples/gpt-5/codex_prompting_guide) | Model-compatible patch and shell tools and custom-tool tuning; vendor guidance. | Reported by reviewer |
| [Anthropic, writing tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents) | Minimal tool sets, task-shaped interfaces, tool descriptions and actionable feedback; 11 September 2025. The `engineering` URL redirects to `anthropic.com/research/writing-tools-for-agents`. | Reported by reviewer |
| [Anthropic code execution with MCP](https://www.anthropic.com/engineering/code-execution-with-mcp) | Progressive tool disclosure and token use in an MCP example; 4 November 2025. | Reported by reviewer |
| [Spec Kit clarify](https://raw.githubusercontent.com/github/spec-kit/main/templates/commands/clarify.md) | Ambiguity checklist, question budget and specification updates; project command template. | Reported by reviewer |
| [Kiro requirements-first](https://kiro.dev/docs/specs/feature-specs/requirements-first/) | Requirements and EARS-style acceptance criteria; vendor documentation. | Reported by reviewer |
| [Codex plan template](https://github.com/openai/codex/blob/main/codex-rs/collaboration-mode-templates/templates/plan.md) | Discoverable facts, user choices, ambiguity, migration and rollout in planning; vendor template. | Reported by reviewer |
| [Google Cloud approach to change](https://cloud.google.com/docs/cloud-approach-to-change) | Design-review requirements and reliability and security review for major changes. | Reported by reviewer |
| [Google Cloud architecture decision records](https://docs.cloud.google.com/architecture/architecture-decision-records) | Architectural decision records and their context; vendor guidance. | Reported by reviewer |
| [Spec Kit clarify checklist](https://github.com/github/spec-kit/blob/main/templates/commands/clarify.md) | Failure states, data lifecycle, integrations, operational limits and completion signals. | Reported by reviewer |
| [AWS OPS01-BP06](https://docs.aws.amazon.com/wellarchitected/latest/operational-excellence-pillar/ops_priorities_eval_tradeoffs.html) | Operational trade-offs and priorities; vendor guidance. | Reported by reviewer |
| [AWS Well-Architected Framework](https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html) | Security, reliability and cost pillars; vendor guidance. | Reported by reviewer |
| [Stripe idempotent requests](https://docs.stripe.com/api/idempotent_requests) | API-specific idempotency semantics; vendor documentation. | Reported by reviewer |
| [Pact can-i-deploy](https://docs.pact.io/pact_broker/can_i_deploy) | Compatibility checks for deployment; tool documentation. | Reported by reviewer |
| [Prisma expand-and-contract](https://www.prisma.io/dataguide/types/relational/expand-and-contract-pattern) | Staged relational data migration pattern; vendor guidance. | Reported by reviewer |
| [Pyrefly: type checking agentic workflows](https://pyrefly.org/blog/type-checking-agentic-workflows/) | Type feedback timing and repository typing quality; vendor practitioner account. | Reported by reviewer |
| [TypeScript 7.0](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/), [project references](https://www.typescriptlang.org/docs/handbook/project-references.html) | Strict defaults, build performance and incremental projects; vendor documentation. | Reported by reviewer |
| [Pyright configuration](https://github.com/microsoft/pyright/blob/main/docs/configuration.md), [mypy configuration](https://mypy.readthedocs.io/en/stable/config_file.html) | Path- or module-scoped typing configuration. | Reported by reviewer |
| [Clippy](https://doc.rust-lang.org/stable/clippy/index.html) | Rust lint groups and compiler-adjacent checks. | Reported by reviewer |
| [Ruff settings](https://docs.astral.sh/ruff/settings/), [ESLint CLI](https://eslint.org/docs/latest/use/command-line-interface), [Biome CLI](https://biomejs.dev/reference/cli/), [pyright CLI](https://github.com/microsoft/pyright/blob/main/docs/command-line.md) | Tool output and command-line configuration. | Reported by reviewer |
| [Oxfmt editor setup](https://oxc.rs/docs/guide/usage/formatter/editors) | Formatter integration with editors. | Reported by reviewer |
| [ESLint suppressions](https://eslint.org/docs/latest/use/suppress-violations), [Ruff unused noqa](https://docs.astral.sh/ruff/rules/unused-noqa/), [Biome suppressions](https://biomejs.dev/analyzer/suppressions/) | Suppression baselines and unused-suppression detection. | Reported by reviewer |
| [dependency-cruiser rules](https://github.com/sverweij/dependency-cruiser/blob/main/doc/rules-reference.md), [import-linter layers](https://import-linter.readthedocs.io/en/stable/contract_types/layers/), [ArchUnit user guide](https://www.archunit.org/userguide) | Dependency and architecture rules across ecosystems. | Reported by reviewer |
| [Buf breaking rules](https://buf.build/docs/breaking/rules/), [oasdiff breaking changes](https://github.com/oasdiff/oasdiff/blob/main/docs/BREAKING-CHANGES.md) | Protobuf and OpenAPI compatibility checks. | Reported by reviewer |
| [Spec Kit persisting specs](https://github.github.io/spec-kit/how-to/persisting-specs.html) | Feature artifact persistence and Living-Spec approach. | Reported by reviewer |
| [Codex ExecPlan](https://developers.openai.com/cookbook/articles/codex_exec_plans) | Self-contained living plan, progress, decisions and validation; archived recipe. | Reported by reviewer |
| [Cline Memory Bank](https://docs.cline.bot/best-practices/memory-bank) | Persistent project context, active context and progress; community instructions. | Reported by reviewer |
| [Claude Code permission modes](https://code.claude.com/docs/en/permission-modes.md) | Read-only plan mode; product documentation. | Reported by reviewer |
| [Pact](https://docs.pact.io/) | Contract testing between consumers and providers; tool documentation. | Reported by reviewer |
| [Hypothesis: property-based testing](https://hypothesis.works/articles/what-is-property-based-testing/) | Property-based testing and the need for a sound oracle; tool documentation. | Reported by reviewer |
| [METR reward hacking](https://metr.org/blog/2025-06-05-recent-reward-hacking/) | Reward hacking rate varying with access to scoring code; 5 June 2025. | Reported by reviewer |

## Standards, operations and design references

| Source | What it measures or claims; scope | Checked |
| --- | --- | --- |
| [Agent Skills specification](https://agentskills.io/specification), [AGENTS.md](https://agents.md/) | Skill format and nested instruction convention; client support varies. | Reported by reviewer |
| [MCP tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools), [MCP schema](https://github.com/modelcontextprotocol/specification/blob/main/schema/2026-07-28/schema.ts) | Tool output and error fields, annotations and defaults; version-specific specification. | Reported by reviewer |
| [GitHub CODEOWNERS](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners) | Automatic review requests; platform documentation. | Reported by reviewer |
| [DDD Reference](https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf) | Shared language and bounded contexts; design reference. | Reported by reviewer |
| [Design by Contract](https://se.inf.ethz.ch/~meyer/publications/computer/contract.pdf) | Interface obligations; design reference. | Reported by reviewer |
| [DORA loose coupling](https://dora.dev/capabilities/loosely-coupled-architecture/) | Architecture and independent change; research/practice guidance. | Reported by reviewer |
| [arc42](https://arc42.org/overview/), [ADR tips](https://docs.arc42.org/tips/9-9/), [C4 diagrams](https://c4model.com/diagrams), [C4 FAQ](https://c4model.com/faq), [tooling](https://c4model.com/tooling), [Diátaxis reference](https://diataxis.fr/reference/) and [how-to](https://diataxis.fr/how-to-guides/) | Architecture sections and decisions, diagram views and tooling, and reference versus task-oriented documentation. | Reported by reviewer |
| [Shape Up pitch](https://basecamp.com/shapeup/1.5-chapter-06), [vertical integration](https://basecamp.com/shapeup/3.2-chapter-11) | Problem, appetite, no-gos and vertical slices; practitioner method. | Reported by reviewer |
| [Google SRE data integrity](https://sre.google/sre-book/data-integrity/), [launch checklist](https://sre.google/sre-book/launch-checklist/) | Recovery and launch dependencies; SRE operational guidance. | Reported by reviewer |
| [SRE workbook service levels](https://sre.google/workbook/how-sre-relates/), [on-call](https://sre.google/workbook/on-call/) | Service-level objectives and operational playbooks; SRE guidance. | Reported by reviewer |
| [ODCS data contracts](https://datacontract.com/) | Data ownership, schema, quality and service-level contracts; standard/reference. | Reported by reviewer |
| [GitLab multi-version compatibility](https://docs.gitlab.com/development/multi_version_compatibility/), [avoiding downtime](https://docs.gitlab.com/development/database/avoiding_downtime_in_migrations/), [migration style](https://docs.gitlab.com/development/migration_style_guide/) | Staged compatibility and migration practices; GitLab-specific engineering guidance. | Reported by reviewer |
| [Microsoft secure design](https://learn.microsoft.com/en-us/azure/security/develop/secure-design), [SDL threat modeling](https://www.microsoft.com/en-us/securityengineering/sdl/threatmodeling) | Secure design and threat modeling; vendor guidance. | Reported by reviewer |
| [AWS decision doors](https://aws.amazon.com/blogs/enterprise-strategy/mental-models-for-your-digital-transformation/), [trade-offs](https://docs.aws.amazon.com/wellarchitected/latest/framework/ops_priorities_eval_tradeoffs.html) | Reversible versus hard-to-reverse decisions and operational trade-offs; vendor guidance. | Reported by reviewer |
| [EARS](https://ieeexplore.ieee.org/document/5328509) | Structured syntax for system requirements. | Reported by reviewer |
| [arc42 quality requirements](https://docs.arc42.org/section-10/) | Specific, measurable quality scenarios as acceptance criteria. | Reported by reviewer |
| [SEI Quality Attribute Workshops](https://www.sei.cmu.edu/library/quality-attribute-workshops-qaws-third-edition/) | Quality-attribute scenario method; third edition. | Reported by reviewer |
| [Google SRE book contents](https://sre.google/sre-book/table-of-contents/), [cascading failures](https://sre.google/sre-book/addressing-cascading-failures/) | Data integrity, distributed systems and retry amplification; operational reference. | Reported by reviewer |
| [ArchUnit](https://www.archunit.org/userguide/html/000_Index.html), [import-linter](https://import-linter.readthedocs.io/en/stable/contract_types/), [dependency-cruiser](https://github.com/sverweij/dependency-cruiser/blob/main/doc/cli.md) | Executable dependency constraints; tool documentation. | Reported by reviewer |
| [arc42 introduction](https://docs.arc42.org/section-1/), [crosscutting concepts](https://docs.arc42.org/section-8/), [decisions](https://docs.arc42.org/section-9/), [quality requirements](https://docs.arc42.org/section-10/) | Placement of quality goals, practices, decisions and scenarios. | Reported by reviewer |
| [Building Evolutionary Architectures](https://nealford.com/books/buildingevolutionaryarchitectures.html) | Definition of architectural fitness functions; Ford, Parsons and Kua. | Reported by reviewer |
| [Google reviewer guide](https://google.github.io/eng-practices/review/reviewer/looking-for.html) | Reviewing related documentation updates; 2022 snapshot. | Reported by reviewer |
| [Write the Docs: docs as code](https://www.writethedocs.org/guide/docs-as-code/) | Versioning and reviewing documentation alongside code. | Reported by reviewer |
| [arc42 FAQ on section 8](https://faq.arc42.org/questions/C-8-2/) | Automated testing as a possible crosscutting-concepts topic; cautions against covering everything. | Reported by reviewer |
| [Stryker thresholds](https://stryker-mutator.io/docs/stryker-js/configuration/) | Mutation-score thresholds as a gate; tool documentation. | Reported by reviewer |
| [Google Testing Blog: flaky tests](https://testing.googleblog.com/2016/05/flaky-tests-at-google-and-how-we.html) | Flakiness and quarantine masking bugs; 2016. | Reported by reviewer |

## Practitioner writing

| Source | What it measures or claims; scope | Checked |
| --- | --- | --- |
| [Jain, harness cost](https://martinfowler.com/articles/are-harnesses-worth-the-cost.html) | One greenfield Java service, ten runs per condition; combined contracts, examples and feedback; cost-optimized and frontier models. | Reported by reviewer |
| [Böckeler on specification tools](https://martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html) | Agent overbuilding and up-front specification trade-offs; practitioner experience. | Reported by reviewer |
| [Marmelab on specification-driven development](https://marmelab.com/blog/2025/11/12/spec-driven-development-waterfall-strikes-back.html) | Generated over-specification and value for new projects; practitioner experience. | Reported by reviewer |
| [Vibecoding minimalism warning](https://vibecoding.app/blog/agent-rules-that-stop-over-engineering), [Codersera overengineering advice](https://codersera.com/blog/how-to-stop-claude-code-over-engineering-2026/) | Risks of strict minimalism and explicit exclusions; unreviewed practitioner posts. | Reported by reviewer |
| [Willison red/green](https://simonwillison.net/guides/agentic-engineering-patterns/red-green-tdd/), [code proven to work](https://simonwillison.net/2025/dec/18/code-proven-to-work/) | Testing generated code and evidence of working behavior; practitioner guidance. | Reported by reviewer |
| [Ronacher on failed approaches](https://lucumr.pocoo.org/2025/7/30/things-that-didnt-work/) | Practical experience with agent context and workflows. | Reported by reviewer |
| [HumanLayer instructions](https://www.humanlayer.dev/blog/writing-a-good-claude-md) | Focused instruction files; practitioner guidance. | Reported by reviewer |
| [Reed spec-first workflow](https://harper.blog/2025/02/16/my-llm-codegen-workflow-atm/) | Scope, specifications and agent workflow; practitioner account. | Reported by reviewer |
| [Nygard ADRs](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions) | Short records made as consequential decisions occur; practitioner guidance. | Reported by reviewer |
| [Cockburn walking skeleton](https://codeclimate.com/legacy/kickstart-your-next-project-with-a-walking-skeleton), [Fowler product mode](https://martinfowler.com/articles/programs-in-product-mode.html) | Tested integration skeleton and product-mode software; practitioner guidance. | Reported by reviewer |
| [matklad architecture guide](https://matklad.github.io/2021/02/06/ARCHITECTURE.md.html), [rust-analyzer architecture](https://github.com/rust-analyzer/rust-analyzer/blob/d7c99931d05e3723d878bea5dc26766791fa4e69/docs/dev/architecture.md) | Non-obvious invariants and an example architecture reference; practitioner guidance and project document. | Reported by reviewer |
| [LSP-for-LLMs report](https://github.com/ianbarber/lsps-for-llms/blob/main/REPORT.md) | Small seeded-defect experiment on LSP use and type-checker feedback. | Reported by reviewer |
| [grill-me](https://raw.githubusercontent.com/mattpocock/skills/main/skills/productivity/grill-me/SKILL.md), [grilling](https://raw.githubusercontent.com/mattpocock/skills/main/skills/productivity/grilling/SKILL.md), [changelog](https://raw.githubusercontent.com/mattpocock/skills/main/CHANGELOG.md) | Interview launcher, dependency-aware questioning and changes in questioning mechanics. | Reported by reviewer |
| [to-spec workflow](https://github.com/mattpocock/skills/blob/main/docs/engineering/to-spec.md), [to-spec skill](https://raw.githubusercontent.com/mattpocock/skills/main/skills/engineering/to-spec/SKILL.md) | Clarification-to-delivery sequence and specification synthesis. | Reported by reviewer |
| [Superpowers brainstorming](https://github.com/obra/superpowers/blob/main/skills/brainstorming/SKILL.md) | Project orientation, sequential questions and solution proposals; practitioner skill. | Reported by reviewer |
| [Example Mapping](https://medium.com/@mattwynne/introducing-example-mapping-42ccd15f8adf) | Time-boxed story, rules, examples and questions; Matt Wynne, 2015. | Reported by reviewer |
| [Shape Up appetite](https://basecamp.com/shapeup/1.2-chapter-03) | Setting an appetite for work before shaping a solution; practitioner method. | Reported by reviewer |
| [Martraire, Living Documentation, chapter 9](https://www.oreilly.com/library/view/living-documentation-continuous/9780134689418/ch09.xhtml) | Stable versus fast-changing knowledge; practitioner guidance. | Reported by reviewer |
| [Beck, augmented coding tools](https://newsletter.kentbeck.com/p/my-augmented-coding-tools-as-of-16) | Test-driven practice with coding agents; practitioner account. | Reported by reviewer |
| [Snapshot testing pitfalls](https://zeroexp.dev/library/snapshot-testing/) | Snapshot-testing practice and pitfalls; practitioner page. | Reported by reviewer |

## Gaps and uncertainty

The Google SRE Workbook “Data Ownership” chapter was unreachable, and “Unlocking the Codex harness” and Anthropic's multi-agent research post were not retrieved; none supports a claim here. The Cursor rules URLs now redirect to a different vendor's page, so the cited Cursor rules guidance rests on a cached copy. Entries marked “Reported by reviewer” have not been rechecked against their sources. Dos Santos et al.'s three body figures were not located in the rendered text. Claims about client loading and limits can change with versions.
