---
bump: patch
---
### Sample data — the Product domain replaces "Design (BESA)" (December 2026)

VCP has no "Design (BESA)" domain any more, only Product (decided 7 Dec 2026). Every story and doc that showed it as a
domain now says Product: `FlowChoice`, `FlowJourney`, `FlowStepsEditor`, `InitiateToOtherDomain`, `NotificationItem`,
`AVTable`, `DetailCard`, `FlowEditorModal`, `FlowsPage`, and the `detail-card` and `flow-choice` docs. Two examples needed
another domain so they still show what they are for: `FlowJourney`'s "Proposed, its domain not on the route" is now a
Content AV (Product is on that route now), and `flow-choice`'s "A flow that starts at another domain" now starts at
Development (the doc's AV is in Product). No component behaviour or API changes.
