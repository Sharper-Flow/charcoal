# Install Charcoal

Install from a clone; Charcoal is not published to a marketplace or package
registry. You need Node.js 20 or later, npm, Git on `PATH`, and either Claude
Code CLI or OpenCode v2 CLI. Charcoal is available under the [Unlicense](LICENSE).

## Clone and build

```sh
git clone https://github.com/Sharper-Flow/charcoal.git
cd charcoal
export CHARCOAL_DIR="$PWD"
cd server
npm ci && npm run build
cd ..
```

Keep the clone at this location: the server and any symlinked skill use it.
The following commands use a POSIX shell. On other systems, use equivalent
paths and commands.

## Claude Code CLI

Register the built server at user scope:

```sh
claude mcp add --scope user charcoal -- node "$CHARCOAL_DIR/server/dist/index.js"
mkdir -p "$HOME/.claude/skills"
ln -s "$CHARCOAL_DIR/skills/sear" "$HOME/.claude/skills/sear"
ln -s "$CHARCOAL_DIR/skills/coal" "$HOME/.claude/skills/coal"
```

Alternatively copy `skills/sear/` and `skills/coal/` to their matching directories under `~/.claude/skills/`. Merge the
entries in `hosts/claude/settings.hooks.json` into `~/.claude/settings.json`,
preserving existing settings and hooks. Replace `<CHARCOAL_DIR>` in the hook
commands with the absolute path to this clone.

Restart Claude Code in a Git repository. Verify that bare `/sear` and `/coal` appear in
the command list and that the Charcoal server and its tools are listed in
`/mcp`. Start `/sear` in an existing conversation or `/coal` with an idea. The [Claude skill](https://code.claude.com/docs/en/skills),
[MCP](https://code.claude.com/docs/en/mcp) and [hook](https://code.claude.com/docs/en/hooks)
documentation describes these user-scope integrations.

## OpenCode v2 CLI

Merge these entries into your user config, `~/.config/opencode/opencode.jsonc`
or `opencode.json`, preserving existing servers and plugin entries. Replace
each `<CHARCOAL_DIR>` with the absolute clone path; JSONC does not expand shell
variables. The plugin directory stays in the clone so its import reaches the
built server.

We recommend Code Mode, OpenCode's default, so leave `codemode` unset.
Charcoal works with Code Mode on or off; OpenCode 2.4.1 honours a per-server
`codemode` setting. See the [MCP documentation](https://opencode.ai/docs/mcp-servers/).

```jsonc
{
  "plugins": ["<CHARCOAL_DIR>/hosts/opencode/plugins"],
  "mcp": {
    "servers": {
      "charcoal": {
        "type": "local",
        "command": ["node", "<CHARCOAL_DIR>/server/dist/index.js"]
      }
    }
  }
}
```

Install the user-scope skill and command:

```sh
mkdir -p "$HOME/.config/opencode/skills" "$HOME/.config/opencode/commands"
ln -s "$CHARCOAL_DIR/skills/sear" "$HOME/.config/opencode/skills/sear"
ln -s "$CHARCOAL_DIR/skills/coal" "$HOME/.config/opencode/skills/coal"
cp "$CHARCOAL_DIR/hosts/opencode/commands/sear.md" "$HOME/.config/opencode/commands/sear.md"
cp "$CHARCOAL_DIR/hosts/opencode/commands/coal.md" "$HOME/.config/opencode/commands/coal.md"
```

Alternatively copy the skill directories instead of linking them. Restart OpenCode
in a Git repository. Verify that bare `/sear` and `/coal` appear in the command list and
that `/mcps` shows Charcoal connected with its tools available; start `/sear`
in an existing conversation or `/coal` with an idea. The OpenCode documentation covers
[MCP configuration](https://opencode.ai/docs/mcp-servers/#config), user
[skills](https://opencode.ai/docs/skills/#discovery),
[commands](https://opencode.ai/docs/commands/#markdown) and
[plugins](https://opencode.ai/docs/build/plugins#load).

## Update

Update the clone with Git, then rerun `npm ci && npm run build` in `server/`.
Replace a copied skill and the copied OpenCode command with their new versions.
A symlinked skill and the configured plugin follow the clone after rebuilding.
Reconcile the Claude hook
entries with `hosts/claude/settings.hooks.json`, preserving unrelated settings.
Restart the host and repeat its verification.

## Uninstall

Remove the Charcoal user-scope server registration from each host you configured.
For Claude, use `claude mcp remove --scope user charcoal`, remove
`~/.claude/skills/sear` and `~/.claude/skills/coal`, and remove only the Charcoal hook entries from
`~/.claude/settings.json`. For OpenCode, remove `mcp.servers.charcoal` and
the Charcoal directory from the `plugins` array in the user config, then remove
`~/.config/opencode/skills/sear`, `~/.config/opencode/skills/coal`,
`~/.config/opencode/commands/sear.md` and `~/.config/opencode/commands/coal.md`.
Remove the clone only after removing
symlinks and registrations. Uninstalling does not remove in-progress subject
state or confirmed repository documents.
