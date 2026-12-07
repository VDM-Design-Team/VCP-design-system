# DomainItem

One row in a Tag Management card: a name with its actions in one ⋯ menu, a locked built-in
with a "Default" tag, or a draggable row with a grip. Built to Figma's
`_Domains_Item` (`7463:91894`); the ⋯ to Figma `2195:3867` and `2244:5585` (review of DS #509, 3 Dec 2026).

## Composed of

| Piece | Tier |
|---|---|
| `Icon` | atom |
| `IconButton` | atom |
| `Tag` | atom |
| `DomainStatusTag` | component |
| `Menu` | component |
| `TruncatedText` | component |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `DomainItem` | A row in a list the admin manages: tags, roles, statuses, projects |
| `DomainCard` | The titled card that stacks these and wires reordering |
| `DataTable` | Rows with several columns worth sorting |

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | `string` | required | A string on purpose — it names the buttons ("Actions for Bug", "Move Bug") |
| `variant` | `default \| locked \| draggable` | `default` | See below |
| `lockedLabel` | `string` | `Default` | The tag on a locked row |
| `status` | `'active' \| 'inactive'` | — | A domain's status: a `DomainStatusTag` after the name |
| `address` | `string` | — | A domain's address, on a second line in `text.secondary`, cut with "…" when it doesn't fit |
| `onSettings` | `() => void` | — | **Settings**, first in the ⋯ menu, then a rule: it opens the domain's own page |
| `onEdit` | `() => void` | — | **Rename** in the ⋯ menu |
| `onDelete` | `() => void` | — | **Delete**, red, last in the ⋯ menu |
| `grabbed` | `boolean` | — | Picked up for a keyboard move; the grip is `aria-pressed` |
| `onGrabToggle` | `() => void` | — | Space, Enter or a click on the grip: pick up, or drop |
| `onMove` | `(direction: 'up' \| 'down') => void` | — | ↑ / ↓ — **only while `grabbed`** |
| `onCancel` | `() => void` | — | Escape, or focus leaving the grip, while `grabbed` |
| `dragging` | `boolean` | — | The row being dragged (or `grabbed`) takes `surface.neutral.subtle` |
| `dropTarget` | `boolean` | — | A dragged row is over this one |
| `handleId` | `string` | — | Marks the grip so a parent can return focus to it |
| `className`, `ref`, … | | | The row `<div>`; native `draggable` and `onDrag*` pass through |

## Types

| Type | Name | Right side | Notes |
|---|---|---|---|
| `default` | `text.primary` | ⋯ | `IconButton` `neutral-tertiary` (`dots-three`), as on the Flow library's cards. No ⋯ when there is nothing in its menu |
| `locked` | `text.tertiary` | "Default" `Tag` (`sm`, neutral) | Built-in value: cannot be edited, deleted or moved |
| `draggable` | `text.primary` | ⋯ | A 24 grip at the left (`dots-six-vertical`) |

**A domain's row** (the Super Admin's Domains list, V2 Domains AV VCP-14294, designed 3 Dec 2026): the name with its status
tag, the address under it, then the ⋯, whose menu has Settings, a rule, Rename and Delete. The row grows to two lines with 8
above and below (60; Figma's 62).

**Why one ⋯** (review of DS #509, 3 Dec 2026): a pencil and a bin on every row, and a gear on domains, repeated down a long list
were too many. Every list on the Tag Management page ends its rows in ⋯, so the cards look alike.

40 tall, 28 padding either side (20 on the left when draggable). The ⋯ is
`IconButton` `md` — 40, so it meets the touch minimum without the row growing.

## Accessibility

- **Reordering is not drag-only, and not accidental.** The grip is a real toggle `<button>` named
  "Move ${label}" (`aria-pressed`), described by a hidden hint. An arrow key alone does nothing:
  Space or Enter picks the row up, ↑ / ↓ move it, Space or Enter drops it, Escape or tabbing away
  cancels. A stray key press cannot reorder a list.
- The ⋯ is named for its row ("Actions for Product"), so a list of ten rows has ten distinct names. Its menu says what it
  holds (Settings, Rename, Delete); Delete is red and also says so in words to a screen reader (the `Menu`'s critical item).
- **Focus is not dropped.** Choosing Rename closes the menu and gives focus back to the ⋯, so the dialog it opens returns
  focus there when it closes.
- The status is words ("Active", "Inactive"), never colour alone. A cut address says the whole of it on hover and focus
  (`TruncatedText`), and a screen reader reads it whole.
- The locked name is `text.tertiary` on `surface.elevated` — above 4.5:1.
- **Touch:** HTML drag-and-drop does not fire from touch, and the arrow-key path needs a
  keyboard. A touch reorder alternative (e.g. move up / move down buttons) is an open design
  question.

## Don't

- **Don't make a locked row editable by hiding the tag.** Locked is a product rule, not a style.
- **Don't re-derive "which rows are locked" here.** The caller says; the row draws.
- **Don't pick a status colour here.** Pass `status`; `DomainStatusTag` owns the mapping.
- **Don't put the actions back on the row as icons.** One ⋯ per row, on every list (review of DS #509).
