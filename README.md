<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/github/charcoal-readme-banner-dark.svg">
  <img alt="Charcoal: prepare a repository or turn ideas into a complete specification." src="brand/github/charcoal-readme-banner-light.svg" width="1600">
</picture>

# Charcoal

Charcoal helps senior software engineers and coding agents prepare a repository or turn ideas into a complete specification.

`/coal` takes an idea to confirmed requirements and design; `/sear` refines the current subject. `/charcoal` remains in design.

## What it will do

Charcoal is intended for engineers starting a project, refactoring an existing codebase, or planning a major feature. It will investigate available project evidence and help the user settle decisions that require their input.

- `/charcoal`: plan and set up agent infrastructure for a new or existing repository.
- `/coal`: take ideas to confirmed requirements, acceptance criteria and design, leaving implementation planning to the user's own agents and tools.
- `/sear`: refine and specify the topic already under discussion without starting the conversation over.

The intended output depends on the project and the decisions its user makes; Charcoal does not choose product direction or other consequential decisions in secret.

## Hosts

`/coal` and `/sear` run on OpenCode v2 CLI. The `/coal` and `/sear` Claude Code entries follow the documented skill and hook mechanisms, but have not been run there. The goal is equivalent behavior across both, not a separate product for each host.

## Installation

Install `/coal` and `/sear` from a clone using the [installation guide](INSTALL.md). Charcoal is not published to a marketplace or package registry.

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

`.concord/` is the Product knowledge home. `.concord/docs/` holds the research, the domain registry and the vision; `.concord/law/` holds Product law. Architecture decisions are in [`.concord/law/decisions/`](.concord/law/decisions/). `server/` holds the MCP server and engine, `skills/` the skills, `hosts/` the Claude Code and OpenCode adapters, and `brand/` the logo, icon and README banner.

## Licence

Charcoal is dedicated to the public domain under the [Unlicense](LICENSE). The DejaVu font subsets embedded in `brand/` keep their own [licence](brand/fonts/DejaVu-LICENSE.txt).
