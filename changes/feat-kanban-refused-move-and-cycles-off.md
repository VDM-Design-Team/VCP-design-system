---
bump: minor
---
### `KanbanPage` / toast recipes — a refused move and Cycles off (December 2026)

The two Kanban gaps, drawn and decided on 9 December 2026 (Figma K19, K19b, K20; V2 AV 13, VCP-14299):

- **`addedValueNotMoved(reference, why)`**, a new toast recipe for a move on the Kanban Board that the server
  refuses. It is critical, so it stays until it is dismissed. The title is always "Added Value not moved", and
  the message gives the reason:
  - `not-saved`: "VCP-14262 stays in For QA. Check your connection, then try again.", with **Retry**.
  - `moved-first`: "Someone else moved VCP-14262 to Ready for Deploy (For Merging) first. The board now shows
    where it is."
  - `deleted` and `not-allowed` have their own messages.
  - The page puts the card where the server says it is. `KanbanBoard` keeps focus on the card. New type:
    `NotMovedReason`.
- **`KanbanPage` `state="cycles-off"`** (K17): the whole page is "The Kanban Board is off", as its `h1`, with no
  title, filters or board, and "Ask a Super Admin if it should be on." With the new **`onOpenDomainSettings`**
  (a Super Admin's, K20), it says how to turn Cycles on and shows **Open Domain settings** instead. New
  `domain` prop (default "Development").
- **`EmptyState` `headingLevel={1}`**, for an empty state that is the whole page.
- **Icons**: `prohibit`, with its fill weight.
