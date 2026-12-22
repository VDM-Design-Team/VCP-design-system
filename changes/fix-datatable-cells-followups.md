---
bump: patch
---
### `InlineEdit`, `InlineDateEdit`, `CopyText` — the follow-ups from #170 (December 2026)

- **Inline editing works on a touchscreen.** There is no hover there, so the pen and the calendar button are always drawn, and every 24 disc
  (pen, calendar, cancel, confirm) presses as 40, the minimum target. Cancel and confirm sit 16 apart on touch so their press areas don't
  overlap. With a mouse nothing changes.
- **`CopyText`'s "Copied" bubble has Tooltip's `stroke.default` edge**, so the two light bubbles look alike.
- **Stories of their own** for `CopyText`, `InlineEdit` and `InlineDateEdit` (they were only inside `DataTable`'s).
- **Docs:** a menu or popover in a table floats over it (`strategy="fixed"`), so `DataTable`'s advice to pass `overflow-visible` is gone,
  and the two stories that did it no longer do.
