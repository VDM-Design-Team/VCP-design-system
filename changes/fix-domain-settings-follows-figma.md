---
bump: patch
---
### `PageAccessTable`, `DomainSettingsPage` — the header and the footnotes follow Figma (December 2026)

Found in the review of #571 (the Permissions page, built to the same Figma rows): Figma draws the Page access tab differently from
the code in two places.

- **`PageAccessTable`'s column headers** are lighter and tighter: `label-sm-semibold` in `text.secondary`, 4 above and 8 below (were
  `body-sm-semibold` `text.primary`, 12 above and below). A group's title no longer has 4 below it.
- **`DomainSettingsPage`'s footnotes** (Page access, and the Announcements line in Settings) are `text.secondary`, Figma's grey (were the
  lighter `text.tertiary`).
