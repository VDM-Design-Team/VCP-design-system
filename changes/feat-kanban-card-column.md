---
bump: minor
---
### `KanbanCard` / `KanbanColumn` — the Kanban Board's card and column (December 2026)

Two new components for the Kanban Board (V2 AV 13, VCP-14299), read off the
Figma designs decided on 3 December 2026: V2's board, drawn with our pieces.

- **`KanbanCard`**: one Added Value: its ID and a ⋯ menu, the title (three
  lines at most, a link to the AV), tags, Urgency, Type and points, the people
  on it and its due date. `movable` lets the board offer it for dragging;
  `state="lifted"` is how it looks while dragged. The card draws; the board
  decides what its menu holds and whether it can move.
- **`KanbanColumn`**: one stage: its name and count ("matches/total" with a
  filter on), its cards, or "No added values" ("No matches" with Clear
  filters when filtered). While a card is dragged it shows `can-drop`,
  `over` or `cannot-drop`, and the `gap` where the card would land. A stage
  name too long for the header ("Ready for Deploy (For Merging)") ends in
  "…" and shows whole in a tooltip on hover and focus.

The board itself (`KanbanBoard`, with drag, keyboard moves and the menus) and
the page (`KanbanPage`) follow in their own change.
