---
bump: patch
---
### `theme.css` — every enabled button shows the hand cursor (December 2026)

Tailwind v4 leaves buttons on the arrow cursor, and only some pieces had added
`cursor-pointer`, so Button, IconButton and a Combobox's trigger showed the arrow
while Tabs, Menu and Select showed the hand. `theme.css` now gives every enabled
`<button>` and `role="button"` the hand; a disabled one keeps the arrow. A piece's
own `cursor-*` class still wins.
