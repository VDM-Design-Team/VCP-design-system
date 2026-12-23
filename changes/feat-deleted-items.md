---
bump: minor
---
### `AVListPage`, `AVPage`, `Sidebar` and others — Deleted Values (December 2026)

A deleted Added Value can be found again, restored, or deleted for good (AV VCP-14510; Figma VCP Pages - Flows `2574:5835`, approved 23 Dec 2026). Built from what was
there; everything below is additive. Who can do what (decided 23 Dec 2026):

- **Admin**: sees every deleted AV in the domain, and can restore and delete permanently.
- **Project Manager with the Delete right**: the same for AVs in their own projects. They also see the AVs they initiated in other projects, read-only.
- **User, or a Project Manager without the Delete right**: sees the AVs they initiated, read-only.

What changed:

- **`Sidebar`**: **Deleted** (`archive/deleted`) under Archive, in every rail that has Archive.
- **`AVListPage`**: a new preset, `page="archive-deleted"` (title "Deleted Values"), with `viewOnly` for a User (no checkbox column, no bulk bar) and `projectManager`,
  which names their projects under the title: "Added Values from the projects you manage (VCP and OfferPump), and the ones you initiated." On every list page,
  `status` (`loading`, `error`) with `onRetry`, and `filtered`.
- **`AVTable`**: `dueDate={false}`, `selectAllLabel`, `loading`, `message` in place of the table, and `viewOnly` on a row: its checkbox is disabled, with "You can only
  view this Added Value." (`AV_VIEW_ONLY_REASON`) in a tooltip. **`DataTable`**: `selectAllLabel`, `loading` and `unselectableReason`: a row that can't be selected has
  a disabled checkbox with the reason in a tooltip that a keyboard reaches too, select-all skips it, and the header is fully ticked once every other row is.
- **`Checkbox`**: `aria-disabled` looks disabled and can't be ticked, but stays in the tab order, for a box whose reason is in a tooltip.
- **`BulkActionBar`**: `onRestore` and `deleteLabel`.
- **`DetailCardMenu`**: `deleted`. Whoever can restore gets View details · Restore in a row and Delete permanently on the AV's page; everyone else gets View details
  alone in a row, and no ⋮ on the page.
- **`AVPage`**: `deletedBanner()`, with Restore in it for whoever can restore; without `onRestore` it says "To have it restored, send its link to your domain admin."
  And `header.deleted`.
- **`ConfirmDeleteAVModal`**: `permanentDeletion()` writes the dialog's words for one AV or several, and `notice` says when an AV left the list while it was open.
- **`BulkActionFailedModal`**: `action` for restoring and deleting, and `reason` is now optional: without one it says "Something went wrong. Contact your domain
  admin.", a Project Manager included, or for an Admin (`admin`) "Something went wrong. Try again, or report a problem."
- **Toast recipes**: `restored`, `deletedPermanently`, `stillDeleted`, `selectionCleared`.

Still open: what permanent deletion removes besides the AV. Development confirms it; then it goes in `permanentDeletion({ removes })`.
