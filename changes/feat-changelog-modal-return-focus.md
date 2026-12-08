---
bump: minor
---
### A popup that opens on page load hands focus to the page's heading when it closes (December 2026)

**`Modal` falls back to the page's heading.** The release popup (`ChangeLogModal`) often opens by itself on page
load, because there are announcements the user hasn't seen. Nothing opened it, so there was no trigger to return to
and "Got It" dropped focus on `<body>`, sending a screen reader user to the top of the page. Now, when a dialog opened
with nothing focused, it returns focus to the page's `h1` inside `main` instead. A dialog opened by a button still
returns to that button, as before. The page wires nothing.

**`PageTitle`'s `h1` takes `tabIndex={-1}`**, so it can hold that focus without joining the Tab order. It shows the
`stroke.focused` ring, as the back control does, only from the keyboard.

**`ChangeLogModal` takes `returnFocusRef`** and passes it to its `Modal`, to send focus somewhere other than the
heading. New stories: `OpensOnLoad` (focus lands on the page's heading) and `ReturnFocusElsewhere`.

No prop was renamed or removed.
