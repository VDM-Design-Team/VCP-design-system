---
bump: minor
---
### `HandoffForm` / `HandoffAVModal` / `BulkActionHandoffModal` — demo links and attachments are optional (December 2026)

A handoff no longer needs a demo link or an attachment: only the date, and a reason when the value is late. This follows the PRD (and VCP-14298 / VCP-14299), decided 21 Dec 2026, and replaces the 13 Nov rule that asked for at least one. The hint under Demo Links is gone (Figma never drew it), `HandoffAVModal` no longer refuses a handoff without either, and `BulkActionHandoffModal` no longer waits for one.

- `isHandoffComplete` no longer checks for a link or a file. Its `attached` argument is kept, so callers don't change.
- `handoffHasEvidence` stays, for a page that wants to know whether there is something to look at.
- `HANDOFF_EVIDENCE_ERROR` and the form's `errors.evidence` are deprecated; they go in the next major.
