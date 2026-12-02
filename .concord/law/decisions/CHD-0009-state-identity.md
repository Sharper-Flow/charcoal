---
{
  "id": "CHD-0009",
  "title": "State identity and lifecycle",
  "authority": {"tier": "derived"},
  "home_domain_id": "product-root:charcoal",
  "applies_to_domain_ids": [],
  "product_wide_rationale": "State identity and lifecycle serve the shared engine on both hosts; no child Domain exists.",
  "law_relations": [{"kind": "refines", "target_id": "CHD-0007"}]
}
---

# State identity and lifecycle

## Context

[Session state](CHD-0007-session-state.md) requires a per-user store outside the target repository. A repository can have multiple worktrees or no remote. State must survive compaction without silently combining separate clones.

## Decision

Identify a repository by the canonical path of its Git common directory, resolved from the target directory supplied on every session operation. Refuse a missing target, a target outside a Git repository or an ambiguous resolution. Worktrees of one clone share state; separate clones do not. No remote is required.

For a new subject, the model proposes a short name and the user agrees. Derive a kebab-case key. Refuse a key collision and offer to resume the existing subject or choose another name. Renaming a subject keeps its key. `/coal` and `/sear` share subjects. Start lists open subjects in the repository with their last-updated times.

Store state under `$XDG_STATE_HOME/charcoal` on Linux, defaulting to `~/.local/state/charcoal` when `XDG_STATE_HOME` is absent or not absolute; under `~/Library/Application Support/charcoal` on macOS; and under `%LOCALAPPDATA%\charcoal` on Windows ([known folders](https://learn.microsoft.com/en-us/windows/win32/shell/knownfolderid)). Refuse a missing or non-absolute `LOCALAPPDATA`. Restrict access to the user: use mode `0700` for directories and `0600` for files on Linux and macOS, and on Windows a protected ACL that grants only the user and is inherited by state files. Remove other principals from the Windows state-root ACL, and refuse state access if the protection cannot be established ([icacls](https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/icacls)). Write atomically and check the stored version, refusing stale writes.

Abandon removes the subject entry and writes nothing to the repository. A cleanup operation reports and removes entries whose repository no longer exists, including moved or deleted clones. Do not keep history for measurement, as [measurement](CHD-0003-measurement.md) requires.

## Consequences

A moved clone has a new identity; cleanup treats its old entry as orphaned. Users must choose whether to resume a colliding subject rather than overwrite it. Atomic version checks expose concurrent edits instead of silently losing one.

## Rejected options

Remote URLs can be absent and can combine unrelated clones. Working-tree paths split worktrees of one clone; the server working directory depends on the host. Last-writer-wins can lose decisions. Automatic expiry can discard unfinished work without a user's action.
