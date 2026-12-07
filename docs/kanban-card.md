# KanbanCard

One Added Value on the Kanban Board: its ID and a ⋯ menu, the title (up to
three lines, a link to the AV), its tags, Urgency, Type and capacity points,
the people on it and its due date.

Read off the Figma `_Kanban_Card (new)` set (`2217:3849`, VCP Pages - Flows →
Kanban Board), decided with design on 3 December 2026 for V2 AV 13
(VCP-14299): V2's card, field for field, drawn with our pieces.

## Composed of

| Piece | Tier |
|---|---|
| `IconButton` | atom |
| `Tag` | atom |
| `AvatarGroup` | component |
| `DueDateTag` | component |
| `Menu` | component |
| `TypeTag` | component |
| `UrgencyTag` | component |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Situation | Use | Because |
|---|---|---|
| An AV in a column of the Kanban Board | `KanbanCard` | V2's card, with the board's drag and menu hooks |
| An AV in a table or list | `AVTable` / `DataTable` | Rows line their fields up for comparing; cards don't |
| An AV's own page | `DetailCard` | The page shows every field; the card shows the ones the board needs |

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `reference` | `string` | — | The AV's ID, `VCP-14262`. No `#` |
| `title` | `string` | — | Wraps to three lines, then ends in an ellipsis. It names the card |
| `href` | `string` | — | The AV's page. The title becomes a link, so it also opens in a new tab |
| `tags` | `string[]` | `[]` | Brand tonal tags, small. No row when empty |
| `urgency` | `AVUrgency` | — | `UrgencyTag`, textual, `sm` |
| `type` | `AVType` | — | `TypeTag`, textual, `sm` |
| `points` | `number` | — | Capacity points. Drawn "8 pts", read "8 points" |
| `people` | `AvatarGroupProps['people']` | `[]` | The people on the AV, 32px, three before `+N`, with tooltips |
| `dueDate` | `string` | — | ISO `yyyy-mm-dd`, through `DueDateTag` |
| `dueProximity` | `DueDateProximity` | — | `default` · `due-soon` · `overdue` |
| `menuItems` | `MenuItem[]` | — | The ⋯ menu. Leave it out, or empty, and there is no ⋯ button |
| `onMenuSelect` | `(key?: string) => void` | — | Fires with the chosen item's `key` |
| `movable` | `boolean` | `false` | This person can pick the card up: it takes focus and shows the grab cursor |
| `state` | `'default' \| 'lifted'` | `'default'` | `lifted` while dragged: tilted, Elevation 6 |

**Urgency and Type are the small tags** (`sm`: 24 tall, 12px, the same size
as the ID and the points). At the default 28/14 size the longest values,
"Normal" or "Urgent" with "Type 1" and "13 pts", need about 219px of the
214 a card has in a 256 column, so "Normal" was cut to "Nor…". Decided with
design on 3 December 2026 and redrawn in the Figma card set before the code
changed.

Rows with nothing in them (no tags; no urgency, type or points; no people or
due date) are left out, so a new AV is a short card rather than a card with
gaps.

## The card draws; the board decides

The card knows nothing about who is looking or what the rules are. The board
(`KanbanBoard`) builds `menuItems` from what this person may do with this AV
(V2's menu: Copy › Copy ID, Copy Link; View Details; Edit; Move to… › the
stages it may go to; Delete), sets `movable`, and handles the drag. The card
never decides on its own that it can move.

## Accessibility

- **The card is a group named by its title** (`aria-labelledby`), so a
  screen reader announces which AV it is in before what is inside it.
- **A movable card takes focus** (`tabIndex=0`) so the board can offer the
  keyboard move: Space picks up, the arrows move, Space drops, Escape
  cancels. The card itself has no key handling; that is the board's.
- **The ⋯ button names the AV**: "More actions for VCP-14262", so a column of
  them is not a list of identical "More actions".
- **The title's focus ring is whole.** The three-line clamp is on the link
  itself, not the paragraph around it: a clamp hides whatever is outside its
  box, and on the paragraph it cut the link's ring to slivers.
- **Points are read in words**: "8 pts" is drawn and hidden; "8 points" is
  read.
- The ⋯ button is the `xs` `IconButton`, as in V2's card. That is under the
  40px touch minimum; the board is a desktop page (no mobile for now), and the
  whole card and its title link are also targets.
- Colour is never the only cue: urgency, type and due date each carry their
  words.
- Every colour is a semantic token, so dark works without a variant. The
  `LightAndDark` story shows both.

## Don't

- **Don't put the move rules in the card.** Pass `movable` and `menuItems`
  from the board.
- **Don't add an onClick that opens the AV to the whole card.** The title is
  the link; a second way in would be read twice and would swallow the drag.
- **Don't format the due date yourself.** Give `DueDateTag` the ISO date.
- **Don't put the status on the card.** The column it sits in is its status.
