---
bump: patch
---
### `DomainLabel` — Product gets its own code and glyph: PD and a package (December 2026)

Product took over the `design` key on 7 Dec 2026 but still drew Design's **DS** and pen nib. It now shows **PD** with the
**package** glyph, chosen in Figma first (the VCP Design Library's `_Domain_Label`, Product variants). The package glyph
was already in the icon set and means nothing else in VCP. The `design` key, the colour and the "Added by Product"
words are unchanged, so no call site changes. `FileAttachment`'s corner badge and `DeliverableLink` follow, because both
read the mapping from `DomainLabel`.
