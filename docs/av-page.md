# AVPage *(pattern)*

The main content of an Added Value's page, to read or to edit: the header, then two columns. It goes in `AppShell`'s `page` slot; the shell draws the sidebar, the top bar and the footer.

Built to Figma's `AV Page: Viewing AVs` (`AV in Draft Status`, `AV in Accepted`…) and `AV Page: Editing AVs` (`Editing Existing AV`) in Pages & Flows.

## Composed of

| Piece | Tier |
|---|---|
| `Button` | atom |
| `Banner` | component |
| `ConfirmModal` | component |
| `DescriptionCardTitle` | component |
| `DescriptionSection` | component |
| `HandoffFlowChoice` | component |
| `HandoffFlowJourney` | component |
| `InitiateToOtherDomain` | component |
| `StatusHistory` | component |
| `StatusProgression` | component |
| `StatusTag` | component |
| `PageTitle` | component |
| `AvReferenceActions` (exported as `AVReferenceActions`) | component |
| `DetailCardMenu` | component |
| `CommentSection` | pattern |
| `DeliverablesCard` | pattern |
| `DetailCard` | pattern |
| `MultipartSection` | pattern |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `AVPage` | An Added Value's page: to read it, or to write or edit one |
| `AVListPage` | A page that lists Added Values |
| The pieces on their own | One card of an AV somewhere else |

## The layout

| | Reading | Editing |
|---|---|---|
| **Header** | `PageTitle` `size="sm"`: the back arrow and the reference, and on the right the status buttons and then the ⋮ menu (`DetailCardMenu`). A **Draft** has the ⋮ menu and no status buttons: it is submitted from its edit page (Figma's `AV in Draft Status`, `1331:26533`) | `PageTitle` `md`: the back arrow and "Added Value Creation", no buttons and no menu |
| **Left column** | Title (the reference over the title) · Multipart · Problems · Solutions · Acceptance Criteria / Deliverables · Desired outcome · Status History · **Comments** | A **Title** field · Multipart · the four blocks · **Initiate to other Domains** · **Flow** (no Status History: it is for reading only) |
| **Right column** | The **Detail card**, the **Flow** card for an AV on a flow (or, before it is accepted, the flow its initiator proposed), then the **Deliverables card** | The **Detail card** |
| **Bottom** | — | **Discard** (red text), then the status buttons (**Save as Draft**, **Submit**), at the right |

The columns are 2 : 1 on a wide page and stack on a narrow one (it responds to its own width, not the screen's). 16 between them and between the cards, 32 in from the sides. **Comments** sits 32 below the Status History card, not 16: it is not a card, so the cards' gap left it crowded (decided 17 November 2026).
**Multipart** sits right under the title in both modes, before the four blocks: a parent's parts are what it is split into, so they come first (decided by design, 2 December 2026; until then it sat after the blocks). Figma's frames do not show a Multipart card.

## Typed sections: the page passes each piece's own props

```tsx
<AVPage
  header={{ title: 'VCP-123', backHref: '/assigned', backLabel: 'Back to Assigned', role: 'assignee', status: 'Accepted', onTransition }}
  title={{ reference: 'VCP-1234', value: 'Some Title Here' }}
  description={{ problem: { children: <DescriptionCard … /> }, solution: { … }, deliverable: { … }, 'desired-outcome': { … } }}
  history={{ count: 3, entries }}
  comments={{ currentUser, members, comments, onAddComment }}
  details={{ type: 'viewing', domain: 'development', value }}
  deliverables={{ domain: 'design', mode: 'view', links, files }}
/>
```

`details` is `DetailCard`'s props, `comments` is `CommentSection`'s, and so on. **A section shows only when the page gives it**, so what differs by status, role or domain is what the page passes: the pieces already
carry their own variants (the detail card's `type`, the header's `role` and `status`). Leave out the right column's pieces and the column goes.

**`mode`** (`view` by default, or `edit`) decides three things and nothing else: the title (text, or a **Title** field), whether Comments or Initiate shows, and where the status buttons are.
Everything inside the cards follows what it is passed (`DescriptionSection` is read-only without `onAdd`, `DetailCard` edits with its `type`).

## A rejected or backlogged AV says so, above the title

Figma's `AV Was Rejected/Backlogged` page draws the page with a `Banner` the width of the left column, above the title card: a **critical** one with the reason under it, and a **warning** one with the feedback under it. When the AV was turned down in another domain (one initiated across domains) the headline names it.

| | Headline here | Figma's |
|---|---|---|
| Rejected | "This Added Value was rejected" / "This Added Value was rejected in Development Domain" | "This Task was rejected" / "This Task was rejected in Development Domain" |
| Backlogged | "This Added Value was moved to the backlog" / "This Added Value was moved to the backlog in Development Domain" | "Remarks" / "Remarks from Development Domain" |

**The headlines are deliberately not Figma's** (decided 17 November 2026): both say what happened, and both say "Added Value", as the dialogs and toasts do. Figma's two banners should be updated to match.

```tsx
<AVPage banner={rejectedBanner({ message: reason })} … />
<AVPage banner={backloggedBanner({ message: remarks, domain: 'Development' })} … />
<AVPage banner={deletedBanner({ onRestore })} header={{ …, deleted: true, menu: { onDeletePermanently } }} … />
```

`rejectedBanner()` and `backloggedBanner()` carry the headline copy and the tone (and `live: 'off'`, since a banner on a page is read in document order); the page passes the reason or feedback, which is whatever the person who turned it down wrote (for a backlog, the feedback `MoveToBacklogModal` collects). Which AVs get one, and where the text comes from, is the page's: the pattern holds no data. Any other `Banner` can go in the same slot.

**Several at once:** pass a list, and they stack in its order, 16 apart, above the title. An AV initiated to other domains says so for each copy that was rejected or backlogged there ("…rejected in Development Domain", "…moved to the backlog in Content Domain").

## A deleted AV

Opened from Deleted Values (AV VCP-14510, decided 23 Dec 2026). `deletedBanner({ onRestore })` is a warning banner, "This Added Value was deleted" and "Restore it to make changes.", with
**Restore** in it. Pass `onRestore` for whoever can restore it (an Admin, or a Project Manager with the Delete right on their own projects' AVs); without it there is no
button and it says "To have it restored, send its link to your domain admin." (Figma VCP Pages - Flows `2574:6076`). It goes **first** in `banner`, above the
rejected or backlogged one the AV may already have. Set `header.deleted` with it, and give the page read-only comments: nothing can be changed until the AV is restored.

It is in the left column with the other two, not in `notice`: across the page, the open ⋮ menu (Delete permanently) would cover part of Restore.

## A Super Admin in an inactive domain looks only

When a domain is deactivated, a Super Admin can still open its pages and AVs, but nothing can be created, accepted, handed off or edited there until it is active again (decided 8 Dec 2026; Figma 12c). The page says so in its **`notice`**, a banner under the header across both columns:

```tsx
<AVPage
  notice={inactiveDomainBanner({ domain: 'Product' })}   // "Product is inactive" + what that means
  header={{ title: 'VCP-123', onBack, showStatusActions: false }}   // no status buttons, no ⋮ menu
  comments={{ ...comments, readOnly: true }}             // no box, no Reply, Edit, Delete or reactions
  …
/>
```

And in the shell, the top bar's **Create Added Value** is a disabled `Button`. `notice` is for the page, not the AV; `banner` stays the AV's own (rejected, backlogged), at the top of the left column. Any other page in the domain shows the same banner under its title.

## It is controlled and holds no data

It owns no state. The title, the cards, the comments and the status are the page's; this puts them in order.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `mode` | `'view' \| 'edit'` | `view` | Reading or editing |
| `header` | `AVPageHeader` | required | `title`, `type` (`default` or `new`), the back control, `role` + `status` (or `step` + `chain`) for the status buttons, `onTransition`, and `menu` (the ⋮ menu's handlers, and `initiator`: its contents come from `role`, `status` and whether this person raised the AV; a user who didn't gets no ⋮). The buttons and the menu show when reading, not when editing (`showStatusActions`). A Draft gets the menu without the buttons, by itself. `referenceActions` (`AVReferenceActions`' props, on `default` only): the Passed Product Domain seal, Copy link to task, and View Jira issue counterpart beside the reference (the Jira link for Development AVs that have a Jira issue; see `docs/av-reference-actions.md`). `projectManager` (`{ rights, as? }`, with `role="admin"`): a Project Manager on an AV of a project they manage; the buttons and the ⋮ keep the Admin's only where the rights allow (`PROJECT_MANAGER_AV_RIGHTS`; see `docs/status-progression.md`, `docs/detail-card-menu.md`) |
| `header.deleted` | `boolean` | — | The AV is in Deleted Values: no status buttons, and the ⋮ has only Delete permanently, for whoever can restore (an Admin; a Project Manager with the Delete right), and none for anyone else. Goes with `deletedBanner()` |
| `banner` | `BannerProps \| BannerProps[]` | — | A notice above the title, the column's width: an AV that was rejected or backlogged says so, and why. `rejectedBanner()` and `backloggedBanner()` write the two the design draws. A list stacks them, in order |
| `notice` | `BannerProps \| BannerProps[]` | — | A notice about the page, not the AV: under the header, across both columns. `inactiveDomainBanner()` writes the one for a Super Admin in an inactive domain. A list stacks them |
| `title` | `{ reference?, value, onChange?, label?, placeholder?, error?, disabled?, parent? }` | — | `DescriptionCardTitle`'s states: editing with no `onChange` is read-only; `disabled` greys the field; `parent` marks a multipart child |
| `description` | `{ problem?, solution?, deliverable?, 'desired-outcome'? }` | — | Each is `DescriptionSection`'s props without `type` |
| `multipart` / `history` | `MultipartSectionProps` / `StatusHistoryProps` | — | `history` is for reading: an editing page never draws it, even if it is passed |
| `comments` | `CommentSectionProps` | — | Reading only |
| `initiate` | `InitiateToOtherDomainProps` | — | Editing only. `disabled` for an Added Value handed off from another domain |
| `journey` | `HandoffFlowJourneyProps` | — | Reading only, under the detail card: the Flow card, the route of the AV's flow with the step the AV is at selected and its status in a tooltip on hover and focus (V2 Handoff Flows, AV VCP-14289; redesigned 3 Dec 2026). Before the AV is accepted, the AV's own step (`flowStatus: 'proposed'`); once a domain rejects its visit, where it stopped (`'stopped'`) |
| `flow` | `HandoffFlowChoiceProps` | — | Editing only, under "Initiate to other Domains": keep it in the domain or send it through one of its flows (V2 Handoff Flows, AV VCP-14289). Drawn as a card. The Admin sees the choice when accepting (`AcceptPendingAVModal`'s `flow.suggested`) |
| `details` | `DetailCardProps` | — | The right column |
| `deliverables` | `DeliverablesCardProps` | — | Reading only, under the detail card |
| `actions` | `{ onDiscard?, discardLabel?, confirmDiscard?, progression? }` | — | Editing: Discard and `StatusProgression`'s props, at the bottom right. `confirmDiscard` makes Discard ask first ("Are you sure you want to discard this Added Value?"), and `onDiscard` fire only on Confirm; what happens after (back to My Values, a toast) is the page's |

## Not here, on purpose

- **Undo / Redo**, the **more-options menu's** contents, and the **missing-information error flow**: not drawn into this pattern yet.
- State-specific content (rejected or backlogged notices, the initiated-to-other-domain view): whatever the page passes, since the pieces carry their own variants.

## Accessibility

- One `h1`, from `PageTitle`. The reading title is an `h2`; every block and card keeps its own heading.
- The status buttons have one home at a time: the header when reading, the bottom bar when editing, so a screen reader never meets them twice.
- Each piece keeps its own keyboard behaviour. Discard is a real button, in the tab order after the cards and before the status buttons.

## Don't

- Don't put role or status logic in the page: pass what applies, leave out what does not.
- Don't draw the status buttons in both places.
- Don't put a page's notice in `banner`. `banner` is about the AV and sits in the left column; `notice` is about the page and spans both.
- Don't fetch inside the sections' props: pass data in, handle changes out.
