---
{
  "id": "CHD-0004",
  "title": "Shared skills and MCP engine",
  "authority": {"tier": "derived"},
  "home_domain_id": "product-root:charcoal",
  "applies_to_domain_ids": [],
  "product_wide_rationale": "The engine serves every command on both hosts; no child Domain exists."
}
---

# Shared skills and MCP engine

## Context

The [vision](../../docs/product-vision.md) requires equivalent outcomes on Claude Code CLI and OpenCode v2 CLI. Both hosts load Markdown skills in `SKILL.md` form: [Claude Code](https://code.claude.com/docs/en/skills) and [OpenCode](https://opencode.ai/docs/skills). Both can use MCP tools. Research on [agent rules](../../docs/research/agentic-coding-context/09-agent-rules.md) and [static checks](../../docs/research/agentic-coding-context/13-static-checks.md) favors harness enforcement over instructions alone where a rule is checkable.

## Decision

Express methods as shared Markdown skills. One stdio MCP server holds phase state, decisions, the concern catalogue, audit checks and the confirmation gate. Thin per-host adapters supply command entry points and state restoration after compaction; they add no host tool permission, hook or veto for the agent's other tools ([confirmation-gate enforcement](CHD-0005-confirmation-gate.md)).

Each MCP tool covers one effect family: reading subjects, changing subjects, or publishing outputs. A plan adding agent-facing tools states their count and loaded size. Each tool advertises a plain object input schema with typed root properties and no root `oneOf`, `anyOf` or `allOf`; the [Claude API rejects top-level composition](https://github.com/anthropics/claude-code/issues/4886) with `input_schema does not support oneOf, allOf, or anyOf at the top level`. See the [tool-surface research](../../docs/research/agentic-coding-context/10-agent-tooling.md#design-the-tool-surface) and [Charcoal tool-surface research](../../docs/research/charcoal-tool-surface.md).

## Consequences

The shared skills carry the conversational method; the server supplies a common enforcement and state boundary. Each adapter still needs host-specific integration and must restore the shared state after compaction. Host differences cannot become separate definitions of command behavior.

## Rejected options

Prose-only methods cannot enforce phase and artifact rules. A CLI can use JSON output instead of free-text parsing, but skills plus a local CLI without MCP still require broad shell permissions, lose host-validated schemas and do not remove bypass. MCP supplies typed tools that both hosts can list. The [tooling research](../../docs/research/agentic-coding-context/10-agent-tooling.md) discusses when MCP earns its place. Full per-host implementations would duplicate the engine and put the vision's equivalent-outcome goal at risk.
