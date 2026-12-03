# FlowJourney *(component)*

The **Flow** card of an Added Value that goes through a flow: the route's domains as pills joined by arrows, the step the
AV is at selected, and a callout above it with the AV's status there. Nothing else. On the AV page, in the right column,
under the detail card (`AVPage`'s `journey`); read-only on the edit page, through `FlowChoice`'s `locked`, with one line
under it.

Ali redesigned the card while reviewing #506 (3 Dec 2026): the steps as pills, the AV's step selected, its status in a
callout, and **all the other text removed**, the flow's name under the title included. It was drawn on FigJam
(**AV · 12 An AV's life on a flow**, section `157:458`), decided question by question, and approved on 3 Dec 2026. It
replaces the card of #483, whose summary sentences, per-visit details (assignee, dates, points), links and "You're
viewing this" labels are gone.

Part of the V2 **Flows** feature (AV VCP-14289, audit brief ADMIN-D34-01).

## Composed of

| Piece | Tier |
|---|---|
| `Icon` | atom |
| `Skeleton` | atom |
| `Banner` | component |
| `StatusTag` | component |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `FlowJourney` | An AV on a flow, or with a flow chosen or proposed: its route and where the AV is on it |
| `FlowChoice` `locked` | The same card on the edit page, where a submitted AV's flow can't be changed |
| `FlowRoute` | A route on its own, with no step selected: a flow in the list, the choice's preview |
| `StatusHistory` | One AV's own status changes over time |

## Which step is selected

One step at most is selected (filled), with a callout above it holding the status. Every other step is a plain pill.

| Flow | Selected step | Callout | Decided |
|---|---|---|---|
| Under way (`in-progress`) | The step the flow is at (`activeId`) | That visit's status: In Progress, Review, Completed… | The same card on every AV of the flow: on an earlier step's AV, its part done, the flow's step is still the one selected (Q1) |
| Paused (`paused`) | Where it waits | Backlog | |
| Stopped (`stopped`) | Where it stopped | Rejected | |
| Completed (`completed`) | The last step | Completed | Only from the flow's own record |
| Before it starts (`chosen`, `proposed`, `proposed-backlog`, `proposed-rejected`) | The AV's own domain's step (`domain`): where the AV is now | Draft, Pending, Backlog, Rejected | A route that starts elsewhere selects that domain's step, not the first; a domain not on the route selects nothing (Q4) |

The callout holds `StatusTag` at `sm` (24 high, smaller than the 32 pill under it; Ali, 3 Dec 2026), so each status keeps its own colour (Q3). A visit's own `status` is shown when it has one;
otherwise the flow's state says it, as in the table. The steps are plain, not links to each domain's AV (Q2).

**Two steps to a line.** A route of more than two steps goes on to a new line every two steps, so it reads as pairs, and
a selected step on a later line has its callout's room above it. A domain that comes back is its own step.

## States

| State | What shows |
|---|---|
| Ready | The title, then the route with the selected step and its callout |
| With `note` | The same, then one line: the edit page's "A flow can't be changed when editing." (Q5) |
| Loading | Two placeholder pills, "Loading the flow" for screen readers |
| Failed | "The flow couldn't load. The AV and its flow are unaffected." with **Retry** |

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `flowName` | `string` | required | Not shown: it names the route for a screen reader ("Route of Build in Development") |
| `visits` | `FlowJourneyVisit[]` | required | `{ id, domain, status? }`, in route order. `status` shows in the callout when the visit is the selected step |
| `activeId` | `string` | — | Under way: the visit the flow is at; with `paused`, where it waits; with `stopped`, where it stopped. Leave it out once completed, and before it starts |
| `flowStatus` | `FlowJourneyStatus`: `chosen \| proposed \| proposed-backlog \| proposed-rejected \| in-progress \| paused \| stopped \| completed` | `in-progress` | Which step is selected, and the callout's status when the visit has none (see the table above). `stopped` and `completed` only from the flow's record |
| `domain` | `string` | the first step | Before it starts: the AV's own domain, whose step is selected. Pass it: since 4.0.0 a route can start elsewhere |
| `note` | `ReactNode` | — | One line under the route |
| `status` | `ready \| loading \| error` | `ready` | |
| `onRetry` | `() => void` | — | The Retry after `error` |
| `title` | `ReactNode` | `Flow` | The card's `h2` |
| `className`, rest | | | On the `<section>` |

**Deprecated, ignored** (4.2.0, removed in the next major): `viewedId` and `proposedBy`, and a visit's `assignee`,
`start`, `due`, `points` and `href`. Existing callers keep compiling; nothing they pass there is shown.

## Tokens

| Part | Token | Utility |
|---|---|---|
| Card | `surface.elevated`, `radius.md`, 24 padding | `bg-surface-elevated rounded-md p-6` |
| A step | `stroke.default` edge, `text.secondary`, `radius.pill`, 32 high | `border-stroke-default text-text-secondary rounded-pill h-8` |
| The selected step | `action.primary` | `bg-action-primary-surface-default text-action-primary-content-default` |
| Arrow between steps | `text.tertiary` | `text-text-tertiary` |
| Callout | `surface.elevated`, `stroke.default` edge, `radius.sm`, the menu shadow | `bg-surface-elevated border-stroke-default rounded-sm shadow-menu` |
| Callout's status | `StatusTag`, `sm` | |

The dark theme comes for free: every colour is a semantic token.

## Accessibility

- **A region named by its title** ("Flow"), and the route is an ordered list named "Route of {flow}": the flow's name is
  heard, though it isn't shown.
- **The selected step is `aria-current="step"`**, and it says in words what the picture shows: "Development, now here:
  In Progress". Paused, stopped and completed say "paused here", "stopped here" and "finished here". The callout comes
  after the step's name in the reading order, though it sits above it.
- **The arrows and the line breaks are hidden**: the list counts only the steps.
- **Loading is announced once**; the placeholder pills are hidden.

## Don't

- **Don't add text back to the card.** No flow name, sentence or per-step details: the steps and the callout carry it
  (decided 3 Dec 2026).
- **Don't select the AV you are on instead of the flow's step.** Under way, every AV of the flow shows the same card.
- **Don't mark the flow completed from the visits.** Pass `flowStatus="completed"` only from the flow's own record.
- **Don't stop the flow from a visit's status.** A Rejected visit can be reopened; pass `flowStatus="stopped"` only from
  the flow's own record.
- **Don't leave `domain` out before the flow starts.** Without it the first step is selected, which is wrong for a route
  that starts at another domain.
- **Don't merge a return visit into the first.** Product twice is two steps.
- **Don't make the steps links.** They are plain (decided 3 Dec 2026).
- **Don't offer a way to stop a flow on purpose.** A flow stops only when a step is rejected (decided 3 Dec 2026).
- **Don't show "paused" for an AV that is simply waiting in Pending.** `paused` is only for an AV moved to the Backlog
  mid-flow.
