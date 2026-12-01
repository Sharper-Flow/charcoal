# Charcoal

Charcoal is a planned plugin to help senior software engineers and coding agents prepare a repository or turn ideas into a complete specification.

Charcoal is in design. No commands are implemented yet.

## What it will do

Charcoal is intended for engineers starting a project, refactoring an existing codebase, or planning a major feature. It will investigate available project evidence and help the user settle decisions that require their input.

- `/charcoal`: plan and set up agent infrastructure for a new or existing repository.
- `/coal`: take ideas to confirmed requirements, acceptance criteria and design, leaving implementation planning to the user's own agents and tools.
- `/sear`: refine and specify the topic already under discussion without starting the conversation over.

These are planned entry points, not commands to run today. The intended output depends on the project and the decisions its user makes; Charcoal is not intended to choose product direction or other consequential decisions in secret.

## Hosts

The planned hosts are Claude Code CLI and OpenCode v2 CLI. The goal is equivalent behavior across both, not a separate product for each host.

## Installation

Installation will use written instructions from this repository, optionally assisted by scripts, not a marketplace or package registry. It will require Node 20 or later; see the [runtime decision](.concord/law/decisions/CHD-0006-runtime.md).

## Research

The [agentic coding context research](.concord/docs/research/agentic-coding-context/README.md) is the evidence base for Charcoal's methods. It covers the work of preparing an agent, a repository and a specification, and records the strength and limits of its evidence. The research is intended to ship in this repository and be maintained alongside the code.

## Foundational sources

These external works shape Charcoal's direction; the research set holds the detailed findings.

- [CAFE(S): Your Agent Is Only As Good As Its Context](https://doi.org/10.1145/3847288), Brian Houck, Max Kanat-Alexander, Eirini Kalliamvakou, Margaret-Anne Storey and Nicole Forsgren, ACM Queue, 24 September 2026. It defines five properties of good agent context: clarity, actionability, fidelity, efficiency and security. It places the hard problem at the translation from intent to context (Intent → Context → Harness → Model), where Charcoal works; it is a definition, not a measurement study.
  - The DOI is the published version of record; the work is also a [DX whitepaper](https://getdx.com/whitepaper/the-cafes-framework/) and is listed by [Google Research](https://research.google/pubs/cafes-your-agent-is-only-as-good-as-its-context/).
- [From Technical Debt to Cognitive and Intent Debt](https://queue.acm.org/doi/10.1145/3807966), Margaret-Anne Storey, ACM Queue, 2026; [arXiv preprint](https://arxiv.org/abs/2603.22106), 23 March 2026. This conceptual root of CAFE(S) describes intent debt as missing goals, constraints and rationale: the debt Charcoal's elicitation pays down.
- [Why Do Multi-Agent LLM Systems Fail?](https://arxiv.org/abs/2503.13657) (MAST), Mert Cemri et al., NeurIPS 2025 Datasets and Benchmarks. It identifies 14 failure modes from 1,642 traces across seven frameworks: specification and system design, inter-agent misalignment, and task verification. These matter to Charcoal's strong-planner, small-implementer setup; CAFE(S) cites the study for runaway and impossible-task failures.

## Product direction

The [product vision](.concord/docs/product-vision.md) describes the intended audience, goals and measures. It is the approved direction, not a description of implemented features. The [command behaviour specification](.concord/law/specs/charcoal-commands.md) states what each command must do. The [elicitation engine specification](.concord/law/specs/elicitation-engine.md) defines the shared `/coal` and `/sear` engine.

## Repository layout

`.concord/` is the Product knowledge home. `.concord/docs/` holds the research, the domain registry and the vision; `.concord/law/` holds Product law. Architecture decisions are in [`.concord/law/decisions/`](.concord/law/decisions/).

## Licence

Charcoal is dedicated to the public domain under the [Unlicense](LICENSE).
