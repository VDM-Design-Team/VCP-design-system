---
bump: minor
---
### `FlowJourney` / `FlowChoice` / `NotificationItem` / `AVTable` — an AV's life on a flow, and the Flow card redesigned (December 2026)

How a flow looks from an AV's creation to its completion, designed on FigJam (**AV · 12 An AV's life on a flow**) and
approved on 3 Dec 2026. While it was reviewed, Ali redesigned the AV page's Flow card, also approved on 3 Dec 2026.

- **`FlowJourney` is the new Flow card**: the route's domains as pills joined by arrows, two to a line; the step the AV
  is at selected, with the status there (`StatusTag` `sm`) in a `Tooltip` on hover and keyboard focus. The selected
  step is the card's one tab stop, and a screen reader hears the status in its words. No other text: the flow's name, the
  summary sentences, each visit's assignee, dates and points, the links and the "You're viewing this" / "Now here"
  labels are gone. Under way, the flow's step is selected on every AV of the flow; completed, the last step; before it
  starts, the AV's own domain's step (`domain`). A new `note` puts one line under the route, and `title` takes any node.
- **`FlowJourney`'s `flowStatus`** gains four values, now typed as `FlowJourneyStatus`: `chosen` (a Draft's flow),
  `proposed-backlog` / `proposed-rejected` (an AV moved to the Backlog or rejected before it was accepted keeps its flow
  as proposed) and `paused` (moved to the Backlog mid-flow). Each says its status in the tooltip when the visit has none:
  Draft, Backlog, Rejected, Backlog. `flowStatus` now defaults to `in-progress`.
- **Deprecated, ignored**: `FlowJourney`'s `viewedId` and `proposedBy`, and a visit's `assignee`, `start`, `due`,
  `points` and `href`. They still type-check, so nothing breaks; they will be removed in the next major.
- **`FlowChoice`**: `locked` shows a submitted AV's flow as the Flow card, read-only, with "A flow can't be changed when
  editing." (`FlowChoiceLocked`: `name`, `steps`, `state`, `at`, and `status` for the tooltip).
- **`NotificationItem`**: two kinds, `flow-arrived` ("handed off … to Development, the next step of its flow.
  Pending.") and `flow-stopped` ("rejected …, so its flow stopped at Development."), with a new `domain` prop for
  them (optional in the types, so lists passing any `NotificationKind` keep compiling).
- **`AVTable`**: a row's `flow` (`AVTableFlow`) adds a neutral tag after the domain with the step the flow is at,
  "2/2", and "· Paused", "· Stopped" or "· Completed" when the flow isn't simply under way. Every AV of the flow shows
  the same tag, like the Flow card. The flow's name is for screen readers only, so the row stays on one line.

Nobody stops a flow on purpose: it stops only when a step is rejected.
