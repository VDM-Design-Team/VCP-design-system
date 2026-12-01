---
bump: patch
---
### `ToastProvider` — toasts sit above a dialog, and work there (December 2026)

A toast raised while a dialog was open (a blocked Confirm in `MoveAVToCycleModal`, for one) sat under the dialog's scrim: the toast viewport and the dialog's backdrop were both `z-50`, and the dialog comes later in the page. The viewport is now `z-60`, above the backdrop, beside menus.

Drawn on top was not enough. An open `Modal` makes the rest of the page inert, and the viewport lived inside the app's root, so a click on a toast's ✕ fell through to the backdrop and closed the dialog. `ToastProvider` now renders the viewport at the end of `<body>` through a portal, marked `data-vcp-above-modal` (`lib/layers`), and `Modal` leaves a body child with that mark alone. Story `AboveADialog` raises a toast over an open dialog, checks it is on top and that a real pointer would hit its ✕, then closes the toast and checks the dialog stays open.

A product that lifted the toasts itself (`viewportClassName="z-60"`) can drop that. The viewport is no longer inside the provider's parent: a product that styled it through a wrapper around `ToastProvider` should style it with `viewportClassName`. The dark theme still applies, since `.dark` is on `<html>`.
