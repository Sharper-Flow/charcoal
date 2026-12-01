---
{
  "id": "CHD-0006",
  "title": "TypeScript runtime",
  "authority": {"tier": "derived"},
  "home_domain_id": "product-root:charcoal",
  "applies_to_domain_ids": [],
  "product_wide_rationale": "The runtime supports the shared engine and host adapters; no child Domain exists."
}
---

# TypeScript runtime

## Context

The shared engine needs an implementation that users can build from the public repository. [OpenCode plugins](https://opencode.ai/docs/build/plugins) use JavaScript or TypeScript, and the [MCP SDK documentation](https://modelcontextprotocol.io/docs/sdk) lists supported TypeScript, Go and Python SDKs. One language can cover the server and the OpenCode adapter.

## Decision

Use TypeScript and the official MCP TypeScript SDK. The install route builds the server locally and obtains dependencies from npm. Require at least the Node version declared by the chosen SDK. The current published `@modelcontextprotocol/sdk` 1.32.2 [package metadata](https://registry.npmjs.org/@modelcontextprotocol%2fsdk/1.32.2) and its [package.json](https://github.com/modelcontextprotocol/typescript-sdk/blob/v1.x/package.json) declare `node: >=18`; the present minimum is Node 18.

## Consequences

Users need public open-source Node tooling and npm access during installation. The install instructions must track the SDK version actually selected and its declared minimum rather than assuming that the minimum never changes. The local build is not a package-registry publication of Charcoal.

## Rejected options

A Go single binary would add a second language for the OpenCode adapter and require per-platform builds. Python via uvx would also introduce a second language. Neither removes the need for host-specific integration.
