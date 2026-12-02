# Charcoal's agent tool surface

**Judgment:** Keep MCP and reduce the surface to three effect-oriented tools.
The current 23-tool surface mirrors engine operations rather than a requirement
for 23 separate tools. This is the author's decision, not an operator approval
or an enacted law change.

Scope: why the current count arose, what it costs in context, and whether MCP,
a CLI with skills, or a hybrid best serves Claude Code and OpenCode. Code and
installation citations below refer to the [PR #3 branch](https://github.com/Sharper-Flow/charcoal/pull/3),
commit `8c6973b`, not main.

## Why 23 tools?

**Measured:** `server/src/server.ts:32-97` registers 23 tools: six subject
operations, 13 calls through `register`, one confirmation check and three output
operations. The helper at `server/src/server.ts:48-67` maps each action to a
separate tool; `server/src/engine.ts:108-235` implements those actions in one
`operate` switch.

**Judgment:** The session operations in
`.concord/law/specs/elicitation-engine.md:20-32` specify behavior, not an MCP
tool per operation. `.concord/law/decisions/CHD-0004-engine-form.md:18-28`
chooses shared skills and an MCP engine, and cites tooling research for when
MCP earns its place, not tool count. The spec and decision do not prescribe the
split, and the build plan for PR #3 set no tool-count or context budget. The
missed check therefore belongs in two places: Charcoal law, for this engine's
surface, and the general design methods that shaped the plan, for any
agent-facing interface.

**Vendor guidance and judgment:** Existing research recommends a minimal,
task-shaped set, deferred definitions and read/write separation
(`.concord/docs/research/agentic-coding-context/10-agent-tooling.md:55-61`).
It sets no numeric ceiling and does not measure this proposed grouping.

## Context cost and host behavior

**Measured:** On the server built at that commit, a stdio `tools/list` response serialized
with `JSON.stringify` is 11,670 characters for 23 tools. Summed serialized input
schemas account for 9,596 characters and raw descriptions for 780. At four
characters per token, the total is roughly 2,900 tokens, an estimate rather
than a tokenizer or host-context measurement.

To reproduce from `server/` on that branch, with dependencies and `dist` built:

```sh
node --input-type=module -e 'import { Client } from "@modelcontextprotocol/client"; import { StdioClientTransport } from "@modelcontextprotocol/client/stdio"; const c = new Client({name:"measurement",version:"1"}); await c.connect(new StdioClientTransport({command:"node",args:["dist/index.js"]})); const r = await c.listTools(); console.log(JSON.stringify({tools:r.tools.length,total:JSON.stringify(r).length,schemas:r.tools.reduce((n,t)=>n+JSON.stringify(t.inputSchema).length,0),descriptions:r.tools.reduce((n,t)=>n+(t.description?.length??0),0)})); await c.close();'
```

**Vendor guidance:** [Claude Code tool search](https://code.claude.com/docs/en/mcp#scale-with-mcp-tool-search)
is on by default and defers MCP tool definitions until needed. It loads them
upfront on older models, some deployments, with `ENABLE_TOOL_SEARCH=false`, for
a server marked `alwaysLoad`, and below the threshold in `auto` mode.
[OpenCode](https://opencode.ai/docs/mcp-servers/#permissions) defaults to Code
Mode and exposes tools directly with `codemode: false`. The branch's
`INSTALL.md:43-60` selects direct exposure at user scope, so OpenCode sessions
load all 23 definitions; a default Claude Code session defers them. Actual
loaded context and cost vary with host configuration.

**Observational:** The author reports an OpenCode 2.4.1 run in which tool
results showed only `Completed.` and the model scripted the stdio server
directly. The run transcript was not supplied for independent verification.
The branch now returns JSON in text content as well as structured content
(`server/src/server.ts:13-22`); the report attributes that correction to
`8c6973b`. This does not prove the model can no longer bypass the host.
Charcoal registers no hook on the agent's other tools; Claude Code keeps only
the `SessionStart` compaction hook (`hosts/claude/settings.hooks.json`).

## MCP, CLI or hybrid?

**Judgment:** The comparison assumes the same engine rules in every route;
skills alone cannot enforce them. A hybrid means offering both MCP and a CLI.

| Concern | MCP plus skills | CLI plus skills | Hybrid |
| --- | --- | --- | --- |
| Both hosts | Both list MCP tools; host adapters still differ. | Both can invoke a local command through shell. | Supports both paths but duplicates entry surfaces. |
| Enforcement | Engine checks state and output gates; the host and user own all other tool permissions. | The CLI can call the same engine, if it does not bypass checks. | Both paths must share the same engine and checks. |
| Typed input | MCP exposes schemas to the host and validates tool inputs. | Argument parsing must validate inputs; no host-validated MCP schema. | MCP keeps schemas; CLI needs its own parsing. |
| Permissions | Tool permissions can distinguish effect families. | Shell permission can authorize broader commands than Charcoal. | Retains both permission surfaces. |
| Context | Direct loading pays for definitions; deferral loads definitions on demand. | No MCP definitions, but skill and command usage still cost context. | MCP cost remains when exposed; CLI guidance adds context. |
| Compaction | Host adapters restore state, not MCP itself. | Still needs host restoration of state. | Same restoration requirement, with two invocation paths. |
| Install | Server, skills and host adapters need setup. | CLI, skills and host adapters need setup. | Installs and maintains both routes. |
| Bypass | Shell or other file access can bypass the MCP route. | Shell access does not prevent direct writes or alternate calls. | Adds another route; does not eliminate bypass. |

The shared-engine and typed-tool rationale is in
`.concord/law/decisions/CHD-0004-engine-form.md:20-28`; host restoration is
implemented by `hosts/claude/settings.hooks.json:7-10` and
`hosts/opencode/plugins/index.js:7-15`. The engine specification explicitly
limits what the gate can enforce (`.concord/law/specs/elicitation-engine.md:62-66`).

## Decision and remaining evidence

**Judgment:** Keep MCP and retain enforcement in the engine. Reduce the surface
to these three tools:

- `subject`: read-only list, resume and confirmation check.
- `record`: every state write outside the output flow: create, rename, abandon, cleanup, draft,
  candidate, agree, question, answer, concern, requirement, unknown, design,
  rework, enter clarify, advance and revisit. Share `target`, `key` and
  `expectedVersion` once where applicable.
- `output`: propose, confirm and write output.

**Judgment:** The proposed operation mapping covers
`.concord/law/specs/elicitation-engine.md:24-32,34-66`; `op` and `kind` names
below are proposed, not implemented schemas.

| Session operation or phase record | Proposed tool and `op` / `kind` |
| --- | --- |
| Start or resume | `subject` / `list`, `resume`; `record` / `create` |
| Rename | `record` / `rename` |
| Submit extracted candidates | `record` / `candidate` |
| Agree or correct | `record` / `agree` |
| Record question and answer | `record` / `question`, `answer` |
| Record concern | `record` / `concern` |
| Advance or revisit | `record` / `advance`, `revisit` |
| Final confirmation | `subject` / `check_confirmation`; `output` / `propose`, `confirm` |
| Write confirmed outputs | `output` / `write` |
| Abandon; cleanup | `record` / `abandon`, `cleanup` |
| Draft, requirements, unknowns and design | `record` / `draft`, `requirement`, `unknown`, `design` |
| Rework affected records; enter clarify from extraction | `record` / `rework`, `enter_clarify` |

**Judgment:** The rebuild in PR #3 should measure both OpenCode modes with a host
run in each before choosing `codemode`. A future amendment to CHD-0004 should
state that each tool covers one effect family and that a plan adding tools
states their count and loaded size. This note does not amend law.

**Uncertainty:** Selection accuracy for the three tools is unmeasured. Code
Mode's effect on the skill and model calls is unmeasured. Any zod-derived size
for the proposed surface is only an estimate until its schemas exist and are
measured. Grouping abandon and cleanup with other writes removes a separate
permission rule and destructive annotation for deletion. The reported OpenCode
run needs its original evidence before its claims can be independently verified.
