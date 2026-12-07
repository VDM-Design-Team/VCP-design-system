---
bump: minor
---
### `FlowJourney` / `AVTable` / `HandoffAVModal` / `Tooltip` — a flow waiting at an inactive domain (December 2026)

Flows design review, 7 December 2026 (Figma VCP Pages - Flows, 05 and 06): **a flow under way at a domain that is
inactive waits there** until it is active again, and the pages where it shows now say so. Where Flows is off nothing
changes: AVs already on a flow finish it.

- **`FlowJourney`:** new `unavailableDomains`, the same map as `FlowsPage`'s. While the flow is under way
  (`in-progress` or `paused`) at an inactive domain, one line under the steps, with a warning glyph: "Marketing is
  inactive. The flow waits there until it is active again."
- **`FlowJourney`:** the selected step's status on hover and focus is in the callout's shape again (Ali, 7 Dec 2026): a
  white box, 2 all round, with a pointer at the step. Still on hover and focus only, still closed by Escape.
- **`Tooltip`:** new `variant="callout"` for that: 2 padding instead of 12 by 8, and a pointer on the side the bubble
  took, aimed at the trigger's middle even when the bubble slides along the screen's edge. For one small piece with its
  own padding, a `StatusTag`; a sentence keeps the default.
- **`AVTable`:** the flow tag's `state` takes `waiting`: "2/3 · Waiting".
- **`HandoffAVModal`:** new `nextStep: { domain, reason? }`. When the next step's domain is inactive, a warning banner
  above the form says the AV goes there as Pending and waits until it is active again. The handoff still goes ahead.

No prop was renamed or removed.
