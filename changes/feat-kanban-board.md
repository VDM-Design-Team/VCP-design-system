---
bump: minor
---
### `KanbanBoard` — the Kanban Board's stages and moves (December 2026)

A new pattern for the Kanban Board (V2 AV 13, VCP-14299): the stages of a
cycle side by side as `KanbanColumn`s of `KanbanCard`s, and the moves between
them.

- **Drag** a card with the pointer (K5): it leaves its stage and follows,
  tilted; its own stage and the stages it may go to get a dashed edge, the
  one under it a solid edge and the gap where it would land, the others fade,
  and the counts follow the card.
- **Keyboard:** Space picks a card up, Left and Right choose a stage, Space
  drops, Escape cancels, Enter opens the AV. Each step is said in a live
  region, and focus follows the card.
- **The ⋯ menu** is built per card: Copy › Copy ID, Copy Link; View Details;
  Edit; Move to… › the stages it may go to; Delete (one list, as K2).
- The board is controlled: the page passes what each person may do
  (`moveTo`, `canEdit`, `canDelete`) and moves cards in `onMove`.
