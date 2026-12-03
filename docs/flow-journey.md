# FlowJourney *(component)*

Where an Added Value that goes through a **flow** stands: every visit of the route in order, each with its own status,
assignee, dates and points, and the whole flow's progress above them. On the AV page, in the right column, under the
detail card (`AVPage`'s `journey`). Before the AV is accepted, the same card shows the flow its initiator **proposed**:
the route only, who chose it and who decides. When a domain's Admin rejects its visit, the flow **stopped** there, and the
card says where.

How the card follows an AV from creation to completion was designed on FigJam (**AV · 12 An AV's life on a flow**,
approved 3 Dec 2026): a Draft's flow is only **chosen**; an AV moved to the Backlog or rejected before it was accepted
keeps its flow as **proposed, not started**; an AV moved to the Backlog mid-flow **pauses** it; and the visit you are
viewing lists the **stages** its step goes through when the flow left some of the domain's out. Nobody stops a flow on
purpose: it stops only when a step is rejected.

Part of the V2 **Flows** feature (AV VCP-14289, audit brief ADMIN-D34-01). V2's "Cross-Domain Duplication: Domain 3 of 4"
card was the functional reference: its details are kept, its hierarchy is redrawn.

## Composed of

| Piece | Tier |
|---|---|
| `Avatar` | atom |
| `FlowRoute` | atom |
| `Icon` | atom |
| `Skeleton` | atom |
| `Tag` | atom |
| `Banner` | component |
| `StatusTag` | component |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `FlowJourney` | An AV on a flow: where each domain's part stands and where the flow is now. Before it is accepted, the flow its initiator chose (`flowStatus="proposed"`) |
| `FlowRoute` | A route on its own, with no progress: a flow in the list, a preview |
| `StatusHistory` | One AV's own status changes over time |

## What it keeps apart

Each visit is a domain's own piece of work, with its own AV and its own status. V2 showed them as one list and left three
things to be guessed:

| | How it shows |
|---|---|
| **The visit you are viewing** (this page's AV) | Tinted, and labelled "You're viewing this" |
| **The visit the flow is at now** | A filled marker, labelled "Now here", and in the summary: "In progress: now at Development, step 2 of 4." |
| **A domain's part done, the flow not** | "Product's part is completed. The flow carries on in Development." |
| **The whole flow done** | "Flow completed. Every domain's part is done." Only when `flowStatus="completed"`, from the flow's own record. Never worked out from the visits: every visit Completed is not proof (see the `NotInferredFromVisits` story) |
| **The flow stopped** | "Flow stopped at Quality Assurance, step 3 of 4.", that visit labelled "Stopped here", and on an earlier visit whose part is done: "Development's part is completed. The flow stopped at Quality Assurance." Only when `flowStatus="stopped"`, from the flow's record: a Rejected visit on its own doesn't stop it, since it can be reopened |
| **The flow paused** | "Paused at Development, step 2 of 4: Development's AV is in the Backlog. The flow carries on when it is moved out.", that visit labelled "Paused here", and on an earlier visit whose part is done: "The flow is paused at Development." |

Every cue is in words as well as colour.

## Visits

| Visit | Marker | Shows |
|---|---|---|
| Completed | A check on the success tint | Its status, assignee, dates, points |
| The flow is here | Its number, filled | The same, and "Now here" |
| The flow stopped here | Its number on the critical tint | The same, and "Stopped here" instead of "Now here" |
| The flow is paused here | Its number, filled | The same, and "Paused here" (a filled warning tag) instead of "Now here" |
| The visit you are viewing, with `stages` | As above | Under its details: "Stages at this step" and the stages in order (`FlowRoute`, small), then "2 stages left out: For QA, In QA" (`leftOut`) |
| Reached, other status | Its number, outlined | The same |
| Not reached yet | Its number, outlined | "Not reached yet", and no details: none apply yet |
| After a stop | Its number, outlined | "Not reached": the flow won't get there unless it is reopened |

A domain that comes back is its own visit with its own number. A visit's domain name links to its own AV (`href`), except
on the visit you are already viewing; each link says its step ("Step 4: Product"), so two links to Product's AVs can be
told apart. A link is in the link colour at rest, so a step that opens its AV can be told from one that doesn't before
anyone hovers it.

**Missing is not zero.** A reached visit with no assignee says "Not assigned yet"; no points say "Not set". With neither
date, Dates says "Not set" once; with one, the arrow stays and says which end is missing ("06/11/2026 → Not set").
Points of 0 read "0 pts".

## States

| State | What shows |
|---|---|
| Chosen | A Draft's flow: "Chosen by Eve Kestrel, not proposed yet. When the AV is submitted, Product's Admin sees it and decides.", then the route |
| Proposed | "Proposed by Eve Kestrel. Product's Admin decides when accepting it, and can change it.", then the route (`FlowRoute`). No visits, statuses or labels: nothing is under way. The Admin is `domain`'s, the AV's own; a route that starts at another domain adds "It goes to Design (BESA) first." |
| Proposed, in the Backlog | "Proposed by Eve Kestrel, not started: the AV is in the Backlog. When it is moved to Pending, Product's Admin decides when accepting it.", then the route |
| Proposed, rejected | "Proposed by Eve Kestrel, not started: the AV was rejected before it was accepted. If it is reopened, Product's Admin decides again.", then the route |
| In progress | The summary, the note when your domain's part is done, then the visits |
| Completed | "Flow completed", then the visits |
| Stopped | "Flow stopped at {domain}, step n of m.", the note when your domain's part was done before it, then the visits |
| Paused | "Paused at {domain}, step n of m: {domain}'s AV is in the Backlog…", the note when your domain's part is done, then the visits |
| Loading | Three placeholder rows, "Loading the journey" for screen readers |
| Failed | "The journey couldn't load. The flow itself is unaffected." with **Retry** |

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `flowName` | `string` | required | Under the title |
| `visits` | `FlowJourneyVisit[]` | required | `{ id, domain, status?, assignee?, start?, due?, points?, href?, stages?, leftOut? }`, in route order. No `status`: not reached yet. `stages` / `leftOut`: the step's own stages when the flow customized them, shown on the visit you are viewing |
| `viewedId` | `string` | — | The visit this page is |
| `activeId` | `string` | — | The visit the flow is at; with `stopped`, the visit where it stopped; with `paused`, where it waits. Leave it out once the flow is completed, and before it starts |
| `flowStatus` | `FlowJourneyStatus`: `chosen \| proposed \| proposed-backlog \| proposed-rejected \| in-progress \| paused \| stopped \| completed` | — | The flow's own state. Before it starts (the route only): `chosen` on a Draft; `proposed` once submitted; `proposed-backlog` / `proposed-rejected` when its AV was moved to the Backlog or rejected before it was accepted. Under way: `in-progress`; `paused` while its AV is in the Backlog; `stopped` and `completed` only from the flow's record |
| `proposedBy` | `string` | — | Before it starts: who chose it |
| `domain` | `string` | the first step | Before it starts: the AV's own domain, the one the flow is assigned to, whose Admin decides. Pass it: since 4.0.0 a route can start elsewhere |
| `status` | `ready \| loading \| error` | `ready` | |
| `onRetry` | `() => void` | — | The Retry after `error` |
| `title` | `string` | `Flow` | The card's `h2` |
| `className`, rest | | | On the `<section>` |

Dates are ISO strings, shown through `useDateFormat` like every other date.

## Tokens

| Part | Token | Utility |
|---|---|---|
| Card | `surface.elevated`, `radius.md`, 24 padding | `bg-surface-elevated rounded-md p-6` |
| Viewed visit | `surface.brand.faint` | `bg-surface-brand-faint` |
| "You're viewing this" | `Tag` `variant="outline"` `tone="brand"` | |
| "Now here" | `Tag` `variant="filled"` `tone="info"`, like the filled marker beside it | |
| "Stopped here" | `Tag` `variant="filled"` `tone="critical"` | |
| "Paused here" | `Tag` `variant="filled"` `tone="warning"` | |
| A step's stages | `FlowRoute` `size="sm"` under a `stroke.subtle` rule; "Stages at this step" `text.tertiary`, the left-out line `text.secondary` | `border-stroke-subtle`, `text-text-tertiary`, `text-text-secondary` |
| Completed marker | `accent.success.tonal` | `bg-accent-success-tonal-surface-default text-accent-success-tonal-content-default` |
| Active marker | `action.primary` | `bg-action-primary-surface-default text-action-primary-content-default` |
| Upcoming marker | `stroke.default`, `text.tertiary` | `border-stroke-default text-text-tertiary` |
| Line between markers | `stroke.subtle` | `bg-stroke-subtle` |
| A step's link | `text.link.default`, `text.link.hover` | `text-text-link-default hover:text-text-link-hover hover:underline` |
| Stopped marker | `accent.critical.tonal` | `bg-accent-critical-tonal-surface-default text-accent-critical-tonal-content-default` |
| "Flow stopped" icon | `accent.critical.outline.content` | `text-accent-critical-outline-content-default` |
| "Part done" note | `surface.neutral.faint` | `bg-surface-neutral-faint` |

No tag is tonal: a tonal tag would vanish into the viewed visit's brand tint, and the viewed visit can be the one the
flow is at. "Now here" is filled rather than outlined because the info outline is under 4.5:1 in the dark theme at this
size; "Stopped here" is filled for the same reason.

The dark theme comes for free: every colour is a semantic token.

## Accessibility

- **A region named by its title** ("Flow"), and the visits are an ordered list named "Journey of {flow}".
- **Every visit starts with "Step 2:"** for screen readers, and the markers (number, check) are hidden: the step and the
  status are said in words.
- **Labels, not colour.** "You're viewing this", "Now here", "Stopped here", the status tag's text and "Not reached yet"
  say what the tint and the markers show. The stopped summary's icon is hidden: "Flow stopped" says it.
- **Each visit's details are a description list** (Assignee, Dates, Points). The arrow between dates is read as "to".
- **Loading is announced once**; the placeholder rows are hidden.
- **Proposed**: the route is an ordered list named "Route of {flow}" (`FlowRoute`), and the sentence above it says it is
  only chosen or proposed, and why it hasn't started, so nobody reads it as under way.
- **"Paused here"** is a word, like "Stopped here": the warning tint is not the only cue. A step's stages are an ordered
  list named "Stages of {domain} at step n".

## Don't

- **Don't mark the flow completed from the visits.** Pass `flowStatus="completed"` only from the flow's own record.
- **Don't merge a return visit into the first.** Product twice is two visits.
- **Don't show 0 for a missing value.** Leave it out and the card says "Not set".
- **Don't work out a progress percentage from the points.** Points are each visit's own, not a measure of the flow.
- **Don't show a proposed flow as under way.** Until the AV is accepted, pass `flowStatus="proposed"`: no statuses, no
  "Now here".
- **Don't leave `domain` out of a proposed flow.** Without it the route's first step is named as the deciding domain,
  which is wrong for a flow that starts at another domain.
- **Don't stop the flow from a visit's status.** A Rejected visit can be reopened; pass `flowStatus="stopped"` only from
  the flow's own record, as with `completed`.
- **Don't offer a way to stop a flow on purpose.** A flow stops only when a step is rejected (decided 3 Dec 2026).
- **Don't drop the flow when an AV goes to the Backlog or is rejected before acceptance.** It stays proposed
  (`proposed-backlog`, `proposed-rejected`) and the Admin decides when it comes back.
- **Don't show "Paused" for an AV that is simply waiting in Pending.** `paused` is only for an AV moved to the Backlog
  mid-flow.
