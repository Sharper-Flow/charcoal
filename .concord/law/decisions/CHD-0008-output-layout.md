---
{
  "id": "CHD-0008",
  "title": "Output layout and file ownership",
  "authority": {"tier": "derived"},
  "home_domain_id": "product-root:charcoal",
  "applies_to_domain_ids": [],
  "product_wide_rationale": "Output ownership applies to the shared elicitation engine on both hosts; no child Domain exists.",
  "law_relations": [{"kind": "refines", "target_id": "CHD-0007"}]
}
---

# Output layout and file ownership

## Context

[Session state](CHD-0007-session-state.md) leaves artifact layout open. The operator chose "Follow repo, else default (Recommended)" on 2026-11-30. Existing repository conventions should remain recognizable without asking the user to select a location on every run.

## Decision

Detect locations independently for requirements, design and decisions. First inspect repository documentation or instructions that explicitly designate a location for that kind of document. If none does, check existing directories in this order: requirements: `docs/specs`, `specs`; design: `docs/design`, `docs/architecture`, `design`; decisions: `docs/adr`, `docs/decisions`, `doc/architecture/decisions`. Use the first existing directory for that kind. If explicit instructions conflict, show the conflict and ask the user to choose rather than guess.

Where no location exists, use `docs/specs/<subject>/requirements.md` and `docs/specs/<subject>/design.md`, and one Markdown file per decision under `docs/decisions/`, named `<subject>-<decision>.md` with a kebab-case decision key. In detected requirements and design locations use the subject directory and those filenames; use the same decision file names in the detected decision directory. Show the mapped paths before the first write.

Every file Charcoal writes carries a short HTML comment naming Charcoal and the subject key. Update only a file whose marker matches, after showing the change and receiving final confirmation. Refuse a mapped path containing an unmarked file or a different marker. Removing the marker makes the file the user's.

Write only through the server's write operation, into the target directory's working tree. The operation never stages, commits or creates branches. In a separate worktree, files remain there until the user merges.

## Consequences

Charcoal edits only marked files. It does not add entries to an existing unmarked index, such as a decisions README; it shows the user the line to add. Final confirmation authorizes the shown output, not an unshown replacement.

## Rejected options

A fixed layout ignores existing conventions. Asking for the layout every time adds a question the repository can often answer.
