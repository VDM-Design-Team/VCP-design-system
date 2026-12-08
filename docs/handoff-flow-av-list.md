# HandoffFlowAVList *(component)*

The AVs a flow is in use on: each one's **ID**, its **title** as a link to the AV, and **where it is**, five at a time,
then how to take one off the flow. It is what "3 AVs" opens in Edit Flow's locked **Steps** card (`HandoffFlowEditorModal`)
and in "You can't delete this flow" (`HandoffFlowsPage`). `HandoffFlowAVListToggle` is that "3 AVs".

Part of the V2 **Handoff Flows** feature (AV VCP-14289), designed 7 December 2026: a flow AVs use keeps its steps and can't be
deleted until they are removed from it, so the Admin needs to see which they are. Figma: VCP Pages - Flows, page Handoff Flows,
02b (in Edit Flow) and 02f (paged, in the delete dialog).

## Composed of

| Piece | Tier |
|---|---|
| `Pagination` | atom |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `HandoffFlowAVList` | The AVs a flow is in use on, where an Admin decides what to do about them |
| `HandoffFlowAVListToggle` | The "3 AVs" in a sentence that opens and closes the list under it |
| `AVTable` | Any other list of AVs, with their columns, filters and actions |
| `HandoffFlowJourney` | Where one AV is on its flow |

## What it shows

| Part | What |
|---|---|
| A row | The AV's ID ("VCP-1206"), its title as a link (`href`, the AV page of the flow's own domain), and where it is |
| Where it is | Under way: "Under way · at Development, In Progress". Proposed: "Proposed · Pending in Product" (`whereHandoffFlowAVIs`) |
| Order | **Under way first, furthest along first** (by `step`), then proposed; ties keep the caller's order (`sortHandoffFlowAVs`) |
| Pages | Five per page (`pageSize`). More than five: the compact `Pagination` (Figma's Tiny) under the list. Five or fewer: none |
| Hint | "Open an AV, then ⋮ → Remove from flow." (`hint`; `null` for none) |

**In use** means an AV has proposed the flow (Pending, Backlog or Rejected, not accepted yet) or is on it. Drafts,
completed and stopped flows don't count: the caller leaves them out.

A list that gets shorter (an AV was removed) never leaves the page past its end.

## Props

### `HandoffFlowAVList`

| Prop | Type | Default | Notes |
|---|---|---|---|
| `avs` | `HandoffFlowAV[]` | required | `{ id, title, href, state, domain, status, step? }`: `state` `under-way` or `proposed`; `domain` where the flow is (under way) or the AV's own (proposed); `status` the AV's status there; `step` the step it is at, 0-based, for the order |
| `pageSize` | `number` | `5` | AVs per page |
| `hint` | `ReactNode` | "Open an AV, then ⋮ → Remove from flow." | Under the list. `null` for none |
| `label` | `string` | `AVs on this flow` | The list's accessible name |
| `className`, rest | | | On the wrapping `div`. Give it the `id` the toggle controls |

### `HandoffFlowAVListToggle`

| Prop | Type | Default | Notes |
|---|---|---|---|
| `count` | `number` | required | Reads "3 AVs", "1 AV" |
| `expanded` | `boolean` | required | Whether the list is open |
| `controls` | `string` | required | The list's `id` |
| `onClick`, rest | | | On the `button` |

## Tokens

| Part | Token | Utility |
|---|---|---|
| The list's edge and row rules | `stroke.default`, `radius.md` | `border-stroke-default rounded-md` |
| ID | `text.tertiary`, `caption-md-regular` | `text-text-tertiary text-caption-md-regular` |
| Title link | `text.link.*`, `body-md-medium` | `text-text-link-default text-body-md-medium` |
| Where it is | `text.secondary`, `caption-md-regular` | `text-text-secondary text-caption-md-regular` |
| Hint | `text.secondary`, `body-sm-regular` | `text-text-secondary text-body-sm-regular` |
| "3 AVs" | `text.link.*`, underlined | `text-text-link-default underline` |

The dark theme comes for free: every colour is a semantic token.

## Accessibility

- **A real list, named** ("AVs on this flow"), and each title a real link.
- **"3 AVs" is a button**, not a link: it opens something here rather than going somewhere. It carries `aria-expanded`
  and `aria-controls` (the list's `id`), and keeps focus when the list opens or closes.
- **The ⋮ in the hint is not read out.** A screen reader hears "Open an AV, then in its options menu choose Remove from
  flow."
- **Pages are the `Pagination`'s own**: a `nav` named "Pagination", each page a button, the current one `aria-current`.
  Changing page keeps focus on the page button.

## Don't

- **Don't list Drafts, completed or stopped flows.** They don't hold the flow.
- **Don't sort it yourself.** The order is decided here, so every place shows the same one.
- **Don't link to another domain's copy of the AV.** Link the flow's own domain's, where Remove from flow is.
- **Don't show the whole list at once.** It can be long; five at a time.
