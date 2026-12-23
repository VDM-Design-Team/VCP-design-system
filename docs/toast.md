# Toast

A transient message that appears, says one thing, and goes away. A Toast
interrupts nothing: it takes no focus, blocks nothing, and the user is never
required to deal with it.

## Composed of

| Piece | Tier |
|---|---|
| `Button` | atom |
| `Icon` | atom |
| `IconButton` | atom |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use Toast, Banner, or Modal

The three differ on one axis — **how much of the user's attention you are
entitled to** — and everything else follows from it.

| | `Toast` | `Banner` | `Modal` |
|---|---|---|---|
| Lifetime | **Transient.** Goes away on its own | **Persistent.** Stays until dismissed or the condition clears | Until the user closes it |
| Position | Floats over the page, in a fixed viewport | In the layout; pushes content down | Over the page, on a scrim |
| Interrupts? | No. Nothing is blocked | No. Nothing is blocked | **Yes.** The page behind is inert |
| Takes focus? | **Never** | No | **Always**, and traps it |
| If it is missed | Nothing is lost | Impossible to miss — it is still there | Cannot be missed |
| Live region | On the viewport, always mounted | Usually none — read in document order | None; focus does the announcing |
| Use for | "Draft saved", "Export queued", "Copied" | "Two deliverables are missing evidence", "This workspace is read-only" | "Delete this deliverable?" |

**The test.** Ask what happens if the user looks away for ten seconds.

- Nothing is lost → **Toast**.
- They need to see it whenever they come back → **Banner**.
- They must answer before anything else happens → **Modal**.

**Never use a Toast for something the user has to act on.** A control that
leaves the screen on a timer is a control that some users cannot reach. If the
message needs a decision, it is a Modal; if it needs an action they can take in
their own time, it is a Banner. Toast supports an action for the narrow case
where the action is a *convenience* ("Retry", "Undo") — and a Toast with an
action does not auto-dismiss, unless it is given the long duration the "Undo" snackbar uses (see *Undo*).

**Never use a Toast *instead of* an error the user must fix.** Errors that block
a task belong next to the thing that is broken — a `Field` error, or a `Banner`
at the top of the form. `tone="critical"` on a Toast is for something that
failed *behind* the user, like a background save. A Toast may *also* report a
blocking error in one place only: a blocked Submit, below.

### The one exception: a blocked Submit

When Submit on an Added Value is blocked, VCP shows a toast for each problem
**as well as** the error under its field. Figma draws it in *AV Page Missing
Information Error Handling* (a "Missing input" toast per missing field) and
*Assignee Busy Warning* (the "Unavailable Assignee" toast). The product chose
this on 5 November 2026, over the rule above. It holds only on these terms:

- **The field error is the message; the toast points at it.** Every problem is
  still a `Field` (or `DetailCard`) error under its own field, and stays until
  it is fixed. A toast with no field error behind it is still the bug the rule
  above describes.
- **One toast per problem.** This is the one place where "Say the one thing that
  happened" (the *Don't* list) gives way: the design shows a toast for every
  missing field.
- **`tone="critical"`, with a close control.** Pass `onDismiss`, as the design
  draws an ✕. **It times out**, unlike other critical toasts (see *Behaviour*): when a
  toast goes, nothing is lost, because the field error is still there. The
  `missingInput` and `unavailableAssignee` recipes set the timing.
- **`announce: false`, so it is said once.** `Field` already announces its
  error with `role="alert"`. A `critical` toast would go to the assertive
  region and say it a second time, which breaks *Say it once* (`CLAUDE.md`,
  rule 5). Raised with `announce: false`, the toast shows but is not read out
  (see *Shown, not announced* below). The story **Blocked submit is said once**
  tests it.
- **The page goes to the first problem.** It scrolls to the highest missing field
  **and puts the keyboard focus in it** (decided 17 November 2026; Figma draws only the
  scroll). Focus is never moved to the toast. Doing it is the page's, with one call: `focusFirstInvalid(form)` (see `docs/field.md`).

## Parts

| Export | What it is |
|---|---|
| `ToastProvider` | Mount once near the app root. Renders your app, then the viewport. Supplies `useToast()` |
| `useToast()` | `{ toast, dismiss, dismissAll, toasts }`. Throws outside a provider |
| `ToastViewport` | The fixed host and, crucially, **the live regions**. Rendered for you by the provider |
| `Toast` | One message. Presentation plus its own timer. Carries no live region |

## Props — `Toast`

| Prop | Type | Default | Notes |
|---|---|---|---|
| `tone` | `info \| success \| warning \| critical` | `info` | `critical` is the `accent.critical` family (it was `danger` before October 2026), and routes to the assertive region |
| `title` | `ReactNode` | — | The headline. One clause. Left out, `false` or blank, nothing renders for it |
| `children` | `ReactNode` | — | Supporting detail. Usually unnecessary. Left out, `false` or blank, no description renders and the row is centred |
| `toneLabel` | `string` | `Information` / `Success` / `Warning` / `Error` | The word the tone glyph is announced as. Set it to localise; never to `''` |
| `actionLabel` | `string` | — | Renders one action; left out or blank, there is no button. **Suppresses auto-dismiss**, unless `duration` is at least `MIN_ACTION_TOAST_DURATION` (15000) |
| `onAction` | `() => void` | — | Fired by the action. Raised through `toast()`, pressing it **also closes the toast**, after `onAction` has run (the Undo is done, so "deleted" is no longer true). A bare `<Toast>` does not close itself: it has no queue |
| `onDismiss` | `() => void` | — | Renders the close control, and is what the timer calls |
| `dismissLabel` | `string` | `Dismiss: <title>` | The accessible name of the X button, which `onDismiss` renders. Falls back to `Dismiss notification` when `title` is not a string |
| `duration` | `number \| null` | `null` | Milliseconds, or `null` for never. Pauses on hover, focus and tab-hide |
| `onPauseChange` | `(paused: boolean) => void` | — | Instrumentation. The pause happens with or without it |
| `className` | `string` | — | Merged via `cn()` |
| `ref` | `Ref<HTMLDivElement>` | — | The outer `<div>` |

`data-tone`, `data-paused` and `data-duration` are written to the element, so a
test can assert on the timer without reaching into React.

## Props — `ToastProvider` / `ToastViewport`

| Prop | Type | Default | Notes |
|---|---|---|---|
| `position` | `top-right \| top-center \| bottom-right \| bottom-center` | `top-right` | As the design draws it. See *Behaviour* |
| `viewportClassName` | `string` | — | Provider only. Lands on the viewport, not on the provider |
| `toasts` | `readonly ToastRecord[]` | `[]` | Viewport only. **Omitting it is valid** — you get two empty live regions, which is the point |
| `onDismiss` | `(id: string) => void` | — | Viewport only |
| `politeLabel` / `assertiveLabel` | `string` | `Notifications` / `Errors` | Names on the two regions |

`toast(options)` takes `tone`, `title`, `description`, `toneLabel`,
`actionLabel`, `onAction`, `dismissLabel`, `duration`, `announce`, and returns
an id. `duration` defaults to `DEFAULT_TOAST_DURATION` (6000) there — not to
`null` as it does on a bare `<Toast>` — **except for a `critical` toast, which stays
until it is dismissed** unless it is given a `duration`. `announce` defaults to `true`; `false`
shows the toast without reading it out, and is only for a toast that repeats
a message announced somewhere else (see *Shown, not announced*).

## Undo

The design's undo snackbar (Figma `AV Undo/Redo`: "user deletes a card, the snackbar to undo appears, it goes
after at least 15 seconds or when dismissed") is a Toast with an action and a long `duration`:

```tsx
toast({
  title: 'Problem card deleted',
  actionLabel: 'Undo',
  onAction: restoreCard,
  duration: MIN_ACTION_TOAST_DURATION, // 15000
});
```

- The timer bar runs, the toast pauses while the pointer is over it or focus is in it, and the X closes it at once. **Pressing Undo closes it too**, as Figma draws it ("user clicks undo, the snackbar disappears"): the toast raised with `toast()` closes itself after `onAction` runs.
- **Undo restores the deleted thing, and only that.** If the person did something else before pressing it (added a card, edited another), that stays. Do not reset the page to an earlier copy, which would erase it. Leave the toast up while they carry on: adding another card does not make "deleted" untrue. Close it yourself (`dismiss`) only when Undo is no longer possible, such as when the page is saved.
- The Undo button had focus and is gone, so the page moves focus on purpose, to what it restored (CLAUDE.md: never drop focus).
- Do the deletion for real **when the toast goes** (`onDismiss`, which the timer also calls), or do it now and
  restore on **Undo**; either way the page, not the toast, owns the state.
- Anything under 15 seconds is ignored and the toast stays until dismissed.

## Recipes

The messages the product raises more than once are written once, as **recipes**:
`toast(changesSaved())`. A recipe returns the options for `toast()`, so the tone, the
title and the wording are the same on every page. Pass a second argument to override an
option (`toast(changesSaved({ duration: 10000 }))`).

| Recipe | Tone | Title | Message | Use for | Timing |
|---|---|---|---|---|---|
| `missingInput(field, kind?)` | critical | Missing input | `fill`: "{Field} can’t be empty. Please fill it in before submitting." · `select`: "Please select a {field} before submitting." · `select-any`: "Please select at least one {field} before submitting." | Submit blocked by a missing field. One per problem, beside the field's own error | Times out (6s), set by the recipe. `announce: false` |
| `unavailableAssignee()` | critical | Assignee unavailable | "A selected assignee is unavailable during the chosen dates. Please change the dates or remove this assignee before submitting." | Submit blocked by availability | Times out (6s), set by the recipe. `announce: false` |
| `changesSaved()` | success | Changes saved | "Your updates have been saved." | Edits were kept | Default |
| `changesNotSaved()` | critical | Changes not saved | "Something went wrong. Your changes are still here — try again." | A save failed and what was typed is still on the page | Stays until dismissed |
| `bulkUpdated({ property, value, count })` | success | Added Values updated | "{Property} changed to {value} for {count} Added Values." | Several records changed at once | Default |
| `discarded(reference?)` | success | Draft discarded | "Added Value {reference} was discarded." (only when named) | A draft was thrown away on purpose | Default |
| `undoDeletion(item, onUndo)` | info | "{Item} deleted" | — (an **Undo** action) | A deletion that can be brought back | `MIN_ACTION_TOAST_DURATION` (15s) |
| `removedFromHandoffFlow()` | success | Removed from the flow | — | An AV was taken off its flow (`RemoveFromHandoffFlowModal`): a proposal cleared, or a flow under way ended | Default |
| `addedValueNotMoved(reference, why)` | critical | Added Value not moved | `not-saved`: "{Reference} stays in {stage}. Check your connection, then try again." with **Retry** · `moved-first`: "Someone else moved {reference} to {stage} first. The board now shows where it is." · `deleted`: "{Reference} was deleted, so its card has left the board." · `not-allowed`: "You can no longer move {reference}. It stays in {stage}." | The server refused a move on the Kanban Board (Figma K19, K19b). The page has put the card where the server says it is | Stays until dismissed |
| `restored(which)` | success | Added Value restored / Added Values restored | "VCP-14102 is no longer in Deleted Values." · "3 Added Values are no longer in Deleted Values." | AVs were restored: one by its reference, several by their number | Default |
| `deletedPermanently(which)` | success | Deleted permanently | "VCP-14102 was deleted permanently." · "3 Added Values were deleted permanently." | AVs were deleted for good, after `ConfirmDeleteAVModal`. No Undo | Default |
| `stillDeleted(reference, tried)` | critical | VCP-14102 wasn’t restored / wasn’t deleted | "It’s still in Deleted Values. Try again." | One AV couldn't be restored or deleted. Several are `BulkActionFailedModal`'s | Until dismissed |
| `selectionCleared()` | info | Selection cleared | "The list changed, so nothing is selected." | The search, a filter, the sort, the page or its size changed while rows were selected | Default |

**Tone follows what happened.** `critical` when something was stopped (a blocked
Submit), `success` when something was done, `warning` when the user can carry on but
should know, `info` for neutral news and for a deletion they can still undo.

**Titles name what happened, in sentence case**, and the message adds detail only when the
title cannot carry it. No "!" and no "successfully": the glyph already says it worked.

**A message said once is not a recipe.** If it appears in a second place, add it here
with the table row; until then it is a plain `toast({ tone, title })` in its page.

## Writing toast copy

For anyone, or any AI run, writing a toast message. Follow this, and use a recipe whenever one fits.

1. **Use a recipe first.** If the message is in the table above, call it: `toast(changesSaved())`. Do not retype its wording. If the same message is needed in a second place, add a recipe (and its row) rather than copying it.
2. **Pick the tone from what happened:** `critical` something was stopped or failed, `success` something was done, `warning` the user can carry on but should know, `info` neutral news, or a deletion they can still undo. Never pick a tone for its colour.
3. **The title says what happened**, in sentence case, in a few words: "Changes saved", "Draft discarded", "Assignee unavailable". The past tense for what was done, the noun first for what is blocked. No full stop, no "!" and no "successfully": the glyph already says it worked.
4. **Add a message only when the title cannot carry it**, and then only for the one detail the user needs: which thing, how many, what to do next. One or two short sentences, with a full stop. A message that restates the title ("Changes saved" / "Your changes were saved") is noise: leave it out.
5. **Name the thing, not the system.** "Status changed to Backlog for 2 Added Values.", not "The operation completed." Say Added Value, not "AV" or "item", as the rest of the product does.
6. **Tell them what to do when something is blocked.** "Please select at least one Initiator before submitting." names the field and the way out. Do not blame: "can’t be empty", not "you forgot".
7. **No technical wording.** No error codes, no "failed to", no "an error occurred". Say what the user could not do, and, if there is one, what to do next.
8. **An action is a convenience, and says a verb.** "Undo", "Retry". One action only, and never the only way to do it (see *Undo*). With an action, the `duration` is `MIN_ACTION_TOAST_DURATION` or more.
9. **A blocked Submit repeats an error that stays**, so it is `announce: false`, it times out, and it always has the matching field error beside the field. Any other `critical` toast stays until it is dismissed: do not give it a `duration`. Anywhere else a toast is never the only place a message lives.
10. **One thing per toast.** Do not stack five for one action (a blocked Submit is the one exception).

## Behaviour

How the stack acts is the system's, not each page's.

- **Position.** Top right by default, **24 from the top and 24 from the right**, as
  Figma draws it. `position` still places it elsewhere. On a phone (below 640) a toast
  fills the width, 16 from each edge.
- **Above a dialog.** The stack is `z-60`, above a dialog's backdrop (`z-50`), so a toast
  raised while a dialog stays open (a blocked Confirm's "Assignee unavailable") is never
  under its scrim. It also still works there. The provider renders the stack at the end
  of `<body>` (a portal), outside what an open dialog makes inert, so a click on its ✕
  closes the toast, not the dialog. The keyboard stays in the dialog (its focus trap),
  so a toast over a dialog is reached by pointer only; the error in the dialog carries
  the message. Don't lift it yourself with `viewportClassName` (story `AboveADialog`).
- **Order.** The oldest is at the top and each new toast arrives **underneath**, 8 below
  the one before. Toasts of every tone share the one stack, in the order they came.
- **Leaving.** A toast that is dismissed, or whose timer runs out, fades and closes, and
  the toasts after it **move up smoothly** to fill the room. With reduced motion nothing is
  animated and they just move.
- **When there are too many.** There is no fixed maximum. The stack takes as many as the
  page has room for, oldest first, and **the newest wait** (not on screen, not announced,
  their timers not started) until a toast is gone. Then the first one waiting arrives, and
  its own timer starts. A toast taller than the screen is still shown.
- **A critical toast stays.** Raised through `toast()`, a `critical` toast waits to be
  dismissed: it says something failed or was stopped, and is often the only place that is
  said. The one exception is a blocked Submit, whose toasts time out because the errors
  under the fields stay (decided 17 November 2026). Every other tone times out after
  `DEFAULT_TOAST_DURATION`.
- **Timing is optional.** A toast with a `duration` dismisses itself when its bar runs
  out; one with `duration: null` stays until the user dismisses it or the page does (a
  route change calls `dismissAll`). The timer pauses while the pointer or focus is on a
  toast, and while the tab is in the background (see *Auto-dismiss and WCAG 2.2.1*).

## The timer bar

The Figma toast draws a **4px bar** along the bottom edge running the
auto-dismiss countdown (design audit, 3 Sep 2026). It appears whenever the
toast is actually timed — so not on a toast carrying an action, unless that toast
was given `MIN_ACTION_TOAST_DURATION` or more.

It is driven by a CSS transition rather than React state, so it stays smooth
without a render per frame: pausing freezes it at its current width, and
resuming spends whatever the timer banked. Hovering therefore *extends* the
toast rather than restarting it, and the bar shows that.

Deliberately **not** `ProgressBar`: that atom is a semantic meter with
`role="progressbar"` and a value to announce. This is decoration for a
countdown the toast already communicates, so it is `aria-hidden` and carries
no value.

## Accessibility

### The live region, and why it is not on the Toast

A toast that appears with no announcement does not exist for a screen reader
user. Getting that right is most of this component.

**The region must already be in the page before the toast is inserted.**
Assistive technology subscribes to live regions when it meets them. A region
that arrives in the same DOM mutation as its first message is announced late, or
not at all — this is the single most common bug in this component's category,
and it is invisible on screen, so it ships.

The design makes it hard to get wrong by putting the role somewhere the caller
cannot reach:

1. **`Toast` has no `role`, no `aria-live`, and no `tabIndex`.** There is
   nothing on the element to set incorrectly, because there is nothing there.
2. **`ToastViewport` owns both regions** and renders them empty from first
   paint. Rendering `<ToastViewport />` with no toasts is not a no-op — putting
   the empty regions in the page is its whole job.
3. **`ToastProvider` renders the viewport itself**, after `children`. Mount the
   provider and the requirement is satisfied by construction.
4. **`useToast()` throws outside a provider**, with a message that says why.
   There is no fallback path that "works" while being silent — the only failure
   mode is a loud one, at development time.

The regions are never hidden while empty, either. `display: none` takes an
element out of the accessibility tree, so an `empty:hidden` on the region would
re-create the exact bug the viewport exists to prevent. Each region is `display: contents`, so it has no box of its own: the toasts are laid out in the one stack, in the order they came. An empty one is
zero pixels tall anyway.

### Two regions: `status` for most of it, `alert` for errors

They are not interchangeable, and using one for everything is wrong in both
directions.

- **`role="status"` — polite — takes `info`, `success` and `warning`.** Polite
  waits for a gap in speech. A "Draft saved" confirmation that cuts a user off
  mid-sentence costs them their place in the page and buys nothing: the save
  already happened, and nothing about it is urgent.
- **`role="alert"` — assertive — takes `critical` only.** Assertive interrupts
  whatever is being read, immediately. That is only worth its cost when carrying
  on would waste the user's work: a failed save, a dropped connection, an upload
  that did not finish. Route ordinary confirmations here and users learn to tune
  the region out, which costs you the one case that mattered.

Both regions carry an explicit **`aria-atomic="false"`**. This matters more than
it looks: `status` and `alert` both *imply* `aria-atomic="true"`, so with three
toasts on screen the default behaviour is to re-read all three every time a
fourth arrives. They also carry `aria-relevant="additions"` — a toast leaving is
not news.

The cost of splitting: a mixed batch of toasts is not in strict arrival order on
screen, because errors are in a different container. That is the right trade —
correct assertiveness is worth more than the ordering of a batch that rarely
happens.

### Shown, not announced: `announce: false`

A toast raised with `announce: false` goes into **neither** region. It lands in a
third stack after them, with no role and no `aria-live`. It looks like any other
toast, a screen reader still reaches it when reading the page, and its close
control works the same. It is just not read out when it arrives.

It exists for one reason: **Say it once**. When a toast repeats a message that
is already announced somewhere else, announcing the toast too makes a screen
reader user hear the same problem twice. The case in VCP is the blocked Submit
above, where each `Field` error announces itself. The stack is only rendered
while it holds a toast; it has no announcement to set up in advance, so unlike
the regions it does not need to be in the page first.

### Auto-dismiss and WCAG 2.2.1

Content that disappears on a timer fails **2.2.1 Timing Adjustable** unless the
user can pause, extend, or dismiss it. All three are satisfied:

- **Dismiss.** `onDismiss` renders a real close control — a 40 square target, keyboard
  reachable, with a name that says what it closes.
- **Pause, on hover.** The pointer entering the toast stops the countdown.
- **Pause, on focus.** Focus landing anywhere *inside* the toast stops it too.
  This is not the same requirement as hover: a keyboard or switch user never
  hovers anything, and a hover-only pause leaves them racing the clock.
- **Pause, on a hidden tab.** A countdown that runs while the tab is in the
  background is a toast that was never really shown.
- **Extend.** Resuming spends *what was left* rather than restarting, so
  hovering banks time instead of resetting it.
- **A Toast with an action does not auto-dismiss on a short timer.** The component
  ignores any `duration` under `MIN_ACTION_TOAST_DURATION` (15 seconds) once
  `actionLabel` is present. Making someone catch a "Retry" button within six seconds
  is not an accessible control. At 15 seconds or more, with the pause on hover and
  focus, the extend, and the dismiss control above, it is: that is the "Undo" above.

**Timing guidance.** `DEFAULT_TOAST_DURATION` is 6000ms. Five seconds is the
usual floor; this adds a second because VCP toasts tend to carry a sentence
rather than a word. Above roughly twenty words, or for anything a user might
want to re-read, pass `duration={null}` and let them close it. Under about four
seconds nobody finishes reading — do not go there to make a demo feel snappier.

### Focus is never moved to a toast

Nothing in this component calls `focus()`, and the toast is not in the tab order
itself. Moving focus to a toast would rip the caret out of whatever the user was
typing, for a message they did not ask for and are not required to answer — and
when the toast auto-dismisses, focus would then have nowhere to return to. That
is a worse failure than not being noticed.

Instead, the viewport is rendered **after** `children` in the DOM, so a keyboard
user reaches the close button by tabbing past the page content — they choose to
go there. The announcement is the live region's job, not focus's.

### Tone is never colour alone

The card is neutral; the tone is a small bright glyph and the timer bar, and both
sit below 3:1 against the card for two tones (see *The glyph and the bar* below).
So nothing about the tone rests on colour:

- **The glyphs are four different shapes** — `info-fill` (circle-i),
  `check-circle-fill`, `warning-circle-fill` (circle-exclamation, for warning)
  and `warning-fill` (triangle, for critical) — which survive greyscale, a colour vision
  deficiency, and a screenshot.
- **Each glyph carries the tone as its accessible name**, so the tone survives
  into the announcement as a word: *"Error, Save failed, we could not reach the
  server"*. Override with `toneLabel` to localise; never set it to `''`.
- **The text always says what happened.** `<Toast tone="critical" />` with no
  title is a red rectangle that means nothing to anyone.

## Tokens

The card is neutral, as Figma draws it: `surface.elevated` with a
`stroke.subtle` border. Text on it:

| Part | Token | Light | Dark |
|---|---|---|---|
| Title | `text.primary` on `surface.elevated` | 20.17:1 | 14.63:1 |
| Message | `text.secondary` on `surface.elevated` | 10.35:1 | 11.87:1 |

### The glyph and the bar

The tone lives in two places, both the accent's own bright colour,
`accent.<tone>.outline.border.default`, as Figma draws it:

| Tone | Light, on white | Dark, on `surface.elevated` |
|---|---|---|
| `info` | 3.76:1 | 2.79:1 |
| `success` | **2.22:1** | 4.54:1 |
| `warning` | 4.93:1 | 4.98:1 |
| `critical` | 3.81:1 | 3.07:1 |

**Several of these are below 3:1, and that is a deliberate exception, signed off by
design (October 2026).** It is a weaker case than `Banner`'s: there the tint also
marks the tone, whereas on a white card the glyph and the bar are the only visual
carriers. What still holds: the title says what happened, the glyph's shape differs
per tone, and the tone is announced as a word. The timer bar is `aria-hidden` and
shows a countdown that the toast already communicates by dismissing. If the family
ever gets a stronger border step, both should move to it.

### The controls

- **Action** is the standard `Button`, `secondary`, `sm` — Figma's outlined blue
  "Action" — on a white card, exactly where that variant is tuned to sit. No
  tone recolouring any more.
- **Dismiss** is a neutral `IconButton`: `text.primary`, hover
  `surface.neutral.faint`, pressed `surface.neutral.subtle`. It has the Banner's
  size and placement (`md`, 40 square, pulled into the card's padding so the glyph
  sits where Figma puts it) but not its colour: the Banner's dismiss is tonal
  because it sits on a tint, and a Toast's card is white, so this one is neutral.
- **Focus ring.** `stroke.focused` on the white card; the same ring every other
  control uses.

### Everything else

| Part | Token | Utility |
|---|---|---|
| Radius | `shape.radius.md` (8, the Banner's) | `rounded-md` |
| Border width | `borderWidth.default` | `border` |
| Surface | `surface.elevated` | `bg-surface-elevated` |
| Border | `stroke.subtle` | `border-stroke-subtle` |
| Elevation | `shape.shadow.menu` | `shadow-menu` — the visual difference from a Banner. Figma stacks two softer shadows no token matches; this is the closest |
| Title | `type.body-sm-semibold` — 14/20 | `text-body-sm-semibold text-text-primary` |
| Message | `type.body-sm-medium` — 14/20 | `text-body-sm-medium text-text-secondary` |
| Padding | Tailwind numeric scale | `p-4` (16) |
| Row alignment | — | `items-start` with a title and a message (the controls sit on the first line, as in Figma); `items-center` with only one, so a one-line toast has the glyph, text, action and X on one midline |
| Gap, glyph / text / action / close | Tailwind numeric scale | `gap-2` (8), the Banner's |
| Gap, text to action | Tailwind numeric scale | 16: `gap-2` plus `ml-2` on the action, so the button does not crowd the message |
| Gap, title to message | — | none |
| Width | Tailwind container scale | `w-fit max-w-sm` — hugs its content, and `w-full` below 640 (a phone). The viewport packs the stack to its anchored edge (`items-end`, or `items-center` for the centred positions) so mixed widths line up. Figma's 420 is not used |
| Offset from the screen's edges | Tailwind numeric scale | 24 (`p-6`) from the top and the right, as Figma draws it; 16 (`p-4`) below 640, to leave a phone's toast room |
| Glyph and bar colour | `accent.<tone>.outline.border.default` | `text-accent-<tone>-outline-border-default` |

Dark comes for free: every colour above is a semantic token that
`tokens/semantic/color.dark.json` overrides under `.dark`.

### Token gaps

- **`accent.<tone>.outline.border.default` is below 3:1 on a white card** for
  `success` and `warning` (and `info` in dark). Fine for a redundant glyph, not
  for anything that must be seen on its own. See *The glyph and the bar*.
- **No two-layer toast shadow.** Figma draws `0 1 3` and `0 4 8 +3`, both 10%
  black. The shadow tokens are single layers, so `shadow-menu` stands in.
- **No motion or timing tokens.** `DEFAULT_TOAST_DURATION` is a TypeScript
  constant. Auto-dismiss timing is a design decision like any other and belongs
  in `tokens/` — `motion.duration.*`, or a `timing.notification.*` group.
- **No z-index token.** The viewport uses Tailwind's `z-50`. Once Modal and
  Popover land, the stacking order between them is a system-level decision and
  wants an `elevation.z.*` scale rather than three components guessing.
- **`shape.shadow.*` has no dark-theme override.** `shadow-menu` is tuned for a
  light page and is used unchanged in dark, where a shadow does much less work.
- **No 13/400 in the type ramp.** The export set the body at 13px 400; the ramp
  offers `body-sm` (12/400) and `label-md` (13/500, wrong weight). The body uses
  `body-md` (14/400), one pixel large, rather than change weight.

## Deviations from the Claude Design export

- **`style` is gone.** The export positioned and coloured itself with inline
  styles; every value is a class here, and the numbers that varied became props.
- **The dark saturated fills are gone.** The export painted white on
  `rgb(14,10,73)` / `rgb(185,28,28)` and so on. Those were single-theme colours
  with no dark counterpart. Toast is now Figma's neutral card, which flips with
  the theme on its own. (It was a tonal card between 3 Sep and October 2026.)
- **`opacity: .9` on the body is gone.** It reduced contrast for a hierarchy the
  type ramp already provides through weight.
- **`role="status"` moved off the element** onto the viewport — see above. The
  export put it on the toast itself, and also used it for errors.
- **`action: ReactNode` became `actionLabel` + `onAction`.** Rendering the
  button here keeps its size and variant fixed to the design.
- **`aria-label="Dismiss"` became a name that says what it dismisses**, derived
  from the title.
- **The bare `<button>` with a `✕` character became an `IconButton`** — 40
  target, focus ring, required name, real glyph.
- Raw values mapped to tokens: radius 10 → `rounded-md` (8); the hand-rolled
  `boxShadow` → `shape.shadow.menu`; padding `12px 14px` → `p-4` (Figma's 16); gap 12
  → `gap-2`; `minWidth 320` / `maxWidth 440` →
  `max-w-sm` (384).

## Don't

- Don't hardcode colors or spacing. `className="bg-[#dbeafe]"` is a bug — add a token instead.
- **Don't render `<Toast>` outside a `ToastViewport`.** It will look perfect and
  announce nothing. The stories that do it are showing the presentation, not the
  pattern.
- **Don't put `role="status"` or `aria-live` on a Toast.** The region has to
  pre-exist the message; a role on the inserted element is the bug this
  component is shaped to avoid.
- **Don't use `alert`/assertive for confirmations.** Interrupting someone to
  tell them a save worked trains them to ignore the one interruption that
  mattered.
- **Don't put a short timer on a toast that carries an action.** The component
  will ignore it, and the reason is worth knowing: a control on a short timer is
  not a control. Use `MIN_ACTION_TOAST_DURATION` or more, or none.
- **Don't move focus to a toast**, and don't make the toast itself focusable.
- **Don't use `announce: false` on a toast that is the only place its message
  lives.** A screen reader user would never hear it. It is for a toast that
  repeats something already announced, like a field error.
- Don't put anything in a Toast that the user must not miss. It is transient by
  definition — use a `Banner`, or a `Modal` if they must answer. A blocked
  Submit's toasts are allowed only because each one repeats a field error that
  stays (see *The one exception: a blocked Submit*).
- Don't queue five toasts for one action. Say the one thing that happened. The
  one exception is a blocked Submit, which shows a toast per problem.
- Don't set the type with `font-medium text-sm` or similar. Size and weight come
  as a unit from the ramp.
- Don't reach for `duration` under about four seconds. Nobody finishes reading.
- Don't put a form, a link list, or two actions in a Toast. If it needs that
  much interaction it is not transient.
