# Engine traceability

The server checks recorded assertions, not their semantic truth. Every engine test also asserts that the target repository is unchanged.

| Specification obligation | Evidence |
| --- | --- |
| Example 1: investigate repository facts | Skill-only. |
| Example 2: dependency-ordered questions | `refuses unknown question dependencies`; ordering and presentation are skill-only. |
| Example 3: no implementation plan | `refuses arbitrary output kinds or supplied Markdown`; plan content and replies are skill-only. |
| Example 4: present extracted decisions | `requires quoted candidate wording and keeps extracted draft material as draft`; presentation is skill-only. |
| Example 9: resume without re-asking | `returns phase, open items and settled decisions on resume`; avoiding repetition is skill-only. |
| Example 10 and concerns | `seeds seven concerns and reports undisposed concerns`; `refuses final confirmation until every completion condition and concern holds`. Applicability is skill-only. |
| Decisions, not transcript; one home | `corrects rather than accepting the original answer and writes no repository files`; `writes the bound files, verifies them and removes recovery state without changing Git index or HEAD`. Transcript and duplication judgments are skill-only. |
| CAFE(S) review | Skill-only. |
| Revisits | `requires a revisit before a changed answer`; `rejects revisit forward until downstream requirements are reworked`; `refuses to advance past a decision under revisit until it is answered`; `flags dispositioned concerns, not open ones, on revisit`; `refuses revisiting extraction, which would bypass rework`; `starts coal at orient and refuses skipped phases`. |
| Done conditions | `requires requirements and checks before leaving specify`; `refuses mismatched or stale confirmation and applies confirmation gates`; `uses defaults and renders every settled decision with one exact marker`. User review itself is skill-only. |
| Output ownership and recovery | `refuses output owned by someone else`; `returns a unified diff for a marked file with changed content`; `retains confirmation after a write failure and resumes missing files without confirmation`; `refuses a changed file during recovery`. |
| Output location | `detects directories in order independently by output kind`; `allows explicitly designated directories to override detection`; `refuses absolute, parent, Git and escaping symlink locations`. |

| Engine refusal | Evidence |
| --- | --- |
| `wrong_phase` | `refuses out-of-phase and invalid records without changing state`; `refuses every record tool before its phase is visited` |
| `record_missing`, `disposition_required`, `invalid_record` | `refuses out-of-phase and invalid records without changing state` |
| `wording_required` | `requires quoted candidate wording and keeps extracted draft material as draft`; `refuses absent answers and requires quoted wording to settle` |
| `answer_missing` | `refuses absent answers and requires quoted wording to settle` |
| `unknown_dependency` | `refuses unknown question dependencies` |
| `decision_conflict` | `requires a revisit before a changed answer`; `refuses a conflicting answer to a second instance of an agreed question` |
| `reason_required` | `requires reason for each concern disposition and reinstates concerns` |
| `check_required` | `requires requirements and checks before leaving specify`; `refuses final confirmation until every completion condition and concern holds` |
| `specify_incomplete` | `requires requirements and checks before leaving specify`; `refuses to leave specify when stored critical requirements lack checks` |
| `invalid_transition` | `starts coal at orient and refuses skipped phases`; `enters clarify from extraction after a draft field or gap`; `requires design before challenge and never advances out of challenge`; `refuses revisiting extraction, which would bypass rework` |
| `rework_required` | `rejects revisit forward until downstream requirements are reworked`; `refuses to advance past a decision under revisit until it is answered`; `refuses final confirmation until every completion condition and concern holds` |
| `draft_incomplete` | `requires every draft item or gap before advancing` |
| `clarify_incomplete` | `keeps questions open and refuses clarify until answered and agreed` |
| `design_incomplete` | `requires design before challenge and never advances out of challenge` |
| `confirmation_phase`, `decision_open`, `impact_required`, `concern_undisposed` | `refuses final confirmation until every completion condition and concern holds` |
