---
bump: minor
---
### `Sidebar` / `AVListPage` — what a Project Manager sees: Manage, its subtitle, and a bulk bar limited by their rights (December 2026)

VCP v2's Project Manager role, its third and last part in the system (Figma's Project Manager section, screens 10 and 11, called final 9 Dec 2026).

- **`Sidebar` gets `projectManager`.** A User's rail (`user`, `user-dev`) gets **Manage**, where the Admin rail has it: after My Values, after Kanban Board in Development. An Admin who is also a Project Manager keeps the Admin rail (Admin wins); `hiddenRows` still takes Manage away.
- **`AVListPage` gets `projectManager={{ projects, rights }}`**, for Manage. The subtitle names the projects ("Only the Added Values of the projects you manage: VCP and OfferPump."; "You don't manage any projects yet." with none). The page keeps only the bulk-bar choices the rights allow, by default everything but Delete; with nothing left there is no bar and no checkbox column.
- **`PROJECT_MANAGER_BULK_RIGHTS`** (new export): which right each bulk-bar choice needs, read by the bar's own keys. One owned list, beside `PROJECT_MANAGER_RIGHTS`.
- **Fix:** an empty list page's heading is now an `h2`, after the page's `h1`; it was an `h3`, which skipped a level. Nothing changes on screen.
