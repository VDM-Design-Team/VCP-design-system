---
bump: minor
---
### `AVListPage` — presets: `page` owns each list page's setup (December 2026)

`page` (`my-values`, `assigned`, `drafts`, `manage`, `archive-completed`, `archive-rejected`, `archive-backlogged`) sets the page up from `AV_LIST_PAGES`: its
title, its filter fields, the checkbox column and bulk bar (Assigned, Drafts, Manage), the totals strip and the ⋯ column (My Values). Anything a page doesn't have is left
out even if passed, so an app can't drift from the design and a change here reaches it with the release. My Values' ⋯ is drawn by the pattern from `rowMenu`
(each row's `DetailCardMenu` props). Without `page`, nothing changes. `DetailCardMenu` gets `trigger: 'row'`, the grey ⋯ a table row uses (`neutral-tertiary`, as every table's row menu). The stories use the presets;
new story `PresetsLeaveOutWhatAPageHasNot`.
