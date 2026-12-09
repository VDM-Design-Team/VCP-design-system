---
bump: patch
---
### `ModuleRow` — the line and the note take Figma's grey (December 2026)

The line under a module row's title, and the note under it, are now `text.secondary`, as Figma's `_Module_Row` draws them; they were
the lighter `text.tertiary`. Every module row changes with it: Domain settings' Modules and Settings tabs, and the Project Manager
row in the user dialog. Decided 9 Dec 2026, in the review of #561.
