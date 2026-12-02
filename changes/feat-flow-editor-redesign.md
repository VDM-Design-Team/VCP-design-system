---
bump: major
---
### `FlowEditorModal` / `FlowStepsEditor` / `FlowsPage` — a flow is assigned to a domain, and its steps are a card (December 2026)

Design review of the Flows page (V2 Flows, AV VCP-14289). Creating a flow now goes in the order it is thought through:
its name, then its **Steps**, then the domain it is for.

- **`FlowStepsEditor` is the Steps card.** A Start step and a Last step to choose ("First step", "Last step" until one
  is), a **+** between them that adds a step before the Last, and a ✕ on each step between. Every step is chosen, one
  domain each: a route can **start at any domain** (decided 2 Dec 2026). A domain can come back later (Start and Last
  can be the same, with a step between), never twice in a row, which shows at once: "Development comes twice in a row.
  Choose another domain, or add a step between them."
- **Customize a step's stages.** **Customize** opens a step's stages, ticked: Draft (Start step only), Pending,
  In Progress, the domain's own stages (`domainStages`: Development's For review … Confirmed prod), Handoff, Completed.
  Untick one to leave it out, so an AV can go from Draft straight to Completed. Completed always stays. A Super Admin
  customizes every step; an Admin the steps in their own domain (`canCustomize`, `customizeHint`).
- **`FlowEditorModal` assigns the flow to one domain.** A Super Admin chooses it under the steps (**Assign to**: "Only
  this domain's initiators and Admins can choose this flow for an AV."); an Admin is told "This flow will be created
  only in Development." The bulk "several starting domains" mode is removed, and so is the route preview: the Steps
  card is the route.
- **`FlowsPage`'s list stops at a reading width** (`max-w-4xl`) instead of spanning the screen. It takes
  `domainStages` and passes it to the dialog.
- **`FlowLibrary`** says "assigned to" where it said "owned by" or "starts at": the filter is "Assigned domain", the
  empty filter "No flows are assigned to Governance". `FlowLibraryFlow` gains `skip`.
- **`FlowChoice`**: a flow that starts at another domain says "It goes to Design (BESA) first, whose Admin accepts it,
  assigns it and sets its dates."
- **`lib/flow-route`** adds `checkFlowSteps`, `flowStepStages`, `FLOW_STAGE`, `newFlowStep` and `toFlowSteps`.
  `checkFlowRoute` is deprecated.

Migration:
- `FlowEditorResult` is one shape: `{ name, owner, route, skip }`. `{ kind: 'single', name, route }` becomes
  `{ name, owner, route, skip }`, where `owner` is the domain the flow is assigned to (no longer `route[0]`) and `skip[i]`
  the stages step `i` leaves out. `{ kind: 'bulk', … }` is gone: save one flow per result.
- `FlowEditorModal`: remove `allowBulk`. Pass `domainStages` for Customize. `flow` takes `owner` and `skip`; a flow with
  no `owner` is taken to be its first step's, as before.
- `FlowStepsEditor`: `owner`, `ownerLabel`, `showRequired`, `label` and `hint` are removed. `steps` is now the whole
  route, Start first (`toFlowSteps(route, skip)`; `toFlowSteps()` for a new flow), each step `{ id, domain, skip? }`.
  Use `showErrors` for `showRequired`, `title` for `label`, `description` for `hint`, and `canCustomize` /
  `domainStages` / `customizeHint` for Customize.
- `FlowLibrary`'s filter is named "Assigned domain": update tests that find it by "Owning domain".
- `checkFlowRoute(owner, steps)` still works but is deprecated: use `checkFlowSteps([{ domain: owner }, ...steps])`.
