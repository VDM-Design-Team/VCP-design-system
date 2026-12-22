# PlanningTable

The Planning list: Added Values grouped into collapsible sections — one per Cycle plus the
Backlog — with the dates and points editable in place and each assignee's availability on their
avatar. `DataTable` specialised, as `AVTable` is. Read off the Figma Planning Page (`4632:65090`):
`_Planning_Table` (Expanded / Collapsed × Cycle / Backlog), `_Planning_Table_Header`, `_Planning_Table_Row`,
`_Planning_Table_Item` (nine cell types) and the editable Date and Points cells.

## Composed of

| Piece | Tier |
|---|---|
| `TruncatedText` | component |
| `AssigneeStatus` | atom |
| `CopyText` | atom |
| `Avatar` | atom |
| `Pagination` | atom |
| `Icon` | sub-atomic |
| `IconButton` | atom |
| `Select` | atom |
| `Tag` | atom |
| `Tooltip` | atom |
| `AssigneeWithStatus` | component |
| `DataTable` | component |
| `InlineEdit` | component |
| `Menu` | component |
| `StatusTag` | component |
| `TypeTag` | component |
| `UrgencyTag` | component |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `PlanningTable` | Planning Added Values into Cycles, with capacity in view |
| `AVTable` | The workspace's Added Value list (nine columns, no sections) |
| `DataTable` | Any other tabular data |

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `sections` | `PlanningSection[]` | required | `{ id, kind?, title, dates?, totalCapacity?, remainingCapacity?, acceptsRows?, rows }` — `kind` is `cycle` or `backlog`; `acceptsRows: false` takes no rows (a Cycle that has ended): no drop target, no menu choice. `pagination` gives the section its own pages (see "Pages, per section") |
| `collapsed` / `defaultCollapsed` / `onCollapsedChange` | `string[]` | — | Folded section ids. Controlled when `collapsed` is given |
| `sort` / `onSortChange` | `DataTableSort` | — | The sortable key is `title`. **Sorting is a handler, not the table's job**: the header reports the key and direction and the caller (usually the server) returns the rows in that order. The table never reorders rows in the browser |
| `onAnimationDismiss` | `(row, field: 'start' \| 'due') => void` | — | A date's animation is over (three loops, hover, or the table left) — clear its `animated` flag |
| `onMoveRow` | `(row, from, to) => void` | — | A row was moved: dropped on another section, or sent there from its Actions menu's **Move to Cycle** submenu. The table moves nothing — in the design a Backlog row dropped on a Cycle opens *Add Required Details*. Given, every movable row gets the Actions menu (see "Moving without dragging"). Movable rows are draggable with or without it |
| `moves` | `'to-cycle' \| 'anywhere'` | `'to-cycle'` | `to-cycle`: a Backlog row onto a Cycle (the original design). `anywhere`: any row onto any other section — another Cycle, or back to the Backlog |
| `canMove` | `(row, from) => boolean` | every row | Keeps a row where it is — no button, no drag (a Completed one, say) |
| `onOpen` | `(row) => void` | — | Given, the title is a button. (The ID is click-to-copy, so opening is the title's job) |
| `onStartChange` / `onDueChange` | `(row, iso) => void` | — | Each date edits in place only if its callback is given |
| `onPointsChange` | `(row, points) => void` | — | Same, for points — chosen from a dropdown, as the flow draws it |
| `pointOptions` | `number[]` | `[0, 1, 2, 3, 5, 8, 13]` | The Points dropdown's choices (the capacity scale the detail card uses). A row's own value always stays choosable |
| `hints` | `{ urgency, type, start, points, due, status }` | the product's copy | The header tooltips. Start Date, Points and Due Date are the formula columns (ƒ in a ring, brand blue, as wide as the ⓘ's circle); Urgency, Type and Status use the copy their own pieces own, as `AVTable` does. Pass a string or node to change a column's copy, `''` to drop its glyph |
| `empty` | `ReactNode` | — | What a section with no rows says |

A row is `{ id, ref, title, domain?, urgency?, type?, initiator?, assignee?, start?, points?, due?, status? }`;
`start` and `due` are `{ value (ISO), estimated?, animated? }`, and an estimated date reads "2026-03-16 (est.)". A row with no date, or no points, reads "-".

**`animated` is a one-shot signal, not a state.** Set it on a date at the moment something the user did in this session
auto-calculated it (a Backlog row dropped on a Cycle gets estimated dates). The table then plays the design's animation
— a blue sweep crosses the cell and the text flashes black → blue → white → blue → black, 2.5 seconds a loop, **three
loops** — and reports the date seen through `onAnimationDismiss(row, field)`, where you clear the flag. A date is
dismissed when:

- its third loop ends, or
- the pointer enters the cell, or focus moves into it (so editing it — the pen, the picker, the keyboard — is never
  fought by the animation, and still works while it plays), or
- the table goes away while it is playing (navigating off the page).

It never comes back: not on refresh, not on sorting, filtering or paging, and **a flag already set when the table first
renders is ignored**, so an old flag left in your state cannot replay on a page load. If the value changes again before it
is dismissed, the three loops start over — each calculation is its own signal. With reduced motion nothing plays and the
date is simply reported seen. Whether a date is `estimated`, and when it stops being (editing the Start Date makes it
a real date), is the caller's.

## On a page

The whole Planning page, with its title, filter row and pagination, is `PlanningPage`; use that rather than laying them out again.

## Columns

ID · Added Value Title (sortable) · Urgency · Type · Initiator · Assignee · Start Date · Points · Due
Date · Status. The mappings live where they always did: `StatusTag`, `UrgencyTag`, `TypeTag`,
`AssigneeWithStatus` (the green / amber / red dot and its tooltip).

## How the dates are worked out *(from Figma's unfinished flow; confirmed 17 November 2026)*

The table does not calculate dates: the caller does, and passes `estimated` and `animated` on the result (above). These are the rules Figma draws for it in
**Planning Page → "Incomplete! Start Date / Value Points / Due date change system"**. The designer has not finished that section, so the rules were read off
it on 16 November 2026 and **confirmed by the design lead on 17 November 2026**: they are the rules, even where Figma's section stays unfinished.

**Nothing is set yet.** When a Start Date and a Due Date are both empty, the Start Date is *estimated* from the assignee's workload and the AV's priority, and
then the Due Date is *estimated* from that Start Date and the Value Points.

**A person sets one date on an AV that is in a cycle** (including when it comes out of the Backlog into one). The date they add must be within the cycle's
timeframe, and the other date is **auto-calculated**:

| The person sets | Points | The other date becomes | Why |
|---|---|---|---|
| Start Date | none | Due Date = the **last day of the cycle** | Nothing to measure a length by |
| Due Date | none | Start Date = the **first day of the cycle** | Same |
| Start Date | set | Due Date, from the **Start Date and the Points** | The Points give the length |
| Due Date | set | Start Date, from the **Due Date and the Points** | Same |

**A person changes a date or the Points on an AV that is already in a cycle** (the example moves AVs from Cycle A to Cycle B). Changing the Start Date and the
Points recalculates the Due Date from them; changing the Due Date and the Points recalculates the Start Date from them. With no Points the cycle's first or last
day is used, as above. **Changing only the Points** on an AV that has both dates **moves the Due Date**: the Start Date stays, and the Due Date is recalculated
from it and the new Points (more Points, a later finish).

Every date worked out this way is the one the table animates (`animated`, above), and until the person edits it, it is `estimated`.

### An estimated date is always a weekday *(from the design lead, 20 November 2026)*

**These are rules for whoever calculates the dates, which is the backend, not the frontend.** The design system and the page do no date arithmetic: they show the dates they are given and mark them `estimated` (and `animated`). The rules are written here so design, the backend and QA agree on what an estimated date is.

Saturday and Sunday are not working days. A task's length is a number of **working days**, and it stays that number however many weekends fall inside the range. So every estimate is adjusted before it reaches the page, so that **an estimated date never falls on a Saturday or a Sunday**:

| What is estimated | The rule |
|---|---|
| **Both dates are estimated** (nothing was set) | **Start Date:** if the first estimate is a Saturday or Sunday, move it **forward** to the next weekday. When it moves, calculate the Due Date again from the new Start Date with the same number of working days (a Start Date that goes from Saturday to Monday counts its days from Monday). **Due Date:** if its estimate is a Saturday or Sunday, move it **forward** by the number of non-working days crossed, so the full length in working days is kept |
| **The person set the Start Date; the Due Date is estimated** | **Due Date:** if the estimate is a Saturday or Sunday, move it **forward** by the non-working days crossed, so the full length in working days is kept |
| **The person set the Due Date; the Start Date is estimated** | **Start Date:** if the estimate is a Saturday or Sunday, move it **backward** by the non-working days crossed. The Due Date the person set **does not change**, and the full length in working days is kept |

**A range that crosses a weekend.** When a Start or Due Date is calculated from a length, Saturday and Sunday are not counted as days of it. If the range passes through a Saturday and/or a Sunday, the estimated date is extended by the weekend days crossed, so the length still means the same number of weekdays however many weekends are inside it. **This applies even when the date would already have been a weekday**: a weekend inside the range still pushes the date out by its two days, even when the plain count would have landed on a weekday.

A date the person set is never moved. Only the dates the system worked out (`estimated`) follow these rules.

**A label slip in Figma, not a different rule:** in the Cycle A → Cycle B part, the cards for "User changes Due Date" and "User changes Start Date" with no
Points both label the result with the *same* date the person changed (Due Date → "Auto-calculated Due Date", Start Date → "Auto-calculated Start Date"). It is
the **other** date that is recalculated there too, as in every other case (confirmed 17 November 2026); the two labels in Figma are to be corrected.

## Sections

The header wraps on a narrow screen: the capacity lines drop under the title rather than running out of the card, and a long date range truncates.

Each is a card: a caret button, the title with its dates, and — for a cycle — Total Capacity and
Capacity Remaining in points, in the design's blue — `action.tertiary.content`, not `text.brand.medium`, whose dark value is 3.9:1 on the card. The Backlog has neither. The caret is one glyph that turns in place (as `Accordion`'s does), 20 in `text.secondary` — the title is
the heading, the caret only its hinge. It is a real button inside the heading (`aria-expanded`,
`aria-controls`); a folded section shows only its header.

## Pages, per section

**Each Cycle and the Backlog pages on its own** (decided by Ali on VCP-design-system#572, 9 December 2026; Figma's Expanded `_Planning_Table` variants). There is no pagination for the page as a whole.

- Give a section `pagination` (`Pagination`'s props) and its pages sit at the **bottom right of its card**, under its rows and a rule, 16 above and below and 24 in from the sides, like the header.
- The design pages a section **once it has more than 10 rows, 10 a page**. Below that, leave `pagination` out. Which rows the page shows (`rows`) and the page itself are the caller's, as sorting is.
- A folded section shows only its header, so its pagination folds with its rows.
- Each pagination is its own navigation named "<title> pages" ("Cycle 27 pages"), so a screen reader can tell them apart. Pass `label` to change it.

## Filters: the one exception to `TableCard`

Every other table draws one card with its filters above the table (`TableCard`, see `docs/table-card.md`). **`PlanningTable` is the exception, on purpose:** it is several tables, one card per section (Cycle, Backlog…), each with its own header, so there is no single card for the filters to sit in. The page's filter row goes **above all the sections**, outside every card, and filters what each of them shows. Don't copy the filters into each section, and don't wrap the sections in a `TableCard`: that would put a card inside a card.

## Accessibility

- Each section is a `<section>` named by its heading; the table has a caption ("Cycle 27 Added Values"); its pagination, if any, is a navigation named "Cycle 27 pages".
- The caret toggles with Enter / Space; the focus ring is the system's.
- Editable cells are `InlineEdit` / `InlineDateEdit`: named pens ("Edit points", "Change due date for VCP-1234"),
  Enter confirms, Escape cancels. Pens show on hover **and keyboard focus**.
- Availability is never colour alone: the dot's tooltip and the avatar's accessible name both say
  "John Doe (Assignee, Busy)".

## Tooltips

| Where | Says |
|---|---|
| Urgency ⓘ | "Indicates how urgent or important an Added Value is compared to others" |
| Type ⓘ | "Type 1: Direct KPI impact with clear ROI / Type 2: Indirect impact, enablement/optimization / Type 3: Non-critical, no meaningful KPI impact" (one line each) |
| Status ⓘ | "Reflects the current stage of the Added Value (e.g., in progress, completed)." |
| A type tag | "Type 3: Non-critical, no meaningful KPI impact" |
| The initiator's avatar | Their name |
| Start Date ƒ | "This column is editable, changing Start Date affects Due Date." |
| Points ƒ | "This column is editable, changing Points affects Due Date." |
| Due Date ƒ | "This column is editable, changing Due Date affects Start Date. Due Date = Approx. Start Date + Approx. Working Days + Buffer" |
| An estimated date | "This date is an estimate and may not be fully accurate." |
| The assignee's avatar | "John Doe (Assignee, Available)" |
| A pen | "Edit" |

**ID: click to copy.** The reference is `CopyText` — a click copies it and "Copied" confirms (and is announced).

## Not here

- **The *Add Required Details* dialog** that a drop opens — its own PR. The table only reports the drop.
- **The filter row** above the sections (search, status, priority, Reset, View Cycle) is page composition
  (`FilterBar`); see "Filters: the one exception to `TableCard`".
- **Folding is not animated** yet; the body shows and hides.

## Dragging

`sections` is a list, so **any number of Cycles can be on the page at once** (and a Backlog, or none). Which rows
drag, and where to, is `moves`: by default Backlog rows onto any Cycle; with `moves="anywhere"`, any row onto any
other section, the Backlog included. `canMove` keeps a row where it is. A section a row may go to is a drop target
and takes a blue outline while the row is over it. Dropping calls `onMoveRow(row, from, to)`; **nothing moves until
you move it** (the design opens a dialog first, and the move happens on confirm).

## The Actions menu, and moving without dragging

Dragging is pointer-only, so it can't be the only way (WCAG 2.5.7, and anyone on a keyboard, a switch or a screen
reader). With `onMoveRow`, every movable row has an **Actions** column with a ⋯ button ("Actions for VCP-1234") in the neutral palette (`neutral-tertiary`: a row action is not the page's call to action, so no brand blue), as `AVTable`
and `AnnouncementsTable` have. Its menu has one item, **Move to Cycle**, a **submenu** of the sections that row may go to — the
same ones a drag allows, each with its dates — never its own. (With `moves="anywhere"` the Backlog is a choice too, and the item says only **Move to**.)
Choosing one calls `onMoveRow` exactly as a drop does, so a page handles both in one place (and opens the same dialog). The item shows the
right caret every submenu item has. A row that can't move has no button; a section where **no** row can move (a Cycle, in the default `to-cycle` mode where only Backlog rows move) has no Actions column at all, not a column of empty cells; and without `onMoveRow` there is none anywhere.

**Focus follows the row.** The button leaves with the row, so when the row next shows up in another section — at once,
or after the caller's dialog is confirmed — focus goes to its button there. If it stays (the dialog was cancelled),
focus is back on its own button, as any menu leaves it. A drag moves nothing that had focus, so it needs none of this.

## Popovers

An inline date picker opens out of its cell. `InlineDateEdit`'s popover is `strategy="fixed"`, so it floats over
the table's horizontal scroll instead of being clipped by it.

## Sizing

No column is narrower than its content (`fit`) except the title (`grow`), which truncates (floor 16rem). Above
those floors the spare room is shared by each column's `width` weight, so a wide table fills out; narrow it and the
title gives way first; below that the table scrolls sideways, one scroller per section (see `docs/data-table.md`).

## Don't
- **Don't make dragging the only way to move a row.** Give `onMoveRow`, and the button is there.

- **Don't re-map statuses, urgencies or availability** to colours here.
- **Don't sort or page inside the table.** Sorting is a handler (`onSortChange`): the order of a thousand rows is the server's business. Paging is too: the table draws a section's `pagination`, the caller decides its rows.
- **Don't put one pagination under all the sections.** Each section pages on its own.
