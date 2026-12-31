# SessionTimeoutModal *(component)*

The popup someone sees **before and after they are logged out for inactivity** (AV VCP-14292; Figma: VCP Design Library `Session_Timeout_Popup`, node 9439:363; screens in VCP Pages & Flows, page "Session Timeout Modal", 2628:10919 and 2628:11114). Design approved by Ali, 31 Dec 2026.

It is `Modal` with the copy and the buttons of each state. **It holds no timer and logs nobody out**: the app tells it which state to show (and, if it can count down, the minutes left), and the popup reports which button was pressed.

## Composed of

| Piece | Tier |
|---|---|
| `Modal` | component |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `SessionTimeoutModal` | Someone is about to be, or has been, logged out because they did nothing for a while |
| `Toast` | Anything that doesn't need an answer before they carry on |
| A login page | Logging in itself. Log in again here only reports the press; the app takes them to the login page |

## The states

| `state` | Title | Message | Buttons | Escape |
|---|---|---|---|---|
| `warning`, with `minutesLeft` | You’re about to be logged out | You’ll be logged out in **5 minutes** due to inactivity. | Log out (secondary), Stay logged in (primary) | Stay logged in |
| `warning`, no `minutesLeft` | You’re about to be logged out | You’ll be logged out **soon** due to inactivity. | Log out, Stay logged in | Stay logged in |
| `logged-out` | You’ve been logged out | You were logged out due to inactivity. Log in again to keep working. | Log in again (primary) | Nothing |
| `error-try-again` *(optional)* | Couldn’t stay logged in | You’ll be logged out soon. Check your connection, then try again. *(error colour)* | Close (secondary), Try again (primary) | Close |
| `error-log-in` *(optional)* | Couldn’t stay logged in | Log in again to keep working. *(error colour)* | Log in again (primary) | Nothing |

**Only `warning` and `logged-out` are asked for in the AV.** The two error states are optional, for Development to use if they're needed: `error-try-again` when trying again can help (the wifi dropped), `error-log-in` when it can't.

**The minutes:** `minutesLeft` 5, 4, 3, 2 read "5 minutes" … "2 minutes"; 1 reads "1 minute"; 0 reads "less than a minute". The time is bold. **Use the minutes only if the app can really count down**; otherwise leave `minutesLeft` out and the popup says "soon", which never changes. `sessionTimeLeft(minutes)` gives the same words, for anywhere else that needs them.

## What is the app's, not the popup's

- The timer: when the popup opens (the design opens it 5 minutes before), the minutes it shows, and logging out when the time runs out.
- What each button does: Stay logged in keeps the session going; Log out and Log in again end it and go to the login page.
- Blurring the page behind once logged out (the screens draw it blurred).
- Sharing it between tabs, so staying logged in in one tab keeps the others in too.
- Coming back to the same page after logging in again.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `open` | `boolean` | required | You own it |
| `state` | `warning \| logged-out \| error-try-again \| error-log-in` | required | What to show |
| `minutesLeft` | `number` | — | For `warning`. Left out: "soon" |
| `onStayLoggedIn` | `() => void` | — | Stay logged in, and Escape on `warning` |
| `onLogOut` | `() => void` | — | Log out |
| `onLogIn` | `() => void` | — | Log in again |
| `onTryAgain` | `() => void` | — | Try again |
| `onClose` | `() => void` | — | Close, and Escape on `error-try-again` |
| `loading` | `boolean` | — | Stay logged in or Try again is in flight: it spins, the other button is disabled, and nothing closes the popup until it is done |

## Accessibility

- **An alert dialog**, named by its title and described by its message, so both are read out when it opens. Focus goes to the popup itself (`Modal`'s rule), so the title and message are read before any button.
- **When the state changes while it is open, focus moves on purpose** to the popup, so it never drops with the button that had it, and the new title and message are read out, as when it opened. The `InUse` and `KeyboardTryAgain` stories test it.
- **The countdown is read again only at 1 minute**, through a hidden live region, not every minute: hearing "4 minutes", "3 minutes" would interrupt whatever someone is doing. The visible text still changes each minute. `CountdownReadAtOneMinute` tests it.
- **No ✕, and a click outside does nothing.** Escape does what the table above says; on the two log-in states there is nothing to go back to, so it does nothing. This is a deliberate exception to `Modal`'s "Escape always closes": a logged-out person can't return to the page.
- **While loading**, Escape and the other button do nothing, and focus stays on the spinning button.
- The bold time is a `strong`, so it is stressed when read. The error message is in `accent.critical.outline.content`, which clears 4.5:1 on the popup in both themes (4.77:1 light, 5.06:1 dark), and its words say it went wrong, not only its colour.
- Buttons are the footer's `md` (40 high). At a phone's width the popup fits with both buttons in full (`Mobile` stories).

## Differences from Figma

- The title is `Modal`'s `title-md-semibold`, not Figma's `Title/sm-semibold`: every dialog's title is the same size.

## Don't

- Don't run a timer or log out inside it. Pass the state and the minutes in.
- Don't show minutes the app can't keep true: use "soon".
- Don't add a ✕ or let a click outside close it.
- Don't re-announce every minute.
- Don't rewrite its copy at a call site.
