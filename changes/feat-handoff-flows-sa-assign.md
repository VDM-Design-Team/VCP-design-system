---
bump: minor
---
### `HandoffFlowEditorModal` — a Super Admin assigns a flow to several domains, a copy each (December 2026)

The lead's call, 8 December 2026 (draft A; Figma *Handoff Flows*, section 2346:4771, dialogs 2348:4825 and A2
2351:4927; FigJam Admin · 05):

- **Assign to comes right after the name** and takes several domains: `SearchSelect` with the picks as tags and Select
  all. The dialog says "Name the flow, choose the domains it's for, then where it goes from there."
- **One domain**: as before, the first step is chosen from any domain. An empty one starts as the assigned domain.
- **Several domains**: each gets **its own copy, which starts in that domain**. The first step is locked, "Each assigned
  domain", and its Customize says why it is greyed ("Step 1's stages are set in each domain's copy, once it's added."). A
  box lists what Save adds, "Adds 3 flows, one in each domain", with each route, and Save says **Add 3 Flows**.
- In Assign to, domains that can't take new AVs can't be assigned, and once a domain is, step 2's can't either
  ("Development (its next step)"). Step 2 changed to an assigned domain says so at once. No domain: "Choose at least one
  domain."
- `HandoffFlowEditorResult` gains `copies`: every flow to add (one, or one per domain). Its own fields are the first's,
  so a caller that adds one flow keeps working for one domain. `HandoffFlowsPage`'s `onSave` passes it on; the app adds
  each.
- `HandoffFlowStepsEditor`'s `lockedStart` gains `label` and `hint`, for "Each assigned domain".

Nothing is renamed or removed. A caller that ignores `copies` adds only the first domain's flow, so add them all.
