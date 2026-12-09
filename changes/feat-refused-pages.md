---
bump: minor
---
### `Sidebar` / `AccessDenied` / `PageOff` — pages that are off, and who opens what (December 2026)

The refused pages of the V2 Domains AV (VCP-14294), decided 9 December 2026 (Figma: VCP Pages - Flows → Domain settings,
13a–13d; FigJam Admin · 06, row F):

- **`Sidebar` `hiddenRows`**, new: the keys of the rows this person can't open here, because Page access turns the page off
  for them or its module is off for the domain. Each row is left out (`'task-log'`, or a sub-row such as
  `'planning/gantt-chart'`), and a group with none of its rows left goes too. It applies to `items` as well.
- **`noPageAccess({ page, domain })`**, a new `AccessDenied` recipe for a page Page access doesn't give the person,
  reached by a saved link or a tab left open (13a, 13c; Kanban K18): "Page: Task Log Trail", the reason, and the two
  bullets with the page, the domain and SUPER ADMIN in bold. Use it with `onBack`. `access-denied/recipes.ts` is now
  `recipes.tsx`; the import path is unchanged. New type: `NoPageAccessOptions`.
- **`PageOff`**, a new component: "The Dashboard is off" and why, for a page whose module is off (13b). It is the whole
  page, with its title as the `h1`. With `module` it says the page needs another module ("Cycles is turned off for
  Development, and the board needs it."). With `onOpenDomainSettings` (a Super Admin's) it says how to turn the module
  on and shows **Open Domain settings**.
- **`KanbanPage` `state="cycles-off"`** is now drawn by `PageOff`. It looks the same; its apostrophes are now curly
  ("haven’t", "Development’s").
- Export buttons that are off aren't drawn, and nothing says why (13d). `DashboardFilters` already works that way:
  leave out `exportLabel`.
