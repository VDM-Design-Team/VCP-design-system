---
bump: patch
---
### `KanbanBoard` — the page no longer slides sideways (December 2026)

In `AppShell`'s `page` slot, with more stages than the board's width holds, the whole page (title, filters and
board) could slide about 500 sideways, on a trackpad swipe or when a far card was scrolled into view. Each card's
points are also written out for a screen reader ("3 points") in visually hidden text, which is placed absolutely; with
no positioned parent on the board, that text was placed against the page's scroll region, reached past the last
stage and widened the page. The board is now that text's containing block (`relative`), so its own sideways scroll
clips it and only the board scrolls. `KanbanPage`'s new `InTheApp` story checks it in the app shell at 1920.
