# AVListPage *(pattern)*

The main content of a page that lists Added Values: the title, an optional strip of totals, and the table with its filters. It goes in `AppShell`'s `page` slot; the shell draws the
sidebar, the top bar and the footer.

Built to Figma's list pages in Pages & Flows: **My Values**, **Assigned**, **Drafts**, **Manage Added Values** and the **Archive** tabs (Completed, Rejected, Backlogged).

## Composed of

| Piece | Tier |
|---|---|
| `DetailCardMenu` | component |
| `MyValuesStats` | component |
| `PageTitle` | component |
| `TableEmpty` | component |
| `AvTable` (exported as `AVTable`) | pattern |
| `BulkActionBar` | pattern |
| `FilterBar` | pattern |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `AVListPage` | A page that is a list of Added Values, with filters |
| `AVTable` on its own | A table of Added Values inside something else (a card, a tab) |
| `PlanningTable` | The Planning list, which is not this table |

## Presets: `page` owns each page's setup

Pass **`page`** and the pattern sets that page up itself, from `AV_LIST_PAGES`: its title, which filter fields it has, whether it has the checkbox column and the
bulk bar, the totals strip and the ⋯ column. The page passes only its data and handlers. **Anything its page does not have is left out, even if it is passed**
(a bulk bar or a Status filter given to an Archive tab), so an app cannot set a page up differently from the design, and a change to a page's
setup here reaches every app with the release (decided by design, 2 December 2026, on top of the typed sections chosen on 12 November).

```tsx
<AVListPage page="drafts" filters={filters} table={{ rows, sort, onSortChange, selected, onSelectedChange }} bulk={bulkBarProps} />
<AVListPage page="my-values" stats={stats} filters={filters} table={{ rows }} rowMenu={(row) => ({ role, status, onEdit, onDelete })} />
```

| `page` | Title | Filters | Checkboxes + bulk bar | Totals strip | ⋯ column |
|---|---|---|---|---|---|
| `my-values` | My Values | Priority, Tags, Status, Date | — | ✓ | ✓ (`rowMenu`) |
| `assigned` | Assigned Values | Priority, Tags, Status, Date, and Cycle when passed | ✓ | — | — |
| `drafts` | Drafts | Priority, Tags, Date | ✓ | — | — |
| `manage` | Manage Added Values | Priority, Tags, Status, Date, Assignee and Initiator, and Cycle when passed | ✓ | — | — |
| `archive-completed`, `archive-rejected`, `archive-backlogged` | Archived Values: Completed / Rejected / Backlogged | Priority, Tags, Date | — | — | — |

**The ⋯ column on My Values is the pattern's**: pass `rowMenu`, each row's `DetailCardMenu` props (role, status, `initiator` and the handlers), and the pattern draws the ⋯
(`DetailCardMenu`'s `row` trigger, "Actions for VCP-1234") and its menu. The menu's contents are `DetailCardMenu`'s, as on the AV page: a row a user didn't raise has no ⋯.

**Assigned has the checkboxes and the bulk bar, for everyone**: Figma draws the bar on "Assigned Added Values" (`1707:168089`) with no role rules, as the
prototype's bulk actions do (AV · 09). The frame named "Assigned Page" (`350:46136`) is the generic list, titled "Page Title", with nothing selected *(design lead,
9 November 2026, confirmed 7 December)*.

A `title` you pass wins over the preset's. Without `page`, nothing is preset and the page passes every section itself (the table below).

## Without a preset: each page passes what it has

| Page | What the page passes |
|---|---|
| **My Values** | `stats` (the totals strip) and `table.actions` (the ⋯ column) |
| **Assigned** | The title "Assigned Values", `table.selectable` and `bulk`, as Drafts. In the Development domain, also a `cycle` filter (below) |
| **Drafts** | `table.selectable` (the checkbox column) and `bulk` (the bar over the table while rows are selected), and `filters` with **Priority, Tags and Date** only: every row is a draft, so no Status filter *(design lead, 9 December 2026)* |
| **Manage Added Values** | `filters` with the Assignee and Initiator fields (`users`), and `table.selectable` with `bulk`. In the Development domain, also a `cycle` filter (below) |
| **Archive** | The titles "Archived Values: Completed", "Archived Values: Rejected" and "Archived Values: Backlogged", and `filters` with **Priority, Tags and Date** only (each tab holds one status, so no Status filter). Only the status the rows carry changes |

The page names itself in `title` ("My Values", "Assigned Values", "Archived Values: Completed"…): Figma's frames all say the placeholder "Page Title".

## The Development domain's cycle filter

In the Development domain, **Manage** and **Assigned** also filter by cycle: pass `filters.cycle` (`FilterBar`'s own, a one-pick search of cycles) and set its `value` to the **current cycle**, so the page opens on it and nobody has to
pick it. It stays a normal filter: the person can change it, and what **Reset Filters** does is the page's (`onReset`), so it can put the cycle back on the current one. Other domains and the other pages do not pass it.

## The filters are inside the table's card

The search, **Reset Filters** and the **Filters** button, then the field row the button opens (Priority, Tags, Status, Date, and Assignee and Initiator on Manage), all sit **inside the table's
card, above the rows**: `TableCard`'s rule, as `AccountsTable` and `TaskLogTrail` do. Figma draws them on the grey canvas above the card; the system puts them in it so every table reads
the same. Pass them as `filters` (a `FilterBar`'s props); leave it out and the table has none.

## An empty table says why

With no rows the table is `TableEmpty`: "No added values yet." or, while a search is typed, "No added values match “…”." with a **Reset Filters**. That Reset puts the filters back and then goes away,
so focus is handed to the search box, which stays. Pass `table.empty` for other words.

## It is controlled and holds no data

The page owns the rows, the sort, the page, the search, the selection and whether the filters are open; this puts them in order, 16 apart and 32 in from the sides.

```tsx
<AVListPage
  title="My Values"
  stats={{ user, total: 65, completed: 47, segments }}
  filters={{ search, onSearchChange, onReset, priority, tags, status, period }}
  table={{ rows, sort, onSortChange, page, pageCount, onPageChange, actions: (row) => <RowMenu row={row} /> }}
/>
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `page` | `AVListPageKind` | — | The page's preset (`AV_LIST_PAGES`): its setup, above |
| `title` | `string` | the preset's | The page's `h1`. Required without `page` |
| `rowMenu` | `(row) => DetailCardMenuProps` | — | With `page="my-values"`: each row's ⋯ menu, drawn by the pattern |
| `stats` | `MyValuesStatsProps` | — | The totals strip. Only My Values has one |
| `filters` | `FilterBarProps` | — | In the table's card. Leave out: no filters |
| `table` | `Omit<AVTableProps, 'filters'>` | required | The rows and everything `AVTable` takes |
| `bulk` | `BulkActionBarProps` | — | The bar over the table while rows are selected. Pass it with `table.selectable`. `returnFocusRef` defaults to the table's select-all checkbox |
| `projectManager` | `{ projects, rights }` | — | Manage, for a Project Manager: the subtitle names `projects`, and the bar keeps only what `rights` (`ProjectManagerRights`) allow. Ignored on the other presets. See below |

## Bulk actions

On **Drafts** and **Manage**, pass `bulk` (`BulkActionBar`'s props) along with `table.selectable`, `selected` and `onSelectedChange`. While rows are selected, the bar sits **stuck to the bottom of the table, centred over it** (Figma draws it over the
last rows): "N Selected ✕", a menu for each thing you can change, and **Delete**. The table's own **Delete Selected** (`table.onDeleteSelected`) is left out, because the bar's Delete replaces it.

**Drafts' bar has no Status**: a draft leaves Draft only by Submit, on its own page, so the page offers the rest (Urgency, Type, Cycle) and Delete *(design lead, 9 December 2026)*. **Nor Move to Archive**: drafts are never archived (VCP-prototype#96), so `page="drafts"` drops `bulk.onArchive` even if it is passed.

The page owns the choices and what they do: the bar and its confirmation dialogs (`BulkActionConfirmModal`, `BulkActionFailedModal`, `ConfirmDeleteAVModal`) only ask. **Focus is never dropped**: when the selection empties and the bar goes, focus
goes to the table's select-all checkbox, found by the pattern, so the page does not wire it. Pass your own `bulk.returnFocusRef` to send it elsewhere.

## A Project Manager's Manage

A Project Manager has Admin rights on the AVs of the projects they manage, as far as the Super Admin's Permissions page allows (VCP v2;
Figma's Project Manager section `2394:2471`, screens 10 `2407:2314` and 11 `2407:6191`, called final 9 Dec 2026). Their Manage is this page
with `projectManager={{ projects, rights }}`:

- **The subtitle names the projects**: "Only the Added Values of the projects you manage: VCP and OfferPump." One project says "the
  project". A Project Manager whose last project was deleted keeps the page, empty (decided 9 Dec 2026, FigJam Admin · 08): the
  subtitle says "You don't manage any projects yet." and the table shows its empty state (decided 9 Dec 2026, in the review of
  #576; Figma's Note · 10).
- **The rows are the app's**: only those projects' AVs, in the domain the person is in. The page doesn't filter them.
- **Pass the whole bar, as for an Admin, and the page keeps only what the rights allow.** Which right each choice needs is one owned
  list, `PROJECT_MANAGER_BULK_RIGHTS` (decided 9 Dec 2026, in the review of #576; Figma's Note · 11):

| On the bar | Needs |
|---|---|
| Status › Pending Review › Accept, Reject | Accept or reject pending AVs |
| Status › Backlog | Move to Backlog or Pending, reopen rejected AVs |
| Status › Review › Accept, Reject (a handoff's review) | Accept or reject a handoff |
| Status › every other step | Move stages without being assigned, or skip one |
| Urgency, Type | Edit any of the project's AVs, not only their own |
| Cycle | Move AVs into a cycle (and only where the domain uses cycles: the app passes it there, as for an Admin) |
| Delete | Delete AVs |

  With the default rights that is everything but **Delete**, as screen 11 draws it. A menu left with no choices goes; a menu the list
  doesn't name isn't allowed by any right, so it goes too. **With nothing left there is no bar and no checkbox column**, and without
  *Delete AVs* the table's own Delete Selected goes as well.
- The keys it reads are the bar's own: the actions `status`, `urgency`, `type` and `cycle`, and in Status the items `pending-review`,
  `review` and `backlog` (a submenu's key covers its Accept and Reject). Keep those keys, or the mapping can't find the choice.
- Leave `projectManager` out for an Admin, also one who is a Project Manager: Admin wins (screen 09).

## Differences from Figma

- Manage's title is **Manage Added Values**, plural (Eve, 2 December 2026); Figma's frame says "Manage Added Value".
- Figma's My Values frame draws an **ID** column; `AVTable` keeps the reference with the title, as on every other page.
- The **Archive Backlog** frame draws the search, Reset and Filters mirrored left to right. That is a Figma slip and is not copied.
- The reset button says **Reset Filters**, as the list pages draw it (My Values, Assigned, Drafts, Manage, the Archive tabs), on every filter row and under an empty table (design lead, 24 November 2026). The Planning list's frame still says Reset; Figma should follow.

## Accessibility

- One `h1`, from `PageTitle`. The strip is a named region ("My Values statistics"); the table has a caption.
- Tab order is the page's order: the filters, then the table. The empty-state Reset hands focus to the search box instead of dropping it.
- An empty table's heading is an `h2`, the next level after the page's `h1` (it was `EmptyState`'s default `h3`, which skipped one).
- Each piece keeps its own keyboard behaviour (the filter fields, sorting, the row checkboxes).

## Don't

- Don't draw the filters outside the table's card: `TableCard` puts them inside.
- Don't pass role logic here: leave out what a page does not have. A Project Manager's rights are the one exception, through
  `projectManager`, so the mapping from right to bar choice lives in one place, not in each app.
- Don't hide the title: every list page names itself.
