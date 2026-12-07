---
bump: minor
---
### `FlowLibrary` / `FlowStepsEditor` / `FlowEditorModal` / `FlowsPage` / `Select` — flows that can't take new AVs (December 2026)

Flows design review, 7 December 2026: **a flow through a domain where Flows is off, or that is inactive, can't take new
AVs.** The AVs under way on it carry on: past a domain where Flows is off, they still finish the route; at an inactive
domain, they wait at its step until it is active again. The Admin sees why on the Flows page and can change the route.
Figma: VCP Pages - Flows, page Flows, screens 01 and 02c.

- **New `unavailableDomains`** on `FlowsPage`, `FlowLibrary`, `FlowEditorModal` and `FlowStepsEditor`:
  `{ Marketing: 'inactive', Content: 'flows-off' }`.
- **`FlowLibrary`:** such a flow keeps its place and its ⋯, and gets a **Can't take new AVs** tag (sm, tonal warning)
  and a line under its route per domain: "Flows is off in Content. AVs already under way on this flow still finish
  the route." or "Marketing is inactive. AVs that reach its step wait there until it is active again."
- **`FlowStepsEditor`:** those domains stay in each step's list but can't be chosen ("Marketing (inactive)", "Content
  (Flows is off)"). A step already on one gets a warning, not an error: "Marketing is inactive. While this step is here,
  the flow can't take new AVs. Choose another domain, or remove the step." Saving is still allowed.
- **`lib/flow-route`:** new `flowBlocks`, `flowBlockReason`, `flowBlockLabel` and the `FlowDomainBlock` /
  `FlowUnavailableDomains` types.
- **`Select`:** new `warning` prop, as `SearchSelect`'s: an amber edge and a message under it, not invalid, and an
  `error` wins.
- **`Select` fix:** a message appearing or clearing under the select (`error`, now also `warning`) rebuilt the
  `<select>`, so focus dropped off it. Pass `null` while a message can come and go and the select now stays put.
  `FlowStepsEditor` does, so choosing a domain that clears a "twice in a row" error keeps focus on the select. A
  `Select` given neither prop renders exactly as before.
- **`Select` fix:** a disabled option was drawn in `text.primary`, as pickable-looking as the rest, wherever the browser
  honours option colours (Chromium on Windows and Linux, Firefox). It is `text.disabled` now.

No prop was renamed or removed.
