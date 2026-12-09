# DomainCard

One list in Tag Management: a titled card, an "Add New" button and a column of
`DomainItem` rows. Built to Figma's `Domain_Card` (`7464:93369`) on
`_Domain_Card_Base`.

## Composed of

| Piece | Tier |
|---|---|
| `Button` | atom |
| `Icon` | atom |
| `IconButton` | atom |
| `Input` | atom |
| `DomainItem` | component |
| `EmptyState` | component |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `DomainCard` | An admin list: Domains, Projects, Categories, Domain Tags, Roles, Status, Assignee Types |
| `DataTable` | Many columns, sorting, filtering |
| `TagManagementModal` | The add and delete dialogs the card's buttons open |

The cards in the design are one component. Which a user sees (Super Admin:
Domains, Projects and Categories; a domain's Admin: the rest) is the page's decision.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `title` | `string` | required | The card's `<h2>`; also its accessible name |
| `items` | `{ id, label, variant?, status?, address? }[]` | required | You own it. `variant`, `status` and `address` are `DomainItem`'s |
| `onAdd` | `() => void` | — | Draws "Add New". Omit it and there is no button |
| `addLabel` | `string` | `Add New` | |
| `onSettings` | `(item) => void` | — | **Settings** first in each row's ⋯ menu: a domain's own page |
| `onEdit` / `onDelete` | `(item) => void` | — | **Rename** / **Delete** in the ⋯ menu of editable rows |
| `onReorder` | `(ids: string[]) => void` | — | The whole new order. The card never reorders itself |
| `query` | `string` | `''` | The search's text. Yours, so it is kept when the person comes back from a domain's page |
| `onQueryChange` | `(query: string) => void` | — | Draws the search field. Typing and Clear search call it |
| `searchPlaceholder` | `string` | `Search domains by name or address` | Also the field's accessible name |
| `searchHint` | `string` | `Search by a domain’s name or its address.` | Under "No {title} match your search" |

Also exported: `matchesDomainQuery(item, query)`, the match the search uses, for a page that counts or filters elsewhere.

## Search

The Super Admin's Domains list (V2 Domains AV VCP-14294, audit brief SA-D15, designed 3 Dec 2026). Pass `onQueryChange` and a
search sits above the rows, with the **filter edge** (`edge="neutral"`), as a card's search does.

- It matches a row's **name or address**, whatever the case, and a **pasted URL** by its host:
  "https://product.valuechainplus.com/avs" finds Product.
- With no match: "No domains match your search" (the card's title, lower case), the hint, and **Clear search**, which empties the
  field and puts focus back in it. The ✕ in the field does the same.
- A polite live region says how many rows match ("2 matches", "No domains match your search").
- Rows don't move while a search is on: a filtered list has no honest position.

## Reordering

Only `draggable` rows move, and only among themselves: a locked row never moves and a
draggable row never passes one (in Status, "In Progress" and "Design Review" swap; neither
crosses "Review").

- **Keyboard / assistive tech:** a move is deliberate. Focus the grip; Space or Enter **picks the
  row up**; ↑ / ↓ move it; Space or Enter **drops it** (this is when `onReorder` fires); Escape, or
  tabbing away, cancels and puts it back. An arrow key on its own does nothing. Focus stays on the
  grip, and a polite live region announces each step ("In Progress moved to position 2 of 2").
- **Pointer:** drag a draggable row onto another. What follows the pointer is that row alone, lifted off the card
  (the elevated surface, the radius and the menu shadow). Chrome's own snapshot took in the card below the row too,
  so the card draws a copy of the row for it (`dragImageOfRow`, in `src/lib/drag-image.ts`).

## Accessibility

- A `<section>` named by its heading; the rows are a `list`.
- Tab order: Add New, the search (if any) and its Clear search, then each row's grip (if any), settings, edit, delete.
- The search is a `searchbox` named by its placeholder's words. It is not `type="search"`, so the browser adds no second ✕.
- Nothing is announced by colour alone: a locked row says "Default".

## Don't

- **Don't put per-role logic in the card.** It has no `role` prop.
- **Don't reorder inside `onReorder` and also mutate `items`** — pass the new array back.
- **Don't keep the query in the card's own state.** It is lost when the person opens a domain and comes back; the page holds it.
- **Don't filter `items` yourself as well.** Pass every row and the `query`; the card filters and says when nothing matches.
