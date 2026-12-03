---
bump: minor
---
### `FlowJourney` / `FlowChoice` / `NotificationItem` / `AVTable` — an AV's life on a flow (December 2026)

How a flow looks from an AV's creation to its completion, designed on FigJam (**AV · 12 An AV's life on a flow**) and
approved on 3 Dec 2026. Everything is added; nothing changes for existing callers.

- **`FlowJourney`**: four new `flowStatus` values, now typed as `FlowJourneyStatus`. Before the flow starts:
  `chosen` (a Draft's flow, not proposed yet), and `proposed-backlog` / `proposed-rejected` (an AV moved to the Backlog
  or rejected before it was accepted keeps its flow as proposed, not started). Under way: `paused` (its AV was moved
  to the Backlog mid-flow; "Paused here"). A visit can carry `stages` and `leftOut`: the viewed visit lists the
  stages its step goes through when the flow left some of the domain's out.
- **`FlowChoice`**: `locked` shows a submitted AV's flow read-only, because a flow can't be changed when editing:
  proposed and who chose it, or where it is now (`FlowChoiceLocked`).
- **`NotificationItem`**: two kinds, `flow-arrived` ("handed off … to Development, the next step of its flow.
  Pending.") and `flow-stopped` ("rejected …, so its flow stopped at Development."), with a new `domain` prop for
  them (optional in the types, so lists passing any `NotificationKind` keep compiling).
- **`AVTable`**: a row's `flow` (`AVTableFlow`) adds a neutral tag after the domain: "Build in Development · 1/2",
  with "· Paused", "· Stopped" or "· Completed" when the flow isn't simply under way.

Nobody stops a flow on purpose: it stops only when a step is rejected.
