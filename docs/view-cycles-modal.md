# ViewCyclesModal *(pattern)*

The View Cycles selector that the Planning page's **View Cycles** button opens: a year of months, each listing its cycles beside their weeks, to pick which cycles Planning shows. Refresh, Clear, Cancel and Apply.
Built to Figma's `View_Cycles_Modal` (`9234:4276`), `_View_Cycles_Month` (`9232:6297`) and `_View_Cycles_Cycle` (`9232:4256`) on the VCP Design Library's Planning Page, with the review frame's three cases (`9235:6462`): on open, several picked, nothing picked. Approved on VCP-design-system#572 (9 December 2026).

## Composed of

| Piece | Tier |
|---|---|
| `Button` | atom |
| `IconButton` | atom |
| `Modal` | component |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `ViewCyclesModal` | Picking which cycles the Planning page shows. On the page, pass it as `PlanningPage`'s `viewCycles` |
| `MoveAVToCycleModal` | Moving one Added Value into a cycle (*Add Required Details*) |
| `DatePicker` | Picking dates, not cycles |

## It follows Figma, not the live app

The live app has its own calendar for this. **The design system's version is drawn from the date picker's parts instead, and the live app should follow it** (Ali, #572):

| | Live app | Here |
|---|---|---|
| A cycle's days | The app's own cells | The date picker's day row: seven 36 columns, `label-sm-regular` in `text.secondary` |
| A picked cycle | The app's own highlight | The date picker's range: `surface.brand.strong` at either end, `surface.brand.faint` between; the card's edge and the name column go brand too |
| Weeks | The header said Sunday first | **Monday first**, as the date picker and the cycles (C47 starts on Monday 7 December) |
| The neighbouring months' days | — | Greyed in `text.subtle`, as in the date picker |
| The current cycle | — | "Now" under its name |
| Clear | Also cleared the page | Empties the picks **in the selector only**; the page changes on Apply |

## How it behaves

- **Pick as many cycles as you like.** Each cycle is one button (`aria-pressed`) holding its name and its week rows.
- **A cycle that spans two months shows in both**, as one week row in each, and picking either part picks both.
- **The cycle running today is marked "Now"**, and is picked when it opens unless the page passes `selected`.
- **The arrows change the year**; picks in other years are kept. They stop at the first and last year that has a cycle. A month with no cycle says "No cycles".
- **Refresh** (the arrows beside Clear, only with `onRefresh`) asks the page to reload the cycles shown. `refreshing` spins it while it does.
- **Clear** empties the picks in the selector. Nothing on the page changes until **Apply**.
- **Apply** hands the picked cycles' `value`s to `onApply`, in date order. **It works with nothing picked** (`[]`): the page then shows its "No cycle selected" state (not drawn yet; Kanban's K10 is the model). Closing afterwards is the page's.
- **Cancel or ✕** closes without changing anything. It holds the picks while open and starts again each time it opens.

## Layout

`Modal` at `size="2xl"` (1360, Figma's width). The toolbar has the year in the middle and Refresh and Clear on the right. Under it, the twelve months, 310 wide each and 24 apart: four to a row at full width, fewer on a narrower screen, and the body scrolls. Each month is its name (`body-md-bold`), the weekday header ("Cycle", then Mon–Sun in `caption-md-semibold`, `text.tertiary`), then its cycles 4 apart: a card (`surface.elevated`, `stroke.subtle`, 8 radius, 4 padding) with the name column (44, `label-sm-semibold`) beside the week rows.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `open` / `onClose` | `boolean` / `() => void` | required | |
| `cycles` | `ViewCyclesCycle[]` | required | `{ value, code, start, end }` (dates ISO), the same shape `MoveAVToCycleModal` takes. Any order, any years |
| `selected` | `string[]` | — | The cycles on show now, picked when it opens. Leave it out and the cycle running today is picked |
| `onApply` | `(selected: string[]) => void` | required | The picked `value`s in date order, `[]` when nothing is picked |
| `onRefresh` | `() => void` | — | Reload the cycles shown. Leave it out and there is no Refresh |
| `refreshing` | `boolean` | `false` | Refresh spins |
| `today` | `string` | today | ISO. Which cycle is "Now" and which year opens |

## Accessibility

- The dialog is named "View Cycles" and keeps `Modal`'s focus contract: focus goes in on open, Tab stays inside, Escape closes, and focus goes back to the button that opened it.
- Each cycle is a toggle button named in full, "C47, 7 December 2026 to 20 December 2026, current cycle", with `aria-pressed`. The day numbers inside are hidden from screen readers: the name says the dates once.
- Each month is a group named by its heading ("December 2026"). The year is a polite live region, so changing it is announced without moving focus.
- Refresh is an icon button named "Refresh cycles".
- Picked is never colour alone: `aria-pressed` says it, and the band and the brand name column show it.

## Don't

- **Don't copy the live app's calendar.** This is the design; the app follows it.
- **Don't change the page on Clear.** Only Apply does.
- **Don't disable Apply when nothing is picked.** It is allowed, and shows "No cycle selected".
- **Don't build the cycles' days with `DatePicker`.** A cycle is one choice, not a range of dates to pick.
