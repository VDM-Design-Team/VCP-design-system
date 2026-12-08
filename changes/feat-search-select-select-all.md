---
bump: minor
---
### `SearchSelect` — Select all; `CheckboxMark` — mixed (December 2026)

- **`SearchSelect`'s `selectAll`** (`multiple` only): a first row, "Select all" (or the text given), over a rule. It
  ticks every option that can be picked, or clears them once all are, and its box is mixed while some are. Disabled
  options keep their state. It is the first stop for the arrow keys, says what it did ("All 5 selected"), and hides
  while a search is typed. It stays on top while the rows scroll, and the list is taller by its row, so part of the
  next row always shows. For Handoff Flows' Assign to, where a Super Admin assigns a flow to several domains
  (decided 8 December 2026, Figma 2348:4825).
- **`CheckboxMark`'s `indeterminate`**: the checkbox's mixed state (the same fill, a dash), matched against `Checkbox`
  by the `Mark` story's test.

- **Fix: `SearchSelect` in a `Field` is described by the field's helper or error.** The `aria-describedby` a `Field`
  passes used to be dropped, so a screen reader never heard the helper.

Nothing is renamed or removed.
