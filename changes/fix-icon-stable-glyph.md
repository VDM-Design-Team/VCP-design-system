---
bump: patch
---
### `Icon` — a press on the glyph is no longer lost (December 2026)

A click on a toast's ✕ often did nothing the first time. `Icon` rebuilt its glyph's `<path>` nodes every time its parent re-rendered, because it handed React a new `{ __html }` object on each render. Pressing the ✕ focuses it, the toast re-renders to pause its timer, and a press that landed on the glyph's stroke lost its click: the node it started on was gone before the release. A press on the button's padding worked, which is why it failed only some of the time. It happened in any icon-only control whose parent re-renders on focus or press, with or without a dialog.

`Icon` now keeps one `{ __html }` object per glyph, so a re-render keeps the same nodes. Nothing changes for callers. Hidden story `KeepsItsGlyphOnReRender` presses an `IconButton` on its glyph inside a parent that re-renders on focus, and checks the click lands and the path is the same node.
