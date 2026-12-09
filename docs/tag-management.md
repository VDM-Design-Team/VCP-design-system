# TagManagement *(pattern)*

The Admin Panel tab of Settings (and, for the Super Admin, the content of the Domains page: see `DomainsPage`): the lists an admin keeps (Domains, Projects, Categories, Domain Tags, Roles, Status, Assignee Types) as a grid of
cards, and the dialogs behind them. Built to Figma's `Tag_Management` (`921:126353`, Pages & Flows) and its three states: Add New Tag, Add New Domain
and Delete Domain.

## Composed of

| Piece | Tier |
|---|---|
| `ConfirmDeleteModal` | pattern |
| `DomainCard` | pattern |
| `TagManagementModal` | pattern |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `TagManagement` | The Admin Panel tab: all the lists, with their dialogs |
| `DomainCard` | One list on its own, with your own dialogs |
| `TagManagementModal` | One of the dialogs, opened from somewhere else |

## The page passes the lists

```tsx
<TagManagement
  lists={[
    { id: 'domains', title: 'Domains', kind: 'domain', items: domains },
    { id: 'projects', title: 'Projects', noun: 'Project', items: projects },
    { id: 'categories', title: 'Categories', noun: 'Category', items: categories },
  ]}
  onAdd={(list, name) => api.add(list.id, name)}
  onRename={(list, item, name) => api.rename(list.id, item.id, name)}
  onDelete={(list, item) => api.remove(list.id, item.id)}
  onReorder={(list, ids) => api.reorder(list.id, ids)}
/>
```

**Which lists a person sees is the page's choice.** Super Admin has Domains, **Projects** and **Categories**: the lists every
domain shares (AV VCP-14316, designed 8 Dec 2026: Projects are today's Global Tags, moved over; Categories are Bug, Improvement and New Feature). A
domain's Admin (Product Admin) has the other four: Domain Tags, Roles, Status and Assignee Types, and can't change Projects or Categories. Pass only those.

It is **controlled**: `lists` is the truth, and the four callbacks only ask. Leave a callback out and its control goes: no `onAdd`, no **Add New**; no `onRename`,
no Rename; no `onDelete`, no Delete; with neither, no ⋯.

## What it does

| Press | Dialog |
|---|---|
| **Add New** on a tag list | "Add a new Tag": one Tag Name field, Submit |
| **Add New** on a list with a `noun` (`'Role'`) | "Add a new Role": one Role Name field. Rename says "Rename Role" and Delete asks "…delete this role?" |
| **Add New** on a `kind: 'domain'` list | "Add a new Domain" |
| A row's ⋯ → Rename | The same form, "Rename Tag", starting as the current name, Save |
| A tag's ⋯ → Delete | "Are you sure you want to delete this tag?" (`ConfirmDeleteModal`, with the tag's name) |
| A domain's ⋯ → Delete | "Are you sure you want to delete this domain?" (`TagManagementModal`) |

Draggable rows (Status) reorder as in `DomainCard`: by pointer, or Space, arrow keys, Space on the grip. `onReorder` gets the whole new order of that list.

## A request may take time, and fail

A callback may return a promise. The dialog's button spins until it settles; the dialog **closes when it succeeds** and **stays open when it rejects**, so the
page can say why (a toast, say) and the person can try again. A callback that returns nothing closes the dialog at once. While a request is out, the dialog
cannot be closed.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `lists` | `TagManagementList[]` | required | `{ id, title, items, kind?, noun?, addLabel?, query?, onQueryChange?, searchPlaceholder?, searchHint? }`; `kind` is `tag` (default) or `domain`; `noun` is the word for one row ("Role", "Project"), which the dialogs say instead of "Tag"; `onQueryChange` gives the card a search (see `DomainCard`); a row may carry a `status` and an `address` |
| `onAdd` | `(list, name) => void \| Promise` | — | A name was submitted. Leave out: no Add New |
| `onRename` | `(list, item, name) => void \| Promise` | — | A new name was saved. Leave out: no Rename |
| `onDelete` | `(list, item) => void \| Promise` | — | A deletion was confirmed. Leave out: no bins |
| `onReorder` | `(list, ids) => void` | — | A list's draggable rows moved |
| `onSettings` | `(list, item) => void` | — | **Settings** in a domain's ⋯ menu: open its page. Only `kind: 'domain'` lists get it |
| `domainAddress` | `DomainAddressPreviewProps & { onNameChange? }` | — | "Add a new Domain": the address the typed name makes and whether it can be had. The page makes and checks it from `onNameChange`, and checks again in `onAdd` (reject to keep the dialog open) |

## The Domains list (V2)

The Super Admin's Domains list, V2 Domains AV VCP-14294, designed 3 Dec 2026 and drawn on the FigJam board as Admin · 06
Domain settings. The Domains card gets a search (its `query` is the page's, so it is kept when the person comes back from a
domain's page); each row says Active or Inactive and its address; its ⋯ has Settings, which opens the domain's own page, then Rename and Delete; and "Add a new Domain"
shows the address the name makes. Inactive domains stay in the list.

**Every list's rows end in one ⋯** (review of DS #509, 3 Dec 2026; Figma `2195:3867`, `2244:5585`): Rename and Delete in its menu,
and Settings first on a domain's. A pencil and a bin on every row, and a gear on domains, were too many repeated icons.

## Layout

Cards sit in a grid: one column on a phone, two from a width of 48rem, three from 64rem, 12 apart (Figma: three 420 wide, 12 apart). Cards in a row are
the same height. A 1440 window less the 256 sidebar and the page's 32 sides leaves 70rem, so the Domains page shows its three lists in one row there, as
Figma's `2357:26455` does; a long address is cut with "…" in a narrower card (`DomainItem`). Three began at 72rem until 9 Dec 2026, which put Categories
on a second row at 1440. It responds to its own width, not the screen's, so it fits wherever the tab is placed.

## Differences from Figma, on purpose

- Figma draws only the **domain's** delete question. A tag's Delete asks the same question in the system's one delete confirmation, worded for a tag. Figma
  does not draw the **rename** dialog either: it is the add form, reused (see `TagManagementModal`).
- The seven card titles in Figma are placeholders ("Tag"); the names are the ones `DomainCard` documents.

## Accessibility

- Each card is a labelled section named by its heading; every row's buttons name their row ("Edit Bug", "Delete Bug", "Move In Progress").
- **Focus is never dropped.** A closed dialog gives focus back to what opened it. A deleted row takes that with it, so after a delete focus goes to the card's
  **Add New**.
- Both delete questions are alert dialogs with no ✕, and a backdrop click does nothing, so a stray click cannot delete anything.

## Don't

- Don't pass lists a person may not manage: leaving a list out is how you hide it, not a prop.
- Don't open the dialogs yourself; they are this pattern's. If you need one elsewhere, use `TagManagementModal` directly.
- Don't use a domain's delete question for a tag (its wording says "domain"): give the list its `kind`.
- Don't let a role, a status or a project be called a tag: give the list its `noun`.
- Don't hide inactive domains from the Domains list: they stay, with their status in words.
