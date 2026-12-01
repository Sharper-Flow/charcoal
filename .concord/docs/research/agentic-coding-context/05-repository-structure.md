# Repository structure: make the root a map, not a manual

**Judgment:** Put enforcement in tools and checks, a short map in always-loaded instructions, and detailed knowledge in files loaded for the task. “Data” here means repository-resident knowledge read by agents, not runtime or customer data.

## A practical layout

This layout is **Judgment**, not a universal client contract. Verify loading behavior for each client version.

| Path | Content and loading |
| --- | --- |
| `AGENTS.md` | Always-loaded map where supported: exact build, test and check commands, hard rules and pointers. An editorial target is roughly 100–200 lines, not a measured optimum. |
| `CLAUDE.md` | Claude-specific entry where needed; use `@AGENTS.md` or a symlink to avoid a second hand-maintained copy. [Claude memory](https://code.claude.com/docs/en/memory) describes its loading and imports. Client behavior around `AGENTS.md` and existing `CLAUDE.md` or `CLAUDE.local.md` is version-sensitive; verify it rather than assuming equivalence. |
| `.github/copilot-instructions.md` | Short Copilot instructions with commands and a pointer to `AGENTS.md` where appropriate. [Copilot's support matrix](https://docs.github.com/en/copilot/reference/custom-instructions-support) varies by surface. A pointer does not guarantee a client will follow it automatically. |
| `packages/<name>/AGENTS.md` | Package-owned instructions. [AGENTS.md](https://agents.md/) describes nested files and closest-file precedence, but tool loading varies. Codex loads the applicable chain at launch; other tools can load nested context on demand. List nested files in the root map when discovery would otherwise be uncertain. |
| `.agents/skills/<name>/SKILL.md` | Reusable procedure loaded on demand; the name and description act as discovery metadata. See [Claude skills](https://code.claude.com/docs/en/skills), [OpenAI skills](https://learn.chatgpt.com/docs/build-skills) and the [Agent Skills specification](https://agentskills.io/specification). A `.claude/skills/` symlink can be a compatibility route; direct Claude loading of `.agents/skills/` is unverified here. |
| `.claude/agents/<role>.md` | Client-specific subagent definitions, loaded for that role. |
| `.claude/settings.json`, `.claude/settings.local.json` | Shared hooks and permissions versus personal, gitignored settings. [Claude settings](https://code.claude.com/docs/en/settings) documents their scopes. |
| `.mcp.json` | Project MCP server configuration, when needed; see [Claude MCP](https://code.claude.com/docs/en/mcp). |
| `tools/` | Human, agent and CI entry points, such as one task-shaped check with bounded `--json` output. Tools are invoked, not automatically loaded as context. |
| `docs/architecture/`, `docs/decisions/`, `docs/glossary.md`, `docs/specs/` | Reference, decisions, terminology and task specifications; point to them and load on demand. [OpenAI](https://openai.com/index/harness-engineering/) describes `docs/` as a system of record in its harness. |
| `docs/generated/` | Generated schema and code maps; regenerate through their owner in CI where appropriate. |
| `packages/<domain>/` or `services/<domain>/` | Contracts, tests and fixtures beside the code and domain that own them. |

In a Concord-managed repository, the corresponding knowledge home can be `.concord/docs/` rather than `docs/`.

## Placement rules

The order is **Judgment**; citations describe the underlying practice.

1. **Mechanism before prose.** Instruction files are context, not enforcement. Use hooks, permissions, contract tests or CI for rules that must hold; prose should explain why. [Claude memory](https://code.claude.com/docs/en/memory) distinguishes instructions from hooks, and [Codex](https://developers.openai.com/codex/guides/agents-md) recommends reserving formatting and lint for checks. [OpenAI](https://openai.com/index/harness-engineering/) describes linters with remediation text and promoting recurring rules into code.
2. **Root as map.** Put frequently needed commands, hard boundaries and pointers at the root, not a manual. OpenAI describes a roughly 100-line root file; [Claude](https://code.claude.com/docs/en/memory) recommends concise instructions. These are guidance, not experimental optima.
3. **Lowest directory that owns the fact.** Keep package-specific constraints with the package. [Basis](https://www.getbasis.ai/blogs/how-we-made-our-monorepo-ergonomic-for-agents) describes more than 100 nested files and moving facts upward only when shared. Client loading is not uniform.
4. **Procedures as skills.** Put a repeatable, conditional procedure in an on-demand skill, not every root prompt. [Skill guidance](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices) recommends a body under 5,000 tokens and 500 lines, and notes that what suits Opus may need more detail for Haiku. These are vendor budgets, not measured universal limits.
5. **Reference in files.** Load reference data just in time; keep skill references one level deep so the agent can find them. An `@` import loads with its importer and therefore does not by itself reduce loaded context ([Claude memory](https://code.claude.com/docs/en/memory)).
6. **Client dialects as pointers or generated projections.** Do not maintain divergent hand copies. [Cursor rules](https://cursor.com/docs/rules) describe `.cursor/rules`; [Copilot](https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions) describes multiple instruction types. Verify each client actually loads the chosen format. One review received unrelated content from the Cursor URL.

[Cursor guidance](https://cursor.com/docs/rules) recommends rules below 500 lines. Codex's instruction chain has a 32 KiB truncation budget, and Codex shortens or drops skill descriptions past its context budget; consult the current [Codex AGENTS.md guide](https://developers.openai.com/codex/guides/agents-md) and [skills documentation](https://learn.chatgpt.com/docs/build-skills) before relying on a particular version. **Judgment:** these limits are ceilings, not targets.

## Design tools for the task

**Judgment:** Expose a few task-shaped commands rather than mirroring an entire API. Return bounded, high-signal output and errors that state how to correct the request. [Anthropic's tool-design guidance](https://www.anthropic.com/research/writing-tools-for-agents) argues for useful interfaces and actionable feedback.

For MCP tools, provide `outputSchema` where appropriate and report tool failures with `isError: true` and actionable feedback; see the [MCP tools specification](https://modelcontextprotocol.io/specification/2026-07-28/server/tools). Separate reads from writes as described in [OpenAI tool guidance](https://developers.openai.com/plugins/plan/tools). Validate input and sanitize output. Treat annotations as untrusted hints: the [MCP schema](https://github.com/modelcontextprotocol/specification/blob/main/schema/2026-07-28/schema.ts) defines pessimistic defaults, including `readOnlyHint: false` and `destructiveHint: true`. **Judgment:** add MCP when it provides a bounded capability a CLI does not, not as another mandatory layer.

## Maintain the knowledge

Give files an owner and review changes. [CODEOWNERS](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners) can request review automatically. Test each skill on every model intended to use it, prune stale statements, and remove change history from current reference. [OpenAI](https://openai.com/index/harness-engineering/) describes an automated documentation-gardening practice.

**Measured:** [Gloaguen et al.](https://arxiv.org/html/2602.11988v3) found always-loaded repository overviews did not help relevant-file discovery in their tasks. Claude's [memory guide](https://code.claude.com/docs/en/memory) documents compaction and on-demand loading; behavior can change between versions. Treat configuration smells and aspirational rules as maintenance risks, not proof of a failure in every file; see [architecture documentation](06-architecture-documentation.md).

## Gaps and uncertainty

The cited instruction-file experiments primarily cover existing-repository tasks, including Python bug fixing; none isolates nested files or skills in a monorepo. OpenAI cautions against generalizing its harness results without similar investment. Client-specific loading, skill discovery and budgets require version-specific verification; Claude direct loading of `.agents/skills/` remains unverified. The Cursor URL returned unrelated content in one review. See [sources](sources.md).
