# HandoffFlowChoice *(component)*

Whether an Added Value stays in its domain or goes through one of the domain's **flows**, and which: two answers,
**Keep it in Product** or **Send it through a flow**, then **Which flow**, with the chosen flow's route and the domain it
goes to next.

Part of the V2 **Handoff Flows** feature (AV VCP-14289, audit brief ADMIN-D23-01). V2 had one select whose first option was
"Keep it local (no flow)" and no preview; this keeps its choice and says what will happen before anything is confirmed.

## Composed of

| Piece | Tier |
|---|---|
| `HandoffFlowRoute` | atom |
| `Icon` | atom |
| `RadioGroup` | atom |
| `Select` | atom |
| `Spinner` | atom |
| `Banner` | component |
| `Field` | component |
| `HandoffFlowJourney` | component |
| `StatusTag` | component |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `HandoffFlowChoice` | Choosing a flow for one AV: in the AV form (`AVPage`'s `flow`) and in the accept dialog (`AcceptPendingAVModal`'s `flow`) |
| `InitiateToOtherDomain` | Making a **copy** of the AV for other domains to work on at the same time. A flow sends **this** AV through domains in turn. Both can be used on one AV |
| `HandoffFlowEditorModal` | Making or changing a flow |

## Who chooses

Decided 2 December 2026: **the initiator and the Admin can both choose.**

1. **The initiator**, in the AV form: the **Flow** card under "Initiate to other Domains" (`variant="card"`). Their
   choice is a proposal; the hint says the Admin sees it and can change it. Until the AV is accepted, its page shows
   it under the details (`HandoffFlowJourney` with `flowStatus="proposed"`).
2. **The Admin**, accepting: the dialog opens on the initiator's choice (`suggested`), its option says who chose it, and
   the Admin keeps it, changes it, or keeps the work in the domain. What the Admin confirms is what happens.

Only the domain's own flows are offered: a flow is assigned to one domain, and only that domain can send work along it.
Its route can start at that domain or another (since 4.0.0): then the work goes to the Start step's domain first.

## When it can be changed

Decided 3 Dec 2026 (FigJam **AV · 12 An AV's life on a flow**):

- **A Draft needs no flow.** It saves with none; **Submit** asks for one ("Choose a flow, or keep it in …"). A Draft that
  already has one chosen keeps it, and its page says it is chosen, not proposed yet (`HandoffFlowJourney` `chosen`).
- **A flow can't be changed when editing.** Once the AV is submitted, the edit form passes `locked`, and the choice gives
  way to the AV page's Flow card (`HandoffFlowJourney`), read-only, with one line under it: "A flow can't be changed when
  editing." (Ali's Flow card redesign, approved 3 Dec 2026). Only the Admin, accepting, changes a proposal.
- **The Backlog and a rejection keep it.** An AV moved to the Backlog or rejected before it was accepted keeps its flow
  as proposed; the Admin decides when it comes back.
- **Users meet flows only here and on the AV page.** The Handoff Flows page is for Admins and Super Admins.

## Flows that can't take new AVs

Decided 7 December 2026 (Figma VCP Pages - Flows, 03 and 04). A flow whose route passes a domain where **Handoff Flows is off**,
or that is **inactive**, can't take new AVs. Pass those domains as `unavailableDomains`, the same map as `HandoffFlowsPage`'s.

| Where | What |
|---|---|
| **Which flow** | Such a flow is listed, in its place, but can't be chosen: "Marketing first (can't take new AVs)". **No reason** in the option: an initiator doesn't see domain settings, and the Admin's Handoff Flows page says why |
| None can take new AVs | **Send it through a flow** is off, **Keep it in Product** is chosen, and one line says why: "None of Product's flows can take new AVs right now, so it stays in Product." The AV can still be submitted |
| A flow chosen before it stopped taking new AVs | The initiator's proposal in the accept dialog, or a Draft's choice: it stays chosen, with the error **at once** under **Which flow**, the reason included: "Marketing first can't take new AVs: Marketing is inactive. Choose another flow, or keep it in Product." (Handoff Flows off: "…: Handoff Flows is off in Quality Assurance."; when no other flow can: "Keep it in Product.") No route under it. The error goes as soon as another flow, or the domain, is chosen |

Until then the choice is not complete: `handoffFlowChoiceComplete(value, flows, unavailableDomains)` is `false`, so the accept
dialog's Confirm and the form's Submit take focus to **Which flow** instead of going ahead. Nothing is switched for the
person: the flow they (or the initiator) chose stays until they choose again.

## States

| State | What shows |
|---|---|
| Kept in the domain | The two answers; nothing more |
| Send it through a flow, none chosen | **Which flow** with "Choose a flow" |
| A flow chosen | Its route, the Start step first, and "After Product's part it goes to **Development**, whose Admin accepts it, assigns it and sets its dates." |
| A flow that starts at another domain | Its route, and "It goes to **Development** first, whose Admin accepts it, assigns it and sets its dates." |
| The initiator's choice | Chosen to begin with; its option reads "Build in Development (chosen by Ali H.)" |
| The initiator's choice has gone | Nothing chosen in its place. A warning: "The flow Ali H. chose is no longer offered — “Straight to Development” isn't one of Product's flows any more. Choose another, or keep it in Product." |
| Confirm tried with no flow | "Choose a flow, or keep it in Product." at **Which flow** (`showRequired`) |
| The domain has no flows | **Send it through a flow** is off: "Product has no flows yet." |
| Some flows can't take new AVs | Listed, not choosable: "Marketing first (can't take new AVs)" |
| None can | **Send it through a flow** is off, and "None of Product's flows can take new AVs right now, so it stays in Product." |
| The chosen flow can't take new AVs | The error at once: "Marketing first can't take new AVs: Marketing is inactive. Choose another flow, or keep it in Product." No route |
| Loading | "Loading Product's flows" with a spinner, under **Send it through a flow** |
| Failed | "Handoff Flows couldn't load. No flow can be chosen until they do. Retry, or keep it in Product." with **Retry** |
| Locked, proposed | The Flow card: the route as pills, the AV's own domain's step selected with Pending in its tooltip, and "A flow can't be changed when editing." No radios, no select |
| Locked, under way | The same card with the flow's step selected (In Progress; Backlog when paused, Rejected when stopped; the last step Completed when completed), and the same line |

**Nothing is routed, or kept, silently.** The component never picks a flow the person didn't, and never swaps a missing
one for "keep it in the domain".

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `domain` | `string` | required | The AV's domain, whose flows these are |
| `flows` | `{ id, name, steps }[]` | required | The flows assigned to the domain. `steps` is the route, Start step first: this domain or another |
| `value` | `{ mode: 'local' } \| { mode: 'flow', flowId }` | required | Controlled. `flowId` `''` until one is chosen. `initialHandoffFlowChoice(suggested)` gives the starting one |
| `onChange` | `(value) => void` | required | |
| `suggested` | `{ flowId, name, by }` | — | The initiator's choice, in the accept dialog. `name` says which, if it has gone since |
| `status` | `ready \| loading \| error` | `ready` | Whether the flows have loaded |
| `onRetry` | `() => void` | — | The Retry after `error` |
| `showRequired` | `boolean` | `false` | Say what is missing, once a confirm was tried |
| `label` | `ReactNode` | `Flow` | The group's name |
| `flowHint` | `ReactNode` | what a flow does | Under **Send it through a flow**. The form adds that the Admin can change it |
| `variant` | `default \| card` | `default` | `card` in the AV form, as a card of its own |
| `disabled` | `boolean` | `false` | |
| `locked` | `HandoffFlowChoiceLocked`: `{ name, steps, state, at?, status? }` | — | The AV was submitted, so its flow can't be changed: the Flow card (`HandoffFlowJourney`) shows it read-only instead of the choice, with "A flow can't be changed when editing.", and `flows`, `value` and `onChange` are not used. `state`: `proposed` (the step of `domain` is selected), or `in-progress`, `paused`, `stopped` (with `at`, the 0-based step), `completed` (the last). `status`: the selected step's tooltip; left out, the state says it (Pending, Backlog, Rejected, Completed). `label` is the card's title |
| `unavailableDomains` | `Record<domain, 'flows-off' \| 'inactive'>` | `{}` | Domains where Handoff Flows is off or that are inactive. A flow through one is listed but can't be chosen; chosen already, it shows the error |
| `className`, rest | | | On the wrapping `div` |

`handoffFlowChoiceComplete(value, flows, unavailableDomains?)` says whether a choice can go ahead: kept in the domain, or one of
`flows` chosen that can take new AVs (with `unavailableDomains` and the flows' `steps`).

## Tokens

| Part | Token | Utility |
|---|---|---|
| Card (`variant="card"`) | `surface.elevated`, `radius.md`, 16 padding | `bg-surface-elevated rounded-md p-4` |
| Card title | `title-sm-semibold` | `text-title-sm-semibold` |
| Route panel | `surface.neutral.faint`, `stroke.subtle` | `bg-surface-neutral-faint border-stroke-subtle` |
| "After … it goes to" | `text.secondary`, the next domain `text.primary` medium | `text-text-secondary`, `text-text-primary text-body-sm-medium` |
| "None of Product's flows can take new AVs…" | `text.secondary`, `body-sm-regular`; its info icon `text.tertiary` | `text-text-secondary text-body-sm-regular` |

The radios, the select, the banners and the spinner bring their own. The dark theme comes for free.

## Accessibility

- **One group, named "Flow"**, with real radio buttons: arrow keys move between the two answers. Each answer's hint is
  its description, so "Only Product works on it." is heard after "Keep it in Product".
- **Which flow** is a labelled, required select. Its error is tied to it, and a blocked confirm takes focus there
  (`focusFirstInvalid`); while the flows can't be chosen, to the checked answer.
- **What appears comes after what caused it.** Choosing "Send it through a flow" adds the flow list below it, never above,
  and switching back removes only what is below; focus stays on the radio.
- **The route is an ordered list** named "Route of {flow}" (see `HandoffFlowRoute`), so the order is heard.
- **Locked, it is the Flow card**, a region named by `label` ("Flow"), with nothing to operate: its line says why ("A
  flow can't be changed when editing."), so a screen reader isn't left looking for the choice. The selected step says
  where the AV is in words ("Product, now here: Pending"); see `HandoffFlowJourney`.
- **Loading is a status**, announced once; the failure is a banner with its own **Retry**.
- **A flow that can't take new AVs is a disabled option whose label says so**, not a greyed one alone. Chosen already, the
  select is `aria-invalid` and described by the error from the start, so it is heard with **Which flow**, before anything
  is pressed.
- **"None of … can take new AVs" follows the disabled answer**, in reading order, so the reason comes right after it.

## Don't

- **Don't preselect a flow the initiator didn't choose.** Without their choice it starts kept in the domain.
- **Don't fall back silently** when the initiator's flow has gone: say so, and let the Admin choose.
- **Don't offer another domain's flows.** Only the AV's domain can send it along its own flows.
- **Don't merge it with "Initiate to other Domains".** A copy for each domain and one AV in turn are different things.
- **Don't let a submitted AV's flow be changed in its edit form.** Pass `locked`; a disabled choice would look changeable
  later, and only the Admin changes a proposal, when accepting.
- **Don't require a flow to save a Draft.** Ask for one at Submit.
- **Don't hide a flow that can't take new AVs, or swap it for another.** List it, say it can't take new AVs, and when it
  is the one chosen, show why and let the person choose again.
