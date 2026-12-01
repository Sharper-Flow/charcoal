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

Use TypeScript and the official MCP TypeScript SDK's stable v2 line, the `@modelcontextprotocol/server` package, which [implements the 2026-07-28 MCP specification](https://github.com/modelcontextprotocol/typescript-sdk#readme). The v1 package `@modelcontextprotocol/sdk` is the maintenance line and will not support that specification. The install route builds the server locally and obtains dependencies from npm. Require at least the Node version declared by the chosen SDK. `@modelcontextprotocol/server` 2.4.0 [declares `node: >=20`](https://registry.npmjs.org/@modelcontextprotocol%2fserver/2.4.0); the present minimum is Node 20.

## Consequences

Users need public open-source Node tooling and npm access during installation. The install instructions must track the SDK version actually selected and its declared minimum rather than assuming that the minimum never changes. The local build is not a package-registry publication of Charcoal.

## Rejected options

A Go single binary would add a second language for the OpenCode adapter and require per-platform builds. Python via uvx would also introduce a second language. Neither removes the need for host-specific integration.
