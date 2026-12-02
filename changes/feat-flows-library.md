---
bump: minor
---
### `FlowRoute` and `FlowLibrary` — the list of flows, for the V2 Flows feature (December 2026)

The first pieces of **Flows** (AV VCP-14289): reusable, named routes that send an Added Value through several domains
in order. V2's "Handoff Flows" was the functional reference; the name is **Flows**, because Handoff already means
delivering finished work in VCP.

- **`FlowRoute`** (atom) draws a route: the domains in order with an arrow between each, "Product → Development →
  Product". An ordered list named "Route", so the order is heard as well as seen; a return visit is its own step; the
  arrows are hidden from screen readers; it wraps between whole names. `emphasizeFirst` sets the owner apart where
  routes with different owners are listed together.
- **`FlowLibrary`** (pattern) is the Flows page's card: Add Flow, then each flow's name, route, "In use on N AVs" and a
  ⋮ menu named for the flow (Edit, Duplicate, Delete). It draws only the actions it is given, so a User with page access
  sees a read-only list. The Super Admin's view adds each flow's owner ("Owned by" for screen readers) and a filter by
  owning domain. Loading, no flows, filtered to nothing and a failed load each have a state.

The flow editor, the accept dialog's flow choice and the AV page's journey card follow in their own PRs.
