# PageAccessTable *(component)*

Who opens which page in a domain: a row per **page**, grouped by **area**, with a switch for **Admin** and one for **User**. Built to
the Page access tab of Figma's domain page (VCP Pages - Flows → Domain Page, "Domain settings · VCP v2", 3 Dec 2026). Part of the V2
Domains AV (VCP-14294). Modelled on `DomainAccessTable`.

## Composed of

| Piece | Tier |
|---|---|
| `Icon` | atom |
| `Toggle` | atom |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `PageAccessTable` | Which roles open which pages of a domain (the domain page's Page access tab) |
| `DomainAccessTable` | Which domains one user can get into, and where they are an admin |
| `ModuleRow` | Turning a whole area on or off |

## The rows

| Row | What it shows |
|---|---|
| A group's title | The area: "Added Values", "Cycles". A header for the rows under it (`scope="rowgroup"`) |
| A group's `note` | A line under the title, in readable text. The domain page uses it for "Cycles is off for Product. Turn it on in Modules to choose who opens these pages." |
| A page | Its name (the row's header), the **Admin** switch, the **User** switch |
| An `adminsOnly` page | The **Admin** switch, and in the User column a lock and "Admins only", with **no switch**: the Admin Panel and the Handoff Flows page can never open to Users |

**A group that is off** (`disabled`) locks its switches and greys its title and page names; its note stays readable. Its rows carry
`aria-disabled`, which the row role supports, so the group reads as inactive as a whole.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `groups` | `PageAccessGroup[]` | required | `id`, `title`, `pages`, and optionally `disabled` and `note`. A page is `id`, `title`, `adminsOnly?` |
| `values` | `Record<pageId, { admin, user }>` | required | Each page's access. A missing page opens to nobody. `user` is ignored for an `adminsOnly` page |
| `onChange` | `(pageId, role: 'admin' \| 'user', open: boolean) => void` | — | A flip |
| `disabled` | `boolean` | `false` | Locks every switch: while a save is in flight |
| `caption` | `string` | `Page access` | The table's accessible name |
| `adminsOnlyLabel` | `string` | `Admins only` | The words beside the lock |
| `className`, `ref`, rest | | | On the `<table>` |

It is **controlled and saves nothing**: the values are the caller's, and a flip is only reported. The domain page holds the flips
until Save Changes.

## Tokens

Column headers `label-sm-semibold` `text.secondary`, 4 above and 8 below; group titles `body-sm-semibold`, 20 above, and page names
`body-md-regular`, both `text.primary`; a group's note `body-sm-regular`
`text.secondary`; "Admins only" `body-sm-regular` `text.secondary` after the 16 `lock-simple` glyph. Rows divided by `stroke.subtle`.
A group that is off greys its title and page names to `text.disabled`. The Admin column is 160 wide and the User column 240, as
Figma draws them; each switch's pill lines up with its column's header. No new tokens.

Until 9 Dec 2026 the column headers were the group titles' darker `body-sm-semibold` `text.primary`, 12 above and below, and each
group's title had 4 below; the review of #571 (the Permissions page, built to the same Figma rows) found Figma draws them as above.

## Accessibility

- A real `<table>`, named by `caption`, with column headers (`scope="col"`), a row header per page (`scope="row"`) and a header per
  group (`scope="rowgroup"`).
- **Each switch is named by its page and its column**, from the two headers (`aria-labelledby`): "Planning List Admin", "Planning List
  User". Nine switches called "Admin" never meet a screen reader, and the visible words and the spoken ones cannot drift.
- "Admins only" is words beside the lock, never the glyph alone; the glyph is decorative.
- A group that is off: the greyed title and page names label switches that are off, which WCAG exempts from the contrast minimum, and
  the rows say `aria-disabled`. The note that says why is **not** greyed.
- Each `Toggle` keeps its 40 target and its focus ring.

## Don't

- **Don't draw a User switch for a page that only Admins can open.** Mark it `adminsOnly`; the lock says so.
- **Don't hide a group whose area is off.** Lock it and say where to turn it on, so the choices are still there to see.
- **Don't put an `aria-label` on a switch.** The headers name it.
- **Don't save on each flip here.** The page around it decides when access changes (the domain page: Save Changes).
