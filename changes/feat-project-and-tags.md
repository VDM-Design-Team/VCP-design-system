---
bump: major
---
### `DetailCard` — one Project, and Tags as a Category plus a Domain Tag (December 2026)

AV VCP-14316, "Project Selection Refinement", designed in Figma on 8 Dec 2026 and drawn on the FigJam board as AV · 13.

- **Project** is one pick (`value.project`), from the same list in every domain: today's Global Tags, moved over. The
  field shows its name, as Type does; the read card shows it as a brand tag. It replaces the multi-pick **Projects**.
- **Tags** is one dropdown in two groups, one pick each: **"Category · pick one"** (`value.category`, from
  `options.categories`: Bug, Improvement, New Feature) and **"Domain Tags · optional"** (`value.tags`, from
  `options.tags`). A second pick in a group replaces the first. The field shows the category, then the domain tag; the
  read card shows them as grey tags in that order.
- **The AV Category row is gone**: the category is the Tags field's first group. A missing category is
  `errors.category`, shown under Tags.

Migration: rename `value.projects` (a list) to `value.project` (one name), `errors.projects` to `errors.project` and
`readOnly: ['projects']` to `readOnly: ['project']`. Keep passing `value.category` and `options.categories`; the card
now shows them inside Tags, so drop any check for an "AV Category" field. `value.tags` holds at most one domain tag.

### `SearchSelect` — `onePerGroup`: one pick in each group (December 2026)

For the AV's Tags field (AV VCP-14316, decided 8 Dec 2026). With `multiple` and grouped options, `onePerGroup` takes one
pick per group: the rows have no checkboxes and each group's pick is the highlighted row; a pick replaces its group's
last one and closes the panel, focus back on the field, so the new tag shows before the next pick. The picks keep the
rows' order. A new prop, so nothing changes for existing fields.
