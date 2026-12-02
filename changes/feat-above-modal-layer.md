---
bump: minor
---
### `aboveModal`: a layer of the app's own that stays usable above a dialog (December 2026)

- **`aboveModal`** (and `ABOVE_MODAL_ATTRIBUTE`, `data-vcp-above-modal`) are exported. An open `Modal` makes every other
  child of `<body>` inert; a layer portalled to `<body>`, drawn above the scrim (`z-60`) and marked with it is left
  usable, as the toast stack already was. For an app's own floating tool over a dialog, such as the prototype's
  reviewer card. See `docs/modal.md`.
