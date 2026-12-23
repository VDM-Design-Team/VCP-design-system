# KanbanBoard

The stages of a cycle side by side, each with its Added Values as cards, and
the moves between them: drag a card with the pointer, pick it up with the
keyboard, or use the card's ⋯ → Move to….

Read off the Kanban Board frames K1–K18 (VCP Pages - Flows → Kanban), decided
with design on 3 December 2026 for V2 AV 13 (VCP-14299): V2's board, drawn
with our pieces. 256 columns, 16 apart, as tall as the board; the row scrolls
sideways when the stages do not fit. Only the row scrolls: nothing on it, the
cards' visually hidden text included, reaches past its edge, so the page
around it never slides sideways.

## Composed of

| Piece | Tier |
|---|---|
| `KanbanCard` | component |
| `KanbanColumn` | component |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Situation | Use | Because |
|---|---|---|
| A cycle's AVs by workflow stage, moved by dragging | `KanbanBoard` | The stages, counts, drag, keyboard moves and menus come together |
| The whole Kanban page: title, filters, loading, error and empty states | `KanbanPage` | It lays the board out with the rest |
| A cycle's AVs as rows, with dates and points to edit | `PlanningTable` | Rows compare; a board shows flow |

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `columns` | `KanbanBoardColumn[]` | — | The stages in order: `{ id, name, cards, total? }` |
| `onMove` | `(cardId, toColumnId, index) => boolean \| void` | — | A card was dropped on (or sent with Move to… to) a stage it may go to. Return `false` when it has not moved yet |
| `onAction` | `(cardId, action) => void` | — | `copy-id`, `copy-link`, `view`, `edit` or `delete` from the ⋯ menu |
| `filtered` | `boolean` | `false` | A search or filter is on: empty stages say "No matches" |
| `onClearFilters` | `() => void` | — | Clear filters in an empty, filtered stage |

Each card (`KanbanBoardCard`) carries the card's fields (`reference`,
`title`, `href`, `tags`, `urgency`, `type`, `points`, `people`, `dueDate`,
`dueProximity`), an `id`, and what this person may do with it:

| Field | Means |
|---|---|
| `moveTo` | The stages it may go to. Empty or left out: it cannot be picked up, and has no Move to… |
| `canEdit` | The menu has Edit |
| `canDelete` | The menu has Delete |

## The board decides; the page knows the rules

The board turns each card's answers into what is drawn: whether it takes
focus and the grab cursor, which stages fade while it is dragged
(`cannot-drop`), and its menu (Copy › Copy ID, Copy Link; View Details; Edit;
Move to… › the `moveTo` stages; Delete: one list, with no rule above Delete,
as K2 draws it). It never works out a rule itself.
Who may move what, and where, is the page's (the role, the domain, the
workflow), and it passes the answers in.

VCP's rules are V2's (K2, K3), and the stories use them: the Development
stages are To Do, In Progress, For Review, For QA, In QA, Ready for Deploy
(For Merging), Confirmed Prod, Handoff and Completed. A card in the chain (To
Do to Confirmed Prod) may go to any other stage of the chain, or to Handoff:
the drop opens the handoff form (`HandoffAVModal`) over the board, and the card
stays where it was until the form is sent (decided 21 Dec 2026, replacing
#513's "Handoff is reached from the AV's page"). The form says which AV it is
for (`avName`), as the review dialog does (K4). A Handoff card goes on only to
Completed, through the review. A Completed card does not move.

**Who may hand off from the board** (decided 22 and 23 Dec 2026):

| Who | Which cards | From which stage |
|---|---|---|
| Admin | Any | Any work stage |
| Project Manager | The cards of the projects they manage, while *Move stages without being assigned, or skip one* is on; otherwise as a User | Any work stage, with the right |
| User | Only an AV they are assigned to (VCP-prototype#96) | Only the last work stage, Confirmed Prod: a User moves one stage at a time (K12) |

A **Project Manager** (VCP v2, decided 10 Dec 2026, Figma's Project Manager
section, Note · 13) has an Admin's moves on the cards of the projects they
manage, each only while its right is on: the right
`PROJECT_MANAGER_AV_RIGHTS.progression` gives the AV page's buttons on the
card's status (To Do, In Progress and the steps: *Move stages without being
assigned, or skip one*; Handoff → Completed: *Accept or reject a handoff*).
`canEdit` and `canDelete` follow its `menu.edit` and `menu.delete`. Without
the right, a card they are assigned to moves as a User's; every other card
is theirs as a User's.

**It is controlled and holds no data.** `onMove` is a wish: the page moves
the card by changing `columns`. When a move needs a step first (a drop on
Handoff opens the handoff form; Handoff → Completed opens the review dialog,
K3/K4), the page opens it and returns `false`, so the board does not announce a move that has not happened.
Copying is the page's too: it knows the AV's link, and raises the toast.

## Dragging

As K5 draws it: the card leaves its stage and follows the pointer, tilted.
Its stage, now without it, gets the dashed edge, since dropping it back puts
it back where it was. The stages it may go to get the dashed edge too. The
one under it gets a solid edge on a faint fill, with the dashed gap where it
would land, and the others fade. The counts follow the card. The board holds
the pointer for the whole drag, so letting go anywhere ends it.

## Keyboard

| Key | On a focused card |
|---|---|
| Space | Pick it up; with it picked up, drop it on the stage it is over |
| Left / Right | With it picked up: the stage before or after |
| Escape | Put it back where it was |
| Enter | Open the AV (its title link) |

While a card is picked up it is drawn `lifted` where it was, and the stage it
is over shows the dashed gap at its end. Tab or a click elsewhere puts it
back.

## Accessibility

- **Every step is said** in an assertive live region: "Picked up … , in To
  Do.", "… is over In QA.", "… is over Completed. It can't go there.",
  "… moved to In QA.", "Moving … was cancelled. It stays where it was." (the
  last two are Figma's words).
- **A movable card says how**: its description is the keyboard line above.
- **Focus is never dropped.** After a move, focus goes with the card to its
  new stage. If the card that had focus is deleted (or moved by someone
  else), focus goes to the card that took its place, or to the stage itself.
- **A stage the card cannot go to** is `aria-disabled` for the drag, as well
  as faded (see `KanbanColumn`).
- The card under the pointer while dragging is a picture: `inert` and
  hidden from assistive tech. If the real card had focus and the drag ends
  without moving it, focus goes back to it.
- Columns are named groups and the cards are lists (see `KanbanColumn`).
- Every colour is a semantic token, so dark works without a variant.

## When the server refuses a move

The board only offers the stages in `moveTo`, and a drop on any other stage
is turned down on the spot: the stage was faded, and the live region says
"… can't move to Completed. It stays where it was." No toast, since nothing
was sent.

A move the board sent can still be refused when it is saved (K19, K19b,
decided 9 Dec 2026). The page puts the card where the server says it is (by
changing `columns`) and raises **`addedValueNotMoved`**, one toast recipe for
every reason, so the board never writes its own wording:

| What happened | The card | `addedValueNotMoved(reference, …)` |
|---|---|---|
| The save failed | Back in the stage it came from | `{ reason: 'not-saved', stage, onRetry }`: **Retry** sends the same move again |
| Someone else moved it first | Where it is now | `{ reason: 'moved-first', stage }` |
| It was deleted | Gone from the board | `{ reason: 'deleted' }` |
| This person can no longer move it | Back where it came from | `{ reason: 'not-allowed', stage }` |

Access turned off (K18) and Cycles off (K17) are pages of their own, not this
toast. Focus follows the card as it does after any move it did not make
itself; if the card left the board, focus goes to the card that took its
place, or to the stage.

**After Retry, the page moves focus.** Pressing Retry closes its toast, so
the button that had focus is gone, and the board cannot tell (focus was
outside it). In `onRetry`, change `columns` to send the card on again, then
give it focus once it has landed. Each card is the focusable element with
`data-kanban-card="<id>"`:

```tsx
onRetry: () => {
  setColumns((cols) => moveCard(cols, card.id, to));
  save(card, from, to);
  requestAnimationFrame(() =>
    document.querySelector<HTMLElement>(`[data-kanban-card="${card.id}"]`)?.focus(),
  );
},
```

Stories: `KanbanPage` → *Move Not Saved* (with Retry) and *Moved By Someone
Else First*.

## Don't

- **Don't work out the rules in the board.** Pass `moveTo`, `canEdit` and
  `canDelete` per card.
- **Don't write a refused move's message in the page.** Use
  `addedValueNotMoved`.
- **Don't move the card before the page has decided.** Change `columns` in
  `onMove`, or return `false` and change them once the dialog is confirmed.
- **Don't reorder within a stage.** A drop on the card's own stage puts it
  back; the order of cards in a stage is the page's.
