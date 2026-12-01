---
{
  "id": "CHD-0002",
  "title": "Distribution and command names",
  "authority": {"tier": "derived"},
  "home_domain_id": "product-root:charcoal",
  "applies_to_domain_ids": [],
  "product_wide_rationale": "Distribution and command names span both hosts and all commands; no child Domain exists."
}
---

# Distribution and command names

## Context

The [vision](../../docs/product-vision.md) names Claude Code CLI and OpenCode v2 CLI as the initial hosts and calls for equivalent behavior. The operator said "no publishing. do the install scripts", then added "or even just install instructions too".

## Decision

Do not publish Charcoal to a marketplace or package registry. Users install from the public repository by following written install instructions. Install scripts may help those instructions. Both hosts expose the bare commands `/charcoal`, `/coal` and `/sear`.

## Consequences

The repository must provide enough instructions for users to install the host integrations. There are no automatic updates through a marketplace or registry; users update by following the instructions again. These are planned entry points, not a claim that installation is available today.

## Rejected options

A Claude Code plugin alone would expose namespaced commands such as `/charcoal:coal`, not the selected bare name: [plugin commands are namespaced](https://code.claude.com/docs/en/plugins/components). A plugin plus a separate bare-name installation script would create two distribution routes for the same commands, with two paths to maintain.
