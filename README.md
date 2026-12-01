# Charcoal

Charcoal is a planned plugin to help senior software engineers and coding agents prepare a repository or turn ideas into a complete specification.

Charcoal is in design. No commands are implemented yet.

## What it will do

Charcoal is intended for engineers starting a project, refactoring an existing codebase, or planning a major feature. It will investigate available project evidence and help the user settle decisions that require their input.

- `/charcoal`: review an entire repository and prepare its agent-facing setup.
- `/coal`: take ideas through a complete workflow to a refined specification, documentation and architecture.
- `/sear`: refine and specify the topic already under discussion without starting the conversation over.

These are planned entry points, not commands to run today. The intended output depends on the project and the decisions its user makes; Charcoal is not intended to choose product direction or other consequential decisions in secret.

## Hosts

The planned hosts are Claude Code CLI and OpenCode v2 CLI. The goal is equivalent behavior across both, not a separate product for each host.

## Research

The [agentic coding context research](.concord/docs/research/agentic-coding-context/README.md) is the evidence base for Charcoal's methods. It covers the work of preparing an agent, a repository and a specification, and records the strength and limits of its evidence. The research is intended to ship in this repository and be maintained alongside the code.

## Product direction

The [product vision](.concord/docs/product-vision.md) describes the intended audience, goals and measures. Its original direction is approved; marked revisions await approval. It does not describe implemented features.

## Repository layout

`.concord/docs/` is the Product knowledge home. It currently contains the research, the domain registry and the vision.
