---
bump: minor
---
### `DetailCard` / `TypeTag` / `UrgencyTag` / `SearchSelect` — Type and Urgency pickers show their glyphs and what each type means (December 2026)

Editing an AV, the Type and Urgency dropdowns were plain words. Decided 8 Dec 2026, from the live product's pickers:

- **Type**: each row is the type's glyph, its full name ("Type 1 - Core / Direct KPI Value") and what it covers under
  it, in the live product's words. Read, the Detail card's Type tooltip says the same (`TypeTag tooltip="full"`);
  tables keep the short line.
- **Urgency**: each row is the urgency's glyph and its word. Low, Normal, High, Urgent are unchanged.
- Both fields show the picked value's glyph before it.

New: `TypeGlyph`, `AV_TYPE_NAME` and `AV_TYPE_DESCRIPTION` (from `TypeTag`), `UrgencyGlyph` (from `UrgencyTag`), and
`SearchSelect`'s `valueGlyph` prop. The type → glyph and urgency → glyph mappings still live only in the tags.
