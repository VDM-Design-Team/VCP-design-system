---
bump: minor
---
### `Sidebar` — rows a User is given (December 2026)

New `givenRows` prop: the keys of the Admin pages Page access gives a domain's Users (`'manage'`, `'planning/planning-list'`,
`'planning/gantt-chart'`). Each row comes in where the Admin rail has it (Admin Dev's for a Development User): given Manage AVs and
Planning List, Planning comes after Kanban Board, then Manage. A given Planning page brings the Planning group with only what was
given, and the User's own Holiday Registry row moves into it, so the page is listed once. A page that's also in `hiddenRows` isn't
given and brings nothing with it (Cycles off: no Planning group of one).
For the `user` and `user-dev` rails; ignored with `items`, which apps no longer need for this. Decided 9 Dec 2026 (VCP Pages -
Flows, Domain settings 13e).
