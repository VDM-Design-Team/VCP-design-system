---
bump: minor
---
### `DetailCardMenu` — Edit and Delete are the initiator's, for a user (December 2026)

New prop **`initiator`** (default `true`, the menu as before). A user gets Edit and Delete only on an AV she raised, as its
initiator or one of them, the rule the Kanban card's menu already follows (decided 3 Dec 2026, Figma K12). An assignee who
isn't an initiator gets neither, and no Move to Backlog on a Draft, so with `initiator={false}` a user gets **no ⋮ at all**,
on the AV page (`AVPage`'s `header.menu`) and in a My Values row (`AVListPage`'s `rowMenu`). Drawn for the AV page on 9 Dec
(Figma VCP Pages - Flows, `2425:9170`). An admin's menu doesn't depend on it.
