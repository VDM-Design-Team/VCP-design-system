---
bump: minor
---
### `FlowChoice`, and a flow in the AV form and the accept dialog — for the V2 Flows feature (December 2026)

The third part of **Flows** (AV VCP-14289): choosing a flow for an Added Value. The initiator and the Admin can both
choose (decided 2 December 2026).

- **`FlowChoice`** (component): keep the AV in its domain, or send it through one of the domain's flows, and which. The
  chosen flow's route and the domain it goes to next show before anything is confirmed. The initiator's choice is the
  Admin's starting point and says who made it; if it has gone since, nothing is chosen in its place and the Admin is
  told. Loading, no flows and failure each say so. `initialFlowChoice` and `flowChoiceComplete` come with it.
- **`AcceptPendingAVModal`** takes an optional **`flow`** (`{ domain, flows, suggested?, status?, onRetry? }`) and asks
  the question under multipart. Confirm with no flow chosen says what is missing and moves focus there; it never
  accepts as local work instead. `onConfirm` also carries **`flowId`** when a flow was chosen. Without `flow` the dialog
  is as it was.
- **`AVPage`** takes an optional **`flow`** (`FlowChoiceProps`): when editing, the **Flow** card under "Initiate to
  other Domains".

The AV page's journey card follows in its own PR.
