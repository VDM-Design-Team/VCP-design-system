---
bump: minor
---
### `FlowStepsEditor`, `FlowEditorModal` and `FlowsPage` — adding and changing flows, for the V2 Flows feature (December 2026)

The second part of **Flows** (AV VCP-14289): the editor behind the list from #480, and the page that puts them together.

- **`FlowStepsEditor`** (component) builds a flow's route: the owning domain locked as step 1, then each later domain
  with Move up, Move down and Remove, and a row to add the next. V2's rules are kept exactly: at least two steps, a
  domain may come back but never twice in a row. Nothing is fixed silently: a move that puts a domain right after
  itself leaves both steps where they were put and says so. Every change is announced, and focus never drops.
- **`FlowEditorModal`** (pattern) adds, edits or duplicates a flow: name, steps and a route preview. Save checks
  everything at once and takes focus to the first problem, including a name the owner already uses. A Super Admin
  chooses the starting domain, or several at once: one flow each, every route and the count previewed, and a starting
  domain that clashes with step 2 is named and blocks Save (V2 skipped it silently). Editing a flow that AVs are on says
  they keep the route they started with. Cancel asks before losing changes.
- **`FlowsPage`** (pattern) is the whole page: the title, `FlowLibrary`, the editor and the delete confirmation, which
  says how many AVs are on the flow. A domain's view or the Super Admin's view of every domain's flows; read-only for a
  viewer who may not manage. Return a promise from `onSave` / `onDelete` and the page shows the work in flight and any
  failure. After a delete, focus goes to the flow now in its place.
- **`checkFlowRoute`** (`lib/flow-route`), exported: the route rules in one place, for a check without the editor.
- **Icons:** `lock-simple` and `lock-simple-fill`, for the owner's locked step.

The accept dialog's flow choice and the AV page's journey card follow in their own PRs.
