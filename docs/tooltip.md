# Tooltip *(atom)*

A small floating label describing the element it is attached to.

It opens on hover **and on keyboard focus**, wires the trigger to the bubble with
`aria-describedby`, stays visible while the pointer travels onto it, and closes
on Escape. Those four behaviours are the whole component — everything else is a
`div` styled as a small light card.

A tooltip is the most-misused overlay in any design system, and every misuse is
the same one: putting something in it that exists nowhere else. Start with the
"Don't" list.

## Composed of

Nothing from the system — this piece renders its own markup and takes
composition through its props/slots. `npm test` fails if that changes
without this section changing.

## When to use which

| Use | When | Why |
|---|---|---|
| **Inline helper text** (`Field`'s `helper`) | The information is needed *before* the user acts — a format, a constraint, a unit, a rule | It is always visible, on every device, to every user. This is the right answer far more often than a tooltip |
| **`Tooltip`** | A short, secondary label on a control whose meaning is already carried by its own name — a keyboard shortcut, a timestamp, a "why is this disabled" hint on the *wrapper* | Reclaims space for something a user can afford to miss. Nothing more |
| **`Popover`** *(not built yet)* | The content has a link, a button, a form field, or is longer than a couple of lines | A tooltip cannot hold interactive content: it closes on blur, so the user can never reach what is inside it |
| **`Badge` / visible text** | The information distinguishes one row or item from another | If a user has to hover each row to tell them apart, the table is broken |

The test: **if a touch user never saw this, would anything be lost?** If yes, it
is not a tooltip. Put it on the page.

### Tooltip vs Popover, precisely

| | Tooltip | Popover |
|---|---|---|
| Role | `tooltip` | `dialog` |
| Wiring | `aria-describedby` on the trigger | `aria-expanded` / `aria-controls` |
| Opens on | hover **and** focus | click / Enter / Space |
| Contains | text only | anything, including focusable content |
| Focus | never moves | may move into it |
| Closes on | blur, mouse-out, Escape | Escape, outside click, explicit close |

If you find yourself wanting a link in a tooltip, you want a Popover. This system
does not ship one yet — until it does, put the content on the page.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `content` | `ReactNode` | — | **Required.** The description. Text, or light markup for emphasis and line breaks. **Never interactive** |
| `children` | `ReactElement` | — | **Required.** Exactly one element, and it must be focusable. It is cloned to receive `aria-describedby` |
| `placement` | `top \| bottom \| left \| right` | `top` | The side you prefer. It takes the opposite side when this one has no room on screen, and slides along the edge to stay on screen — see below |
| `followPointer` | `boolean` | `false` | Opens under the pointer (horizontally) instead of at the trigger's middle, kept inside the viewport, on the `top` or `bottom` side (flipping to the other one when there is no room). For a trigger much wider than the bubble — a chart bar. It holds still once open so the pointer can reach it; keyboard focus still opens it at the trigger's middle |
| `variant` | `default \| callout` | `default` | `callout`: 2 all round instead of 12 by 8, and a pointer at the trigger on the side the bubble took. For **one small piece that brings its own padding**, a status tag: the Flow card's status (`HandoffFlowJourney`). See below |
| `wide` | `boolean` | `false` | The bubble runs to 384 instead of 256 — for a tooltip that is a short list (each line a row), like the Type column's. Longer text still wraps |
| `openDelay` | `number` (ms) | `300` | Hover only. **Focus is always immediate** |
| `defaultOpen` | `boolean` | `false` | Renders it already open. For Storybook, screenshots and visual regression — not a way to pin one open in product |
| `tooltipId` | `string` | auto (`useId`) | Override the generated id of the bubble. Rarely needed |
| `disabled` | `boolean` | `false` | Off for now: it does not open and does not describe its trigger. For a tooltip that applies only sometimes — the full text of a name, while the name is cut (`TruncatedText`) |
| `describe` | `boolean` | `true` | Wires the trigger to the bubble with `aria-describedby`. Off when the trigger's own name already says the tooltip's words (an icon button labelled "Add reaction", a collapsed sidebar row, `AssigneeWithStatus`), so they are not heard twice. Off, the trigger gets `data-tooltip` instead, so it still knows it has one (`IconButton` drops its native `title` under either). The story tests fail a description that repeats its name (`vcp-description-repeats-name`, `src/lib/story-a11y.ts`) |
| `className` | `string` | — | Merged onto the wrapper `<span>` via `cn()`. This replaces the source component's `style` prop |
| `ref` | `Ref<HTMLSpanElement>` | — | Points at the wrapper `<span>`, not the trigger |

Everything else (`data-*`, `onClick`, …) is forwarded to the wrapper `<span>`.
`onMouseEnter`, `onMouseLeave`, `onFocus` and `onBlur` are called before the
tooltip's own handling, so you can observe them without breaking the component.

There is no `size`, and one `variant` besides the default, which is the same bubble with
its padding taken in and a pointer added. A tooltip has one look; anything else would only
ever be used to make a tooltip look like something it is not.

### The callout

`variant="callout"` (Ali, 7 Dec 2026, Figma VCP Pages - Flows, 05b) holds one small piece
that has its own padding and colour, a `StatusTag` at `sm`, so the bubble only frames it:
2 all round, and a **pointer** at its foot, like a speech bubble, aimed at the trigger.
It is the same tooltip in every other way: hover and focus open it, Escape closes it, the
pointer can move onto it, and it floats above the page.

The pointer is on the side the bubble took (`top` puts it under the bubble), and it aims
at the **trigger's middle**, not the bubble's: when the bubble slides along the screen's
edge, the pointer stays on the trigger, kept 10 clear of the rounded corners. It is a square
turned 45° in the bubble's own surface and edge colour, so the two read as one shape, and
it is hidden from assistive tech. The content is drawn over its inner half, so its tip
never cuts into the tag.

## Positioning — read this before choosing a placement

**There is no positioning library here, but the bubble stays on screen:**

- **It flips when its side has no room.** `placement` is the side you prefer. When
  the bubble does not fit there on screen (a `top` tooltip on a toolbar along the
  top of the page, a `left` one at the left edge) and the opposite side has more
  room, it opens on the opposite side. The side it took is on the positioner as
  `data-side`.
- **It slides along the edge.** Centred on the trigger by default, it moves sideways
  (or up and down, for `left` and `right`) so that none of it is cut off by the
  screen's edge: the long tooltip on a button at the right of a toolbar moves left.
  (Until November 2026 it did neither, so at the top of the screen it was drawn off
  it; the `StaysOnScreen` story is the regression test.)
- **The bubble is in a portal, so no container clips it or scrolls with it.** It is
  drawn `position: fixed` from the trigger's coordinates, in the nearest `.dark`
  ancestor or else at the end of the page. A tooltip in a scrolling list, a table
  cell or a card with clipped corners is not cut off, and it can no longer widen a
  scrolling container (a hidden tooltip on a row's right-hand button used to make
  a list scroll sideways). While it is open it follows the trigger on scroll and
  resize.
- **No arrow.** The gap and the proximity carry the association; a CSS triangle
  would need a background colour set twice and would not survive a theme flip.
- **It avoids the screen's edges, not other floating things.** Two open bubbles,
  or a bubble and a menu, can overlap. Only one tooltip is open at a time in
  practice, so this rarely shows.

## Tokens

| Part | Token | Utility |
|---|---|---|
| Bubble surface | `surface.elevated` | `bg-surface-elevated` |
| Bubble text | `text.primary` | `text-text-primary` |
| Edge | `stroke.default`, 1px | `border border-stroke-default` |
| Type | `type.caption-md-regular` (12/16, 400, Poppins) | `text-caption-md-regular` |
| Radius | `shape.radius.sm` (6) | `rounded-sm` |
| Padding | Tailwind numeric scale | `px-3 py-2` — 12 either side, 8 above and below (Figma draws 8 all round; the sides are widened for an even look). `callout`: `p-0.5`, 2 all round |
| Callout pointer | `surface.elevated`, `stroke.default` on its two outer sides | `size-2 rotate-45 bg-surface-elevated border-stroke-default` — 8 square, centred on the bubble's edge |
| Offset from trigger | Tailwind numeric scale | `pb-2` / `pt-2` / `pr-2` / `pl-2` |
| Max width | Tailwind numeric scale | `max-w-64` |
| Shadow | `shadow.menu` | `shadow-menu` |

It is a light card, as Figma draws a tooltip (a white bubble with `text/primary` 12px text and a
soft shadow), and the same family as `Popover`, `Menu` and `Toast`. It was a dark inverted
bubble — `surface.neutral.stronger` with `text.inverted.primary` — until October 2026: that was
the original export's look, carried over when the component was rebuilt on tokens, and the
figma-audit note ("dark-on-light per the design … consistent with what we ship") was wrong about it.

### Measured contrast

| Theme | Text | Surface | Ratio | AA (4.5:1) |
|---|---|---|---|---|
| Light | `text.primary` `#020617` | `surface.elevated` `#ffffff` | **20.17:1** | pass |
| Dark | `text.primary` `#ffffff` | `surface.elevated` `#1e293b` | **14.63:1** | pass |

A light card on a light page needs its edge, which is why it has one: the surface is
1.03:1 against `surface.canvas` in light, so the boundary is carried by the 1px `stroke.default`
edge and the shadow, exactly as a `Popover` panel is. In dark, `surface.elevated` is a step lighter
than the canvas and the edge is `stroke.default` again. The bubble's outline is a convenience, not
the only thing that says "this is a tooltip": it appears beside its trigger and is named by it.

### Token gaps

Nothing was invented. These are the gaps found, each papered over with the
closest existing token:

1. **No motion tokens.** There is no `motion.duration.*` or `motion.easing.*`
   family, so the fade uses Tailwind's `duration-150` and the hover delay is a
   constant in the component (`300`). Both are documented in the source, but
   neither is a token and neither is shared with any other component.
3. **No z-index scale.** `z-50` is a Tailwind default. Once Modal, Popover and
   Toast land, they will need a layering token family or they will fight.
4. **No dark-theme shadow.** `shadow.menu` is built from a near-black at 18%
   alpha and has no `.dark` override, so on a dark canvas it contributes almost
   nothing. The bubble does not depend on it — the 14.48:1 separation carries the
   edge — but the shadow ramp is a system-wide gap.
5. **No content max-width token.** `max-w-64` is Tailwind's numeric scale. A
   `size.content.tooltip` would make the wrap point a system decision rather than
   a component one.

## Accessibility

This is the section that matters. A tooltip is easy to build and easy to build
in a way that helps nobody.

- **It must never be the only place information exists.** It cannot be reached by
  touch — there is no hover on a touchscreen, and a tap fires the control instead
  — and it disappears the moment attention moves. Anything a user needs in order
  to act belongs in the page. This is the first item on the "Don't" list because
  it is the failure that no amount of correct ARIA fixes.

- **It opens on keyboard focus, not only on hover.** A hover-only tooltip is
  invisible to every keyboard user and to every screen-reader user, which is the
  single most common failure in this component's category. `onFocus`/`onBlur` are
  wired on the wrapper — React maps them to `focusin`/`focusout`, so they bubble
  from the trigger — and focus opens the tooltip with **no delay at all**. See
  "Delays" below.

- **The trigger is wired with `aria-describedby`.** `role="tooltip"` on its own
  announces nothing: without an association, no assistive technology has any
  reason to read the element. The component clones the single child and sets
  `aria-describedby` to the bubble's id, merging with any value the child already
  had. Both halves are present — `role="tooltip"` **and** the association — and
  neither is useful without the other. The one exception is `describe={false}`, for a
  trigger whose own name already says exactly what the bubble shows: there the
  association would only repeat it.

- **The bubble is never removed from the accessibility tree.** The closed state is
  `opacity-0`, not `hidden`, `display: none` or `visibility: hidden`, all three of
  which strip the element out of the tree and would leave `aria-describedby`
  pointing at nothing. The description is therefore available to a screen reader
  on focus whether or not the bubble is visually showing, which is the correct
  behaviour for a *description*.

- **Escape dismisses it (WCAG 2.1 §1.4.13, "Dismissible").** The listener is on
  the document, not on the wrapper, because a hover-triggered tooltip has no focus
  anywhere near it and a keydown would never reach the wrapper. Focus does not
  move when it closes. Propagation is stopped **only** when the key came from
  inside this tooltip's own trigger — that is the case the APG describes, where
  Escape belongs to the tooltip and should not also close the dialog behind it.
  When the tooltip is merely hovered and focus is elsewhere, the event is passed
  through: swallowing a modal's Escape because a tooltip happens to be showing
  across the screen would be worse than the thing it fixes.

- **It stays visible while the pointer moves onto it (§1.4.13, "Hoverable").**
  The gap between trigger and bubble is *padding on the positioner*, not a margin
  or a `top`/`left` offset — so the space between the two is part of the
  positioner's own hit area and sits inside the wrapper's subtree. There is no
  dead zone in the middle to fire `mouseleave` halfway across, and a long
  description can actually be read. `pointer-events` is disabled only while the
  tooltip is closed.

- **Delays: 300ms on hover, zero on focus.** A tooltip that fires the instant the
  pointer touches a control turns a sweep across a toolbar into a strobe; 300ms is
  the point where a pause reads as intent rather than as travel. None of that
  applies to the keyboard: a user who has tabbed to a control has already
  committed, and a delay there is a delay on the only route they have to the
  content. `openDelay` is not applied to focus at all, and cannot be.

- **Focus opening is gated on `:focus-visible`.** A mouse click on a button also
  focuses it, and without the gate the tooltip would stay pinned open under the
  pointer after every click. Keyboard focus always matches `:focus-visible`, so
  the keyboard route is untouched. If the browser cannot evaluate the selector the
  component opens anyway — failing towards showing it is the safe direction.

- **Never put interactive content in a tooltip.** No links, no buttons, no fields.
  The tooltip closes on blur, so a user tabbing towards the link inside it
  destroys the thing they were reaching for; and a mouse user has to keep the
  pointer inside a bubble that a mouse-out kills. If it needs interaction it is a
  Popover, full stop. `content` is a `ReactNode` for `<strong>` and line breaks,
  not for controls.

- **Do not put a tooltip on a disabled control.** A `disabled` button does not
  receive focus and does not fire pointer events, so both routes into the tooltip
  are closed — the explanation of *why* the control is disabled becomes the one
  thing the user cannot read. Two workarounds, in order of preference:
  1. **Do not disable it.** Leave it enabled and explain the failure when it is
     pressed, or state the precondition in visible text beside it. This is almost
     always the better product answer.
  2. **Keep the button enabled but inert** — `aria-disabled="true"` plus a no-op
     `onClick`. It stays focusable, so the tooltip works, and assistive technology
     still announces it as disabled.

  Wrapping a disabled button in an extra hover target is *not* a workaround: it
  restores the mouse route and leaves the keyboard route just as broken.

- **On an `IconButton`, watch the double announcement.** `IconButton` requires
  `label`, and that is already the control's accessible name. A tooltip repeating
  it makes a screen reader say the same words twice — once as the name, once as
  the description. Give the tooltip something the name does not have:

  ```tsx
  /* Good — the tooltip adds; the name identifies. */
  <Tooltip content="Delete — this cannot be undone">
    <IconButton icon="trash" label="Delete deliverable" />
  </Tooltip>

  /* Bad — name and description are the same string. */
  <Tooltip content="Delete deliverable">
    <IconButton icon="trash" label="Delete deliverable" />
  </Tooltip>
  ```

  If the only thing you want to show on hover is the button's own name, **drop the
  Tooltip**: `IconButton` already sets `title` from `label` and the browser draws a
  native tooltip for free.

  **Known conflict.** That same `title` is why an `IconButton` inside a `Tooltip`
  currently shows *two* bubbles on a slow hover — this component's, then the
  browser's native one a second later. `IconButton` removes `title` from its prop
  type, so a caller cannot suppress it. Closing this needs a change to
  `IconButton` (skip `title` when the button already carries an
  `aria-describedby`), which is outside this component. Until then, prefer a
  labelled `Button` where the extra bubble would be distracting.

- **The trigger must be focusable.** Wrapping a `<span>` or an `<svg>` gives you a
  tooltip that only a mouse can ever reach. Wrap a `Button`, an `IconButton`, a
  link, or an input. If you need one on static text, that text needs to become a
  real control first — or the information needs to be inline, which it probably
  did all along.

- **Contrast is measured, not assumed.** 10.35:1 in light and 16.36:1 in dark, both
  against the component's own background. See the token table.

- **Motion is respected.** The fade is `transition-opacity duration-150` with
  `motion-reduce:transition-none`, so a user with reduced-motion preferences gets
  an instant show and hide rather than no tooltip at all.

## Don't

- **Don't put anything in a tooltip that isn't also available elsewhere.** It is
  unreachable on touch, invisible in print and in search, and gone the moment
  attention moves. If losing it would cost the user anything, it does not belong
  here. Every other item on this list is a detail; this one is the component.
- Don't use one to explain what a control does when a visible label would fit.
  Space is rarely as tight as it feels during design.
- Don't put a link, a button, or a form field inside one. That is a Popover.
- Don't put a tooltip on a `disabled` control — neither hover nor focus reaches
  it. See the workarounds above.
- Don't repeat an `IconButton`'s `label` as the tooltip content; it announces
  twice. (Where a sighted user does need the trigger's name shown, as on an avatar,
  pass `describe={false}`.)
- Don't wrap a non-focusable element. A tooltip only a mouse can open is a tooltip
  most people never see.
- Don't hardcode colours or spacing. `className="bg-[#0e0a49]"` is a bug — add a
  token instead.
- Don't reach for `defaultOpen` in product. It is for Storybook and screenshots;
  a tooltip that is always open is a caption, and a caption should be real text.
- Don't put a sentence in a `callout`. Its 2 padding is for a tag, which brings its
  own; text in it sits against the edge. A sentence takes the default.
- Don't write a paragraph. Past two or three lines the content is body copy, and
  body copy belongs on the page.
- Don't set a long `openDelay` to "reduce noise". If tooltips are noisy there are
  too many of them.
- Don't rely on the flip to choose the side for you. It is a safety net for the
  screen's edges; still pick the side with room for each use.
- Don't put status or error information in one. Those need a live region and a
  visible, persistent home.
