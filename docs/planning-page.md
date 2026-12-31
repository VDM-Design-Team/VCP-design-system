# PlanningPage *(pattern)*

The main content of the Planning page: the title, the filter row, an optional notice, the Cycle and Backlog sections, and the pages beneath. It goes in `AppShell`'s `page` slot; the shell draws the sidebar, the top bar and the footer.

Built to Figma's `Planning Page` in Pages & Flows (the `Planning List`, with its inline-editing and drag-from-Backlog flows).

## Composed of

| Piece | Tier |
|---|---|
| `Button` | atom |
| `Icon` | atom |
| `Pagination` | atom |
| `Banner` | component |
| `EmptyState` | component |
| `PageTitle` | component |
| `FilterBar` | pattern |
| `PlanningFilters` | pattern |
| `PlanningTable` | pattern |
| `ViewCyclesModal` | pattern |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `PlanningPage` | The whole Planning page |
| `PlanningTable` on its own | The sections inside something else |
| `AVListPage` | The other lists of Added Values (My Values, Assigned, Drafts, Manage, Archive) |

## One layout; typed sections

A section shows only when it is passed (the same as `AVListPage` and `DashboardPage`):

| Section | Prop | Notes |
|---|---|---|
| Title | `title` | The `h1`. Defaults to "Planning List", Figma's |
| Filters | `filterBar` | The filter row (`FilterBar`): search, Reset Filters, Filters, View Cycles, and Assignee, Initiator, Type, Urgency, Status, Domain. Below. Leave it out and there are none. (`filters`, `PlanningFilters`' props, is deprecated) |
| Notice | `banner` | `Banner`'s props: something about the plan as a whole to act on, such as people over their capacity cap. Leave it out and there is none |
| Sections | `table` (required) | `PlanningTable`'s props: the Cycle and Backlog sections |
| View Cycles | `viewCycles` | `ViewCyclesModal`'s props: the selector the filter row's button opens. Leave it out and there is none |
| Pages | `table.sections[].pagination` | Each section's own pages, at the bottom right of its card. See `docs/planning-table.md`. (The page-wide `pagination` is deprecated) |

## Where things sit

- **The filters are on the canvas above the sections**, not in a card, as Figma draws them: each Cycle and the Backlog is its own card, so there is no one card to put them in. (This differs from `AVListPage`, whose one table card holds its filters.)
- **A notice sits between the filters and the sections**, the column's width. Figma draws none; it is for what the page knows about the plan as a whole (people booked past their capacity cap, say) and the person should act on. What it says, and when it shows, is the page's.
- **Each section pages on its own**, at the bottom right of its card, once it has more than 10 rows, 10 a page (Ali, VCP-design-system#572, 9 December 2026). There is no pagination under the sections any more: the page-wide `pagination` prop is **deprecated** and will go in the next major release.
- The column is **16 apart and 32 in from the sides**.

## The filter row

**Figma's `_Planning_Filter_Bar`**, approved on VCP-design-system#572 (22 Dec 2026). It is `FilterBar`, as on every other list, so Planning has live's filters:

- The top row: **Search by title or ID** at the left; **Reset Filters**, **Filters** and **View Cycles** at the right.
- Filters shows (and hides) the fields, **labelled above, in this order**: Assignee, Initiator, Type, Urgency, Status, Domain. They start hidden.

The page sets the order and the labels; pass the values:

| `filterBar` | What it is | Placeholder |
|---|---|---|
| `search`, `onSearchChange` | The search box | Search by title or ID |
| `assignee`, `initiator` | One person each (`FilterBar`'s user field, without `label`): options, value, onChange | Select assignee / Select initiator |
| `type` | One type | All Types |
| `urgency` | One urgency: Low, Normal, High, Urgent | **Select urgency** (Figma's "Select priority" was a slip, Ali on #572) |
| `status` | Several statuses, applied with Apply | Select status |
| `domain` | One domain | Select domain |
| `onReset` | Reset Filters: clear them all | |
| `onViewCycles` | View Cycles: open `viewCycles`. Left out, no button | |
| `filtersOpen`, `defaultFiltersOpen`, `onFiltersOpenChange` | Whether the fields show | |

Leave a field out and it isn't drawn. It is a `search` landmark named "Filter the planning list".

**`filters` is deprecated.** It draws the older row (`PlanningFilters`: search, one status, one priority, no labels) and is ignored when `filterBar` is given. It goes in the next major release.

## What the page does

It is **controlled and holds no data.** The page owns the sections and their rows, the filters, the sort and the page, and narrows the rows by the filters itself.

Everything the table does stays the table's: editing a date or points in place (and what that does to the other dates), the drag from the Backlog or the Actions menu's **Move to Cycle** submenu, the sort, folding the sections. In the design a Backlog row dropped on a Cycle opens *Add Required Details* (`MoveAVToCycleModal`); the move happens when that is confirmed, and is the page's. See `docs/planning-table.md`.

## View Cycles

The filter row's **View Cycles** button (`filterBar.onViewCycles`) opens the selector, passed as **`viewCycles`** (`ViewCyclesModal`'s props): a year of months, each listing its cycles beside their weeks; pick as many as you like, Refresh, Clear, Cancel and Apply. The page draws it; the app owns whether it is open, the cycles it shows (`cycles`), which are on show now (`selected`), and what Apply does (`onApply`: show those cycles' sections, then close it). See `docs/view-cycles-modal.md`.

**Apply with nothing picked** is allowed: the app then passes **`noCycleSelected`** and only the Backlog in `table.sections`. A "No cycle selected" panel takes the place of the Cycle sections ("Pick a cycle in View Cycles to see its added values on the list."), and the Backlog stays below it. It has no button: the View Cycles button above is the way on, as on Kanban (K10). Figma's `_Planning_No_Cycle_Selected`.

## The animated cells

Figma's `Animation of Cells Flow`: when a date is calculated for the person (a Backlog row dropped on a Cycle gets estimated dates), the cell highlights, up to **three** times, and stops sooner if the pointer enters it. It **does not return**, even after a refresh, leaving and coming back, or filtering.

This is built, and it is `PlanningTable`'s: the sweep, the three loops, the stop on hover and focus, reduced motion, and ignoring a flag that was already set when the table first drew. The page's part is two things:

1. **Set it when the calculation happens.** In `onMoveRow`, give the calculated dates `estimated: true` and `animated: true`.
2. **Clear it when it is seen.** Pass `table.onAnimationDismiss` and set that date's `animated` to `false`.

Never keep the flag in anything that survives a reload (a stored filter, the URL, the server's data): it is a one-shot signal, not a state. The `BacklogRowMovedToACycle` story (drag the row yourself) shows the page's side; the table's own `AnimatedDates` and `AnimatedDatesBehaviour` stories show the behaviour. See `docs/planning-table.md`.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `title` | `string` | `Planning List` | The `h1` |
| `filterBar` | `PlanningFilterBarProps` | — | The filter row, above. See `docs/filter-bar.md` |
| `filters` | `PlanningFiltersProps` | — | **Deprecated**: use `filterBar`. See `docs/planning-filters.md` |
| `banner` | `BannerProps` | — | A notice between the filters and the sections, the column's width. See `docs/banner.md` |
| `table` | `PlanningTableProps` | required | See `docs/planning-table.md` |
| `viewCycles` | `ViewCyclesModalProps` | — | The View Cycles selector. See `docs/view-cycles-modal.md` |
| `noCycleSelected` | `boolean` | `false` | View Cycles applied with nothing picked: the "No cycle selected" panel in place of the Cycle sections. Pass only the Backlog in `table.sections` |
| `pagination` | `PaginationProps` | — | **Deprecated.** Give each section its own (`table.sections[].pagination`). Still drawn under the last section until the next major release |
| `className`, rest | | | On the wrapping `div` |

## Accessibility

- The title is the page's one `h1`. The filter row is a `search` landmark named "Filter the planning list"; each section's pagination is a navigation named for it ("Cycle 27 pages").
- Everything else is `PlanningFilters`', `PlanningTable`'s and `Pagination`'s own: named fields, the table's keyboard path for moving a row, and the one-shot date animation that respects reduced motion.

## Don't

- **Don't put the filters in a card.** They sit on the canvas above the sections, as Figma draws them.
- **Don't lay the page out again in the app.** Pass the props; the spacing is here.
- **Don't leave the page blank when nothing is picked in View Cycles.** Pass `noCycleSelected`, and only the Backlog.
- **Don't open the move dialog from the page's layout.** The table reports the move; the page opens *Add Required Details*.
