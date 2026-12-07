---
bump: patch
---
### `AppShell` — the rail and the bar no longer scroll away (December 2026)

On a long page, visually hidden text inside the page (a reaction chip's "Show 2
more reactions", any `sr-only` label) was placed against the document rather than
the shell's scroll region. It sat below the window, made the document taller than
the screen, and the whole page scrolled, rail and top bar included, leaving the
canvas showing underneath. The scroll region is now `relative`, so that text stays
inside it.
