---
bump: minor
---
### `BulkActionHandoffModal` — an Added Value on a flow warns when its next domain is inactive (December 2026)

Each item takes `nextStep` (`{ domain, reason }`), as `HandoffAVModal` does. When that domain is **inactive**, that Added
Value's own page shows the same warning banner as a single handoff, under its reference and before the form (Figma VCP
Pages - Flows, B2b). The handoff still goes ahead; Flows off shows nothing. The banner is now `HandoffAVModal`'s shared
`HandoffNextStepBanner`, so the two dialogs say it in the same words, and its type is exported as `HandoffNextStep`. The
docs give the toast the page raises after a bulk Handoff on flows: "Added Values handed off".
