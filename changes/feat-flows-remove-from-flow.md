---
bump: minor
---
### `DetailCardMenu` / `RemoveFromFlowModal` / toast recipes — Remove from flow (December 2026)

Flows design review, 7 December 2026 (Figma VCP Pages - Flows, 07): a flow AVs use keeps its steps and can't be deleted,
so an Admin can now **take an AV off its flow** to free it. This reverses 3 December's "a flow can't be stopped on
purpose" for this case.

- **`DetailCardMenu`:** new `flow` (`proposed` | `under-way`) and `onRemoveFromFlow`. An admin gets **Remove from flow**
  after Edit and before Delete, on the flow's own domain's AV while its flow is live. Never for a user, never on a Draft.
- **New `RemoveFromFlowModal`** (component): "Remove “Checkout redesign” from its flow?" Under way it asks in red: removing
  it ends the flow, every domain's AV of it stays where it is, and it can't be undone. Proposed it asks in blue: only the
  proposal is cleared. Also `removeFromFlowMessage()`.
- **New toast recipe `removedFromFlow()`:** "Removed from the flow", success.

No prop was renamed or removed.
