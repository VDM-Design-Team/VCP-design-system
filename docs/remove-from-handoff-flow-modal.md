# RemoveFromHandoffFlowModal *(component)*

The question an Admin answers before an Added Value is taken off its flow: **Remove "Checkout redesign" from its flow?**,
what happens, then **Cancel** and **Remove from flow**. In red when the flow is under way (it ends the flow and can't be
undone), in blue when it is only proposed (only the proposal is cleared).

Designed 7 December 2026 (Figma VCP Pages - Flows, 07b and 07c; Note · 07), as part of the Handoff Flows gap "a domain on the
route is off or inactive, or the flow is in use" (AV VCP-14289).

## Composed of

| Piece | Tier |
|---|---|
| `Modal` | component |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `RemoveFromHandoffFlowModal` | Asking before **Remove from flow** in the AV's ⋮ menu (`DetailCardMenu`'s `onRemoveFromFlow`) |
| `ConfirmModal` | Any other question before something is lost |
| `HandoffFlowsPage`'s "You can't delete this flow" | Telling an Admin a flow is in use, with the AVs that use it (`HandoffFlowAVList`) |

**Why it exists.** A flow AVs use keeps its steps and can't be deleted (decided 7 Dec 2026). Remove from flow is how an
Admin frees it: the Admins and Super Admins of the domain the flow belongs to, on that domain's AV of it (the one
`HandoffFlowAVList` links to). This reverses 3 December's "a flow can't be stopped on purpose" for this case.

## The two questions

| `state` | When | What it says | Tone |
|---|---|---|---|
| `under-way` | The flow is under way (07b) | "“Build, test, then final review” is under way: it’s at Development now. Removing it ends the flow. The AV stays where it is in Product and in Development, as an ordinary AV, and nothing moves on by itself. This can’t be undone." | **Red** (`Modal`'s `critical`): an alert dialog, a grey Cancel, a red Remove from flow, no click outside |
| `proposed` | Pending, in the Backlog or Rejected, not accepted yet (07c) | "Its proposed flow, “Build, test, then final review”, is cleared. It stays Pending in Product, and a flow can still be chosen when it’s accepted." | **Blue**: a dialog, a blue-outlined Cancel, a blue Remove from flow |

Neither has a ✕: Cancel is the way out (Figma draws none). A Draft never gets the question: its flow is only chosen, and
`DetailCardMenu` doesn't offer the item.

Under way, every domain with an AV of the flow is named once, in route order (`domains`; by default the AV's own `domain`
and `at`): "in Product, in Development and in Quality Assurance". Each stays where it is; their Flow cards and flow tags go.

After the answer, the page removes it, closes the dialog and raises **`toast(removedFromHandoffFlow())`**: "Removed from the
flow". The flow's "In use" count on the Handoff Flows page drops by one.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `open` | `boolean` | required | You own it |
| `onClose` | `() => void` | required | Cancel or Escape (and, proposed, a click outside). Nothing is changed by closing |
| `onConfirm` | `() => void` | required | Remove from flow was pressed. The dialog does not close itself |
| `avTitle` | `string` | required | In the question |
| `flowName` | `string` | required | |
| `state` | `'proposed' \| 'under-way'` | required | Which question; the same value `DetailCardMenu`'s `flow` takes |
| `domain` | `string` | required | The AV's own domain, the flow's |
| `status` | `'Pending' \| 'Backlog' \| 'Rejected'` | `Pending` | Proposed: where it stays |
| `at` | `string` | — | Under way: the domain the flow is at now |
| `domains` | `string[]` | `domain` and `at` | Under way: every domain with an AV of it, in route order |
| `loading` | `boolean` | `false` | The removal is in flight: the button spins and the dialog holds |

`removeFromHandoffFlowMessage({ flowName, state, domain, status?, at?, domains? })` gives the message on its own.

## Tokens

It is `Modal` at `md`: its title and its footer. The message is the body, `body-md-regular` in `text.secondary`, as
Figma draws it, not `Modal`'s 12 `description` line: four lines of consequence would be cramped there. It is still what
describes the dialog (`aria-describedby`). Red is the `critical` tone's
(`critical-primary` and a `neutral` Cancel); blue is the default tone's (`primary` and a `secondary` Cancel). No new tokens.

## Accessibility

- **Named by its question, described by what happens**, so both are heard when it opens. Under way it is an
  `alertdialog`, as every question before something is lost.
- Focus goes into the dialog, and Escape or Cancel returns it to the ⋮ button that opened it (`Modal`). After Remove from
  flow the page closes it the same way, so focus is never dropped.
- The button says what it does ("Remove from flow"), not "Confirm".

## Don't

- **Don't remove it without asking.** The menu item only reports.
- **Don't ask in red when only a proposal is cleared**, or in blue when a flow under way ends.
- **Don't offer it on a Draft, to a User, or on another domain's AV of the flow.** `DetailCardMenu` decides who gets it.
- **Don't move the AVs anywhere.** Each stays where it is, as an ordinary AV.
