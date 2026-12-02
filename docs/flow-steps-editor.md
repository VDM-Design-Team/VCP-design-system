# FlowStepsEditor *(component)*

The steps of a flow's route, to build and change: the owning domain fixed as step 1, then each later domain with
**Move up**, **Move down** and **Remove**, and a row to add the next one.

Part of the V2 **Flows** feature (AV VCP-14289, audit brief ADMIN-D33-01). V2's flow editor was the functional
reference: its rules are kept exactly, its silent fixes are not.

## Composed of

| Piece | Tier |
|---|---|
| `Button` | atom |
| `Icon` | atom |
| `IconButton` | atom |
| `Select` | atom |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `FlowStepsEditor` | Building or changing a route, inside `FlowEditorModal` or anything else that edits a flow |
| `FlowRoute` | Showing a route, read-only |
| `checkFlowRoute` (`lib/flow-route`) | Checking a route without drawing it: before a save, on the server's answer |

## The rules

The rules are V2's, kept exactly, and live in one place: `checkFlowRoute(owner, steps)` in `src/lib/flow-route.ts`.

| Rule | What the editor does |
|---|---|
| The owner is step 1 | Its row has no buttons: a lock, "Owner", and "can't be moved or removed" for screen readers |
| A route needs at least two steps | "Add at least one domain after Product." once a save was tried (`showRequired`). An editor that has just opened says nothing |
| A domain may come back later | Allowed: Product → Development → Product |
| …but never twice in a row | **Adding** can't make it: the add list disables the domain that is already the last step. **Moving or removing** can: both steps stay where they were put, the second turns red and says "Development comes twice in a row. Move or remove one." Nothing else changes |

**Nothing is fixed silently.** V2 merged the repeat away on its own; here the person sees it and decides.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `owner` | `string` | required | Step 1. `''` when step 1 is not one domain: the Super Admin's bulk Add |
| `ownerLabel` | `string` | — | What step 1 reads when `owner` is `''`: "Each starting domain" |
| `steps` | `FlowStep[]` | required | `{ id, domain }`, the steps after the owner, in order. `id` is stable across moves |
| `onChange` | `(steps) => void` | required | The whole new list after every add, move and remove. It is controlled |
| `domains` | `string[]` | required | Every domain a step can go to, in the order to list them |
| `showRequired` | `boolean` | `false` | Say "Add at least one domain" when there is nothing after the owner. Set it once a save was tried |
| `label` | `string` | `Steps` | The group's legend |
| `hint` | `ReactNode` | "Flows always start at {owner}, the domain that owns them." | Under the legend |
| `disabled` | `boolean` | `false` | The whole group, through the `fieldset` |
| `className`, rest | | | On the `<fieldset>` |

## Tokens

| Part | Token | Utility |
|---|---|---|
| Owner row | `surface.neutral.faint`, `stroke.subtle` | `bg-surface-neutral-faint border-stroke-subtle` |
| Step row | `surface.elevated`, `stroke.default` | `bg-surface-elevated border-stroke-default` |
| Step twice in a row | `accent.critical.outline.border`, `.content` | `border-accent-critical-outline-border-default text-accent-critical-outline-content-default` |
| Step number, hint, "Owner" | `text.tertiary` | `text-text-tertiary` |
| Domain name | `text.primary`, `body-sm-medium` | `text-text-primary text-body-sm-medium` |

The dark theme comes for free: every colour is a semantic token.

## Accessibility

- **One group, one name.** A `fieldset` with its `legend` ("Steps") and the hint as its description. The steps are an
  ordered list, and each row starts with "Step 3:" for screen readers, so the number is heard, not just seen.
- **Every button is named for its step**: "Move Development up", "Remove Development". Twelve identical arrows would
  be impossible to tell apart.
- **An error is read where focus is.** A step that repeats the one before it gives its message to all three of its
  buttons as their description.
- **Never drops focus.** A moved step keeps focus on the same arrow, or on its other arrow when it reached the top or
  the bottom and that one is now disabled. Removing a step hands focus to the next step's ✕, else the previous one's,
  else the add list. Adding keeps focus on the add list, ready for the next.
- **Each change is announced** in a polite status: "Development moved to step 3.", "Content removed from step 2.",
  "Product added as step 4."
- **Invalid as a whole.** With a repeat, or with "Add at least one domain" showing, the fieldset is `aria-invalid`, so
  `focusFirstInvalid` brings a blocked save here.
- Buttons are the `sm` IconButton with the 40px touch target.

## Don't

- **Don't fix a route for the person.** Don't merge a repeat or drop a step on save; show it and let them decide.
- **Don't let the owner move.** Step 1 is the domain that owns the flow, and only that domain can send work along it.
- **Don't show "Add at least one domain" on open.** Only after a save was tried.
- **Don't re-check the rules at the call site.** Use `checkFlowRoute`: the rules live there.
- **Don't drag to reorder** without the arrows: dragging alone has no keyboard path.
