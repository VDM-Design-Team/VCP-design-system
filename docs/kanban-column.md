# KanbanColumn

One stage of the Kanban Board: its name and count, then its cards, or a
dashed "No added values" when it has none.

Read off the Figma `_Kanban_Column_Header (new)` (`2217:3850`) and
`_Kanban_Column_Empty (new)` (`2217:3883`), and the columns of the board
frames K1–K7 (VCP Pages - Flows → Kanban Board), decided with design on
3 December 2026 for V2 AV 13 (VCP-14299). 256 wide, `radius.md`,
`surface.elevated` on `stroke.default`; the header is 12 padding over a rule;
the cards sit 8 apart inside 8 padding.

## Composed of

| Piece | Tier |
|---|---|
| `Button` | atom |
| `Tooltip` | atom |
| `TruncatedText` | component |

Generated from the real imports — `npm test` fails if this list drifts.

It holds `KanbanCard`s, but does not import them: the board passes them in as
children.

## When to use

| Situation | Use | Because |
|---|---|---|
| A stage of the Kanban Board | `KanbanColumn` | The count, the empty and filtered states and the drag feedback come with it |
| A titled block of content on a page | `CardHeader` + a card | A column is a stage of a board, not a card |

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `name` | `string` | — | The stage: "In Progress". One line; a long name ends in an ellipsis and says itself whole in a tooltip on hover and focus |
| `count` | `number` | — | How many cards it shows |
| `total` | `number` | — | With a filter on: how many it holds in all. The pill then reads `count/total` |
| `filtered` | `boolean` | `false` | A search or filter is on: an empty column says "No matches" |
| `onClearFilters` | `() => void` | — | Adds Clear filters to a filtered empty column (V2's, kept 3 Dec 2026). Without it there is none |
| `dropState` | `KanbanDropState` | `'idle'` | While a card is dragged: `can-drop`, `over` or `cannot-drop` |
| `dragging` | `boolean` | `false` | Something on the board is being dragged: the empty text steps aside |
| `gap` | `{ index, height }` | — | The dashed gap where the dragged card would land, before the card at `index`, as tall as the card |
| `headingLevel` | `2 \| 3` | `2` | The page title is the `h1` |
| `children` | `ReactNode` | — | The cards. Each becomes a list item |

## While a card is dragged

| `dropState` | Edge | Fill | Means |
|---|---|---|---|
| `idle` | `stroke.default` | `surface.elevated` | Nothing is dragged |
| `can-drop` | dashed `stroke.brand.medium` | `surface.elevated` | The card may land here |
| `over` | `stroke.brand.strong` | `surface.brand.faint` | The card is over this column now |
| `cannot-drop` | `stroke.default` | `surface.elevated`, at half opacity | The card may not land here |

Which columns are which is the board's call (the person, the AV and the
workflow's rules); the column only draws it.

## Accessibility

- **The column is a group named by its heading**, and the heading reads the
  count in words: "In Progress, 3 added values", "In Progress, 1 of 3 added
  values". The pill is drawn and hidden, so "3" is not read twice.
- It is a group, not a `section` landmark: a board of nine stages would
  otherwise add nine landmarks to the page.
- **The cards are a list**, so a screen reader says how many there are and
  where in the list it is.
- **The drop state is not only colour**: `can-drop` is dashed, `over` is
  solid on a fill, `cannot-drop` fades. The board also says each move out
  loud in its live region ("… is over In QA"); the column's look is the
  pointer's half of that.
- **A `cannot-drop` column is `aria-disabled`** for as long as the drag lasts:
  it is not available to this card, and that is what the fade says. That is
  also why its faded text is exempt from the 4.5:1 minimum (WCAG exempts
  inactive parts); the moment the drag ends it is back to full contrast.
- The gap is drawn, not read (`aria-hidden`).
- **A cut-off name says itself whole.** "Ready for Deploy (For Merging)" does
  not fit a header, so it ends in "…" (as Figma draws it). Hover or focus it
  and a `Tooltip` shows the full name, measured the way `TruncatedText` does
  (`useIsTruncated`). The heading is a tab stop only while it is cut, and the
  tooltip does not describe it (`describe={false}`): the heading already
  reads the whole name. Decided 7 December 2026.
- Every colour is a semantic token, so dark works without a variant. The
  `LightAndDark` story shows both, drop states included.

## Don't

- **Don't count the cards yourself in the name.** Pass `count` (and `total`
  with a filter on); the column writes it once for the eye and once for the
  ear.
- **Don't decide drop rules in the column.** Pass `dropState` from the board.
- **Don't put anything but cards in it.** A column with a note or a button in
  among its cards breaks the list.
