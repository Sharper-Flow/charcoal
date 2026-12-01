# Charcoal product vision

The operator's vision for Charcoal. Quoted text is the operator's own words; the rest is text the operator approved.

**Status: approved by the operator on 2026-11-30, as written.**

This document is guidance, not law. Product law lives under `.concord/law/`; none exists yet. Changing this vision is product direction and requires operator approval under [CD-0254](https://github.com/Sharper-Flow/concord/blob/main/.concord/law/decisions/CD-0254-product-vision-documents.md).

## Purpose

The operator describes the goal:

> "The goal of this project is to provide users and coding agents with a plugin that includes scripts/hooks/engine/commands/cli or mcp/whatever is needed so the agent and user can have an optimal conversation and elicitation leading to an optimized and ideal and complete setup of all of these things for an existing codebase or for a new project, or to call it for an optimized workflow for working with an agent to fully spec and plan out an application in a way that is complete."

The intended audience and situations are:

> "Intend for the user audience to be senior software engineers. They may be planning out a new project, trying to refactor an existing, trying to plan out major features, etc., and the goal of Charcoal is to provide them with that researched full-suite of everything we've documented in an optimal way and organization for their agents using the methodologies we've researched and will build in to this."

The [research index](research/agentic-coding-context/README.md) names the subjects of that setup and links the evidence behind them. Charcoal's methods are to be built on this research, while recognizing the limits and mixed strength of its evidence. The operator intends the research to remain available:

> "Charcoal will also ship with these research documents in the repository, so that we can continue to build on them, refine them, and use them when improving Charcoal"

### Entry points

The operator described three entry points:

> "/charcoal for a full look and review and job and setup of the entire repository, /coal for a complete workflow of going from user ideas to refined and optimized and ideal spec/docs/architecture/etc, or /sear for taking whatever the user is already in conversation with the agent about and figuring out what needs to be refined and specified and then go through that process."

- `/charcoal` reviews the whole repository and prepares its agent-facing setup.
- `/coal` takes ideas through a full specification and planning workflow.
- `/sear` refines the current conversation into the decisions and specifications it needs.

The operator named the initial hosts:

> "It will ship with support for Claude Code CLI and OpenCode v2 (CLI as well)."

These entry points and host integrations are planned, not implemented. The form of the plugin can use whichever mechanisms are needed; the purpose is the quality of the conversation and its resulting setup or specification, not a particular transport.

## Goals, with measures

**The agent proposed these measures; the operator approved them on 2026-11-30.**

### A. Complete setup for an existing repository

`/charcoal` should make the applicable agent-facing setup explicit and checkable for the repository and its stack.

**Measure:** After a run, an audit against a checklist derived from the research finds every applicable item present or explicitly declined by the user. Examples include a short instruction file, one `check` entry point, enforced hooks, an architecture map connecting rule to check to owner, a test strategy and a compaction note. The audit records why an item does not apply rather than silently omitting it.

### B. Complete specification from ideas

`/coal` should turn an idea into a specification and plan an implementation team can evaluate.

**Measure:** At handoff, no unresolved decision could materially change scope or behavior; every critical requirement has an observable acceptance check; and remaining unknowns are named with their impact. The [elicitation research](research/agentic-coding-context/11-elicitation-methods.md) treats this as a sufficiency judgment, not proof that every possible omission has been found.

### C. Refine the current conversation

`/sear` should work from the subject the user and agent are already discussing.

**Measure:** The resulting specification meets the same completeness bar as goal B without restarting the conversation. Settled answers appear as decisions or requirements, not a transcript.

### D. Evidence-based methods

Charcoal's recommendations should have a traceable reason, and its research and methods should not drift apart.

**Measure:** Every recommendation Charcoal applies traces to a research document. When a method and the research disagree, the relevant method or research is changed to resolve the disagreement.

### E. Respect senior engineers' time and judgment

Charcoal should investigate repository facts itself and ask for decisions evidence cannot settle. Its questions should offer a recommended answer without treating that recommendation as the user's decision.

**Measure:** Spot checks of sessions find no question the repository could have answered. Questions that require a decision include a recommendation. The [research and elicitation loop](research/agentic-coding-context/08-research-and-elicitation-loops.md) describes the distinction between investigation and user intent.

### F. Two hosts, one behavior

The same user intent should not require a different product outcome because of the host.

**Measure:** Each planned command produces equivalent outputs on Claude Code CLI and OpenCode v2 CLI for the same input.

### G. Living research

Research remains part of the product's source and can be refined as evidence changes.

**Measure:** The research documents stay in the repository. A Charcoal method change that relies on new evidence updates the research set in the same change.

## Non-goals

**The agent proposed these non-goals; the operator approved them on 2026-11-30.**

- Charcoal is not an implementation agent that writes the application's code.
- Charcoal does not replace the team's planning system or Concord workflow.
- The first release does not target hosts beyond Claude Code CLI and OpenCode v2 CLI.
- Charcoal does not mandate a fixed technology stack or framework; setups adapt to the user's stack.
- Charcoal does not make hidden decisions for the user about product direction, security, spending or data.
