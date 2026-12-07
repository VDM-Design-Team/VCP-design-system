# SaveBar *(component)*

The foot of a form that saves as a whole: how many changes are waiting ("3 unsaved changes", or "No unsaved changes"), then
**Cancel** and **Save Changes**. Built to the domain page in Figma (VCP Pages - Flows → Domain Page, "Domain settings · VCP v2",
3 Dec 2026), where one bar saves all three tabs. Part of the V2 Domains AV (VCP-14294).

## Composed of

| Piece | Tier |
|---|---|
| `Button` | atom |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `SaveBar` | A page or card whose edits wait for one Save, and where it helps to see how many are waiting (the domain page) |
| A lone **Save Changes** `Button` | A page that saves as a whole but shows no count (`DomainBudgetEditPage`) |
| `Modal`'s `actions` | The Cancel and the answer in a dialog |
| A `Toggle` that saves on the spot | A single setting, with no Save at all |

## What it does

| Moment | The bar |
|---|---|
| No changes | "No unsaved changes". **Save Changes is off** (`aria-disabled`). Cancel works |
| Changes | "1 unsaved change", "3 unsaved changes". Save Changes is on |
| Changes that are not valid yet | Counted, but Save Changes stays off (`canSave={false}`): a list of domains to post to with none ticked |
| Saving (`loading`) | Save Changes spins (`aria-busy`) and ignores presses; Cancel is off |

**Save Changes is off by `aria-disabled`, never `disabled`**, so it keeps focus. A save that empties the count would otherwise
disable the focused button and drop the person onto the page. The `SaveKeepsFocus` story is the test. `unsavedChangesLabel(n)` gives
the count's words.

It saves nothing and asks nothing. What Cancel does is the page's: the domain page leaves, and asks the leave question first when
there are changes.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `changes` | `number` | required | How many changes are waiting |
| `canSave` | `boolean` | `changes > 0` | Pass `false` while the changes are not valid yet |
| `loading` | `boolean` | `false` | A save is in flight |
| `onSave` | `() => void` | required | Save Changes was pressed, and could be |
| `onCancel` | `() => void` | required | Cancel was pressed |
| `saveLabel` | `string` | `Save Changes` | |
| `cancelLabel` | `string` | `Cancel` | |
| `className`, `ref`, rest | | | On the bar's `div`. The page draws the rule above it and its padding |

## Tokens

The count is `body-sm-regular` in `text.tertiary` (7.58:1 on `surface.elevated` in light). Cancel is `secondary`, Save Changes
`primary`, both `md` (40 high). No new tokens.

## Accessibility

- **The count is a polite status** (`role="status"`): each change is heard after the control that made it ("on", then "1 unsaved
  change"). It is not announced when the page loads.
- **Save Changes is described by the count**, so when it is off the reason is heard with it: "Save Changes, dimmed, No unsaved
  changes". The name is never repeated in the description.
- Off, Save Changes stays in the tab order and swallows Enter, Space and clicks (see `Button`'s `aria-disabled`).
- Both buttons are 40 high.

## Don't

- **Don't pass `disabled` to Save Changes** (through a wrapper or a fork). Focus would drop after every save.
- **Don't count a whole tab as one change.** Count what changed: a switch, a tick, a value.
- **Don't make Cancel discard on its own.** It reports the press; the page asks first when there are changes.
- **Don't put a second Save on the page.** One bar saves everything it covers.
