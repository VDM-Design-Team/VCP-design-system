---
bump: minor
---
### `ChangeLogModal` — names where focus goes when it opened by itself (December 2026)

**`ChangeLogModal` takes `returnFocusRef`** and passes it to its `Modal`. The release popup often opens on page load,
because there are announcements the user hasn't seen. Nothing opened it, so there was no trigger to return to and
"Got It" dropped focus on `<body>`, sending a screen reader user to the top of the page. Point it at the page heading
(with `tabIndex={-1}`) and focus lands there instead. When a button opens the popup, leave it out: focus goes back to
that button, as before.

A new `OpensOnLoad` story opens on load and checks that "Got It" sends focus to the heading.

No prop was renamed or removed.
