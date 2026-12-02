---
bump: minor
---
### `FlowJourney` — a proposed flow, "Not set" once, links you can see (December 2026)

Review of the V2 Flows prototype (AV · 11, VCP-14289):

- **`flowStatus="proposed"`** (new), with **`proposedBy`**: before an AV is accepted, the card shows the flow its
  initiator chose: "Proposed by Eve Kestrel. Product’s Admin decides when accepting it, and can change it.", then the
  route (`FlowRoute`). No statuses or "Now here": nothing is under way. A Pending AV's page used to say nothing of it.
- **Dates with neither end set read "Not set" once**, not "Not set → Not set" (every AV just accepted onto a flow). With
  one end set, the arrow stays and says which end is missing.
- **A step that opens its AV is in the link colour at rest** (`text.link.default`, underlined on hover), so it can be
  told from a step with nothing to open before anyone hovers it.
