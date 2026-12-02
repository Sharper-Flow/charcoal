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

On both hosts, the MCP server enforces the same gate. It refuses out-of-phase transitions and artifact writes and checks outputs against those command obligations. This gate is the whole of Charcoal's enforcement; the skills carry the rest as guidance. Charcoal adds no host tool permission, hook or veto for the agent's other tools. The host and the user own those permissions. If an agent edits or runs commands during `/sear` or `/coal` despite the skill's instruction, that is the agent's and the host's concern, not Charcoal's.

## Consequences

Neither host can block reply text. The gate therefore cannot guarantee that an agent will not put an implementation plan or a premature completion claim in a reply. This is an enforcement limit, not a waiver: the skills must still carry the specification's obligations.

## Rejected options

Hook-only enforcement depends on host-specific capabilities and would not provide the common minimum. Prompt-only enforcement leaves checkable transitions and writes to instructions the agent can miss. Supplementary host tool gating: agent tool use outside the gate belongs to the agent, the host and the user, not Charcoal.
