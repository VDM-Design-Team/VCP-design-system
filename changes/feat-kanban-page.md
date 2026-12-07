---
bump: minor
---
### `KanbanPage`, the Kanban Board in the Sidebar, and what the page needed (December 2026)

The Kanban Board page (V2 AV 13, VCP-14299), read off the Figma frames decided
on 3 December 2026.

- **`KanbanPage`** (new pattern): the title, the filter row with the cycle, and
  the board; or the empty cycle panel (with Plan this cycle for people who can
  plan), "No cycle selected", the loading skeleton, or the error banner with
  Retry, which keeps focus on the board area.
- **`Sidebar`**: a Kanban Board row after My Values in the `admin-dev` rail,
  and a new `user-dev` rail (a user's, plus Kanban Board) for the Development
  domain's Users.
- **`FilterBar`**: `cycle.placement: 'top'` puts the cycle in the top row,
  always shown, with its dates and a calendar; `priority.label` renames the
  priority field ("Urgency"); `fieldOrder` sets the fields' order.
- **`SearchSelect`**: `leadingIcon`, a decorative glyph before the value.
- **Icons**: `kanban` and `tray`, with their fill weights.
