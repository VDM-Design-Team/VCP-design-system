---
bump: patch
---
### `TagManagement` — three lists in a row on a 1440 screen (December 2026)

The grid now goes to three columns from a width of 64rem, where it was 72rem. On the Domains page, a 1440 window with the sidebar open
leaves 70rem, so the Super Admin's Domains, Projects and Categories sit in one row, as in Figma (`2357:26455`); before, Categories
wrapped to a second row. Rows that don't fit a narrower card are cut with "…" as before.
