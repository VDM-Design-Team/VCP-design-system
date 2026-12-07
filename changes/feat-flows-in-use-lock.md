---
bump: minor
---
### `FlowEditorModal` / `FlowsPage` / `FlowStepsEditor` / new `FlowAVList` — a flow AVs use keeps its steps (December 2026)

Flows design review, 7 December 2026: **a flow AVs use can't have its steps changed or be deleted** until those AVs are
removed from it. Its name can always change. This replaces 2 December's "an AV keeps the route it started with". In use
means an AV has proposed the flow (Pending, Backlog or Rejected) or is on it. Drafts, completed and stopped flows don't
count. Figma: VCP Pages - Flows, page Flows, screen 02.

- **New `FlowAVList`** (component): the AVs a flow is in use on, each with its ID, its title as a link and where it is
  ("Under way · at Development, In Progress"). Under way comes first, furthest along first. Five per page, with the
  compact `Pagination` past five. Under the list: "Open an AV, then ⋮ → Remove from flow." `FlowAVListToggle` is the
  "3 AVs" in a sentence that opens it.
- **`FlowEditorModal`:** editing a flow in use (`flow.usedBy` above 0) keeps **Name** editable and shows the steps
  read-only under "It's in use on 3 AVs, so its steps can't change. To change them, remove those AVs from the flow
  first." "3 AVs" opens the list (new `flow.usedOn`). The 4.0.0 "In use on N AVs" info banner is gone. Duplicating is
  never locked.
- **`FlowsPage`:** Delete on a flow in use opens "You can't delete this flow", with the same list and Close, instead of
  "Delete this flow?". `onDelete` is called only for a flow no AV uses. The delete confirm no longer mentions AVs.
- **`FlowStepsEditor`:** new `readOnly` (the route as numbered domains, no controls) and `notice` (why, under the
  description).
- **`FlowLibraryFlow`:** new `usedOn`; `usedBy` now counts proposed and under-way AVs only.

No prop was renamed or removed. What changes for an app: pass `usedBy` with the new meaning, and `usedOn` for the list.
Expect `onDelete` only for unused flows, and refuse the delete of a flow in use on the server too.
