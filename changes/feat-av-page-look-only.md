---
bump: minor
---
### `AVPage` — a page-wide `notice`; `CommentSection` — `readOnly` (December 2026)

A Super Admin can open an inactive domain's AVs but only look (V2 Domains AV VCP-14294; decided 8 Dec 2026, Figma 12c):

- **`AVPage`'s `notice`**: a banner about the page, not the AV, under the header and across both columns. `banner` stays
  the AV's own (rejected, backlogged), in the left column.
- **`inactiveDomainBanner({ domain })`** writes it: an info banner, "Product is inactive", then "Activate it to work
  here. Until then you can look at its pages and AVs, but nothing can be created, accepted, handed off or edited."
- **`CommentSection`'s `readOnly`**: no box to write in, and no Reply, Edit, Delete or reactions, whatever handlers are
  given. Copy Link and the sort stay.

The page also passes `showStatusActions: false` and no `menu`, and the top bar's Create Added Value is a disabled
`Button`: both already possible. Nothing is renamed or removed.
