---
bump: patch
---
### `ToastProvider` — toasts sit above a dialog (December 2026)

A toast raised while a dialog was open (a blocked Confirm in `MoveAVToCycleModal`, for one) sat under the dialog's scrim: the toast viewport and the dialog's backdrop were both `z-50`, and the dialog comes later in the page. The viewport is now `z-60`, above the backdrop, beside menus. Story `AboveADialog` raises a toast over an open dialog and checks it is on top. A product that lifted the toasts itself (`viewportClassName="z-60"`) can drop that.
