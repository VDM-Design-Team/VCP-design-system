---
bump: minor
---
### `DashboardPage` — presets: `audience` owns each role's dashboard (December 2026)

`audience` (`admin`, `admin-without-cycles`, `user`) keeps only that role's views and cards, from `DASHBOARD_AUDIENCES`, and whether it has the filters: a card or
view the role doesn't have is left out even if passed, so an app can't drift from the design and a change here reaches it with the release. The Development admin,
a domain without cycles (Quarter view: budget, Value Cards, In Case You Missed it) and a user (Value Cards and the strip) stories use their presets. Without
`audience`, nothing changes.
