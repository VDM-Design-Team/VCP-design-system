# KanbanPage

The main content of the Kanban Board page: the title, the filter row with the
cycle, and the board, or what stands in for it while there is nothing to
show. It goes in `AppShell`'s `page` slot; the shell draws the sidebar (the
Kanban Board row is in the `admin-dev` and `user-dev` rails), the top bar and
the footer.

Read off the Kanban frames (VCP Pages - Flows → Kanban: K1, K6–K11, K17;
K19, K19b and K20 decided 9 December 2026), decided with design on 3 December
2026 for V2 AV 13 (VCP-14299): V2's page, drawn with our pieces.

## Composed of

| Piece | Tier |
|---|---|
| `Button` | atom |
| `Icon` | atom |
| `Skeleton` | atom |
| `Banner` | component |
| `EmptyState` | component |
| `PageOff` | component |
| `PageTitle` | component |
| `FilterBar` | pattern |
| `KanbanBoard` | pattern |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Situation | Use | Because |
|---|---|---|
| The Kanban Board page | `KanbanPage` | The title, filters, board and its states, laid out as designed |
| Just the board, somewhere else | `KanbanBoard` | The board does not need the page around it |

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `title` | `string` | "Kanban Board" | The page's `h1` |
| `subtitle` | `string` | "Drag added values between stages to update their workflow status" | The line under it |
| `filters` | `KanbanPageFilters` | — | See below |
| `state` | `'ready' \| 'loading' \| 'error' \| 'no-cycle' \| 'empty' \| 'cycles-off'` | `'ready'` | What the board area shows. `cycles-off` is the whole page |
| `board` | `KanbanBoardProps` | — | The board, shown when `ready` |
| `onRetry` | `() => void` | — | The error's Retry |
| `onPlanCycle` | `() => void` | — | The empty cycle's Plan this cycle (opens Planning on this cycle). Leave it out for people who cannot plan: then there is no button |
| `domain` | `string` | "Development" | The domain whose board this is, named when Cycles is off |
| `onOpenDomainSettings` | `() => void` | — | Cycles off's Open Domain settings: opens the domain's Domain settings at Modules. **A Super Admin's only** (K20); leave it out for everyone else (K17) |

`KanbanPageFilters` is `FilterBar`'s, set out the board's way:

| Field | Becomes |
|---|---|
| `search`, `onSearchChange` | The search field |
| `cycle` (`options`, `value`, `onChange`) | The cycle in the **top row**, before Reset Filters, with its dates and a calendar: always shown |
| `users` | Assignee and Team, first. An Admin's, and a Project Manager's, whose board has their projects' cards (Figma Note · 13): **leave it out for a User** (K11), who gets Urgency and Tags only |
| `urgency` | `FilterBar`'s priority field, labelled "Urgency" |
| `tags` | Tags |
| `onReset`, `filtersOpen`, `defaultFiltersOpen`, `onFiltersOpenChange` | As `FilterBar`'s. The fields start open, as K1 draws them |

## The states

| `state` | Frame | Shows |
|---|---|---|
| `ready` | K1 | The filters and the board |
| `empty` | K6 | The filters, and one panel in place of the columns: "No added values in this cycle yet" / "Accepted added values planned into this cycle show up here, one column per stage.", with Plan this cycle when `onPlanCycle` is given |
| `no-cycle` | K10 | The filters (the cycle field reads "Select cycle" and is the way on, so there is no button), and "No cycle selected" / "Pick a cycle to see its added values on the board." |
| `loading` | K8 | Skeletons for the filter row and six columns, so nothing jumps when the board lands |
| `error` | K9 | No filters (as V2); a critical Banner, "We couldn't load the board" / "Check your connection, then try again.", with Retry |
| `cycles-off` | K17, K20 | **The whole page** (`PageOff`), with no title or filters: a Prohibit tile, "The Kanban Board is off" and why. An Admin or a User (K17): "Cycles is turned off for Development, and the board needs it. Your added values haven’t changed. Ask a Super Admin if it should be on." and no button. A Super Admin (K20, with `onOpenDomainSettings`): "… Turn Cycles on in Development’s Domain settings to bring the board back as it was." and Open Domain settings |

The words are V2's, apart from Cycles off's, which are ours (V2 shows "Module
Disabled" there).

**Cycles off is not Access Denied.** Someone who may not open the board gets
`AccessDenied` (K14, K18). Who may open it is set on Development's Page
access, in its Kanban Board row (`DomainSettingsPage`, K15). Cycles off is the
domain's choice, and a Super Admin can undo it: nothing is lost. With Cycles
off the rail has no Planning or Kanban Board row, so the page is reached only
from a saved link or a tab left open; a Super Admin's rail never has the row.

## A move the server refuses

The board moves a card when it is dropped. If the save is then refused, put
the card where the server says it is and raise `addedValueNotMoved` (K19,
K19b): "Added Value not moved", with the reason in the message, and Retry only
after a failed save. See `KanbanBoard` → *When the server refuses a move*.

## Accessibility

- **Loading and failing are said once**, from a status region that is always
  on the page: "Loading the board…", then "We couldn't load the board." if
  it fails. The skeletons themselves are hidden from assistive tech, and the
  board area is `aria-busy` while it loads.
- **Retry never drops focus.** Pressing it moves focus to the board area (a
  group named "Board") before the banner goes, so focus is there through the
  loading and when the board lands.
- The empty and no-cycle titles are `h2`s under the page's `h1`, like the
  column names. Cycles off has no page title, so "The Kanban Board is off" is
  the `h1`.
- **A refused move's toast is critical**, so it is read out at once, and
  focus stays on the card wherever it now is. After Retry the page gives the
  card focus itself, since the toast's button has gone (see `KanbanBoard` →
  *When the server refuses a move*).
- Everything on the board itself is `KanbanBoard`'s (keyboard moves, the live
  region, focus after a move).

## Don't

- **Don't draw the cycle as one of the folding fields.** On this page the cycle
  is what the board shows; it stays in the top row.
- **Don't show Plan this cycle to someone who cannot plan.** Leave
  `onPlanCycle` out.
- **Don't give Open Domain settings to an Admin or a User.** Only a Super
  Admin can turn Cycles on: leave `onOpenDomainSettings` out.
- **Don't show Access Denied when Cycles is off**, or Cycles off when access
  is refused. They say different things: one can be undone by a Super Admin,
  the other is about this person.
- **Don't show the empty panel for a search that finds nothing.** That is
  `ready` with `board.filtered`: the columns stay and each says "No matches"
  (K7).
