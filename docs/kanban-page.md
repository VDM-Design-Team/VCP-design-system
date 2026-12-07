# KanbanPage

The main content of the Kanban Board page: the title, the filter row with the
cycle, and the board, or what stands in for it while there is nothing to
show. It goes in `AppShell`'s `page` slot; the shell draws the sidebar (the
Kanban Board row is in the `admin-dev` and `user-dev` rails), the top bar and
the footer.

Read off the Kanban frames (VCP Pages - Flows → Kanban: K1, K6–K11), decided
with design on 3 December 2026 for V2 AV 13 (VCP-14299): V2's page, drawn with
our pieces.

## Composed of

| Piece | Tier |
|---|---|
| `Button` | atom |
| `Icon` | atom |
| `Skeleton` | atom |
| `Banner` | component |
| `EmptyState` | component |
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
| `state` | `'ready' \| 'loading' \| 'error' \| 'no-cycle' \| 'empty'` | `'ready'` | What the board area shows |
| `board` | `KanbanBoardProps` | — | The board, shown when `ready` |
| `onRetry` | `() => void` | — | The error's Retry |
| `onPlanCycle` | `() => void` | — | The empty cycle's Plan this cycle (opens Planning on this cycle). Leave it out for people who cannot plan: then there is no button |

`KanbanPageFilters` is `FilterBar`'s, set out the board's way:

| Field | Becomes |
|---|---|
| `search`, `onSearchChange` | The search field |
| `cycle` (`options`, `value`, `onChange`) | The cycle in the **top row**, before Reset Filters, with its dates and a calendar: always shown |
| `users` | Assignee and Team, first. An Admin's: **leave it out for a User** (K11), who gets Urgency and Tags only |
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

The words are V2's.

## Accessibility

- **Loading and failing are said once**, from a status region that is always
  on the page: "Loading the board…", then "We couldn't load the board." if
  it fails. The skeletons themselves are hidden from assistive tech, and the
  board area is `aria-busy` while it loads.
- **Retry never drops focus.** Pressing it moves focus to the board area (a
  group named "Board") before the banner goes, so focus is there through the
  loading and when the board lands.
- The empty and no-cycle titles are `h2`s under the page's `h1`, like the
  column names.
- Everything on the board itself is `KanbanBoard`'s (keyboard moves, the live
  region, focus after a move).

## Don't

- **Don't draw the cycle as one of the folding fields.** On this page the cycle
  is what the board shows; it stays in the top row.
- **Don't show Plan this cycle to someone who cannot plan.** Leave
  `onPlanCycle` out.
- **Don't show the empty panel for a search that finds nothing.** That is
  `ready` with `board.filtered`: the columns stay and each says "No matches"
  (K7).
