---
bump: patch
---
### Storybook — one Display group for components (December 2026)

Stories only; no component changes. Six components were filed under `Components/Data Display/…` while every other
display component is under `Components/Display/…`, so Storybook's sidebar showed two groups for one idea. They now
sit in Display with the rest: `HolidaySourceBadge`, `HolidayTypeTag`, `MultipartParentChip`, `MultipartRow`,
`MultipartTableTag` and `TruncatedText`. Their Storybook links change from `components-data-display-…` to
`components-display-…`; nothing in this repo linked to the old ones.
