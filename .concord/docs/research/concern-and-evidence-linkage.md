# How planning can miss a known risk

**Recommendation:** Keep the baseline concerns. Let a subject add its own
concerns, and bring source-backed findings to the decisions they can change.
Start with the agent-facing interface decision; do not load a research chapter
into every session. Charcoal now pilots subject concerns and findings at
agent-interface decisions; replays are pending.

## What the 23-tool case establishes

[Charcoal's earlier measurement](charcoal-tool-surface.md#context-cost-and-host-behavior)
found 23 MCP tools and 11,670 serialized characters. That is a server payload
measurement, not measured model context. The measured branch's OpenCode
configuration selected direct exposure, so those OpenCode sessions loaded the
definitions up front; Claude Code can defer them. The tool count is not a
universal budget. The [merged install](https://github.com/Sharper-Flow/charcoal/blob/e59dd5e5da064952d2c5b27060faa9045355a660/INSTALL.md#L51-L53)
now recommends Code Mode, OpenCode's default, rather than direct exposure;
[Code Mode's context cost is unmeasured](charcoal-tool-surface.md#decision-and-remaining-evidence).

The [engine-form decision](../../law/decisions/CHD-0004-engine-form.md#rejected-options)
used research to choose typed MCP over a CLI. The relevant [tooling guidance,
lines 55–61](agentic-coding-context/10-agent-tooling.md#design-the-tool-surface)
also recommended a small task-shaped interface and deferred definitions.
[The build review](charcoal-tool-surface.md#why-23-tools) found no decision
about tool count or context budget. The implementation mapped most engine
operations to individual tools, although neither the specification nor the
engine-form decision required that mapping. **Judgment:** this suggests a
source citation answered one decision without putting a neighboring finding
in front of the next one.

The [engine-form decision](../../law/decisions/CHD-0004-engine-form.md#decision)
now requires a plan that adds agent-facing tools to state their count and loaded
size. That is a plan-time obligation; it does not raise the concern during a
session, and it names only tools, not other always-loaded context such as skill
text or instruction files.

The [three-tool implementation](https://github.com/Sharper-Flow/charcoal/blob/e59dd5e5da064952d2c5b27060faa9045355a660/server/src/server.ts#L66-L153)
merged with `/sear` is a later state, not the 23-tool measurement. At that
revision the engine [seeds seven concerns](https://github.com/Sharper-Flow/charcoal/blob/e59dd5e5da064952d2c5b27060faa9045355a660/server/src/engine.ts#L8-L25),
and the [concern operation](https://github.com/Sharper-Flow/charcoal/blob/e59dd5e5da064952d2c5b27060faa9045355a660/server/src/engine.ts#L168-L175)
can only update an existing entry. The [/sear skill](https://github.com/Sharper-Flow/charcoal/blob/e59dd5e5da064952d2c5b27060faa9045355a660/skills/sear/SKILL.md#L75-L99)
describes concern disposition near challenge, after design. That can catch an
omission late but does not guarantee the concern informs the original choice.
The [engine specification](../../law/specs/elicitation-engine.md#concerns) already
distinguishes disposition of recorded concerns from discovery of every concern.

## What each option misses

| Option | What it buys | What it misses |
| --- | --- | --- |
| Add agent context cost to the baseline | Covers the known gap on new subjects. | The next unlisted concern has no record, and guidance can still arrive after the relevant decision. |
| Assign research to whole phases | Predictable and easy to audit. | Every subject in a phase can see irrelevant material; a decision revisited in a different phase can miss it. |
| Match findings to decision kinds; allow subject-specific concerns | Bounded evidence arrives before a choice, and a risk outside the baseline can receive a disposition. | Untagged findings, misclassified decisions and undiscovered risks still need judgment. Links need maintenance. |
| Search all research for every decision | Can find an untagged passage. | Relevance and currency are harder to establish, and retrieval adds cost even when little applies. |

Use targeted lookup when curated links do not answer a consequential question,
not a whole-corpus search by default. The [elicitation research](agentic-coding-context/08-research-and-elicitation-loops.md#anti-patterns)
favors a local question and a short evidence summary over a research dump.
The [vision](../product-vision.md#goals-with-measures) calls for traceable
recommendations, lean context and explicit dispositions for applicable
concerns. It does not say that a chapter, catalogue or model can prove coverage.

## Pilot: one decision kind

- Keep the baseline review and add the approved agent context cost concern.
  For a decision about an agent-facing interface, present the smallest
  relevant findings from the tooling research before committing to a design.
  Compare at least two viable surfaces on tool count, exposed definition size
  and host deferral. Distinguish estimates from measurements and missing
  evidence from inapplicability. Do not impose a universal token budget.
- Use a small, versioned index Charcoal owns: finding ID, decision kind,
  source version and anchor, and limits of the evidence. A phase says *when*
  to look; the decision kind says *what* to look for. `/coal` looks at the
  decision as it forms. `/sear` matches during extraction and clarification:
  evidence can inform a pending choice, or reveal a concrete conflict with an
  agreed choice. No match means no curated finding matched, not no risk.
- Let the user or agent record a subject-specific concern with its reason and
  a decision or evidence link when available. It uses the same disposition
  and reinstatement rules as a baseline concern; an open concern blocks
  confirmation until it has a disposition. Keep the end-of-session review as a backstop,
  not as the first time the agent raises a known concern.
- Keep the finding advisory and separate from the user's answer. Retain the
  finding reference and why it mattered with the decision, not a copy of the
  research. If the current source changes, flag the prior reference for
  revalidation; do not treat the old text as current or replace it silently.
  During the subject, resume from the stored references without duplicating
  prompts. If the subject or evidence materially contradicts an agreed
  decision, show the conflict and use the existing
  [revisit and rework path](../../law/specs/elicitation-engine.md#phase-machine).

## How to tell whether the pilot helps

Replay the historical choice in `/coal` and in `/sear` starting with an
existing MCP preference. The agent should show the minimal-surface and deferral
findings before choosing the tool mapping, compare viable designs and keep any
already agreed transport choice unless new evidence materially contradicts it.
An unrelated decision should not receive these findings. Also replay a stale
source, a new concern with no catalogue entry, and a resumed or revisited
decision. The test should show that no recorded applicable concern disappears
and no agreed choice is silently replaced or asked twice.

An engine test can prove record, resume and confirmation behavior. A replay of
each command is needed to check what the agent actually shows and when; recorded
flags cannot prove it. No replay has run, and the historical case only shows
where this design could have helped, not that it would have prevented the
23-tool choice.
