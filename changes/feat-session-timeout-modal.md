---
bump: minor
---
### `SessionTimeoutModal` — the popup before and after logging out for inactivity (December 2026)

New component for AV VCP-14292 (design approved 31 Dec 2026). Built on `Modal`: four states, `warning` (with the minutes left, or "soon"), `logged-out`, and the optional `error-try-again` and `error-log-in`. It holds no timer and logs nobody out: the app passes `state` and `minutesLeft` and gets back which button was pressed. No ✕ and no click-outside; Escape is Stay logged in on the warning and Close on the try-again error, and does nothing on the two log-in states. It is read out when it opens and again when the state changes, and focus moves to it then; the countdown is read again only at 1 minute. Also exports `sessionTimeLeft`.
