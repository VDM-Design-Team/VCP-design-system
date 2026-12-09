---
bump: patch
---
### `AVListPage` — Drafts has no Status filter (December 2026)

Every row on Drafts is a draft, so its Status filter could only ever offer "Draft". The `drafts` preset now
draws Priority, Tags and Date, as each Archive tab does, and leaves out a Status filter even when one is
passed. The docs also say what Drafts' bulk bar offers: no Status, since a draft leaves Draft only by Submit,
on its own page (design lead, 9 December 2026).
