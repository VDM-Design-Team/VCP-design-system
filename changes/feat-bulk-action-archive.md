---
bump: minor
---
### `BulkActionBar` / `BulkActionConfirmModal` / `BulkActionFailedModal` — Move to Archive (December 2026)

Bulk actions can now move Added Values to Archive (approved on VCP-prototype#96, 22 Dec 2026; Figma's "Show Move to Archive"):

- `BulkActionBar` takes `onArchive`: a **Move to Archive** button just before Delete. Leave it out to hide it; `AVListPage page="drafts"` drops it, since drafts are never archived.
- `BulkActionConfirmModal` has `action="archive"`: "Move 4 Added Values to Archive", one line saying each goes to the Archive page for its status, and **Move to Archive** in place of Confirm.
- `BulkActionFailedModal` takes `change` for a failure that isn't a value change: `change="move to Archive"` reads "2 of 4 added values failed to move to Archive". `property` and `value` are now optional.
- A new toast recipe, `bulkArchived(count)`: "Added Values archived", "4 Added Values moved to Archive."
