---
{
  "id": "CHD-0007",
  "title": "Session state outside target repositories",
  "authority": {"tier": "derived"},
  "home_domain_id": "product-root:charcoal",
  "applies_to_domain_ids": [],
  "product_wide_rationale": "Session continuity affects shared commands and both hosts; no child Domain exists."
}
---

# Session state outside target repositories

## Context

The [command specification](../specs/charcoal-commands.md) requires sessions to resume after compaction or interruption without re-asking settled decisions. It also limits `/charcoal` writes to accepted document boilerplate and scaffolding. The [vision](../../docs/product-vision.md) gives each fact one home.

## Decision

Keep in-progress `/coal` and `/sear` state in a per-user store outside the target repository, keyed per repository. State includes phase, position, settled-but-unconfirmed decisions, open decisions and next step. On user confirmation, move decisions and specifications into the target repository's documents and remove them from the store, so each fact has one home at a time. Charcoal writes nothing into the repository for state.

## Consequences

Unconfirmed work does not follow a user across machines. [Output layout and ownership](CHD-0008-output-layout.md) and [state identity and lifecycle](CHD-0009-state-identity.md) settle the target artifact layout and repository key.

`/charcoal` design work owns where declined-item dispositions persist for the specification's plan and acceptance example 7. Persisting them in the repository requires operator approval of a change to `/charcoal`'s write limit.

## Rejected options

A git-ignored state folder in the target repository requires ignore rules and conflicts with `/charcoal`'s write limit. Committed session state would mix transient, unconfirmed work with repository documents and give it an additional home.
