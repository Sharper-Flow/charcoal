# Charcoal product vision

The operator's vision for Charcoal. Quoted text is the operator's own words; the rest is text the operator approved, except revisions marked as awaiting approval. (revision awaiting approval)

**Status:** approved by the operator on 2026-11-30; marked revisions await operator approval. (revision awaiting approval)

This vision is guidance, not law. The [command behaviour specification](../law/specs/charcoal-commands.md) holds the commands' Product law. (revision awaiting approval) Vision changes require operator approval under [CD-0254](https://github.com/Sharper-Flow/concord/blob/main/.concord/law/decisions/CD-0254-product-vision-documents.md).

## Purpose

The operator describes the goal:

> "The goal of this project is to provide users and coding agents with a plugin that includes scripts/hooks/engine/commands/cli or mcp/whatever is needed so the agent and user can have an optimal conversation and elicitation leading to an optimized and ideal and complete setup of all of these things for an existing codebase or for a new project, or to call it for an optimized workflow for working with an agent to fully spec and plan out an application in a way that is complete."

The intended audience and situations are:

> "Intend for the user audience to be senior software engineers. They may be planning out a new project, trying to refactor an existing, trying to plan out major features, etc., and the goal of Charcoal is to provide them with that researched full-suite of everything we've documented in an optimal way and organization for their agents using the methodologies we've researched and will build in to this."

The [research index](research/agentic-coding-context/README.md) covers setup subjects and evidence. Charcoal's methods build on that research, recognizing its limits and mixed strength. The operator intends it to remain available:

> "Charcoal will also ship with these research documents in the repository, so that we can continue to build on them, refine them, and use them when improving Charcoal"

### What hurts now

> "Agents often miss questions that should be asked or clarified during planning and instead have to ask questions during implementation. Setup knowledge is scattered. Always-loaded context with rules documents get fat. Agents have to verify facts instead of being able to trust a set knowledge base. Some key or even crucial parts of app development are skipped because the user never prompts or asks for it and the agent creates without it, like logging. Things get implemented first and then refactored into a shape they can be refactored into, instead of having a designed and thoughtful shape from the get-go. Major feature planning can stray too much towards starting to layout implementation plans before everything is fully understood and confirmed that needs to be"

The knowledge base is the target repository's own; Charcoal helps form or restructure it so that repository's agents can trust it.

### Principles for the knowledge Charcoal helps write

> "A set of rules that deal with this problem like point instead of re-write for documentation. Gets rules down to core meaning and no fluff. Clarity through lack of noise."

- Each fact has one home; other documents point to it.
- Rules carry only their core meaning.
- Checks enforce checkable rules.

### Who the setup serves

A strong planning agent works with the senior engineer; smaller or cheaper agents implement bounded slices. The setup must hold for the weakest agent that touches the code: binding rules appear where the work happens, and hooks enforce what a small model may skip.

### How the commands act

> "All the commands guide the agents through writing these things, but given a large change initiated by /charcoal, agent and user must decide how to handle. No need for specifics like using a branch, project/agent may already be set up with worktrees or sometihng"

> "I want to change my answer, it does edit as well, but it first comes up with a full plan, and then allows the local system and agents to implement how they want" (revision awaiting approval)

> "it may include writing files that set up the requirements or config etc" (revision awaiting approval)

> "i guess i meant boilerplate, not config. scaffolding etc" (revision awaiting approval)

> "Documents but it can also suggest work that would improve structure etc" (revision awaiting approval)

After the plan is accepted, `/charcoal` may write only document boilerplate and scaffolding; its plan may also recommend structural improvements. The local system and agents implement the remaining accepted items, including accepted structural improvements, however they choose. (revision awaiting approval)

Charcoal prescribes no branch, worktree or other git mechanics.

> "Coal ends at confirmed design and requirements/acceptance criteria etc defined. Implementation planning is left to user's own agents or tools." (revision awaiting approval)

The purpose's aim to "fully spec and plan out an application" means a complete specification and design, not an implementation plan. (revision awaiting approval)

`/sear` uses the same engine as `/coal`, entered mid-conversation and scoped to the current subject. (revision awaiting approval)

### Who installs it

Charcoal is public; any senior engineer on Claude Code or OpenCode v2 can install it. It depends on no private tooling. Charcoal must not require Concord; Concord governs Charcoal's own development only.

### Entry points

The operator described three entry points:

> "/charcoal for a full look and review and job and setup of the entire repository, /coal for a complete workflow of going from user ideas to refined and optimized and ideal spec/docs/architecture/etc, or /sear for taking whatever the user is already in conversation with the agent about and figuring out what needs to be refined and specified and then go through that process."

- `/charcoal` plans and sets up agent infrastructure for a new or existing repository. (revision awaiting approval)
- `/coal` takes ideas to confirmed requirements, acceptance criteria and design. (revision awaiting approval)
- `/sear` applies the same engine to the current conversational subject. (revision awaiting approval)

The operator named the initial hosts:

> "It will ship with support for Claude Code CLI and OpenCode v2 (CLI as well)."

These entry points and host integrations are planned, not implemented. The plugin's mechanisms serve the conversation and resulting setup or specification, not a particular transport.

## Goals, with measures

**The agent proposed these measures; the operator approved them on 2026-11-30.**

### A. Complete setup for a new or existing repository (revision awaiting approval)

`/charcoal` should make the applicable agent-facing setup explicit and checkable for the repository and its stack.

**Measure:** The /charcoal setup plan lists every applicable setup item with a recommended change or the user's recorded reason for declining it. After the accepted items are implemented, a re-run finds every accepted item present. (revision awaiting approval)

### B. Complete specification from ideas

`/coal` should turn an idea into confirmed requirements and design an implementation team can evaluate. (revision awaiting approval)

**Measure:** At handoff, no unresolved decision could materially change scope or behavior; critical requirements have observable acceptance checks; and remaining unknowns and their impact are named. The [elicitation research](research/agentic-coding-context/11-elicitation-methods.md) treats this as a sufficiency judgment, not proof against all omissions.

### C. Refine the current conversation

`/sear` should work from the subject the user and agent are already discussing.

**Measure:** The specification meets goal B's completeness bar without restarting. Settled answers appear as decisions or requirements, not a transcript.

### D. Evidence-based methods

Recommendations need traceable reasons; research and methods must not drift apart.

**Measure:** Every applied recommendation traces to a research document. Disagreements between methods and research are resolved by changing the relevant method or research.

### E. Respect senior engineers' time and judgment

Charcoal investigates repository facts and asks for decisions evidence cannot settle, recommending answers without deciding for the user.

**Measure:** Spot checks find no question the repository could answer. Decision questions include a recommendation. The [research and elicitation loop](research/agentic-coding-context/08-research-and-elicitation-loops.md) distinguishes investigation from user intent.

### F. Two hosts, one behavior

The same intent should have the same outcome on either host.

**Measure:** Each planned command produces equivalent outputs on Claude Code CLI and OpenCode v2 CLI for the same input.

### G. Living research

Research remains in the product's source and can change with the evidence.

**Measure:** Research documents stay in the repository. Method changes relying on new evidence update the research in the same change.

### H. Questions settled before implementation

The planning conversation surfaces questions that would otherwise arise during implementation.

**Measure:** Spot checks of implementation sessions find no question that planning should have settled.

### I. Lean always-loaded context

**Measure:** The always-loaded instruction text in a repository Charcoal set up stays within a size bound the user accepted, and adding a rule moves detail to an on-demand home rather than growing it.

### J. No silently skipped concerns

Charcoal raises cross-cutting concerns the user did not mention, such as logging, error handling, security, observability, testing and data migration.

**Measure:** Every applicable concern in Charcoal's concern list is decided or explicitly declined before planning closes.

### K. Design before implementation

**Measure:** `/coal` and `/sear` end at confirmed requirements, acceptance criteria and design, and produce no implementation plan. (revision awaiting approval)

## Non-goals

**The agent proposed these non-goals; the operator approved them on 2026-11-30.**

- Charcoal is not an implementation agent that writes the application's code.
- Charcoal does not replace the team's planning system or Concord workflow.
- The first release does not target hosts beyond Claude Code CLI and OpenCode v2 CLI.
- Charcoal does not mandate a fixed technology stack or framework; setups adapt to the user's stack.
- Charcoal does not make hidden decisions for the user about product direction, security, spending or data.
- Charcoal does not require Concord or any other private tooling.
- Charcoal does not prescribe git mechanics such as branches or worktrees.
- Charcoal does not write the application's implementation plans; users' own agents and tools plan implementation. (revision awaiting approval)
