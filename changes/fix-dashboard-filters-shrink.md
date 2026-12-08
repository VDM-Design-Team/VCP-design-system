---
bump: patch
---
### `DashboardFilters` / `PageTitle` — the dashboard's filters fit beside the title at 1440 in the app, values never cut (December 2026)

The filter row was measured in Storybook, without the rail, so in the app (rail open, a 1120 title band at 1440) it
dropped under the title. Now every select hugs its selected value: the cycle instead of a pinned 19.5rem, the plain
selects instead of their longest option (picking a longer value widens one). Beside the title, in a band at least 68rem
wide, the row stays on the title's line, 16 from the view switch, and no select is ever squeezed below its value, so a
select never cuts its value. If the row doesn't fit (a long team picked), it wraps under the title. A narrower band wraps the row under the title as before. At 1440 the one line holds when the scrollbar takes no
room (overlay scrollbars); with a visible scrollbar the band is 15–17px narrower and the row wraps under the title, values whole.
`PageTitle` changes only with `beside` (the dashboard). New stories: `DashboardPage` / `InTheApp` and `InTheAppLongTeam`,
which check that every select's value shows in full; under `npm test` they widen the window to 1460 so `InTheApp`
checks the one line for real.
