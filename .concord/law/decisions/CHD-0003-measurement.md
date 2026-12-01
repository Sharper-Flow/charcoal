---
{
  "id": "CHD-0003",
  "title": "Local measurement from existing records",
  "authority": {"tier": "derived"},
  "home_domain_id": "product-root:charcoal",
  "applies_to_domain_ids": [],
  "product_wide_rationale": "Measurement spans the Product and both hosts; no child Domain exists."
}
---

# Local measurement from existing records

## Context

The [vision](../../docs/product-vision.md) names measures for command outcomes, including whether planning settles questions before implementation. The operator said "provide the tools to measure but we shouldnt need to set up local recording". Measurement should help users assess those outcomes without creating another record of their work.

## Decision

Charcoal provides measurement tools that read the host's existing session history, Charcoal's committed outputs and its session state store. It records nothing solely for measurement and sends nothing off the machine for measurement. The store serves session continuity, not a separate measurement log.

## Consequences

The measures depend on what the host retains and on its history format. A missing, expired or unreadable history can limit what the tools can establish; the tools must not pretend those gaps are observations. Committed outputs and current state can support measures only where their contents provide relevant evidence.

## Rejected options

Dedicated local session records would add the recording the operator rejected. No measurement support would leave the vision's measures without tools. Opt-in telemetry would send measurement data away from the machine and create a collection route that the selected approach does not need.
