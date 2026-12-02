# FlowEditorModal *(pattern)*

The dialog to **add**, **edit** or **duplicate** a flow: its name, the owner fixed as step 1, the steps after it and a
preview of the route. A Super Admin also chooses the starting domain, or several at once: one flow each, every route and
the count previewed before anything is created.

Part of the V2 **Flows** feature (AV VCP-14289, audit briefs ADMIN-D33-01, SA-D07-01 and SA-D36-01).

## Composed of

| Piece | Tier |
|---|---|
| `Button` | atom |
| `Checkbox` | atom |
| `FlowRoute` | atom |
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
| `add` | Add Flow | **Add Flow** | An empty name and only the owner |
| `add`, several starting domains (Super Admin) | Add Flows | **Create 3 Flows** (**Create Flow** for one) | Nothing selected |
| `edit` | Edit Flow | **Save Changes** | The flow as it is |
| `duplicate` | Duplicate Flow | **Add Flow** | The flow's route, the same owner, and the name "… (copy)" |

## Who chooses the owner

| Viewer | `owner` | What they get |
|---|---|---|
| A domain's **Admin** | their domain | Flows start at their domain, locked as step 1 |
| A **Super Admin** | left out | A "Starting domain" select, and (with `allowBulk`) "Create for several starting domains" |

An edited or duplicated flow keeps its owner: the owner is never changed after a flow exists.

## What Save checks

A missing name, owner or step is not an error while the person is still filling the dialog in. **Save** checks everything
at once, shows each problem at its field and moves focus to the first (`focusFirstInvalid`); from then on each message
goes as soon as it is fixed. A problem the person has just made in the route (a domain twice in a row, a starting domain
that clashes with step 2) shows at once, where they made it. Nothing is fixed silently.

| Problem | Message |
|---|---|
| No name | Give the flow a name. |
| The owner already has a flow of that name | Product already has a flow called "Build in Development". (Another domain may use the same name.) |
| No starting domain (Super Admin) | Choose the domain this flow starts at. |
| No starting domain selected (bulk) | Choose at least one starting domain. |
| Nothing after the owner | Add at least one domain after Product. |
| A domain twice in a row | Development comes twice in a row. Move or remove one. |
| A starting domain whose next step is itself (bulk) | Development can't start this route: its next step is Development too. Change step 2, or deselect Development. |

The last one matters: **V2 skipped such a domain silently** and created fewer flows than it said. Here it is named in the
preview and Save stays blocked until the person changes step 2 or deselects it.

## Flows in use

**An AV keeps the route it started with** (decided 2 December 2026). Editing a flow that AVs are on (`flow.usedBy`)
says so before anything changes: "In use on 4 AVs. Those AVs keep the route they started with. Your changes apply to AVs
that choose this flow from now on."

## Closing

- **Cancel, Esc or ✕ with nothing changed** closes at once.
- **With changes**, it asks "Discard your changes?" first. **Keep editing** goes back with everything still there.
- **While saving** (`saving`), nothing closes it.
- **It never closes itself on Save.** `onSave` hands over the result; the caller closes it once the flow is saved, or
  passes `error` and it stays open with everything still entered.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `open` | `boolean` | required | |
| `onClose` | `() => void` | required | Called once it may close: Cancel with nothing changed, or after Discard |
| `mode` | `add \| edit \| duplicate` | `add` | |
| `flow` | `{ name, steps, usedBy? }` | — | The flow to edit or duplicate. `steps` is the route, owner first |
| `owner` | `string` | — | The Admin's domain. Leave it out for a Super Admin |
| `domains` | `string[]` | required | Every domain a step can go to, and the Super Admin's starting domains |
| `allowBulk` | `boolean` | `false` | Offer "Create for several starting domains" (Super Admin, adding) |
| `takenNames` | `Record<owner, string[]>` | — | The names each owner already uses, to catch a clash before saving |
| `onSave` | `(result: FlowEditorResult) => void` | required | `{ kind: 'single', name, route }` or `{ kind: 'bulk', name, owners, next }` |
| `saving` | `boolean` | `false` | Save spins; nothing closes the dialog |
| `error` | `ReactNode` | — | The save failed: shown in a critical banner, announced |

## Tokens

The dialog, fields, banner and checkboxes take their tokens from `Modal`, `Field`, `Banner` and `Checkbox`. Its own:

| Part | Token | Utility |
|---|---|---|
| Preview panel | `surface.neutral.faint`, `radius.md` | `bg-surface-neutral-faint rounded-md` |
| "N of M selected", filter hint | `text.tertiary` | `text-text-tertiary` |
| A clashing starting domain | `accent.critical.outline.content` | `text-accent-critical-outline-content-default` |

## Accessibility

- **The cursor starts in Name** (`initialFocusRef`).
- **Every error is at its field** and tied to it (`aria-describedby`), and Save moves focus to the first invalid field.
- **The starting domains are one group** ("Starting domains", required) with "2 of 7 selected" beside it. Filtering the
  list never clears what is selected, and says so when nothing matches. "Select all 7" and "Select all 2 shown" say
  what they cover.
- **Each previewed route is its own list**, named "Route of the flow starting at Content".
- **The save failure is announced** (`Banner` `live="assertive"`), and says that everything entered is still there.
- **Discard is asked in its own alert dialog**; Keep editing returns focus to the dialog.

## Don't

- **Don't close on Save.** Close when the save succeeded.
- **Don't skip an invalid starting domain.** Name it and block Save, as this does.
- **Don't let an edit change AVs already on the flow**, and don't hide that from the person editing it.
- **Don't call an empty field an error before Save.** Once a field has said what it needs, it updates as it is fixed.
- **Don't offer bulk to an Admin.** An Admin's flows start at their own domain.
