# Modal

A centred dialog over a dimmed backdrop: a title, a body, and a footer for
actions. It renders through a portal to `document.body`, takes the whole screen's
attention, and does not give it back until the user answers.

A Modal is the most disruptive thing in the system. It stops the task the user
was doing, it hides the page behind it from assistive tech, and it holds the
keyboard until it is dismissed. Reach for it last, not first.

## Composed of

| Piece | Tier |
|---|---|
| `Button` | atom |
| `IconButton` | atom |

Generated from the real imports — `npm test` fails if this list drifts.

## Footer buttons: `ModalCancel` and `ModalConfirm`

A dialog's footer buttons are **`md` (40 high)**, and they take their colour from the dialog's `tone`, so nobody has to remember either:

| Button | Default tone | `critical` tone |
|---|---|---|
| **`ModalCancel`** (calls `onClose` unless given an `onClick`; `children` default "Cancel") | `secondary` | the grey `neutral` |
| **`ModalConfirm`** (the answer; takes `type`, `form`, `loading`, `disabled`, `onClick`) | `primary` | the red `critical-primary` |

The `actions` row is these two buttons. A hand-built `footer` uses them too: `<ModalCancel /><ModalConfirm onClick={…}>Delete claim</ModalConfirm>`. **A grey Cancel goes beside a red answer** — a blue-outlined Cancel next to a red button is two competing colours. Extra buttons (a third action, a tertiary Cancel the design draws) can stay plain `Button`s at the
default size. Buttons inside the *body* of a dialog (not the footer) are not affected.

## While it saves: `busy`

**Nothing closes a dialog while it saves.** While `busy`, Escape, the ✕ and a backdrop click do nothing, `ModalCancel` is disabled, and the ✕ is disabled. A save can't be abandoned halfway with its result landing on a closed dialog. Focus stays where it was: on the saving button, which keeps focus while it loads (see `Button`'s `loading`). A backdrop click doesn't blur it either.

- **It turns on by itself** while the footer's `ModalConfirm` (or `actions.confirm`) is `loading`. Most dialogs need nothing more.
- **When the saving button is a plain `Button`** (a tertiary Cancel and two answers, or buttons in the body), pass `busy={loading}` yourself, and give any hand-built Cancel `disabled={loading}`.
- `busy={false}` opts out. Leave it for a dialog that really can be walked away from mid-request.

The `Saving` story is the test: once Publish is loading, Escape and a backdrop click leave the dialog open with focus on Publish, Cancel and ✕ are disabled, and when the save finishes Escape closes it again.

## The critical tone
## The critical tone

A dialog whose answer destroys something takes `tone="critical"`. Its buttons are the system's
critical pair — a **neutral** (grey outline) Cancel and a **critical** (red) answer — rather than
the default `secondary` (blue outline) + `primary`. Two reasons for neutral: an outlined *brand*
button beside a red one is two competing colours and reads as a second call to action, and
Cancel is the way out, so it should be the quietest button. (Design note, Nov 2026: Figma's
delete-domain modal draws a plain dark-text Cancel; we use the system's neutral outline.)

`critical` also defaults the dialog to `role="alertdialog"`, with no ✕ and no backdrop click,
so a stray click cannot answer it. Existing destructive dialogs that hand-build a `footer`
(`ConfirmDeleteAVModal`, the reject dialogs) can move to `actions` when next touched.

## When to use

| | Modal | Popover | Toast |
|---|---|---|---|
| **Interrupts the task?** | Yes — the page stops | No — the page carries on | No |
| **Keyboard** | Trapped inside until closed | Focus moves in, Escape returns it, Tab leaves | Never takes focus |
| **Background** | Inert and scroll-locked | Live and scrollable | Live |
| **Anchored to** | The viewport, centred | The control that opened it | A screen corner |
| **Use for** | A decision that must be made now; a destructive confirmation; a short form that must be finished or abandoned | Extra detail, a filter, a menu, a picker — anything the user can walk away from | The outcome of something that already happened |
| **Don't use for** | Anything the user could reasonably ignore; anything longer than a screenful of form; nested flows | A decision with consequences | Anything needing a response |

Rules of thumb:

- **If the user can ignore it, it is not a Modal.** Confirmation of a *reversible*
  action belongs in a Toast with an undo, not in a dialog nobody reads.
- **If it has more than one step, it is a page.** Wizards, long forms and anything
  with its own navigation outgrow a dialog — the trap and the scroll lock start
  working against the user.
- **Never stack modals.** A dialog opened from a dialog means the first one asked
  the wrong question. The component survives it (the lock is counted and the
  inertness nests), but the interaction does not.


**`size="full"`** takes the whole viewport (no margin, corners or shadow), for a viewer that is the page while it is open: `AttachmentViewer`. Pair it with `showClose={false}` and draw your own header.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `open` | `boolean` | — | **Required.** Nothing is portalled while `false`. You own this state; the dialog never closes itself |
| `onClose` | `() => void` | — | **Required.** Fires on Escape (once no popup inside is open — see [Escape and the popups inside](#escape-and-the-popups-inside)), on the close button, and on a backdrop click when `dismissible` |
| `title` | `ReactNode` | — | Rendered as a real `<h2>` and wired to `aria-labelledby`. One of the three naming props |
| `aria-labelledby` | `string` | — | Name it by a heading **you** render in the body — the alert layout. One of the three |
| `aria-label` | `string` | — | The accessible name when there is no visible heading at all. One of the three |
| `description` | `ReactNode` | — | Caption under the title (`caption-md-medium`, 500), wired to `aria-describedby`. **With a caption the header has 16 below it** (8 without), so content never sits close against it. Left out, `false` or blank, nothing renders for it |
| `footer` | `ReactNode` | — | Right-aligned action row at the bottom of the sheet. Usually two `Button`s. Left out, `false` or blank, no footer renders |
| `size` | `sm \| md \| lg \| xl \| 2xl \| full` | `md` | Max width: 384 / 512 / 640 / 800 / 1360. `2xl` is only for a body that is a wide grid of its own, such as `ViewCyclesModal`'s year of months |
| `actions` | `{ cancelLabel?, confirm: { label, onClick?, type?, form?, loading?, disabled? } }` | — | The standard action row: Cancel (calls `onClose`) and the one answer. `secondary` + `primary`, or `neutral` + `critical-primary` in the critical tone. Ignored when `footer` is set |
| `tone` | `default \| critical` | `default` | `critical`: the answer destroys something. Swaps `actions` to grey Cancel + red answer, and defaults `role="alertdialog"`, `showClose={false}`, `dismissible={false}` (each overridable) |
| `role` | `dialog \| alertdialog` | `dialog` | `alertdialog` for a destructive confirmation. Give it a `description` |
| `dismissible` | `boolean` | `true` | `false` stops a backdrop click closing it. **Escape still works** — see Accessibility |
| `showClose` | `boolean` | `true` | The icon-only close button in the header |
| `busy` | `boolean` | while `ModalConfirm` is `loading` | Saving: nothing closes the dialog (Escape, ✕, backdrop, `ModalCancel`). See "While it saves" |
| `closeLabel` | `string` | `'Close'` | Accessible name for that button |
| `initialFocusRef` | `RefObject<HTMLElement \| null>` | — | Where focus goes on open. Defaults to the panel |
| `returnFocusRef` | `RefObject<HTMLElement \| null>` | — | Where focus goes on close. Defaults to whatever had it when it opened, or, when nothing had (it opened on load), the page's heading |
| `className` | `string` | — | Merged onto the **panel** |
| `bodyClassName` | `string` | — | Merged onto the **scrolling body wrapper** |
| `children` | `ReactNode` | — | The body |
| `ref` | `Ref<HTMLDivElement>` | — | Points at the panel — the element with `role="dialog"` |

Everything else (`id`, `data-*`, …) is forwarded to the panel.

`title` and `aria-label` are a union in the type system: pass one or the other
and TypeScript is happy, pass neither and it is a compile error. There is no
unnamed Modal. `role`, `aria-modal` and `aria-labelledby` are removed from the
prop type so they cannot be overwritten by accident.

There is no `style` and no `width`. See [Deviations](#deviations-from-the-claude-design-export).

## Anatomy

```
<div>                           backdrop — fixed inset-0 · z-50 · surface.overlay · p-6 · grid place-items-center
  <div role="dialog">           surface.elevated · shadow.modal · radius.md · max-h-full · size max-width
    <header>                    px-6 pt-5 pb-2 — only when there is heading text or a close button
      <h2>                      type.title-md-semibold · text.primary         → aria-labelledby
      <p>                       type.caption-md-regular · text.tertiary            → aria-describedby
      IconButton                icon "x" · md (40 target) · round (the IconButton default) · text.primary · pulled into the padding
    <div>                       px-6 · pt-1 (pt-5 with no header) · pb-1 with a footer (room for the focus ring), pb-5 without · overflow-y-auto · tabindex 0 while it scrolls
    <footer>                    px-6 pt-4 pb-5 · justify-end gap-3 — no surface, no divider
```

## Tokens

| Part | Token | Utility |
|---|---|---|
| Backdrop scrim | `surface.overlay` | `bg-surface-overlay` |
| Panel surface | `surface.elevated` | `bg-surface-elevated` |
| Elevation | `shadow.modal` | `shadow-modal` |
| Radius | `radius.md` | `rounded-md` |
| Title type | `type.title-md-semibold` | `text-title-md-semibold` |
| Title colour | `text.primary` | `text-text-primary` |
| Description type | `type.caption-md-regular` | `text-caption-md-regular` |
| Description colour | `text.tertiary` | `text-text-tertiary` |
| Body colour | `text.secondary` | `text-text-secondary` |
| Footer surface | none — the panel's `surface.elevated` carries through | — |
| Close button | `text.primary`, hover `surface.neutral.faint` | `text-text-primary hover:bg-surface-neutral-faint` |
| Focus ring | `stroke.focused` | `focus-visible:outline-stroke-focused` |
| Font | `font.family.sans` | `font-sans` |

Spacing rides Tailwind's numeric scale, as the system requires: `p-6` (24) around
the backdrop, `px-6` (24) through the panel, `pt-5`/`py-5` (20) at the header and
body, `pt-4`/`pb-5` in the footer, `gap-3` (12) between footer actions. Never
`gap-sm` or `mb-xs` — those emit nothing here.

**The gap under the header is one fixed 12**, whether or not there is a subtitle and whatever the body opens with (text, a field, a selectable card). It is split so it survives scrolling: the header keeps 8 (`pb-2`) and the body's own top padding is 4 (`pt-1`), which also leaves room for a focus ring on a first field. Padding inside a scrolling box scrolls away, so a gap made only of body padding let long content slide up against the subtitle.

**The footer owns the space above its own buttons**, and the body keeps only
4px of bottom padding when there is a footer (the footer's top is 16 to make
up the 20). Those 4px are not spacing: a focus ring is a 2px outline offset by
2, so it reaches 4px past the last field, and a scrolling box clips anything
beyond its padding edge. Without them the last field's ring was cut off. That is not
only tidiness: a bottom padding inside a scrolling box scrolls away with the
content, so on a long dialog the last line ended up hard against the buttons
while a short one had a comfortable gap. Now it is the same 20 above and 20
below the buttons either way.

Widths are on that same numeric scale — `max-w-96`, `max-w-128`, `max-w-160`,
`max-w-200` — because the system has no width or size token family. See
[Token gaps](#token-gaps).

The dark theme comes for free: every colour above is a semantic token that
`tokens/semantic/color.dark.json` overrides under `.dark`. **One caveat specific
to this component:** the dialog is portalled to `document.body`, so the `.dark`
class has to be on `<html>` or `<body>`. A `.dark` wrapper `div` inside the page
themes the page but not the dialog, because the dialog is no longer inside it.

### Contrast

| | Light | Dark |
|---|---|---|
| Title — `text.primary` on the panel | 20.17:1 | 14.63:1 |
| Body — `text.secondary` on the panel | 10.35:1 | 11.87:1 |
| Description — `text.tertiary` on the panel | 7.58:1 | 9.85:1 |
| Footer text on the panel | 10.35:1 | 11.87:1 |

All clear 4.5:1 comfortably.

**The footer has no surface and no divider** (changed 11 September 2026 — it
had both: a `surface.canvas` band above a `stroke.default` rule). The dialog
is one uninterrupted sheet, and whitespace sets the actions apart from the
content, exactly as it already did between the header and the body.

Nothing is lost against WCAG 1.4.11 by removing them. Neither the band nor
the rule was a UI component boundary: they carried no state and identified no
control, which is why the old note had to argue they were decorative in the
first place. What the user must be able to perceive is the **buttons**, and
those carry their own contrast — a filled primary at 6.44:1 and a secondary
whose border is `stroke.brand` — independently of anything behind them.


## Accessibility

This is the whole component. A dialog that gets the focus contract wrong either
seals a keyboard user in with no way out, or leaves them stranded on a page they
can no longer see. Every clause below is implemented, not aspirational.

### The dialog announces itself

- **`role="dialog"` and `aria-modal="true"`** on the panel. `aria-modal` is what
  tells a screen reader that everything outside is off limits, which is why the
  DOM-level inertness below has to agree with it.
- **It always has an accessible name**, and there are three ways to give it:
  a **`title`**, which `Modal` renders as the `<h2>` and points at with
  `aria-labelledby`; **`aria-labelledby`** of your own, for a dialog that
  renders its own heading in the body; or **`aria-label`**, for a dialog with
  no visible heading at all. The type system enforces the choice — a dialog
  with no name is the single most common failure in this category, and it is
  not possible to ship one from this component.

  The middle one exists for the **alert layout**: a centred glyph, question and
  consequence, with no header band, which is what `ConfirmDeleteAVModal` draws.
  Before 11 September 2026 such a dialog had to repeat its heading as an
  `aria-label`, because `Modal` refused `aria-labelledby` outright. Pointing at
  the real heading is better: the announced name *is* the visible question, so
  the two cannot drift at all.
- **`description` becomes `aria-describedby`.** For `role="alertdialog"` this is
  what makes the consequence part of the initial announcement, so a destructive
  confirmation should always have one.

### The focus contract

**On open — focus moves into the dialog, and the trigger is remembered.**
Focus lands on **the panel itself** (`tabIndex={-1}`), not on the first focusable
element. That is deliberate:

- The first focusable element is usually the close button, or — worse — the
  primary action. Landing on "Delete" means one stray Enter destroys something.
  From the panel, the first Tab is Cancel and the dangerous button is two stops
  away.
- Focusing the panel puts the screen reader's cursor at the top of the dialog, so
  the name, the description and then the content are read in order. Focusing a
  button inside jumps straight to that button and the user has to navigate
  backwards to find out what they are answering.
- The panel carries `focus:outline-none` because it is reachable only
  programmatically, never by Tab; a ring on an inert container is noise. Every
  control inside keeps its own `focus-visible` ring.

Override it with `initialFocusRef` when the dialog has exactly one obvious job —
a form whose first field the user will certainly type into. The `WithForm` story
does this. Never point it at a destructive action.

**While open — focus is trapped, and it wraps both ways.**
Tab from the last focusable element wraps to the first; Shift+Tab from the first
wraps to the last; Shift+Tab from the panel itself wraps to the last, because the
panel's "previous" is outside the dialog. The tabbable list is recomputed on
every Tab, so content that appears while the dialog is open is trapped too, and
it accounts for the awkward cases: disabled controls, `hidden`, zero-size and
`aria-hidden` elements are excluded, and a radio group counts as one stop rather
than one per radio. If a dialog somehow contains nothing focusable, Tab keeps
focus on the panel rather than letting it escape.

The Tab handler is bound to `document` in the capture phase, not to the panel. A
listener on the panel never fires once focus has left the panel — which is
precisely the moment a trap has to work. Escape is handled the opposite way, last
rather than first — see [Escape and the popups inside](#escape-and-the-popups-inside).

**A dialog inside a dialog: only the innermost one answers the keyboard.**
Every open dialog is on a module-level stack, and a dialog that is not on top
stands down. Without that, both dialogs listen on the same node and the
*outer* one — registered first — answered for both: Escape closed the
outer dialog and left the inner one orphaned over a page that was no longer
inert, and Tab died on the outer trap's `preventDefault`, because its own panel
is inert by then so it found nothing to focus and blocked the event for
everyone. Fixed 11 September 2026, with the `NestedDialog` story as the
regression test. The review flow is the design that needs it: a review dialog
that opens a rejection dialog on top of itself.

**Escape always closes it — including when `dismissible={false}` — except while it saves (`busy`).**
`dismissible` guards against a *stray click* on the backdrop, which is the
accidental gesture. Escape is deliberate, it is what WAI-ARIA requires of every
dialog, and taking it away is how keyboard users get sealed in. If a decision is
so important that Escape must not dismiss it, it is not a dialog — it is a page.
The one pause is `busy`: while a save is in flight Escape is used up and the
dialog stays, so the result never lands on a closed dialog. It works again the
moment the save finishes.
A popup open inside the dialog takes the first Escape, but the second one still
closes it — see the next section.

**On close — the background comes back, then focus returns to the trigger.**
Whatever had focus when the dialog opened is remembered and refocused, so the
user resumes exactly where they left off. Restoring focus matters as much as
trapping it: a dialog that closes and drops focus on `<body>` sends a screen
reader user back to the top of the page with no idea what happened. Order
matters, and the cleanup does it in this order: the trap is unbound, the scroll
lock is released, the background stops being inert, and only then is the trigger
focused — a trigger inside an inert subtree cannot take focus. If the trigger has
since unmounted, pass `returnFocusRef` to name a replacement.

**When nothing had focus, the page's heading stands in for the trigger.** A popup
that opens by itself on page load (the release notes, `ChangeLogModal`) has no
trigger: focus was on `<body>`. Then the dialog remembers the page's `h1` inside
`main` — `PageTitle`'s, which takes `tabIndex={-1}` so it can hold focus without
joining the Tab order — and focus lands on the page's name when it closes. On a
page with no heading in `main`, focus stays where it was; pass `returnFocusRef`
there.

### Escape and the popups inside

**The innermost open thing closes first.** With a select panel, a suggestion
list, a `Popover` or a `Menu` open inside the dialog, the first Escape closes
that popup and the dialog stays. Only an Escape that nothing inside used closes
the dialog. Until 29 October 2026 the dialog closed on the first Escape and took
the popup with it: a user who only meant to close a list lost the whole dialog.
The `EscapeClosesPopupFirst` story is the regression test.

**How: the dialog listens last, and a used Escape is marked with
`preventDefault()`.** The dialog's Escape listener sits on `window` in the
bubble phase — the last stop an event makes — so every field, popup and
document-level listener inside the dialog hears the key first. That is the
opposite of the Tab trap, which has to run first. The contract for anything
that opens a popup:

1. **When your popup is open and Escape closes it, call
   `event.preventDefault()`.** That marks the key as used, and the dialog
   skips a used Escape.
2. **When your popup is closed, leave the event alone.** Then the Escape is
   the dialog's.
3. **Skip an Escape that is already `defaultPrevented`.** Something nested
   inside your popup used it.

It works the same whether you handle the key on the element in React or with a
listener on `document`:

```tsx
onKeyDown={(event) => {
  if (event.key === 'Escape' && open && !event.defaultPrevented) {
    event.preventDefault();
    close();
  }
}}
```

`stopPropagation()` is not the signal. It does keep the key from the dialog,
but it also hides it from every other listener on the way out, and it cannot
stop another listener on the same node, so nothing else can tell the key was
used. Call `preventDefault()` whether or not you also stop propagation.

On `main` today, `Popover` (and so `Menu`, which is built on it) and
`InlineEdit` follow the contract. `Tooltip` stops propagation when the Escape
came from its own trigger, which keeps that key from the dialog too.

**Why not something else.**

| Option | Why not |
|---|---|
| Close the dialog unless focus is inside an open popup | A `Popover` keeps focus on its trigger by default, a combobox keeps it in its input, and a popup's Escape works wherever it is pressed. Focus is not a reliable sign that a popup is open |
| A registry of open popups the dialog checks | Every popup would have to import from `Modal`, and an atom cannot import a component — imports only flow downward. `preventDefault()` is a signal every DOM event already carries |
| Keep the dialog first and have popups `stopPropagation()` | A capture listener on `document` runs before anything inside it can stop the event, so this is what failed |

### The background

- **Inert, via the `inert` attribute.** Every direct child of `<body>` except the
  dialog's own portal gets `inert` while it is open. One other child is left alone:
  a layer drawn above the backdrop and marked `data-vcp-above-modal` (`aboveModal`,
  see [A layer above the dialog](#a-layer-above-the-dialog-abovemodal)): the toast stack, or an app's own. A toast raised while the dialog stays open sits
  above the scrim, and inert, a click on its ✕ would fall through to the backdrop and
  close the dialog. The keyboard still stays in the dialog. Per spec an inert subtree is
  removed from the accessibility tree *and* from the focus order, so one attribute
  does both jobs and it cannot fall out of step with `aria-modal`.
  `aria-hidden="true"` was **not** used alongside it: `aria-hidden` leaves the
  content tabbable, and the combination trips axe's `aria-hidden-focus` rule the
  moment the background contains a focusable element — which it always does,
  because the trigger is out there. Where `inert` is unsupported (Safari before
  15.5) the component falls back to `aria-hidden` and the focus trap is what keeps
  the keyboard in.
  Each dialog records exactly which nodes *it* changed and restores their previous
  values, so a second dialog opening does not un-hide what the first one hid.
  **An outer dialog's portal is background too**, so a nested dialog makes it
  inert and its own backdrop dims it — which is how the review flow draws it.
- **Scroll-locked without a layout shift.** `overflow: hidden` on `<body>`, plus
  the scrollbar's width given straight back as `padding-right`, so nothing on the
  page jumps sideways when the scrollbar disappears. The page's scroll *position*
  is untouched — the content behind stays exactly where the user left it. The lock
  is counted at module level: opening a second dialog while the first is still
  unmounting (which React does routinely in StrictMode) increments rather than
  re-captures, and the original inline styles are restored only when the last
  dialog closes.
- **A scrolling body is keyboard-operable.** When the body overflows it becomes a
  tab stop so it can be scrolled with the arrow keys, which WCAG 2.1.1 requires of
  any scrollable region without focusable content. When it does not overflow it
  stays out of the tab order rather than adding a stop that does nothing.

### Proved by tests, not by this document

Six `play` stories run in a real browser under `npm test` and assert the
clauses above rather than describing them:

| Story | What it proves |
|---|---|
| `OpensTrapsAndCloses` | `aria-modal`, the name pointing at the visible heading, focus landing on the panel, Tab wrapping off the end, Shift+Tab wrapping off the front, Escape closing, focus returning to the trigger |
| `BackgroundIsInert` | The page carries `inert` while open and loses it on close; the dialog's own portal never gets it |
| `BackdropClickCloses` | A click on the backdrop closes it, and a press that starts on the panel and ends on the backdrop does not |
| `NotDismissible` | `dismissible={false}` survives a backdrop click and puts focus back on the panel, Escape still closes, there is no close button, and the first Tab is Cancel rather than Delete |
| `Saving` | While the answer loads, Escape and a backdrop click leave the dialog open with focus on the loading button, Cancel and ✕ are disabled, and once it finishes Escape closes it |
| `NestedDialog` | With a dialog open over a dialog, the outer one is inert, Tab cycles in the inner one, and Escape closes the inner one first, then the outer |
| `EscapeClosesPopupFirst` | With a `Popover` open inside the dialog, the first Escape closes the popover, returns focus to its trigger and leaves the dialog open; the second closes the dialog and returns focus to the dialog's trigger |

**The other stories render already open**, which is the only way the dialog
reaches a Chromatic snapshot or an axe check. Until 11 September 2026 every
story started closed, so visual review and the automated accessibility check
had been looking at a trigger button since the component shipped — none of
the clauses on this page were verified by anything. In the open stories
`open` is fixed, so Escape and backdrop clicks do nothing there; the trigger
stories are where the behaviour lives.

### The rest

- **Portalled to `document.body`.** No ancestor's `overflow: hidden`,
  `transform` or stacking context can clip the dialog, and the backdrop always
  covers the viewport.
- **SSR-safe.** `document` is never read during render — the portal is created
  after mount — so the component can be imported and rendered on a server.
- **The close button is a real `IconButton`**, whose `label` is a required string,
  so it can never ship unnamed. It is `md` (40×40), not the export's 32, because
  40 is the system's minimum target and this is the primary escape hatch. It is
  **neutral, not brand** (changed 11 September 2026): the ghost variant's
  `action.tertiary` blue made the X compete with the footer's primary button,
  and dismissing is not an action to invite. `text.primary` is 20.17:1 on the
  panel in light and flips to white in dark, so the icon clears 3:1 as a
  meaningful graphic either way. `Toast` and `Banner` recolour theirs the same
  way, by `className`, to match their own tone.
- **Backdrop clicks are click-safe.** The dialog closes only when both the
  pointer-down *and* the click landed on the backdrop, so a text selection that
  starts inside the panel and ends outside it does not throw the dialog away.
  With `dismissible={false}`, a backdrop click puts focus back on the panel rather
  than leaving the user parked on `<body>`.
- **No motion.** The system has no duration or easing tokens, so the dialog
  appears and disappears outright rather than animating with invented values.
  See [Token gaps](#token-gaps).

## Don't

- Don't hardcode colors or spacing. `className="bg-[#ffffff]"` or a `style` prop
  is a bug — add a token instead. `style` and `width` were removed from this API
  for exactly that reason.
- **Don't remove Escape.** `dismissible={false}` is for the backdrop, not the
  keyboard. There is no prop to disable Escape and there should not be.
- **Don't `preventDefault()` an Escape you did not use.** A field that marks
  every Escape as used, open popup or not, seals the dialog shut from the
  keyboard. Mark it only when it closed something.
- **Don't put initial focus on a destructive action.** `initialFocusRef` points at
  the thing the user came to do, never at "Delete".
- **Don't ship a dialog without a name.** The type system will stop you, but do
  not defeat it by passing an empty `title`.
- Don't use `dismissible` (the default) for a destructive confirmation — a stray
  click should not answer a question that deletes something.
- Don't nest or stack modals. If a dialog needs a dialog, the first one asked the
  wrong question.
- Don't put a `.dark` wrapper around the trigger and expect the dialog to follow.
  The dialog is portalled to `<body>`; the theme class belongs on `<html>` or
  `<body>`.
- Don't scroll-lock the page yourself around this component. The lock is counted
  and it will fight you.
- Don't hide the close button *and* the footer. `showClose={false}` is only safe
  when the footer carries an explicit way out.
- Don't use a Modal to report a result. That is a Toast.
- **Don't mark a layer `aboveModal` unless it is drawn above the scrim** (`z-60`). Under it, the layer stays
  clickable behind the dialog.
- Don't put a whole workflow in one. Two steps means a page.

## Deviations from the Claude Design export

| Export | Here | Why |
|---|---|---|
| `style` prop | `className` and `bodyClassName` | Inline styles are how the export smuggled in raw `rgb()`. `npm run lint:tokens` exists to stop that |
| `width={520}` (a raw number) | `size` — `sm \| md \| lg \| xl` (384 / 512 / 640 / 800) | Widths on the numeric spacing scale, not arbitrary pixels. 520 became 512, the nearest step |
| Inline `rgb()` / `var()` fallbacks | Semantic token utilities | Components use semantic tokens only, so dark mode works for free |
| `background: rgba(2,6,23,.45)` on the backdrop | `bg-surface-overlay` | The system has a scrim token, and it flips in dark |
| `boxShadow: 0 24px 64px rgba(2,6,23,.28)` | `shadow-modal` | `shadow.modal` is that shadow, to the offset and blur |
| `borderRadius: 12` | `rounded-md` (8) | The radius scale stops at `md`. Reported, not invented |
| `zIndex: 100` | `z-50` | There is no z-index token; `z-50` is Tailwind's top default layer |
| `font: '600 18px/1.3'` on the title | `text-title-md-semibold` | Type ramp only. 18 is not a step; `title-md-semibold` is 20/28 semibold |
| `font: '400 13px/1.5'` on the description | `text-caption-md-medium` | Same. The caption is `caption-md-medium` (12/16, weight 500) |
| `borderTop: 1px solid stroke.subtle` on the footer | Dropped entirely | The dialog is one sheet; whitespace separates the actions (11 Sep 2026) |
| `gap: 10` in the footer | `gap-3` (12) | 10 is not on the scale |
| Hand-rolled 32px close `<button>` | The real `IconButton`, `md` | 40 is the system's minimum target, and `IconButton` makes the name mandatory |
| Renders nothing but a `<div role="dialog">` in place | Portal to `document.body` | So no ancestor's `overflow: hidden` clips it and the backdrop covers the viewport |
| `open` defaults to `true` | `open` is required | A dialog that renders by default is a dialog someone forgets to control |
| `React.createElement` at runtime, `document` read on render | JSX, portal created after mount | SSR-safe |
| No accessible name, no focus management, no scroll lock, no inertness, no Escape, no backdrop dismissal | All of the above | The reason this component exists — see [Accessibility](#accessibility) |
| — | `role`, `dismissible`, `showClose`, `closeLabel`, `initialFocusRef`, `returnFocusRef` | The controls the focus contract needs to be honest about its own exceptions |

## Token gaps

Reported, not invented — nothing new was added to `tokens/` for this component.

1. **No z-index scale.** `z-50` is a Tailwind default, not a VCP token. The
   moment a second overlay exists (a Popover, a Toast, a sticky bar) their
   stacking order will be decided by whoever edits last. A `layer.*` token family
   — `layer.overlay`, `layer.modal`, `layer.toast` — is the fix.
   Until it exists, the order is: backdrop `z-50`, menus and toasts `z-60` (a toast
   raised while a dialog is open sits above its scrim, `docs/toast.md`).
2. **No motion tokens.** There is no `duration.*` or `easing.*`, so the dialog has
   no enter or exit transition rather than one built from invented numbers. A
   modal appearing instantly is the least bad option, but a 150ms fade on the
   scrim and a small scale on the panel is what this should be.
3. **No radius above `md`.** The scale is `sm` (6), `md` (8), `pill`. The export's
   12 has no home, so the panel reuses the button-and-card radius. A `radius.lg`
   would let a large surface read as larger.
4. **No width or size token family.** Dialog widths are a design decision the
   system does not encode, so `size` sits on Tailwind's numeric spacing scale.
   A `size.dialog.{sm,md,lg,xl}` set would make these values reviewable in Figma
   instead of buried in a `cva`.
5. **No 18/1.3 semibold step.** Between `title-sm-semibold` (16px, 24px line-height)
   and `title-md-semibold` (20px, 28px line-height) there is nothing at 18.
   `title-md-semibold` was used unchanged.
6. **`shadow.modal` has no dark override.** A 28%-black shadow on
   `dark.surface.elevated` does almost nothing; in dark the scrim alone separates
   the panel from the page. `shadow.*` has no dark scale at all.
7. **`surface.overlay` is a *light* scrim in the light theme** — slate-200 at 75%,
   which over `surface.canvas` lands around `#e8edf3`. It dims the page much less
   than the export's 45%-black did, so the separation between "in the dialog" and
   "behind the dialog" is carried mostly by the panel's shadow. It is the token the
   system has and it flips correctly in dark, so it was used as-is, but the light
   value is worth a second look.

## Long forms scroll the body, not the panel

Only the **body** scrolls; the header and footer stay put. A checkbox, radio or switch hides its real input with `sr-only` (`position: absolute`), so the body is its containing block (`relative`) and the input
scrolls with it. Were the panel the containing block instead, tabbing to a control that had scrolled out of view would scroll the *panel* and carry the footer up the dialog. The `TallBodyWithCheckboxes` story holds this.

## A layer above the dialog: `aboveModal`

An open dialog makes every other child of `<body>` inert. A layer that has to stay usable *over* a dialog marks its
root with **`aboveModal`** (the attribute `data-vcp-above-modal`, also exported as `ABOVE_MODAL_ATTRIBUTE`) and is left
alone. The toast stack is one. An app's own floating tool can be another: the prototype's reviewer card, whose Next
presses the dialog's buttons for the reviewer.

```tsx
import { aboveModal } from '@vdm-design-team/vcp-design-system';

createPortal(<aside {...aboveModal} className="fixed bottom-4 left-4 z-60">…</aside>, document.body);
```

- **It must be a direct child of `<body>`**, as the dialog's own portal is: the dialog only looks at `<body>`'s
  children. Portal it there.
- **It must be drawn above the scrim**, `z-60` (the dialog is `z-50`, menus share `z-60`). Marked but under the scrim, it
  would stay clickable *behind* the dialog, which is worse than inert.
- **The keyboard still stays in the dialog.** The layer is for the pointer; the dialog's focus trap is unchanged.

The `LayerAboveTheDialog` story holds this: the layer's button works with the dialog open, and the dialog stays open.

