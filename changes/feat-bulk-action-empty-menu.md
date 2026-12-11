---
bump: minor
---
### `BulkActionBar` — a menu with nothing to offer says why (December 2026)

When no choice applies to every selected AV, the action's button stays and its menu opens with one line in place of the choices, as Figma's "No Action" states draw it:
"No status change applies to every selected Added Value." (decided on VCP-prototype #96). Pass `items: []`; the line is built from the action's `label`, or give the new
`BulkAction.emptyText`.

`Menu` gains **`noItemsText`**: what a menu with no items says. It is a disabled menu item, focused when the menu opens so a screen reader reads it.
