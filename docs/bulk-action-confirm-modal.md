# BulkActionConfirmModal *(pattern)*

The question after a bulk choice, **one component for every action**. You pass the `action` and the selected Added Values; it draws the title, the field the action collects (or the value it
changes to), a collapsible **List of Added Values** with a field per Added Value where the action has one, and **Cancel** / **Confirm** (both rejects are red: a grey Cancel and a red Confirm). Built to Figma's
`Bulk_Action_Accordian_Confirmation_Popup` — all twelve of its variants.

## Composed of

| Piece | Tier |
|---|---|
| `Checkbox` | atom |
| `Divider` | atom |
| `Icon` | atom |
| `Input` | atom |
| `Select` | atom |
| `CycleTag` | component |
| `Field` | component |
| `Modal` | component |
| `StatusTag` | component |
| `TypeTag` | component |
| `UrgencyTag` | component |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `BulkActionConfirmModal` | Confirming a bulk change before it is made |
| `BulkActionBar` | What opens it |
| `BulkActionFailedModal` | What to show if some did not go through |
| `ConfirmDeleteAVModal` | Confirming a delete (`avTitles` for several) |

## The actions

**You never change what it shows** — the `action` decides. (Handoff is not here: it is its own multi-step popup.)

| `action` | Also pass | Title | It shows | `onConfirm` gets |
|---|---|---|---|---|
| `urgency` | `value` (`'Low'`…) | Change Urgency for 2 Added Values | "Selected AVs will be updated to:" and the value as an `UrgencyTag` | nothing |
| `type` | `value` (`'Type 1'`…) | Change Type for 2 Added Values | …as a `TypeTag` | nothing |
| `cycle` | `value` `{ code, start, end }` | Change Cycle for 2 Added Values | …as a `CycleTag` ("C18 (Sep 20, 2025 - Oct 02, 2026)") | nothing |
| `status` | `value` (the status) | Change Status for 2 Added Values | …as a `StatusTag` (a spine status in its own colour, a domain step in the shared one). **Figma draws no popup for the other statuses** (In Progress, For QA…); this is the plain one | nothing |
| `backlog` | — | Move 2 Added Values to Backlog | **Feedback**, required (decided 13 Nov 2026): the bulk one or one per Added Value, and Confirm says so under the field while any has neither; per Added Value "Uses bulk reason unless overridden" | `{ value, overrides, detail?, overrideDetails? }` |
| `accept-pending` | `domain`; `proposedFlows` when some have a flow | Accept 2 Pending Added Values | `development`: a **Multipart Value** checkbox (with its description), bulk and per Added Value. Otherwise nothing. With `proposedFlows`, one line under it (below) | `{ value: boolean, overrides }`, or `null` |
| `accept` | `domain` | Accept 2 Added Values | `development`: **Require Cypress Test Script**; `design`: **Copy to Dev**; otherwise nothing | `{ value: boolean, overrides }`, or `null` |
| `archive` | — | Move 2 Added Values to Archive | No field: one line, "Each goes to Archive Completed, Archive Rejected or Archive Backlogs, by its status.", and the plain list. **The answer reads Move to Archive**, not Confirm (Figma's `Type=Move to Archive`) | nothing |
| `reject-pending` | `reasons` | Reject 2 Pending Added Values | **Rejection Reason** (a select of your `reasons`: `{ value, label, explanation?, other? }`; the chosen reason's `explanation` shows under it, and the one marked `other` shows an optional note field instead), bulk and per Added Value. **Required** | `{ value, overrides, detail?, overrideDetails? }` |
| `reject` | `reasons` | Reject 2 Added Values | The same: **both rejects are red** (a grey Cancel, a red Confirm) | `{ value, overrides, detail?, overrideDetails? }` |

`domain` is `development`, `design` or `other`; a single Added Value reads singular ("Accept 1 Pending Added Value").

## A bulk field, and one per Added Value

The bulk field "will be applied to all selected Added Values unless overridden below". In the list each Added Value has its own: a text one starts empty (it uses the bulk reason), a checkbox
**follows the bulk one until it is changed**, a select starts empty. `onConfirm` gets `{ value, overrides }`: the bulk value, and `overrides[ref]` for each Added Value that **differs** (an untouched one is not listed).

**A reason is required to reject.** Confirm says "Select a rejection reason, or one for each Added Value." under the field, focuses it, and does not go through until every Added Value has one.

**Feedback is required to move to the Backlog** (decided 13 Nov 2026, as the live product does, and as `MoveToBacklogModal` asks for one). Confirm says "Enter feedback, or some for each Added Value." under the field, focuses it, and does not go through until every Added Value has feedback: the bulk one, or its own. Spaces alone do not count.

## Some go onto a flow

Decided 7 December 2026 (Figma VCP Pages - Flows, 08). **Bulk Accept accepts each Added Value onto the flow its initiator chose**, as accepting it alone does by default; one with no
proposed flow stays in the domain. Pass `proposedFlows`: how many of the selected have a proposed flow, and the name of the domain accepting them. One line under the field says so, in the
helper's style, 12 below it:

| `proposedFlows` | The line |
|---|---|
| `{ count: 2, domain: 'Development' }` | "2 go onto the flow their initiator chose. To change a flow, or keep one in Development, accept that Added Value on its own." |
| `{ count: 1, domain: 'Product' }` | "1 goes onto the flow its initiator chose. To change the flow, or keep it in Product, accept that Added Value on its own." |
| `{ count: 2, domain: 'Development', canChange: false }` | "2 go onto the flow their initiator chose." |
| left out, or `count: 0` | No line |

Outside `development` there is no field, so the line is all the dialog says above the list. **The dialog changes nothing about the flows**: it only says what Confirm does. The page accepts
each one onto its own proposed flow, and the toast says where they went.

**A Project Manager without *Choose or change an AV's Handoff Flow*** (decided 10 December 2026, Figma's Project Manager section, Note · 11) gets
`canChange: false`, from `PROJECT_MANAGER_AV_RIGHTS.page.flow`: the line says only where they go. Its second sentence would send them to accept one
alone, and there they get no flow question either (`AcceptPendingAVModal` without `flow`), so they can't change it. With the right on, they get the
Admin's line.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `open` / `onClose` | `boolean` / `() => void` | required | You own `open`; Escape and Cancel ask to close |
| `action` | see above | required | Decides everything shown |
| `items` | `{ ref, title }[]` | required | The selected Added Values |
| `value` / `domain` / `reasons` | | by action | See the table |
| `proposedFlows` | `{ count: number; domain: string; canChange?: boolean }` | — | `accept-pending` only: how many have a flow their initiator proposed, and the name of the domain accepting them. Draws the line above. `canChange: false` (a Project Manager without the flow right) keeps only its first sentence; default `true` |
| `onConfirm` | by action | required | The page's cue to make the change, then close, and say so (a toast, or `BulkActionFailedModal`) |
| `items[].href` | `string` | — | Makes that reference a blue link that opens the Added Value in a new tab; without it the reference is plain grey text |
| `defaultExpanded` | `boolean` | `false` | Open the list at first. Each time the dialog opens, everything starts again |
| `loading` | `boolean` | — | Confirm spins; Cancel locks; nothing closes the dialog until it is done |

## The list

Collapsed until asked for (a disclosure button, `aria-expanded`). Each line is the reference in the link colour and the title, cut with "…" (the whole title is the hover `title`).

## Tokens

`Modal` (`lg`, 640: Figma draws 592, between `md` 512 and `lg`; no ✕, Cancel closes). The footer is `ModalCancel` and `ModalConfirm` (40 high). **Both rejects** (`reject` and `reject-pending`) use the dialog's `critical` tone: a grey Cancel and a red Confirm; every other action is `secondary` and `primary`. The fields are the system's own `Input`, `Select` and
`Checkbox`; a checkbox sits in a bordered box as Figma draws it.

## Accessibility

- A `dialog` named by its title; focus is trapped, Escape closes, focus returns to what opened it.
- Each per-Added-Value field is named for it ("Reason for VCP-12345", "Multipart Value for VCP-12345").

## Don't

- **Don't build the fields yourself.** Pass the `action`.
- **Don't make the change in `onClose`.**
- **Don't offer a flow choice per Added Value.** A bulk Accept takes each one's proposed flow; to change one, or keep it in the domain, that Added Value is accepted on its own (`AcceptPendingAVModal`).
- **Don't tell a Project Manager who can't choose flows how to change one.** Pass `canChange: false` when `PROJECT_MANAGER_AV_RIGHTS.page.flow` is off for them.
