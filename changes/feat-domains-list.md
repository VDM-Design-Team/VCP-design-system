---
bump: minor
---
### The Domains list: search, status, address, and one ⋯ per row — `DomainStatusTag`, `DomainAddressPreview`, `DomainItem`, `DomainCard`, `TagManagement`, `TagManagementModal` (December 2026)

The Super Admin's Domains list for V2 (Domains AV VCP-14294, audit briefs SA-D01, D05, D14, D15), designed in Figma on 3 Dec 2026
and drawn on the FigJam board as Admin · 06 Domain settings. The search, status, address and the add dialog's address are
opt-in. **One change shows on today's lists:** each row's pencil and bin are now one ⋯ menu (below).

- **`DomainStatusTag`** (new component): a domain's status as a tag, Active (green) or Inactive (grey). The one owner of domain
  statuses. There is no red status: an inactive domain keeps everything.
- **`DomainItem`**: **a row's actions are one ⋯ menu**, on every list (review of DS #509): Rename and Delete (red), and on a
  domain's row Settings first, then a rule. The ⋯ is the quiet neutral `IconButton`, "Actions for {name}", as on the Flow
  library's cards. The props are the same (`onEdit`, `onDelete`, new `onSettings`). A domain's row can also carry its `status`
  (after the name, in words) and its `address` (on a second line, cut with "…" and said whole by `TruncatedText`); such a row is
  60 tall, 8 above and below.
- **`DomainCard`**: `query` / `onQueryChange` give the card a search with the filter edge. It matches a row's name or address,
  whatever the case, and a pasted URL by its host. With no match it says "No domains match your search", with **Clear search**,
  which empties the field and puts focus back in it. A polite live region says how many rows match. The query is the page's, so
  it is kept when the person comes back. Also `onSettings`, and `matchesDomainQuery` is exported. The search's ✕ is neutral, as a dialog's ✕.
- **`DomainAddressPreview`** (new component): under a new domain's name, the address it makes, read-only, with Checking,
  Available, Taken, Invalid or Failed (a grey sentence, an amber icon, and Try again). It never blocks Submit.
- **`TagManagementModal`**: "Add a new Domain" takes `address` (the preview) and `onNameChange`. Not shown when renaming: a domain's
  address stays the same.
- **`TagManagement`**: a list's `query`, `onQueryChange`, `searchPlaceholder` and `searchHint` pass to its card; `onSettings` puts
  Settings in domain lists' ⋯ menus; `domainAddress` feeds the add dialog's preview.

The address pattern and the Invalid rule are placeholders until engineering confirms how domains are provisioned; both are data.
