---
{
  "id": "CHD-0005",
  "title": "Confirmation gate enforcement",
  "authority": {"tier": "derived"},
  "home_domain_id": "product-root:charcoal",
  "applies_to_domain_ids": [],
  "product_wide_rationale": "The gate enforces shared command obligations on both hosts; no child Domain exists."
}
---

# Confirmation gate enforcement

## Context

The [command specification](../specs/charcoal-commands.md) requires `/coal` and `/sear` to end only after the user confirms requirements and design, without producing an implementation plan. `/charcoal` applies accepted items only, within its document-boilerplate and scaffolding write limit.

## Decision

On both hosts, the MCP server enforces the same minimum gate. It refuses out-of-phase transitions and artifact writes and checks outputs against those command obligations. Host permission gating adds protection where available, using [Claude Code hooks](https://code.claude.com/docs/en/hooks) or [OpenCode permissions](https://opencode.ai/docs/permissions); host gating is never the only protection.

## Consequences

Neither host can block reply text. The gate therefore cannot guarantee that an agent will not put an implementation plan or a premature completion claim in a reply. This is an enforcement limit, not a waiver: the skills must still carry the specification's obligations.

Whether an OpenCode plugin can block built-in tools remains unverified. OpenCode adapter design work owns a prototype to establish this before adapter design.

## Rejected options

Hook-only enforcement depends on host-specific capabilities and would not provide the common minimum. Prompt-only enforcement leaves checkable transitions and writes to instructions the agent can miss.
