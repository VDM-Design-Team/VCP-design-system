# BulkActionBar *(pattern)*

The bar over an AV table once rows are selected: **"4 Selected ✕"**, a dropdown for each thing you can change (**Status**, **Urgency**, **Type**, **Cycle**), **Move to Archive** and **Delete**.
Built to Figma's `Bulk_Action_Bar_AV_Table` and `Bulk_Actions_Dropdowns`.

## Composed of

| Piece | Tier |
|---|---|
| `Button` | atom |
| `Icon` | atom |
| `Menu` | component |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `BulkActionBar` | Acting on several selected rows of an `AVTable` at once |
| `BulkActionConfirmModal` | What a choice should open before anything changes |
| `BulkActionFailedModal` | What to show when some of the change did not go through |

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `count` | `number` | required | How many rows are selected. **At 0 the bar is not drawn**; 1 looks the same as many ("1 Selected") |
| `onClear` | `() => void` | required | The chip was pressed ("4 Selected ✕"): clear the selection |
| `actions` | `BulkAction[]` | required | `{ key, label, heading?, items, emptyText?, searchable?, onSelect }` — one menu each. **The page owns the choices**: statuses differ by domain, cycles by date. `emptyText` is what the menu says when `items` is empty (below) |
| `onArchive` | `() => void` | — | **Move to Archive** (a plain neutral button, no menu, just before Delete). Leave it out to hide it: **Drafts never archive** |
| `onDelete` | `() => void` | — | **Delete** (the red text button). Leave it out to hide it |
| `returnFocusRef` | `RefObject<HTMLElement>` | — | Where focus goes when the selection empties and the bar goes with it: the table's **select-all checkbox**. Only moves focus that was lost |

## Every choice only asks

`onSelect(key)` and `onDelete` do not change anything. The page opens `BulkActionConfirmModal` (or a delete confirmation), and only its **Confirm** makes the change; then a toast says
so (`toast(bulkUpdated(…))`, "Added Values updated"), or, if some failed, `BulkActionFailedModal` names them. The `OnTheTable` story shows the whole flow on a real `AVTable`.

## Narrow screens

The bar **never wraps or shrinks**: every control keeps its size, and when the screen is narrower than the bar it is `max-w-full` and **scrolls sideways inside itself**. Its menus float over that scrolling (`Menu`'s default `fixed` strategy, placed from the trigger's screen rect), so it never clips them.

## Where it sits

The page places it: **stuck to the bottom of the table, centred over it**, over the last rows (Figma draws it so, and the same bar for one selected row). It is only the bar. The `OnTheTable` story does it with `sticky bottom-6`.
`AVTable` still has its own **Delete Selected (n)** button (`onDeleteSelected`); with this bar, leave it out — the bar's **Delete** replaces it.

## Move to Archive

Approved on VCP-prototype#96 (22 Dec 2026); Figma's `Bulk_Action_Bar_AV_Table` has it as **Show Move to Archive**, on by default. It sends each selected Added Value to the Archive page for its status: **Archive Completed, Archive Rejected or Archive Backlogs**.

| Who | Can archive |
|---|---|
| A User | Completed, Rejected or Backlogged AVs they **initiated or are assigned to**, on any page they show up |
| An Admin | The same statuses, **any** AV |
| A Project Manager | Proposed on #96 (31 Dec 2026), waiting on the design lead: as an Admin on their projects' AVs, with its own right. Until then the bar keeps the button for them as for anyone |
| Drafts | **Never**: don't pass `onArchive` (`AVListPage page="drafts"` drops it) |

It only asks, like every action: `onArchive` opens `BulkActionConfirmModal` with `action="archive"` ("Move 4 Added Values to Archive", and **Move to Archive** in place of Confirm). Then the page:

- removes the archived ones from the list and says so with `toast(bulkArchived(n))`: "Added Values archived", "4 Added Values moved to Archive.";
- lists any that stayed in `BulkActionFailedModal` with `change="move to Archive"` ("2 of 4 added values failed to move to Archive"), each with why: "It’s In Progress, so it can’t be archived yet." or "You’re not its initiator or assignee."

A mixed selection archives what it can and fails the rest, one by one, as every bulk action does.

**Deleting** opens `ConfirmDeleteAVModal` with `avTitles`: every selected Added Value, one line each ("VCP-12345 Title"), in a read-only field.

## The menus

Each is a `Menu` that **opens upward** (the bar sits at the bottom of the window; it flips down if there is no room above) with a category-style heading ("Urgency", "Move to Status").
**The page fills them in**, because the choices are data: statuses differ by domain, cycles by date.

| Menu | Heading | Choices |
|---|---|---|
| **Status — development** (Figma's list) | Move to Status | Save as Draft, Submit, **Pending Review ›** (Accept, Reject), In Progress, Handoff, For Review, In QA, For QA, Ready for Deploy, Confirmed Prod, **Review ›** (Accept, Reject), Backlog |
| **Status — product** | Move to Status | The same idea with product's own steps, and a submenu where it has a review. **Figma does not draw this list**; the stories build one from the status progression (with Design Review), for design to confirm |
| **Urgency** | Urgency | Low, Normal, High, Urgent |
| **Type** | Type | Type 1, Type 2, Type 3 |
| **Cycle** | (none drawn) | "C33 (May 25, 2026 - Jun 08, 2026)" … a long list; Figma gives it a **search box** (`searchable`, which `Menu` has) |

A choice with a submenu shows the right caret (`Menu`'s own, the same everywhere) and is not itself a choice; only Accept / Reject are, and their keys say where they came from (`pending-review/accept`).

**A Project Manager's bar holds only what their rights allow** (VCP v2, Figma's Project Manager section, screen 11): pass the whole bar to `AVListPage` with `projectManager`, and it
takes the rest away, Delete included by default. Which right each choice needs is `PROJECT_MANAGER_BULK_RIGHTS`, read by the keys above (`status`, `urgency`, `type`, `cycle`;
`pending-review`, `review`, `backlog`). See `docs/av-list-page.md`. The bar itself knows no roles.

**When nothing applies, the button stays** (decided on VCP-prototype #96, 9 Dec 2026). The page passes only the choices that apply to the selection, so a menu can end up
empty: every selected AV is Completed, or a User has picked only AVs they can't act on. The button doesn't disappear or go grey. Its menu opens with one line in place of the
choices, at Figma's 220 width so it wraps, as Figma's "No Action" states draw it (`Bulk_Actions_Dropdowns`, `Type=Status No Actions` and its siblings):

| Menu | What it says |
|---|---|
| Status | No status change applies to every selected Added Value. |
| Urgency | No urgency change applies to every selected Added Value. |
| Type | No type change applies to every selected Added Value. |
| Cycle | No cycle change applies to every selected Added Value. (Figma's Cycle state reads "type", a copy slip, and keeps its search box; there is nothing to search, so the code drops it) |

That is the default, built from the action's `label`; pass `emptyText` to say something else.

## Tokens

`surface.elevated`, a `stroke.strong` border, `radius.md`, `elevation-3`. The chip is a 28-high outlined pill (`label-sm-regular`). **The actions are in the neutral palette**: `Button`'s `neutral-tertiary` variant (`neutral.textual.content`, default, hover, pressed, disabled — the same tokens the date picker's carets use), so they read as controls, not calls to action (the ghost button's own colour is the brand blue). Delete is `Button`'s `critical-tertiary` variant (red text, no fill: `accent.critical.outline` content, with its hover and pressed). No colour is set on the bar.

## Accessibility

- A `toolbar` named "Bulk actions". The chip's name ends "…: clear the selection". Each action is a `Menu` button (arrow keys, Escape, focus returns).
- Delete is a button named "Delete"; the page's confirmation says what will go.
- **An empty menu says why.** Its line is a disabled menu item and has focus when the menu opens, so a screen reader reads it; nothing can be picked, and Escape returns to the button.
- **Focus never drops.** At 0 the bar draws nothing, so a focused button in it goes too (after a confirmed Delete, a change that clears the selection, or the chip). Pass `returnFocusRef` (the select-all checkbox) and focus goes there.

## Don't

- **Don't change anything from a choice.** Confirm first.
- **Don't offer Move to Archive on Drafts.** Leave `onArchive` out.
- **Don't hide or disable an action whose menu would be empty.** Pass `items: []`; the menu says nothing applies.
- **Don't draw it at 0 selected.** It draws nothing itself; just pass `count`.
- **Don't leave focus to the page** when the selection empties: pass `returnFocusRef`.
