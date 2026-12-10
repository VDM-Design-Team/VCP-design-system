---
bump: minor
---
### `ViewCyclesModal` (new), per-section pagination in `PlanningTable`, and "View Cycles" (December 2026)

The Planning page's View Cycles work, drawn in Figma and approved by Ali on VCP-design-system#572 (9 December 2026).

- **`ViewCyclesModal`** (new pattern): the selector the View Cycles button opens. A year of months, each listing its cycles beside their weeks in the date picker's look (Monday first, the range colours, the neighbouring months' days greyed); pick as many as you like, the current cycle marked "Now" and picked on open, the year arrows, Refresh (`onRefresh`), Clear (the selector only), Cancel and Apply. Apply works with nothing picked and hands back `[]`. Built to Figma's `View_Cycles_Modal`. The live app follows this design.
- **`PlanningPage`** takes it as `viewCycles`, and a new `noCycleSelected`: View Cycles applied with nothing picked shows a "No cycle selected" panel in place of the Cycle sections, with the Backlog below it (Figma's `_Planning_No_Cycle_Selected`, as the live app does).
- **`PlanningTable`**: a section takes `pagination`, drawn at the bottom right of its card, so each Cycle and the Backlog pages on its own (more than 10 rows, 10 a page). Each is a navigation named "<title> pages".
- **`PlanningPage`'s `pagination`** (one under all the sections) is **deprecated**; it still draws until the next major release. Give each section its own.
- **`PlanningFilters`**: the button's default label is "View Cycles", as the live app and Figma say (it was "View Cycle"). `viewCycleLabel` still renames it.
- **`Modal`**: a `2xl` size (1360, Figma's width for this dialog), only for a body that is a wide grid of its own.
- **`Pagination`**: a `label` prop names its navigation (default "Pagination"), for a page with more than one.
