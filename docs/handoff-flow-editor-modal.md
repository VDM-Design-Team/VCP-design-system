# HandoffFlowEditorModal *(pattern)*

The dialog to **add**, **edit** or **duplicate** a flow, in the order it is thought through: its **name**, then its
**Steps** (a Start step, a Last step and any between, each one's stages customizable), then **the domain it is for**.

Part of the V2 **Handoff Flows** feature (AV VCP-14289), redesigned on 2 December 2026 (4.0.0). The bulk "several starting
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
| `HandoffFlowAVList` (`HandoffFlowAvList`) | component |
| `HandoffFlowStepsEditor` | component |
| `Modal` | component |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `HandoffFlowEditorModal` | Adding, editing or duplicating a flow, from the Handoff Flows page |
| `HandoffFlowsPage` | The whole page, which already opens this dialog for you |
| `ConfirmDeleteModal` | Deleting a flow (`HandoffFlowsPage` does it with the number of AVs on it) |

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

**A step on a domain that can't take new AVs is a warning, not a problem** (decided 7 December 2026). With
`unavailableDomains`, the steps list those domains as "Marketing (inactive)" or "Content (Handoff Flows is off)", not to be
chosen, and a step already on one says so in amber: "Marketing is inactive. While this step is here, the flow can't take
new AVs. Choose another domain, or remove the step." Save still saves. See `HandoffFlowStepsEditor`.

## Flows in use

**A flow AVs use keeps its steps; its name can always change** (decided 7 December 2026, replacing 4.0.0's "an AV keeps
the route it started with" and its In-use banner). A flow is in use while an AV has proposed it (Pending, Backlog or
Rejected, not accepted yet) or is on it. Drafts don't count: a Draft that chose the flow simply gets the new steps.
Completed and stopped flows don't count either.

Editing a flow in use (`flow.usedBy` above 0) opens as usual, with **Name** editable. The **Steps** card is read-only
(`HandoffFlowStepsEditor` `readOnly`): the route as numbered domains, no domain lists, grips, Customize, ✕ or +, under one line:

> It's in use on **3 AVs**, so its steps can't change. To change them, remove those AVs from the flow first.

**3 AVs** opens the list of them under the line (`flow.usedOn`, `HandoffFlowAVList`): each one's ID, its title as a link to
the AV page of the flow's domain, and where it is, five at a time, under way first. Under it: "Open an AV, then ⋮ →
Remove from flow." With no `usedOn`, "3 AVs" is plain text. **Save Changes** saves the name; the route and the stages it
leaves out stay as saved.

**Duplicating** is never locked: the copy is a new flow, and no AV uses it. Deleting a flow in use is refused by
`HandoffFlowsPage`, with the same list.

Figma: VCP Pages - Flows, page Handoff Flows, 02a (Edit Flow in use) and 02b (the list open).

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
| `flow` | `HandoffFlowEditorFlow` | — | `{ name, steps, owner?, skip?, usedBy?, usedOn? }`: the flow to edit or duplicate. `steps` is the route, Start first; with no `owner` (saved before 4.0.0) its first step is taken. `usedBy`: how many AVs use it (proposed or under way); above 0, editing locks the steps. `usedOn`: those AVs (`HandoffFlowAV[]`), for the list "3 AVs" opens |
| `owner` | `string` | — | The Admin's domain. Leave it out for a Super Admin |
| `domains` | `string[]` | required | Every domain a step can be, and a flow can be assigned to |
| `domainStages` | `Record<domain, string[]>` | `{}` | Each domain's own stages after In Progress, for Customize |
| `takenNames` | `Record<domain, string[]>` | — | The names each domain already uses, to catch a clash before saving |
| `onSave` | `(result: HandoffFlowEditorResult) => void` | required | `{ name, owner, route, skip }`: `route` Start first, `skip[i]` the stages step `i` leaves out (`[]` for none; never its last) |
| `saving` | `boolean` | `false` | Save spins; nothing closes the dialog |
| `error` | `ReactNode` | — | The save failed: shown in a critical banner, announced |
| `unavailableDomains` | `Record<domain, 'flows-off' \| 'inactive'>` | `{}` | Domains where Handoff Flows is off or that are inactive: listed in the steps but not choosable, and a warning on a step already on one. Passed to `HandoffFlowStepsEditor` |

## Tokens

The dialog, fields, banner and steps take their tokens from `Modal`, `Field`, `Banner` and `HandoffFlowStepsEditor`. Its own:

| Part | Token | Utility |
|---|---|---|
| "This flow will be created only in …" | `surface.neutral.faint`, `text.secondary`, the domain `text.primary` | `bg-surface-neutral-faint text-text-secondary` |
| Its icon | `text.tertiary` | `text-text-tertiary` |
| "It's in use on 3 AVs…" | the same box as "This flow will be created only in …"; "3 AVs" `text.link.*` | `bg-surface-neutral-faint text-text-secondary`, `text-text-link-default` |

## Accessibility

- **The cursor starts in Name** (`initialFocusRef`).
- **The order on screen is the order of the work**: name, steps, then domain. The tab order follows it.
- **Every error is at its field** and tied to it (`aria-describedby`), and Save moves focus to the first invalid field.
- **The save failure is announced** (`Banner` `live="assertive"`), and says that everything entered is still there.
- **Discard is asked in its own alert dialog**; Keep editing returns focus to the dialog.
- The steps' own keyboard, focus and announcements are `HandoffFlowStepsEditor`'s.
- **"3 AVs" is a button** in the sentence, with `aria-expanded` and `aria-controls` on the list it opens. Focus stays on
  it when the list opens or closes. Each AV in the list is a real link.

## Don't

- **Don't close on Save.** Close when the save succeeded.
- **Don't ask an Admin which domain.** Their flows are their own domain's; say so.
- **Don't move a flow to another domain on edit.** Duplicate it and assign the copy.
- **Don't let the steps of a flow in use change**, and don't hide why: say how many AVs use it and let them see which.
- **Don't lock the name.** Renaming is always allowed.
- **Don't call an empty field an error before Save.** Once a field has said what it needs, it updates as it is fixed.
