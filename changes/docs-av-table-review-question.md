---
bump: minor
---
### `AVTable` / `StatusTag` — the reviewer decides from the table (November 2026)

`AVTable` takes `onReview`: the reviewer's filled **Review** tag (`{ status: 'Review', actionable: true }`) becomes a
button that opens the handoff review, as the live product does. After the decision, focus goes back to the row.
`StatusTag` takes `onClick` and `actionLabel`: with `actionable` on `Review` the tag is a real button, and every other
tag ignores them. The reviewer is the AV's initiator or an admin of its domain (decided 27 Nov 2026).
