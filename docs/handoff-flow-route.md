# HandoffFlowRoute *(atom)*

The route a flow sends an Added Value along: its domains in order, with an arrow between each.
"Product → Development → Product".

Part of the V2 **Handoff Flows** feature (AV VCP-14289, audit briefs ADMIN-D32-01, ADMIN-D33-01, SA-D07-01). The same
route reads the same everywhere it appears: in the list of flows, in the accept dialog's preview, and on the AV page's
Flow card.

## Composed of

An atom: one line of text, and `Icon` for the arrows (icons are sub-atomic).

## When to use

| Use | For |
|---|---|
| `HandoffFlowRoute` | Showing a flow's route, read-only: in a list, a preview, a table cell |
| `HandoffFlowLibrary` *(pattern)* | The whole list of a domain's flows, with their actions |
| `Breadcrumb` | Where a page sits in the app. A breadcrumb is links to go back to; a route is steps the work will take |
| `Timeline` | What already happened, with dates and people |

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `steps` | `string[]` | required | The domains in the order the work visits them. The first is where the work starts. Shown as given: a return visit is its own step |
| `size` | `sm \| md` | `md` | `md` is `body-sm` (14) for a list of flows; `sm` is `caption-md` (12) for a preview or a table cell |
| `emphasizeFirst` | `boolean` | `false` | The first step in `text.primary` at medium weight: where the work starts, in a route that hasn't started yet (the accept dialog, a proposed flow). Since 4.0.0 that need not be the domain the flow is assigned to |
| `label` | `string` | `Route` | The list's accessible name |
| `className`, rest | | | On the `<ol>` |

## Route rules live elsewhere

`HandoffFlowRoute` draws whatever it is given. It does not check the rules the flow editor keeps (at least two steps, one domain
each, a domain may come back but never twice in a row: `checkHandoffFlowSteps`). The editor validates; this only shows.

## Tokens

| Part | Token | Utility |
|---|---|---|
| Step text | `text.secondary` | `text-text-secondary` |
| The first step, with `emphasizeFirst` | `text.primary`, medium | `text-text-primary`, `text-body-sm-medium` / `text-caption-md-medium` |
| Arrow | `text.tertiary` | `text-text-tertiary` |
| Gaps | 8 between steps (`md`), 6 (`sm`) | `gap-2` / `gap-1.5` |

The arrow is decoration, so its contrast is not the 4.5:1 a word needs. The step text in `text.secondary` clears 4.5:1
on `surface.elevated` and `surface.canvas` in both themes.

## Accessibility

- **An ordered list**, named "Route": a screen reader hears "Route, list, 3 items" and then each domain. The order is
  the meaning, so it is carried by the markup and not by the arrows.
- **The arrows are `aria-hidden`.** Reading "arrow" between every domain would be noise.
- It takes no focus and fires no events.

## Don't

- **Don't merge repeated domains.** "Product → Development → Product" is three visits, and the journey card counts them
  that way too.
- **Don't use it to edit a route.** The flow editor's step list is the place to add, reorder and remove steps.
- **Don't write the route as a string** ("Product -> Development"). It would lose the list semantics, and the arrows
  would be read aloud.
