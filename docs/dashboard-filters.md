# DashboardFilters

The global filter bar at the top of a dashboard: the filters (the cycle, the year, the team), then **Reset Filters** and an **Export** button together at the end, as `FilterBar` ends with Reset and its button, in one row on the right of the page title. Built to Figma's `Dashboard_Global_Filters_And_Export` (`7577:107312`).

## Composed of

| Piece | Tier |
|---|---|
| `Button` | atom |
| `Icon` | sub-atomic |
| `Select` | atom |
| `Menu` | component |
| `SearchSelect` | component |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `DashboardFilters` | The filters that apply to a whole dashboard, in the page title's actions |
| `CyclePerformance`'s `filters` | A chart's own filters, when the page has no global bar |
| `FilterBar` | An Added Value list's filters |

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `filters` | `{ key, label, value, options, onChange, searchable?, searchPlaceholder?, className? }[]` | required | Each a quiet `Select` that hugs its selected value and never narrows past it (`className` pins a width). With `searchable` it is a `SearchSelect` instead (a search box in its list) that hugs its value the same way: the cycle's list is long, and every cycle label is the same length. `label` names it for assistive tech ("Cycle", "Year", "Team") |
| `onReset` | `() => void` | — | Shows the reset button (tertiary) |
| `resetLabel` | `string` | `Reset Filters` | |
| `exportLabel` | `string` | — | Shows the export button (secondary, with a caret): "Export Cycle Report" |
| `exportOptions` | `{ key, label }[]` | — | The button opens a menu of these |
| `onExport` | `(key?) => void` | — | The export was chosen: with the option's `key` when there are options, with nothing for a single button |
| `className`, `ref` | | | On the group |

## What the Figma annotations say

Read off the annotated frame (`Main Views: Cycle & Quarter`), so the page knows what to wire:

- **The cycle is searchable.** "Searching by text like C39 or Aug 2026 should be possible": `searchable` on that filter, and the search matches every word you type in any order ("Aug 2026" finds the August 2026 cycles).
- **The year narrows the cycles.** The cycle's list shows the chosen year's cycles; a cycle that spans two years appears in both years' lists. This is the page's to do: pass the narrowed `options`.
- **Defaults:** the current cycle, the current year, All Teams. **Reset Filters** returns to those three: `onReset` sets the cycle to the current cycle, the year to the current year and the team to All Teams.
- **The filters affect every visible card on the page**, so the page passes what they choose to all of them.
- **Export** opens a list of file types (PDF, CSV); choosing one proceeds with the export in that type: `exportOptions` and `onExport(key)`.
- The filters are on the **Cycle view only**; the Quarter view has none (see `DashboardTemplate`).

## Differences from the design

- **Reset sits next to Export.** Figma draws "Reset Filters" as the first control in the row, before the filters. Here the filters come first and Reset Filters sits with Export at the end of the row (same words as Figma, `resetLabel` changes them). This is a deliberate, small change for consistency: it is how `FilterBar` ends (Reset beside its button), it groups the two actions, and it keeps a text-style button from starting the row. If design agrees, the Figma frame should follow.

## It does no filtering

It reports each choice (`onChange` per filter, `onReset`, `onExport`); the page changes what the charts and cards are given.

## Layout

A row, right-aligned, `space.8` apart, that wraps when the page is narrow instead of overflowing. **Every control is 36 high**, as Figma draws the row: the selects are `compact` (36), the buttons `sm` (36) and `DashboardTemplate`'s view switch beside the title `md` (36). A plain small select is 32, which is why the selects take the `compact` size. The selects are quiet (`emphasis="regular"`); **every select hugs its selected value**, the plain ones (capped at 20rem) as the cycle does, so none carries empty space and the row stays short. Picking a longer value (a long team) widens its select; one rule for the whole row (8 Dec 2026). Pass a `className` width only to pin one.

**Beside the title** (in `DashboardHeader`): when the title band is at least 68rem wide, which a 1440 screen gives with the rail open (1440 − 256 − 64 = 1120), the row stays on the title's line, 16 from the view switch. **A select never cuts its value**: each is exactly its selected value's width (measured by the browser, in its own font) and never squeezed below it. If the row doesn't fit (a long team picked), it **wraps under the title** rather than cutting anything. A narrower band wraps the row under the title, at full width, as before (decided 7 Dec 2026).

**At 1440 it fits, on every system.** With the rail open the band is 1184 wide and the row fits on the title's line with about 10px to spare: the row at its smallest needs about 830px. That holds because `AppShell` draws no scrollbar (8 Dec 2026): a visible one (Windows, or a Mac with a mouse) took 15–17px, left about 825 beside the title, and wrapped the row even with "All Teams". The 68rem is the band's own width (a container query), not the screen's, so a collapsed rail counts. The `InTheApp` story shows it in `AppShell`, and `InTheAppLongTeam` the wrap; both check that every select's value shows in full. Under `npm test` both size the window to 1460 first (20 more than a 1440 screen: CI's browser lays the row out a little wider than a Mac does, and the row has only about 10 to spare at 1440): `InTheApp` then checks the one line, with no fallback, and `InTheAppLongTeam` that a long team still wraps. In the Storybook UI the one line is checked only once the band is at least 1184.

## Accessibility

- The selects use the neutral resting edge (`edge="neutral"`, slate-400, about 2.6:1 on white), the same deliberate exception as `FilterBar`'s fields: they are also identified by their chevron and their label, and focus and error edges are unchanged. The super admin's domain and month fields use it too.

- A group named "Dashboard filters"; each select is a native select named by its `label`.
- Reset and Export are real buttons; the export menu is the system's `Menu` (arrow keys, Escape, focus returns to the button).

## Don't

- **Don't put the dashboard's filters in the charts** when the page has this bar.
- **Don't filter inside it.** Pass the filters; the page does the rest.
