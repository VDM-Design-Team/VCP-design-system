# Button

The primary interactive control.

## When to use which variant

| Variant | Use for | Max per screen |
|---|---|---|
| `primary` | The single most important action | 1 |
| `secondary` | Supporting actions next to a primary | no limit |
| `neutral` | The way *out* — Cancel beside a destructive answer, Dismiss beside a confirm | no limit |
| `tertiary` | Dense toolbars, icon-only actions, table rows | no limit |
| `neutral-tertiary` | A toolbar's actions, as text in the neutral palette (the bulk bar's Status, Urgency): controls, not calls to action | no limit |
| `critical-primary` | Destructive, irreversible actions only (it was `danger` before November 2026) | 1 |
| `critical-secondary` | A destructive action that is not the page's main one: outlined in red, no fill (a domain's page: **Deactivate domain**, beside the page's own Save Changes). It asks first, and the question's answer is the `critical-primary` | 1 |
| `critical-tertiary` | A destructive answer that sits quietly beside others: red text, no fill (Figma's Style=Text, red: the AV edit page's **Discard**, and the bulk bar's **Delete**). It asks first (a confirm), like `critical-primary` | 1 |
| `link` | Inline navigation that reads as text | no limit |

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `variant` | `primary \| secondary \| neutral \| tertiary \| neutral-tertiary \| critical-primary \| critical-secondary \| critical-tertiary \| link` | `primary` | |
| `size` | `sm \| md \| lg` | `md` | `sm` only in dense contexts (tables, toolbars) |
| `fullWidth` | `boolean` | `false` | Mobile forms and modals footers |
| `loading` | `boolean` | `false` | Swaps the left icon for a spinner and ignores presses, but **keeps focus** (`aria-disabled`, not `disabled`) |
| `iconLeft` / `iconRight` | `ReactNode` | — | 16px icons only |

### `secondary` or `neutral`?

Both are outlined. `secondary` is outlined in the **brand**, which reads as a
second call to action — right for "Save draft" beside "Publish", wrong for the
Cancel beside "Delete". `neutral` is outlined in grey and says *this is the way
out*, which is what the AV modals draw.

It came from the VCP file's `colors/neutral/outline/*`, imported name-for-name
on 11 September 2026. Note that "neutral" names two different things: that
semantic family is VCP's own and is built on the **slate** ramp, like every
other grey in the system; the `colors/neutral/*` **ramp** is the General Design
Library's, and sits in `color.neutral.*` unused. See `docs/color-tokens.md`.

**Its border is 2.56:1 against white**, below the 3:1 WCAG 1.4.11 asks of a UI
boundary. Accepted on the same reasoning `Pagination` documents for its own
border: the **label** is what identifies this control, at 7.58:1, and the
border is reinforcement. In dark the border is 3.07:1 and clears the bar
outright. If a neutral button ever ships with no label, that reasoning stops
holding and the border needs a stronger token.

### `critical-secondary`: the outlined red

Built from the `accent.critical.outline.*` tokens (December 2026, for the domain page's **Deactivate domain**). Its fill is
clear at rest, so it is measured against what it sits on, the page (`surface.canvas`) or a card (`surface.elevated`):

| State | Label | Edge |
|---|---|---|
| At rest | `content.default`: 4.56:1 / 4.77:1 light, 6.18:1 / 5.06:1 dark | `border.default`: 3.64:1 / 3.81:1 light, 3.74:1 / 3.07:1 dark |
| Hovered (on `surface.hover`) | `content.hover`: 5.87:1 light, 8.42:1 dark | `border.hover` |
| Pressed (on `surface.pressed`) | `content.pressed`: 6.85:1 light, 6.90:1 dark | `border.pressed` |

The rest label would drop to 4.36:1 on the light hover tint, so, as `critical-tertiary` does, the label takes a darker step
where the default would fail: one step on when hovered, another when pressed. The story **Critical secondary contrast, both
themes** tests every pair.

## Pairing with fields

A button and a field in the same row are the same height (decided 17 November 2026, where Figma's Gantt toolbar drew 36 buttons beside 40 filters). The two scales do not share names, so pair by height:

| Height | Button | Field (`Input`, `Select`, `SearchSelect`, `DateField`) |
|---|---|---|
| 32 | none | `sm` |
| 36 | `sm` | `compact` |
| 40 | `md` | `md` |
| 48 | `lg` | none |

Toolbars and filter rows use 40: `md` fields with `md` buttons (the filter bar and the Gantt toolbar). Use 36 only for a dense row, and then use `compact` fields and `sm` buttons together. Don't put an `sm` button (36) beside an `md` field (40).

## Accessibility

- Minimum target size is 40×40 (size `md`). `sm` is 36px tall (the Figma
  Small button, design audit 3 Sep 2026) — still under 40, so only use it
  where a pointer is guaranteed.
- Focus ring is `outline-stroke-focused` at 2px with 2px offset. Never remove it.
- The filled variants (`primary`, `critical-primary`) keep their label at 4.5:1 at rest,
  hovered and pressed, in both themes. In dark the label is dark, so the fill
  gets **lighter** on hover and press, never darker. The story **Filled text
  contrast, both themes** tests it.
- `loading` sets `aria-busy` and `aria-disabled` and ignores presses (click, Enter, Space, and the implicit submit of the form it submits), but **it is not `disabled`, so it keeps focus**. A disabled button drops focus to the page, and a keyboard or screen-reader user who just pressed Save is lost mid-save. It looks the same as a disabled button. Put the outcome in the label ("Saving…") if the wait exceeds ~1s. The `LoadingKeepsFocus` story is the test.
- **`aria-disabled` ignores presses the same way.** Pass it instead of `disabled` when the button must keep focus as it stops applying (a pager's Next at the last step). It looks disabled, blocks the pointer, and Button swallows Enter, Space and the click they fire, so your `onClick` does not run (nor does a submit button's form submit). Only `true` or `"true"` counts. The `AriaDisabledIgnoresPresses` story is the test.
- Icon-only buttons **must** have an `aria-label`.

## Don't

- Don't put a button next to a field of a different height. Pair them by height (above).
- Don't hardcode colors or spacing. `className="bg-[#336afa]"` is a bug — add a token instead.
- Don't stack two `primary` buttons side by side.
- Don't use `critical-primary` for "Cancel".
- Don't use `critical-secondary` for the answer in a question: the answer is the filled `critical-primary`, and the outlined red is the action on the page that asks it.
- Don't handle a press in `onClick` to explain why a button is `aria-disabled`. It never runs: put the reason in the button's description (`aria-describedby`) or beside it.
