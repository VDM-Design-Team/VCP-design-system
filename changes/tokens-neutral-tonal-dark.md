---
bump: minor
---
### `neutral.tonal` in dark follows Figma (December 2026)

The dark tonal grey (the 24 discs of inline editing, `IconButton variant="tonal"`, `DomainLabel` and the other tonal neutrals) now matches
Figma's `colors/neutral/tonal`, as decided on #170 (29 Oct 2026):

| Token (dark) | Was | Now |
|---|---|---|
| `neutral.tonal.surface.default` | slate-700 | **slate-600** |
| `neutral.tonal.content.default` | slate-200 | **slate-300** |

The disc stands out from a dark card (1.93:1, was 1.41:1), and hover now visibly changes the glyph (slate-300 to slate-200; they were the
same). Content on its disc is 5.10:1. Light is unchanged.
