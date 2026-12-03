# Engine traceability

The server checks recorded assertions, not their semantic truth. Tests in `engine.test.ts` also assert that the target repository is unchanged.

Engine, output and server tests call the MCP `subject`, `record` or `output` tool with its operation. `separates effect families and validates operation-specific fields` checks effect annotations, discriminated input validation including unknown and missing operations, and matching text and structured results.
`advertises a flat typed schema for every tool operation field` checks the host-facing schema, including array item and nested object types and the absence of property defaults; `returns specific structured refusals for invalid operation fields` checks strict per-operation validation, its `invalid_input` refusal and JSON text parity.

| Specification obligation | Evidence |
| --- | --- |
| Coal journey from orient to verified outputs | `takes a coal subject through every phase to verified outputs`. User agreement and review are skill-only. |
| Example 1: investigate repository facts | Skill-only. |
| Example 2: dependency-ordered questions | `refuses unknown question dependencies`; ordering and presentation are skill-only. |
| Example 3: no implementation plan | `refuses arbitrary output kinds or supplied Markdown`; plan content and replies are skill-only. |
| Example 4: present extracted decisions | `requires quoted candidate wording and keeps extracted draft material as draft`; presentation is skill-only. |
| Example 9: resume without re-asking | `returns phase, open items and settled decisions on resume`; avoiding repetition is skill-only. |
| Example 10 and concerns | `seeds eight concerns and reports undisposed concerns`; `requires agent context cost disposition for final confirmation through the tools alone`; `refuses final confirmation until every completion condition and concern holds`. Applicability is skill-only. |
| Subject concerns | `adds a subject concern and preserves its origin through disposition and reinstatement`; `refuses invalid subject concern additions without changing state`; `revisits a concern added during extraction, dispositioned in clarify: …`. |
| Decision findings and reference delivery | `delivers findings before a tagged question can settle`; `retains extracted candidate references through clarify and correction`; `refreshes references on answer and revisit while showing only active findings`; `carries references through an untagged revision question and the tagged backstop`. Finding presentation to the user remains skill-only. |
| Decision finding references in outputs | `renders finding references from the injected index in the written decision`; `renders only id and version for a removed finding`; `keeps decisions without finding references byte-identical`; `writes the shown reference when index metadata changes after proposal`. |
| Stale findings and rework | `reports and reworks a stale open question, including removed findings`; `blocks advance on a stale settled decision and accepts stale-only rework`; `accepts rework on a stale-only decision and drops removed findings`; `ignores stale superseded decisions after correction`; `refreshes finding references on plain agree`; `refreshes references on answer and revisit while showing only active findings`; `keeps the rework refusal short when many records need rework`. |
| Stale finding confirmation and output | `refuses confirmation of stale findings while allowing proposal and cleanup`; `refuses output confirmation when a finding becomes stale`; `writes confirmed outputs and allows cleanup after a finding changes`. |
| Decisions, not transcript; one home | `uses defaults and renders every settled decision with one exact marker`; `renders the correction but not a candidate the user did not accept`; `shares a key across a superseded decision chain`; `writes the bound files, verifies them and removes recovery state without changing Git index, HEAD or refs`. Other transcript and duplication judgments are skill-only. |
| CAFE(S) review | Skill-only. |
| Revisits | `requires a revisit before a changed answer`; `rejects revisit forward until downstream requirements are reworked`; `refuses to advance past a decision under revisit until it is answered`; `flags dispositioned concerns, not open ones, on revisit`; `refuses revisiting extraction, which would bypass rework`; `starts coal at orient and refuses skipped phases`. |
| Done conditions | `requires requirements and checks before leaving specify`; `applies the … gate at final confirmation`; `refuses final confirmation for an unanswered question added during challenge`. User review itself is skill-only. |
| Output proposal and binding | `refuses output proposal outside challenge`; `refuses confirmation without the shown digest and explicit user confirmation`; `refuses writing before explicit confirmation`; `invalidates a proposal on both a record edit and a change to a bound prior file`; `refuses a stale expected version at final confirmation`; `refuses stored output bytes that no longer match the confirmed digest`; `refuses confirmation and writing in another worktree of the same repository`. |
| Output location and ownership | `uses defaults and renders every settled decision with one exact marker`; `detects directories in order independently by output kind`; `detects later directories in order: …`; `allows explicitly designated directories to override detection`; `refuses unsafe output location …`; `refuses output owned by someone else: …`; `returns a unified diff for a marked file with changed content`; `updates a confirmed marked file only when the original bytes still match`. |
| Output writes and recovery | `writes the bound files, verifies them and removes recovery state without changing Git index, HEAD or refs`; `retains confirmation after a write failure and resumes missing files without confirmation`; `retains confirmation when written bytes fail verification`; `refuses a changed file during recovery`; `refuses replacing a new file identity even if its bytes match the prior output`; `refuses a directory swapped during publication and does not touch the other directory`. |

| Engine refusal | Evidence |
| --- | --- |
| `wrong_phase` | `refuses out-of-phase and invalid records without changing state`; `refuses every record tool before its phase is visited` |
| `record_missing`, `disposition_required`, `invalid_record` | `refuses out-of-phase and invalid records without changing state` |
| `wording_required` | `requires quoted candidate wording and keeps extracted draft material as draft`; `refuses absent answers and requires quoted wording to settle` |
| `answer_missing` | `refuses absent answers and requires quoted wording to settle`; `refuses a revision question without its answer in the same call`; `explains how to answer a revisiting decision instead of agreeing` |
| `findings_first`, `invalid_input` | `delivers findings before a tagged question can settle`; `retains extracted candidate references through clarify and correction`; `returns specific structured refusals for invalid operation fields` |
| `unknown_dependency` | `refuses unknown question dependencies` |
| `decision_conflict` | `requires a revisit before a changed answer`; `refuses a conflicting answer to a second instance of an agreed question` |
| `reason_required` | `requires reason for each concern disposition and reinstates concerns` |
| `concern_exists`, `invalid_key` | `refuses invalid subject concern additions without changing state` |
| `check_required` | `requires requirements and checks before leaving specify`; `refuses final confirmation until every completion condition and concern holds` |
| `specify_incomplete` | `requires requirements and checks before leaving specify`; `refuses to leave specify when stored critical requirements lack checks` |
| `invalid_transition` | `starts coal at orient and refuses skipped phases`; `enters clarify from extraction after a draft field or gap`; `requires design before challenge and never advances out of challenge`; `refuses revisiting extraction, which would bypass rework` |
| `rework_required` | `rejects revisit forward until downstream requirements are reworked`; `refuses to advance past a decision under revisit until it is answered`; `refuses final confirmation until every completion condition and concern holds` |
| `draft_incomplete` | `requires every draft item or gap before advancing` |
| `clarify_incomplete` | `keeps questions open and refuses clarify until answered and agreed` |
| `design_incomplete` | `requires design before challenge and never advances out of challenge` |
| `confirmation_phase`, `decision_open`, `impact_required`, `concern_undisposed` | `refuses final confirmation until every completion condition and concern holds` |
| `decision_key_collision`, `decision_key_conflict`, `invalid_key` | `derives decision keys and refuses a collision with an existing decision`; `lets a pending candidate choose a new key after a collision`; `shares a key across a superseded decision chain` |

| Store refusal | Evidence |
| --- | --- |
| `state_acl_failed` | `reports remaining entries when removing an extra principal fails` and `refuses and reports an unresolvable trustee alias` check refusal details with a command stand-in. `reads SID trustees and rights from a saved UTF-16LE security descriptor`, `resolves fixed SDDL aliases to SIDs and retains unresolvable aliases` and `classifies SID entries and refuses inherited and denied rights` check saved descriptors. Windows-only `refuses state access when SystemRoot is missing or relative` checks refusal before repository state is created. Removal of other principals before access: `repairs an existing root with an explicit extra principal before accessing state` and, on Windows, `protects the Windows state root for the current user only`. |
