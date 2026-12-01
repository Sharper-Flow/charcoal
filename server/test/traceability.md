# Engine traceability

The server checks recorded assertions, not their semantic truth.

| Specification obligation | Evidence |
| --- | --- |
| Example 1: investigate repository facts | Skill-only. |
| Example 2: dependency-ordered questions | `refuses unknown question dependencies`; ordering and presentation are skill-only. |
| Example 3: no implementation plan | Pending output writing; plan content and replies are skill-only. |
| Example 4: present extracted decisions | `requires quoted candidate wording and keeps extracted draft material as draft`; presentation is skill-only. |
| Example 9: resume without re-asking | `returns phase, open items and settled decisions on resume`; avoiding repetition is skill-only. |
| Example 10 and concerns | `seeds seven concerns and reports undisposed concerns`; confirmation refusal pending. Applicability is skill-only. |
| Decisions, not transcript; one home | `corrects rather than accepting the original answer and writes no repository files`; verified transfer pending. Transcript and duplication judgments are skill-only. |
| CAFE(S) review | Skill-only. |
| Revisits | `requires a revisit before a changed answer`; `rejects revisit forward until downstream requirements are reworked`; `starts coal at orient and refuses skipped phases`. |
| Done conditions | `requires requirements and checks before leaving specify`; confirmation gate pending. |

| Engine refusal | Evidence |
| --- | --- |
| `wrong_phase`, `record_missing`, `disposition_required`, `invalid_record` | `refuses out-of-phase and invalid records without changing state` |
| `wording_required` | `requires quoted candidate wording and keeps extracted draft material as draft`; `refuses absent answers and requires quoted wording to settle` |
| `answer_missing` | `refuses absent answers and requires quoted wording to settle` |
| `unknown_dependency` | `refuses unknown question dependencies` |
| `decision_conflict` | `requires a revisit before a changed answer`; `refuses a conflicting answer to a second instance of an agreed question` |
| `reason_required` | `requires reason for each concern disposition and reinstates concerns` |
| `check_required`, `specify_incomplete` | `requires requirements and checks before leaving specify` |
| `invalid_transition` | `starts coal at orient and refuses skipped phases`; `enters clarify from extraction after a draft field or gap`; `requires design before challenge and never advances out of challenge` |
| `rework_required` | `rejects revisit forward until downstream requirements are reworked` |
| `draft_incomplete` | `requires every draft item or gap before advancing` |
| `clarify_incomplete` | `keeps questions open and refuses clarify until answered and agreed` |
| `design_incomplete` | `requires design before challenge and never advances out of challenge` |
