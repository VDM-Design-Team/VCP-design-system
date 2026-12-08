# HandoffFlowsPage *(pattern)*

The main content of the **Handoff Flows** page: the title, the list of flows, and the dialogs behind it: add, edit and duplicate
(`HandoffFlowEditorModal`) and delete (`ConfirmDeleteModal`). It goes in `AppShell`'s `page` slot; the shell draws the sidebar,
the top bar and the footer. In the sidebar, **Handoff Flows** sits after Task Log Trail (decided 2 December 2026).

Part of the V2 **Handoff Flows** feature (AV VCP-14289).

## Composed of

| Piece | Tier |
|---|---|
| `HandoffFlowAVList` (`HandoffFlowAvList`) | component |
| `Modal` | component |
| `PageTitle` | component |
| `ConfirmDeleteModal` | pattern |
| `HandoffFlowEditorModal` | pattern |
| `HandoffFlowLibrary` | pattern |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `HandoffFlowsPage` | The whole page: **`<AppShell page={<HandoffFlowsPage flows={…} domains={…} domain="Product" onSave={…} onDelete={…} />} />`** |
| `HandoffFlowLibrary` on its own | The list inside something else |
| `HandoffFlowEditorModal` on its own | Adding or editing a flow from somewhere other than this page |

## Two views

| Viewer | Props | What they get |
|---|---|---|
| A domain's **Admin** | `domain` = their domain | The flows assigned to their domain; new flows are created only there |
| A **Super Admin** | no `domain`, every domain's flows | Every flow with the domain it is assigned to, a filter by that domain, and **Assign to** in the dialog |

Rights are the app's to decide: the page draws what its props allow. A User doesn't get the page: Handoff Flows is for Admins
and Super Admins only (decided 3 Dec 2026). A User meets a flow on its AVs, in the Flow card and the flow tag.

**The list stops at a reading width** (`max-w-4xl`) on a wide screen. A flow's row is its name, its route and a ⋮;
stretched across a wide screen, the ⋮ ends up far from the name it acts on.

## It holds which dialog is open, not the data

The app owns the flows. The page opens and closes the dialogs and hands over what was asked:

- **`onSave(result, { mode, flow })`** after Add, Edit or Duplicate. `result` is `HandoffFlowEditorModal`'s:
  `{ name, owner, route, skip, copies }`. On Add or Duplicate, add **every one of `copies`**: one flow, or, when a Super
  Admin assigned several domains (8 December 2026), one per domain, each starting in its own. The app's toast then says
  how many: "“Build in Development” was added to 3 domains."
- **`onDelete(flow)`** after the delete was confirmed.

Return a promise from either and the page shows the work in flight (Save or Delete spins, nothing closes), closes the
dialog when it resolves, and keeps it open with the error when it rejects: the error's `message` is shown. Raising the
toast on success is the app's (`toast(changesSaved())`, see `docs/toast.md`).

The Super Admin's domain filter is applied here, to the flows given. The names each domain already uses are worked out
from the same list, so the editor catches a clash before saving. Pass `domainStages` for the editor's Customize.

## Deleting

**A flow AVs use can't be deleted** (decided 7 December 2026, replacing 2 December's "AVs keep their route"). In use
means an AV has proposed it (Pending, Backlog or Rejected) or is on it (`usedBy`); Drafts, completed and stopped flows
don't count.

- **A flow no AV uses:** "Delete this flow?" names it: "It is no longer offered for new AVs. This can't be undone." A
  Draft that chose it loses that choice; its initiator picks again on Submit (the app's to clear).
- **A flow in use:** "You can't delete this flow" instead: "“Build and check” is in use on **4 AVs**. Remove them from
  the flow, then delete it." **4 AVs** opens the list of them (`usedOn`, `HandoffFlowAVList`), five at a time, then "Open an
  AV, then ⋮ → Remove from flow." **Close** is its one button, so it has no ✕ (a second "Close", heard twice).
  `onDelete` is never called for it.

Editing a flow in use keeps its steps and lets its name change: see `docs/handoff-flow-editor-modal.md`. Figma: VCP Pages -
Flows, page Handoff Flows, 02d to 02f.

## Handoff Flows off or a domain inactive

**A flow through a domain where Handoff Flows is off, or that is inactive, can't take new AVs** (decided 7 December 2026). Pass
those domains as `unavailableDomains` (`{ Marketing: 'inactive', Content: 'flows-off' }`); the page hands them to both:

- **The list** (`HandoffFlowLibrary`) tags each such flow "Can't take new AVs" and says why under its route: "Handoff Flows is off in
  Content. AVs already under way on this flow still finish the route." or "Marketing is inactive. AVs that reach its step
  wait there until it is active again."
- **The editor** (`HandoffFlowEditorModal`) lists those domains in the steps as "Marketing (inactive)", not to be chosen, and
  warns on a step already on one. Saving is still allowed.

Turning Handoff Flows off and making a domain inactive are the Super Admin's, on the Domains page; this page only shows what
follows. Figma: VCP Pages - Flows, page Handoff Flows, 01 (the list) and 02c (the editor).

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `title` | `string` | `Handoff Flows` | The `h1` |
| `flows` | `HandoffFlowLibraryFlow[]` | required | One domain's flows, or (Super Admin) every domain's. Give a flow in use its `usedBy` and, for the list, `usedOn` |
| `domains` | `string[]` | required | Every domain, in the order to list them |
| `domain` | `string` | — | The domain whose page this is. Leave it out for the Super Admin's page |
| `canManage` | `boolean` | `true` | `false` draws the list read-only, with no dialogs |
| `status` | `ready \| loading \| error` | `ready` | Passed to `HandoffFlowLibrary` |
| `onRetry` | `() => void` | — | The Retry after a failed load |
| `onSave` | `(result, { mode, flow? }) => void \| Promise<void>` | required | |
| `onDelete` | `(flow) => void \| Promise<void>` | required | Only for a flow no AV uses |
| `unavailableDomains` | `Record<domain, 'flows-off' \| 'inactive'>` | `{}` | Domains where Handoff Flows is off or that are inactive. Passed to `HandoffFlowLibrary` and `HandoffFlowEditorModal` |
| `className`, rest | | | On the wrapping `div` |

## What it lays out

The title (the page's one `h1`), then the card, in a column 32 in from the sides (`px-8 pb-8`), as the other pages lay
it out. The page is "Handoff Flows"; the card says whose flows they are, so the two never repeat each other: **"Product’s
flows"** on a domain's page, **"All flows"** on the Super Admin's (decided 2 December 2026).

## Accessibility

The title is the page's one `h1`; the card is a region named by its heading ("Product’s flows", "All flows"). A failed delete is announced in the dialog
(`role="alert"`). Everything else is the pieces' own: see `docs/handoff-flow-library.md` and `docs/handoff-flow-editor-modal.md`.
Every dialog hands focus back to the control that opened it when it closes. **A deleted flow's ⋮ goes with its row**, so
after a delete focus goes on purpose: to the ⋮ of the flow now in its place, else the one before, else Add Flow.

## Don't

- **Don't lay the page out again in the app.** Pass the data and the handlers.
- **Don't close a dialog before the save is done.** Return a promise and the page does it.
- **Don't delete a flow in use from the app** either: the page refuses it; the server should too.
- **Don't decide rights here.** Pass `canManage` and `domain` from what the viewer may do.
- **Don't add a second `h1`.**
