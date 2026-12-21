---
bump: patch
---
### `KanbanBoard` / `KanbanPage` — a card can be handed off from the board (December 2026)

Decided 21 Dec 2026, replacing #513 ("Handoff is reached from the AV's page"): a card in a work stage may go to Handoff by drag, keyboard or Move to…, and the drop opens the handoff form (`HandoffAVModal`) over the board. The page returns `false` from `onMove`, so the card stays where it was until the form is sent. Who may hand off follows the bulk Handoff rules (VCP-prototype#96): a User only an AV they are assigned to, an Admin any. Handoff → Completed through the review is unchanged, and a work-stage card still can't go straight to Completed. The board itself doesn't change; the docs and stories now use these rules, and a new story, `DropOnHandoff`, shows the page's side.
