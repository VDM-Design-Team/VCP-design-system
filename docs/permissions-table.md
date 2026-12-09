# PermissionsTable *(component)*

What one role can do: a row per **right**, grouped by **area**, with a switch for the role being set (**Project Manager**) and, for the
role that always has every right (**Admin**), a lock and **Always**. Built to the Permissions page in Figma (VCP Pages - Flows → Project
Manager section `2394:2471`, screens 05 and 06, called final 9 Dec 2026), which draws its rows with the Page access table's row. Part of
VCP v2's Project Manager role. Modelled on `PageAccessTable`.

## Composed of

| Piece | Tier |
|---|---|
| `Icon` | atom |
| `Toggle` | atom |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `PermissionsTable` | What a role can do, set once for everyone with that role (the Permissions page) |
| `PageAccessTable` | Which roles open which pages of one domain |
| `DomainAccessTable` | Which domains one user can get into, and where they are an admin |
| `ModuleRow` | Turning a whole area on or off, with a line that says what it is |

## The rows

| Row | What it shows |
|---|---|
| The header | "What they can do", the role (`role`, "Project Manager") and the role that always has it all (`alwaysRole`, "Admin") |
| A group's title | The area: "Incoming AVs", "Cycles". A header for the rows under it (`scope="rowgroup"`) |
| A right | What it lets them do (the row's header), the role's **switch**, and a lock with **Always** |

The rights the Permissions page shows are the owned list, `PROJECT_MANAGER_RIGHTS` (`src/lib/project-manager-rights.ts`): ten in five
groups, in Figma's words. Pass that list rather than writing the rights again.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `groups` | `PermissionsTableGroup[]` | required | `id`, `title`, `rights`. A right is `id`, `title` |
| `values` | `Record<rightId, boolean>` | required | Each right on or off. A missing right is off |
| `onChange` | `(rightId, on: boolean) => void` | — | A flip |
| `disabled` | `boolean` | `false` | Locks every switch: while a save is in flight |
| `caption` | `string` | `Permissions` | The table's accessible name |
| `rightsLabel` | `string` | `What they can do` | The first column's header |
| `role` | `string` | `Project Manager` | The switches' column header |
| `alwaysRole` | `string` | `Admin` | The locked column's header |
| `alwaysLabel` | `string` | `Always` | The words beside each lock |
| `className`, `ref`, rest | | | On the `<table>` |

It is **controlled and saves nothing**: the values are the caller's, and a flip is only reported. The Permissions page holds the flips
until Save Changes.

## Tokens

Column headers `label-sm-semibold` `text.secondary`, 4 above and 8 below (Figma 05, as Figma draws the Page access tab's too); group titles
`body-sm-semibold` `text.primary`, 20 above; rights `body-md-regular` `text.primary`; "Always" `body-sm-regular` `text.secondary` after
the 16 `lock-simple` glyph. Rows divided by `stroke.subtle`, 48 tall. The role's column is 160 wide and the Admin column 240, as Figma
draws them; each switch's pill lines up with its column's header. No new tokens.

## Accessibility

- A real `<table>`, named by `caption`, with column headers (`scope="col"`), a row header per right (`scope="row"`) and a header per
  group (`scope="rowgroup"`).
- **Each switch is named by its right and its column**, from the two headers (`aria-labelledby`): "Delete AVs Project Manager". The
  visible words and the spoken ones cannot drift.
- **The Admin column is words, not a control.** "Always" is read beside the lock; the glyph is decorative. There is no switch to find
  and wonder why it will not move.
- Each `Toggle` keeps its 40 target and its focus ring.

## Don't

- **Don't draw a switch for Admins.** They always have every right; a locked switch reads as something that could change.
- **Don't write the rights again.** Use `PROJECT_MANAGER_RIGHTS`, so the page, the bulk bar and the AV page say the same thing.
- **Don't put an `aria-label` on a switch.** The headers name it.
- **Don't save on each flip here.** The page around it decides when the rights change (Save Changes).
