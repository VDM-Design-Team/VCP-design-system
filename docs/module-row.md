# ModuleRow *(component)*

One area a domain can have or not: its **title**, a **line** on what it is, and a **switch** on the right. An optional **note** under
the line says what the flip will do. Built to the Modules tab of Figma's domain page (VCP Pages - Flows → Domain Page, "Domain
settings · VCP v2", 3 Dec 2026), and used again on its Settings tab for "Announcements to other domains". Part of the V2 Domains AV
(VCP-14294).

## Composed of

| Piece | Tier |
|---|---|
| `Icon` | atom |
| `Toggle` | atom |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `ModuleRow` | A setting that is one switch with a title and a line under it: a domain's modules, "Announcements to other domains" |
| `Toggle` with `label` | A switch whose label is all it needs, beside other controls |
| `PageAccessTable` | Switches per role, in a table |
| `Checkbox` | A choice in a list that is saved with a form, not an on/off area |

## What it looks like

| Part | Tokens |
|---|---|
| Title | `body-md-medium`, `text.primary` (`text.disabled` when disabled) |
| Line | `body-sm-regular`, `text.secondary` |
| Note | `body-sm-regular`, `text.secondary`, after the 16 `info` glyph |
| Rule under the row | `stroke.subtle`; every row draws it, the last one too, as Figma does |

The line and the note are `text.secondary`, as Figma's `_Module_Row` draws them (decided 9 Dec 2026, in the review of #561). Until
then they were the lighter `text.tertiary`.

The switch's pill sits flush with the row's right edge; its 40 target reaches out past it.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `title` | `ReactNode` | required | Names the switch |
| `description` | `ReactNode` | — | The line under the title. Describes the switch |
| `checked` | `boolean` | required | On or off. Controlled |
| `onChange` | `(checked: boolean) => void` | — | The switch was flipped |
| `note` | `ReactNode` | — | Under the line, after an info glyph: what the flip will do ("Off when you save. Nothing in it is deleted.") |
| `disabled` | `boolean` | `false` | Greys the title, locks the switch |
| `status` | `Toggle`'s | — | Only when the switch saves on the spot. See `Toggle` and docs/saving-states.md |
| `className`, `ref`, rest | | | On the row's `div` |

It is **controlled and saves nothing**: a flip is reported, and the page decides whether it waits for Save (the domain page) or
saves at once.

## Accessibility

- **The switch is named by the title** (`aria-labelledby`) and **described by the line and the note** (`aria-describedby`), so it is
  heard as "Handoff Flows, switch, on, Send AVs through other domains in turn…": the title once, never inside the description too.
- **The note sits in a polite live region that is always in the row**, so when it appears after a flip ("Off when you save…") it is
  announced. A region mounted with its first message is announced unreliably, so the region never comes and goes; only the note does.
- The info glyph is decorative: the note's words carry it.
- Disabled greys the **title** (it labels a disabled switch, which is exempt from the contrast minimum) but **not the line or the
  note**: they are often the reason it is disabled, and must stay readable.
- The `Toggle` keeps its 40 target and its focus ring.

## Don't

- **Don't repeat the title in the description.** The switch already has the title as its name; a line that starts "Handoff Flows: …" is heard
  twice.
- **Don't put an `aria-label` on the switch.** The title names it, so the visible words and the spoken ones cannot drift.
- **Don't grey the line when the row is disabled.** If it says why, it has to be read.
- **Don't use it for a choice that needs no title** (a single "Remember me"): that is a `Toggle` or a `Checkbox` with a label.
