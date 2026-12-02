# OpenCode v2.4.1 can veto and rewrite built-in tool calls

An OpenCode v2.4.1 Promise plugin can block a direct model call to `write`,
`edit`, or `shell` by throwing in `ctx.tool.hook("execute.before", callback)`.
It can also change the input that the tool executes. The built-in tool is
named `shell`, even when it runs Bash.

## What the installed host did

A loopback mock provider requested one valid tool call per session. Each
baseline call used `ORIGINAL`; rewrite replaced just that marker. The edit
fixture started with `SEED`, and the write target did not exist.

| Tool | Baseline | Hook throws | Hook rewrites |
| --- | --- | --- | --- |
| `write` | File contains `ORIGINAL` | File still absent | File contains `REWRITTEN` |
| `edit` | File contains `ORIGINAL` | File still contains `SEED` | File contains `REWRITTEN` |
| `shell` | Bash executes `printf ORIGINAL` | No sentinel command executes | Bash executes `printf REWRITTEN` |

The file checks used bytes on disk. The shell check used process traces, not
just the tool's returned text. For each veto the mock provider received this
exact text in the next request's `role: "tool"` message:

```json
{"error":{"type":"unknown","message":"CHA2_HARMLESS_VETO"},"content":[]}
```

All nine CLI runs exited `0`: the denied tool failed, but the model turn
continued. A plain JavaScript `Error` was sufficient.

## Mechanism and repeat procedure

The [v2.4.1 dispatcher](https://github.com/anomalyco/opencode/blob/6f0514052a3c859894ad01bb14cc14dda1e44b96/packages/core/src/tool.ts#L388-L417)
runs the before hook ahead of the executor. The
[Promise adapter](https://github.com/anomalyco/opencode/blob/6f0514052a3c859894ad01bb14cc14dda1e44b96/packages/plugin/src/promise/adapter.ts#L265-L283)
copies modified input back when the callback resolves and converts a rejection
to a tool error. The [model history conversion](https://github.com/anomalyco/opencode/blob/6f0514052a3c859894ad01bb14cc14dda1e44b96/packages/core/src/session/runner/to-llm-message.ts#L114-L138)
carries the failure into the next model request. The exact wire encoding above
is from the tested OpenAI-compatible adapter.

The scratch plugin used this pattern in `.opencode/plugins/probe/index.js`:

```js
export default {
  id: "probe.local",
  async setup(ctx) {
    await ctx.tool.hook("execute.before", (event) => {
      if (!["edit", "write", "shell"].includes(event.tool)) return;
      if (process.env.PROBE_MODE === "veto") throw new Error("CHA2_HARMLESS_VETO");
      if (process.env.PROBE_MODE === "rewrite") {
        for (const key of Object.keys(event.input)) {
          if (typeof event.input[key] === "string")
            event.input[key] = event.input[key].replaceAll("ORIGINAL", "REWRITTEN");
        }
      }
    });
  },
};
```

1. Use the pinned `opencode --version` output (`opencode v2.4.1`). Launch from
   a fresh scratch workspace per case, with scratch `HOME`, XDG directories
   and `TMPDIR`, dummy credentials, and no inherited user config.
2. Configure a [custom OpenAI-compatible provider](https://opencode.ai/docs/providers#custom)
   named `fixture` with a tool-capable `probe` model and a loopback `baseURL`.
   Serve SSE at `/v1/chat/completions`: return one advertised tool call with
   `finish_reason: "tool_calls"`, then capture the next request and return a
   short stop response. Configure permissions to allow the fixture calls in
   this private instance only.
3. Set `PROBE_MODE` to `baseline`, `veto`, or `rewrite` and run
   `opencode --standalone run --format json --model fixture/probe --auto "Run probe"`.
   Send `write` with `{path, content: "ORIGINAL\n"}`, `edit` with
   `{path, oldString: "SEED", newString: "ORIGINAL"}`, or `shell` with
   `{command: "printf ORIGINAL", description: "Print a harmless sentinel"}`.
   Use absolute scratch file paths. Trace shell execution with
   `strace -f -e trace=execve,write`. Compare the tool result in the next
   request with the file or process evidence.

**Isolation limits.** The first matrix used a private OpenCode server and scratch
configuration, but local provider discovery probed other loopback ports, Bash
cases used sockets under `/tmp/opencode-pty-<uid>/`, and the Python fixture
contacted the local DNS stub. The trace did not audit resolver forwarding. The
fixture and proxy were not an operating-system sandbox.

The final nine-case repeat redirected local discovery to the fixture (HTTP 403)
and set `OPENCODE_PTY_SOCKET_DIR` to a short `/proc/<pid>/cwd/…` path into scratch.
`strace -f -e trace=connect,bind,execve` confirmed scratch PTY sockets and loopback
TCP connections. It did not audit every filesystem write or datagram.

## Consequence for Charcoal

The OpenCode adapter can use a pre-execution veto to supplement the
[confirmation gate](../../law/decisions/CHD-0005-confirmation-gate.md).
Keep the MCP server's phase and write checks as the common minimum. The
prototype did not test other execution surfaces or establish bypass resistance.
The [permission evaluation hook](https://opencode.ai/docs/build/plugins/server#permissions-1)
is another documented option; this probe did not test it. Adapter design and
implementation belong in separate work. This note changes no law.
