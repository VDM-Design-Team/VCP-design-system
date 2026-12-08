# HandoffFlowLibrary *(pattern)*

A domain's reusable **flows** as one card: a title and what a flow is, **Add Flow**, then one row per flow with its name,
its route and a ⋮ menu of **Edit**, **Duplicate** and **Delete**.

Part of the V2 **Handoff Flows** feature (AV VCP-14289, audit briefs ADMIN-D32-01 and SA-D06-01). V2's "Handoff Flows" page was
the functional reference. It was first called **Flows** here, because Handoff already means delivering finished work in VCP
(2 December 2026); on 8 December 2026 the lead renamed it **Handoff Flows**, V2's own name, everywhere (5.0.0).

## Composed of

| Piece | Tier |
|---|---|
| `Button` | atom |
| `HandoffFlowRoute` | atom |
| `Icon` | atom |
| `IconButton` | atom |
| `Select` | atom |
| `Skeleton` | atom |
| `Tag` | atom |
| `CardHeader` | component |
| `EmptyState` | component |
| `HandoffFlowAVList` (`HandoffFlowAvList`): its `HandoffFlowAV` type only, for `usedOn` | component |
| `Menu` | component |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `HandoffFlowLibrary` | The list of flows on the Handoff Flows page: a domain's own (Admin), or every domain's (Super Admin) |
| `HandoffFlowRoute` | One route on its own, read-only |
| `DomainCard` | A plain admin list of names (tags, roles, statuses) |
| `TableCard` | Records with columns to sort and page |

## Who sees what

The card never decides rights. It draws what its props allow, and the page passes only what the viewer may do.

| Viewer | Props | What they get |
|---|---|---|
| A domain's **Admin** | their domain's flows, `onAdd`, `onEdit`, `onDuplicate`, `onDelete` | Their own domain's flows, all four actions |
| A **Super Admin** | every domain's flows, `showOwner`, `domainFilter` and the handlers | Every flow with the domain it is assigned to, filterable by that domain |

A User doesn't see the list: Handoff Flows is for Admins and Super Admins only (decided 3 Dec 2026).

A row with `canManage: false` has no menu even when the handlers are given: a flow the viewer may see but not change.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `flows` | `HandoffFlowLibraryFlow[]` | required | `{ id, name, steps, owner?, skip?, usedBy?, usedOn?, canManage? }`. `steps` is the route, Start step first. `owner` is the domain it is assigned to, the first step when left out (flows saved before 4.0.0). `skip` is kept for the editor, not shown |
| `title` | `string` | `Handoff Flows` | The card's `h2`, and the list's name |
| `description` | `ReactNode` | what a flow is | Under the title |
| `status` | `ready \| loading \| error` | `ready` | `loading` draws three placeholder rows; `error` draws the failure |
| `onRetry` | `() => void` | — | The Retry after `error` |
| `onAdd` | `() => void` | — | Draws **Add Flow**, and the same button in the empty state |
| `addLabel` | `string` | `Add Flow` | |
| `onEdit` / `onDuplicate` / `onDelete` | `(flow) => void` | — | Each one given adds its item to every row's ⋮ menu. The card only reports; the page opens the editor or the confirmation |
| `showOwner` | `boolean` | `false` | Each row's assigned domain as a tag: the Super Admin's view. It need not be the route's first step |
| `unavailableDomains` | `Record<domain, 'flows-off' \| 'inactive'>` | `{}` | Domains where Handoff Flows is off or that are inactive. A flow through one is tagged "Can't take new AVs", with the reason under its route |
| `domainFilter` | `{ options, value, onChange, allLabel? }` | — | A filter by assigned domain in the header. `value` `''` is every domain |
| `className`, rest | | | On the `<section>` |

## States

| State | What shows |
|---|---|
| Flows | One row each: name, assigned domain (Super Admin), route, "In use on N AVs" when any AV proposed it or is on it, ⋮ |
| A flow that can't take new AVs | The same row, in its place, with its ⋯, plus a **Can't take new AVs** tag after the name and a line per such domain under the route. See below |
| No flows | "No flows yet", what a flow is for, and **Add Flow** when the viewer may add |
| Filtered to nothing | "No flows are assigned to Governance", and how to see every flow. No Add: adding is not what the filter asked |
| Loading | Three placeholder rows, `aria-busy`, and "Loading flows" in a status for screen readers |
| Failed | "Handoff Flows couldn't load", that nothing changed, and **Retry** |

Success and failure of an action (a flow added, deleted, duplicated) are the page's to announce, with a toast from the
recipes (`src/components/toast/recipes.ts`).

## Flows in use

"In use on 3 AVs" (`usedBy`) is the number of AVs that proposed the flow (Pending, Backlog or Rejected, not accepted
yet) or are on it. Drafts, completed and stopped flows don't count. It matters because **a flow in use keeps its steps
and can't be deleted** until those AVs are removed from it (decided 7 December 2026, replacing 2 December's "an AV
keeps the route it started with"). Its name can always change. The page's edit and delete dialogs repeat the number,
and list the AVs from `usedOn`; this list only passes it on.

## Flows that can't take new AVs

A flow whose route passes a domain where **Handoff Flows is off**, or that is **inactive** (`unavailableDomains`), can't take
new AVs (decided 7 December 2026). Nothing about it is hidden or greyed: it keeps its place, its ⋯ and every action.
It gets a **Can't take new AVs** tag (`Tag` `sm`, tonal warning) after its name, and one line under its route for each
such domain, in route order, a domain that comes twice said once:

| Why | Line |
|---|---|
| Handoff Flows is off in the domain | "Handoff Flows is off in Content. AVs already under way on this flow still finish the route." (a flow no AV uses: the first sentence only) |
| The domain is inactive | "Marketing is inactive. AVs that reach its step wait there until it is active again." |

**No number** (decided 7 December 2026): `usedBy` counts AVs that only proposed the flow too, and those can't be
accepted onto it, so they won't finish it. Whether the second sentence shows depends on `usedBy` (or `usedOn`'s length)
above 0. The reason is `handoffFlowBlockReason` from `lib/handoff-flow-route`, shared with the
editor's warning. Figma: VCP Pages - Flows, page Handoff Flows, 01.

## Tokens

| Part | Token | Utility |
|---|---|---|
| Card | `surface.elevated`, `radius.md`, 24 padding | `bg-surface-elevated rounded-md p-6` |
| Description, "In use on" | `text.tertiary` | `text-text-tertiary` |
| Row rule | `stroke.subtle` | `border-stroke-subtle` |
| Flow glyph tile | `surface.brand.faint`, `text.brand.medium` | `bg-surface-brand-faint text-text-brand-medium` |
| Flow name | `text.primary`, `body-sm-semibold` | `text-text-primary text-body-sm-semibold` |
| Owner tag | `Tag` `sm`, tonal info | from `Tag` |
| "Can't take new AVs" tag | `Tag` `sm`, tonal warning | from `Tag` |
| Why it can't, under the route | `text.secondary`, `body-sm-regular`; its icon `accent.warning.outline.content` | `text-text-secondary text-body-sm-regular` |

The dark theme comes for free: every colour is a semantic token.

## Accessibility

- **The card is a region named by its title**, and the flows are a list named by the same title. Each flow's name is an
  `h3`, so a screen reader can move flow by flow.
- **Each route is its own ordered list**, named "Route of {flow}" (see `HandoffFlowRoute`).
- **Each ⋮ is named for its flow**: "Actions for Build in Development". A column of identical "More actions" buttons
  would be impossible to tell apart.
- **The domain tag reads "Assigned to Product"**: the words "Assigned to" are visually hidden, so the tag is not just a
  domain name floating after the flow's name.
- **The domain filter is named "Assigned domain"** and uses the lighter filter edge (`edge="neutral"`), as every filter
  does. It is the full 40 size: no compact filters.
- **Loading is announced** once ("Loading flows"), and the placeholder rows are hidden from assistive technology.
- **"Can't take new AVs" is words, not a colour**, and the line under the route says why. Its warning icon is
  decoration (`aria-hidden`): the sentence carries it.

## Don't

- **Don't show Add or the menus to someone who may not use them.** Leave the handler out; never draw the control and
  refuse afterwards.
- **Don't delete without asking.** `onDelete` only reports the choice. The page confirms first and says how many AVs use
  the flow.
- **Don't merge or reorder a route's steps here.** The editor owns the route.
- **Don't hide or grey out a flow that can't take new AVs.** AVs may still be on it, and the Admin may fix its route:
  tag it and say why.
- **Don't call it "Handoff Flows".** Handoff is delivery in VCP.
