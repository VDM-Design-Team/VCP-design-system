---
bump: minor
---
### The Domains list: search, status, address and Settings — `DomainStatusTag`, `DomainAddressPreview`, `DomainItem`, `DomainCard`, `TagManagement`, `TagManagementModal`, `Icon` (December 2026)

The Super Admin's Domains list for V2 (Domains AV VCP-14294, audit briefs SA-D01, D05, D14, D15), designed in Figma on 3 Dec 2026
and drawn on the FigJam board as Admin · 06 Domain settings. Every addition is opt-in, so today's lists look as they did.

- **`DomainStatusTag`** (new component): a domain's status as a tag, Active (green) or Inactive (grey). The one owner of domain
  statuses. There is no red status: an inactive domain keeps everything.
- **`DomainItem`**: a domain's row can carry its `status` (after the name, in words), its `address` (on a second line, cut with "…"
  and said whole by `TruncatedText`) and `onSettings`, a gear (`gear-six`, "Settings for {name}") before the pencil that opens the
  domain's own page.
- **`DomainCard`**: `query` / `onQueryChange` give the card a search with the filter edge. It matches a row's name or address,
  whatever the case, and a pasted URL by its host. With no match it says "No domains match your search", with **Clear search**,
  which empties the field and puts focus back in it. A polite live region says how many rows match. The query is the page's, so
  it is kept when the person comes back. Also `onSettings`, and `matchesDomainQuery` is exported.
- **`DomainAddressPreview`** (new component): under a new domain's name, the address it makes, read-only, with Checking,
  Available, Taken, Invalid or Failed (with Try again). It never blocks Submit.
- **`TagManagementModal`**: "Add a new Domain" takes `address` (the preview) and `onNameChange`. Not shown when renaming: a domain's
  address stays the same.
- **`TagManagement`**: a list's `query`, `onQueryChange`, `searchPlaceholder` and `searchHint` pass to its card; `onSettings` puts
  the gear on domain lists' rows; `domainAddress` feeds the add dialog's preview.
- **`Icon`**: `gear-six` and `gear-six-fill` (Phosphor).

The address pattern and the Invalid rule are placeholders until engineering confirms how domains are provisioned; both are data.
