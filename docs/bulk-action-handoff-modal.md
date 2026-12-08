# BulkActionHandoffModal *(pattern)*

Handing several Added Values on at once: **"Handoff 4 Added Values"**, one page per Added Value with a **Handoff Date**, **Demo Links** and **Attachments** (a late one also has the Overdue banner, **Overdue Reason** and **Additional Notes**), **Publish** for Development, and `PaginationDots` between two arrows to step between them. Built to Figma's `Bulk_Action_Handoff_Popup` (both `Overdue` variants) and `_Bulk_Action_Handoff_Popup_Footer`.

## Composed of

| Piece | Tier |
|---|---|
| `Checkbox` | atom |
| `IconButton` | atom |
| `PaginationDots` | atom |
| `Modal` | component |
| `HandoffForm` | pattern |
| `HandoffAvModal` | pattern |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `BulkActionHandoffModal` | Handing off two or more selected Added Values, each with its own details |
| `HandoffAVModal` | Handing off one |
| `BulkActionConfirmModal` | The other bulk actions, which collect one field |

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `open` / `onClose` | `boolean` / `() => void` | required | |
| `items` | `BulkHandoffAV[]` | required | `{ ref, title, href?, overdueDays?, attachments?, defaultDate?, nextStep? }`; `overdueDays` gives that Added Value the banner, reason and notes; `nextStep` (`HandoffNextStep`, on a flow) gives it the inactive-domain warning (below) |
| `domain` | `'design-governance' \| 'development'` | `design-governance` | `development` also draws **Publish** |
| `onHandoff` | `(drafts: Record<ref, BulkHandoffDraft>) => void` | required | One draft per Added Value, once |
| `loading` | `boolean` | `false` | Handoff spins, Cancel locks, and nothing closes the dialog until it is done |

## Behaviour

- **Each page is `HandoffForm`**, the form `HandoffAVModal` draws, so a single handoff and a bulk one ask for the same things: a **Handoff Date**, chosen from the calendar, is required; a late one must say why (**Overdue Reason**); **each needs something to review, at least one demo link or one attachment** (decided 13 Nov 2026; a file already on the Added Value counts until it is removed); notes are optional; a link that is typed must be a valid `https://` address. See `docs/handoff-form.md` for the form's own behaviour (links, attachments, focus).
- **Handoff is disabled until every Added Value is complete** (Figma's "All Handoff Details Filled = No"), by `isHandoffComplete`. Its description says how many are missing. (The single dialog asks on submit instead.)
- **Attachments are `Attachments`**: the files already on the Added Value and the ones just picked, each previewable on click (the viewer opens over the popup: a modal over a modal is fine, Escape closes only the preview and focus returns to the card) and removable (staged: the ids come back in `removedAttachments`).
- **The pager is pinned beside the buttons**, so it does not scroll with the form. **At the first or last Added Value the arrow you pressed is `aria-disabled`, not `disabled`**, so it keeps focus instead of dropping it to the page.
- **Stepping loses nothing**: every page stays mounted (the others are hidden), so each keeps what was typed. It resets when the popup opens.
- **The reference is a blue link that opens the Added Value in a new tab** when it has an `href`; otherwise plain grey text.

## On a flow

Designed 7 December 2026 (Figma VCP Pages - Flows, section "Handoff Flows · bulk Handoff with AVs on a flow", B1–B3). In a bulk
Handoff **each Added Value does what its own Handoff does**: one on a flow, not at its last step, moves on to the flow's next
step (a System copy, Pending, in that step's domain); the others, and one at its flow's last step, go to Review. The dialog
itself does not change, and does not say where each one goes (B2).

- **Its next step's domain is inactive** (B2b): pass that Added Value's `nextStep`, `{ domain, reason }`, as
  `HandoffAVModal` takes it (`reason` is `unavailableDomains[domain]`). Its own page then shows the same warning banner as a
  single handoff, under its reference and before the form:

  > **Marketing is inactive**
  > It's the next step of this AV's flow. After the handoff the AV goes there as Pending and waits until Marketing is
  > active again.

  The handoff still goes ahead: the banner is not one of the details Handoff waits for. **Handoff Flows off** at the next domain
  shows nothing, since AVs already on a flow finish it. Leave `nextStep` out for an Added Value off a flow or at its last step.
- **After the handoff, the page says so in one toast** (B3), a `success` with no recipe, since it is raised only here (see
  *Writing toast copy* in `docs/toast.md`): **Added Values handed off**, then "3 are ready for review. 1 moved on to the next
  step of its flow." A count of 0 drops its sentence; several on flows say "their flows"; with Development's Publish the
  title is **Added Values handed off and published**.

## Tokens

`Modal` at the system's **`lg` (640)**, not Figma's 592; the footer is `ModalCancel` and `ModalConfirm` (40 high), the arrows are `IconButton`'s `neutral-tertiary`. The line under the title is the reference in `text.link` or `text.tertiary` and the title in `text.primary`.

## Accessibility

- A `dialog` named by its title. The pager is a named group (`PaginationDots`) between two named arrow buttons, `aria-disabled` at the ends (so they keep focus).
- The disabled Handoff carries a description of what is missing; the Overdue banner and the inactive-domain banner are not announced on open (they are read in order on their page).

## Don't

- **Don't enable Handoff with an Added Value still incomplete.** The one you are not looking at is the one that was missed.
- **Don't use it for one Added Value.** Use `HandoffAVModal`.
- **Don't hold Handoff because an Added Value's next domain is inactive,** or decide the banner yourself. Pass its `nextStep` with the reason as it is.
