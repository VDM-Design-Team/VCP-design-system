---
bump: minor
---
### `Toast` — `showIcon` (December 2026)

`showIcon={false}` (and `toast({ showIcon: false })`) leaves the tone glyph out, as
`Banner`'s does. The tone word is still announced, from visually hidden text. For an
`info` toast whose tone is not the message, such as the prototype's linked-case
pointer; never for `warning` or `critical`, since the card is neutral and the glyph is
where the tone is seen.
