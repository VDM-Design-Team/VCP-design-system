# FlowEditorModal *(pattern)*

The dialog to **add**, **edit** or **duplicate** a flow, in the order it is thought through: its **name**, then its
**Steps** (a Start step, a Last step and any between, each one's stages customizable), then **the domain it is for**.

Part of the V2 **Flows** feature (AV VCP-14289), redesigned on 2 December 2026 (4.0.0). The bulk "several starting
domains" mode is gone: a flow is assigned to one domain, and its route can start anywhere.

## Composed of

| Piece | Tier |
|---|---|
| `Icon` | atom |
| `Input` | atom |
| `Select` | atom |
| `Banner` | component |
| `ConfirmModal` | component |
| `Field` | component |
| `FlowStepsEditor` | component |
| `Modal` | component |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `FlowEditorModal` | Adding, editing or duplicating a flow, from the Flows page |
| `FlowsPage` | The whole page, which already opens this dialog for you |
| `ConfirmDeleteModal` | Deleting a flow (`FlowsPage` does it with the number of AVs on it) |

## Modes

| Mode | Title | Save | Starts with |
|---|---|---|---|
| `add` | Add Flow | **Add Flow** | An empty name, an empty Start and Last step |
| `edit` | Edit Flow | **Save Changes** | The flow as it is |
| `duplicate` | Duplicate Flow | **Add Flow** | The flow's steps, what they leave out and its domain, and the name "… (copy)" |

## Who does what

A flow is **assigned to one domain**: only that domain's initiators and Admins can choose it for an AV. Its route can
start at that domain or another (decided 2 Dec 2026); an AV on a flow that starts elsewhere is sent there first.

| Viewer | `owner` | The domain | Customize |
|---|---|---|---|
| A **Super Admin** | left out | **Assign to**, required, under the steps: "Only this domain's initiators and Admins can choose this flow for an AV." | Every step |
| A domain's **Admin** | their domain | Not asked: "This flow will be created only in Development." | The steps in their own domain; the others say so |

**Editing keeps the domain**: "This flow is assigned to Development: only its initiators and Admins can choose it for an
AV." An assignment is never moved here. **Duplicating** opens on the same domain, and a Super Admin may choose another.

## What Save checks

A missing name, step or domain is not an error while the person is still filling the dialog in. **Save** checks
everything at once, shows each problem at its field and moves focus to the first (`focusFirstInvalid`); from then on each
message goes as soon as it is fixed. A domain twice in a row shows at once, where it was made. Nothing is fixed silently.

| Problem | Message |
|---|---|
| No name | Give the flow a name. |
| The domain already has a flow of that name | Development already has a flow called "Build and check". (Another domain may use the same name.) |
| No Start step | Choose the domain this flow starts at. |
| A step between with no domain | Choose a domain for step 2, or remove it. |
| No Last step | Choose the domain this flow ends at. |
| A domain twice in a row | Development comes twice in a row. Choose another domain, or add a step between them. |
| No domain assigned (Super Admin) | Choose the domain this flow is for. |

## Flows in use

**An AV keeps the route it started with** (decided 2 December 2026). Editing a flow that AVs are on (`flow.usedBy`)
says so before anything changes: "In use on 4 AVs. Those AVs keep the route they started with. Your changes apply to AVs
that choose this flow from now on."

## Closing

- **Cancel, Esc or ✕ with nothing changed** closes at once.
- **With changes**, it asks "Discard your changes?" first. **Keep editing** goes back with everything still there.
- **While saving** (`saving`), nothing closes it and the steps are locked.
- **It never closes itself on Save.** `onSave` hands over the result; the caller closes it once the flow is saved, or
  passes `error` and it stays open with everything still entered.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `open` | `boolean` | required | |
| `onClose` | `() => void` | required | Called once it may close: Cancel with nothing changed, or after Discard |
| `mode` | `add \| edit \| duplicate` | `add` | |
| `flow` | `FlowEditorFlow` | — | `{ name, steps, owner?, skip?, usedBy? }`: the flow to edit or duplicate. `steps` is the route, Start first; with no `owner` (saved before 4.0.0) its first step is taken |
| `owner` | `string` | — | The Admin's domain. Leave it out for a Super Admin |
| `domains` | `string[]` | required | Every domain a step can be, and a flow can be assigned to |
| `domainStages` | `Record<domain, string[]>` | `{}` | Each domain's own stages after In Progress, for Customize |
| `takenNames` | `Record<domain, string[]>` | — | The names each domain already uses, to catch a clash before saving |
| `onSave` | `(result: FlowEditorResult) => void` | required | `{ name, owner, route, skip }`: `route` Start first, `skip[i]` the stages step `i` leaves out (`[]` for none; never its last) |
| `saving` | `boolean` | `false` | Save spins; nothing closes the dialog |
| `error` | `ReactNode` | — | The save failed: shown in a critical banner, announced |

## Tokens

The dialog, fields, banner and steps take their tokens from `Modal`, `Field`, `Banner` and `FlowStepsEditor`. Its own:

| Part | Token | Utility |
|---|---|---|
| "This flow will be created only in …" | `surface.neutral.faint`, `text.secondary`, the domain `text.primary` | `bg-surface-neutral-faint text-text-secondary` |
| Its icon | `text.tertiary` | `text-text-tertiary` |

## Accessibility

- **The cursor starts in Name** (`initialFocusRef`).
- **The order on screen is the order of the work**: name, steps, then domain. The tab order follows it.
- **Every error is at its field** and tied to it (`aria-describedby`), and Save moves focus to the first invalid field.
- **The save failure is announced** (`Banner` `live="assertive"`), and says that everything entered is still there.
- **Discard is asked in its own alert dialog**; Keep editing returns focus to the dialog.
- The steps' own keyboard, focus and announcements are `FlowStepsEditor`'s.

## Don't

- **Don't close on Save.** Close when the save succeeded.
- **Don't ask an Admin which domain.** Their flows are their own domain's; say so.
- **Don't move a flow to another domain on edit.** Duplicate it and assign the copy.
- **Don't let an edit change AVs already on the flow**, and don't hide that from the person editing it.
- **Don't call an empty field an error before Save.** Once a field has said what it needs, it updates as it is fixed.
