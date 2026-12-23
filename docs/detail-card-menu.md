# DetailCardMenu *(component)*

The ⋮ button at the head of an Added Value page, and the menu it opens: Edit and Delete for an
admin and for the AV's initiator, with the moves between Draft, Pending and Backlog that the
person's role and the AV's status allow. A user who didn't raise the AV gets nothing, so no ⋮.

Read off Figma's `Detail_Card_Menu` (the button: default, hover, pressed) and `AV_Options_Dropdown`
(five menus, by role and status). The admin's moves on a Rejected AV and on one that is accepted or
in progress are the live product's, adopted on 13 Nov 2026; Figma does not draw them yet.

## Composed of

| Piece | Tier |
|---|---|
| `IconButton` | atom |
| `Menu` | component |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `DetailCardMenu` | The actions on one Added Value, at the head of its page |
| `Menu` | Any other list of actions off a trigger |

## What it offers

**The component owns which actions appear**, the way `StatusTag` owns status → tone, so no page
decides it again.

| `role` | `status` | Menu |
|---|---|---|
| user who didn't raise it (`initiator={false}`) | any | no ⋮ at all |
| user | Draft | Move to Backlog · Edit · Delete |
| user | any other | Edit · Delete |
| admin | Draft | Move to Backlog · Edit · Delete |
| admin | Pending | Move to Backlog, Move to Draft · Edit · Delete |
| admin | Backlog | Move to Pending, Move to Draft · Edit · Delete |
| admin | Rejected | Move to Backlog, Move to Pending, Move to Draft · Edit · Delete |
| admin | Completed | Edit · Delete |
| admin | any other (Accepted, a domain step, Review) | Move to Backlog, Move to Draft · Edit · Delete |
| admin, or a Project Manager with the Delete right | a deleted AV (`deleted`), on its page | Delete permanently |
| admin, or a Project Manager with the Delete right | a deleted AV, in its row of Deleted Values (`trigger="row"`) | View details · Restore |
| anyone else (a user, a Project Manager without the Delete right or off their own projects) | a deleted AV, in its row | View details |
| anyone else | a deleted AV, on its page | no ⋮ at all |

The moves sit above a divider, then Edit, then Delete in the critical colour. Figma draws the
first five menus. The last three rows were decided on 13 Nov 2026 from what the live product
offers an admin:

- **Rejected is not final.** An admin can reopen a rejected AV (Move to Pending), park it or send
  it back to its initiator as a draft. This replaces the 9 Nov 2026 rule that a rejection could
  not be undone.
- **Work in progress can be parked or sent back to Draft.** A domain step (For QA, In QA…) is in
  progress like Accepted and Review.
- **Completed gets no moves.** The live product was not checked for it, so nothing is assumed.

A user's moves are unchanged: one, on a Draft.

### A user who didn't raise the AV

Decided 3 Dec 2026 with the Kanban board (Figma VCP Pages - Flows, K12 and its note `2238:724`: "a card's menu offers exactly
what the AV page offers that person"), and drawn for the AV page on 9 Dec (`2425:9170`, approved by the design lead). **A user
gets Edit and Delete only on an AV she raised**: she is its initiator, or one of them. An assignee who isn't gets neither, and
no Move to Backlog on a Draft either (a draft is its initiator's). That leaves nothing, so **there is no ⋮**, on the AV page or
in a My Values row: not an empty menu, not a greyed-out button. Pass `initiator={false}` for her; the default, `true`, is the
menu as before. An admin's menu doesn't depend on it.

### A deleted AV

AV VCP-14510, decided 23 Dec 2026. Pass `deleted` and the AV's status, flow and initiator no longer matter: what counts is who can restore it. An
Admin can, and so can a Project Manager with the Delete right on an AV of a project they manage (`projectManager` with `rights.delete`). For them,
on the AV's page the ⋮ holds **Delete permanently** alone, because Restore is in the notice (`deletedBanner()`); in a row it holds **View details** and **Restore**. The two are never in one menu, so nobody
deletes for good while reaching for Restore. Delete permanently only asks: the page opens `ConfirmDeleteAVModal` with `permanentDeletion()`.

Everyone else reads a deleted AV only: a user, a Project Manager without the Delete right, and a Project Manager on an AV they initiated in a
project they don't manage (`role="user"`). In a row they get **View details** alone; on the AV's page, no ⋮ (Figma VCP Pages - Flows `2592:13319`,
`2574:6076`).

### Remove from flow

Designed 7 Dec 2026 (Figma VCP Pages - Flows, 07a). An admin gets **Remove from flow** after Edit and before Delete while
the AV's flow is still live on it: pass `flow` (`proposed` or `under-way`) on the AV of the domain the flow is assigned
to. A Completed AV whose flow is under way reads Edit · Remove from flow · Delete; a Pending one with a proposed flow,
Move to Backlog, Move to Draft · Edit · Remove from flow · Delete. A user never gets it, and neither does a Draft (its flow
is only chosen). The page asks first (`RemoveFromHandoffFlowModal`), then raises `toast(removedFromHandoffFlow())`.

### A Project Manager

VCP v2 (decided 9 Dec 2026, option A; Figma VCP Pages - Flows, Project Manager section `2394:2471`, Note · 12). On an AV of a
project they manage, pass `role="admin"` with `projectManager={{ rights }}` (the Permissions page's) and `initiator` when they raised it
(for them it defaults to `false`). On the AV page, `AVPage`'s `header.projectManager` passes it for you.
They get the Admin's items only where a right allows them, by one owned list, `PROJECT_MANAGER_AV_RIGHTS.menu`:

| Item | Needs |
|---|---|
| Move to Backlog, Move to Pending, Move to Draft (and so reopening a Rejected AV) | Move to Backlog or Pending, reopen rejected AVs |
| Edit | Edit any of the project's AVs, not only their own |
| Remove from flow | Remove an AV from its flow |
| Delete | Delete AVs (off until a Super Admin turns it on) |

With the default rights a Pending AV on a proposed flow reads Move to Backlog, Move to Draft · Edit · Remove from flow: no Delete.
**What an initiator has stays theirs whatever the rights**: on an AV they raised, Edit, Delete and a Draft's Move to Backlog. Left
with nothing, there is **no ⋮**, as for a user who didn't raise the AV. On every other AV, pass `role="user"` as for any User.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `role` | `'user' \| 'admin'` | `user` | Admins can move an AV between Draft, Pending and Backlog, reopen a Rejected one and park one in progress |
| `initiator` | `boolean` | `true` (`false` with `projectManager`) | The person looking raised this AV (its initiator, or one of them). `false` for a user who didn't: no ⋮ at all. An admin's menu doesn't depend on it. For a Project Manager it defaults to `false`, so a page that forgets it gives nothing past their rights |
| `status` | `string` | — | A user gets a move only on a Draft; an admin on everything but Completed. Without a status there are no moves |
| `onEdit`, `onDelete` | `() => void` | — | Edit and Delete. It only reports; the page opens the editor or the confirm dialog |
| `onMoveToBacklog`, `onMoveToDraft`, `onMoveToPending` | `() => void` | — | The moves |
| `flow` | `'proposed' \| 'under-way'` | — | The AV's flow is still live on it. Only on the flow's own domain's AV; an admin then gets Remove from flow |
| `onRemoveFromFlow` | `() => void` | — | Remove from flow. It only reports; the page asks first (`RemoveFromHandoffFlowModal`) |
| `deleted` | `boolean` | — | The AV is in Deleted Values: its own two menus for whoever can restore (an Admin; a Project Manager with the Delete right), View details alone for everyone else (above) |
| `onViewDetails`, `onRestore` | `() => void` | — | A deleted AV's row |
| `onDeletePermanently` | `() => void` | — | A deleted AV's page. It only reports; the page asks first |
| `projectManager` | `{ rights }` | — | With `role="admin"`: the viewer is a Project Manager on an AV of a project they manage. The Admin's items only where a right allows them; `initiator` then counts, as for a user. See *A Project Manager* |
| `label` | `string` | `AV options` | The button's accessible name |
| `trigger` | `'header' \| 'row'` | `header` | `header`: the ⋮ beside an AV page's status buttons. `row`: the grey ⋯ (`neutral-tertiary`) in a table row's Actions column (`AVListPage`'s My Values), as every table's row menu is |
| `className`, `ref` | | | On the wrapper |

## Tokens

The button is an `IconButton` `neutral` (the outlined grey) with `shape="square"` (`radius.sm`), a
`dots-three-outline-vertical-fill` glyph (the filled dots), 36 to look at, the same height as the status buttons it sits beside (Figma draws it 32 beside 37-high buttons, so the two did not line up; 40 on a touch screen). The list has
no icons, as the design draws it; Delete turns its warning glyph off (`icon: false`) and keeps the critical colour and the
"destructive action" qualifier for a screen reader. The menu is `Menu`'s: `surface.elevated`,
`shadow.menu`, rows `label-sm-medium`, Delete in `accent.critical.outline.content`. No new tokens.

## Accessibility

- The button is named ("AV options") and is a menu button (`aria-haspopup`, `aria-expanded`); the
  menu is `Menu`'s, with its arrows, type-ahead and Escape.
- Delete is in the critical colour and is last; `Menu` also gives it a screen-reader qualifier
  ("destructive action"), so colour is not the only thing that sets it apart. The page should still confirm it.
- 36 is under the 40 touch minimum, so a touch screen gets 40.
- A user who didn't raise the AV gets **no button**, rather than one that opens nothing or is disabled: there is nothing to tab
  to, and nothing announced that she can't use. Her status buttons, if she has any, are still there.

## Don't

- **Don't decide the menu's contents on the page.** Pass the role, the status and, for a user, `initiator`.
- **Don't hide the ⋮ on the page, or leave out `onEdit` and `onDelete`, for a user who didn't raise the AV.** Pass
  `initiator={false}`: the menu owns that rule, as the Kanban card's menu follows it.
- **Don't make Delete act at once.** It reports; confirm in a dialog.
- **Don't pass `flow` on another domain's AV of the flow,** or once the flow is completed or stopped. Remove from flow is the
  flow's own domain's, while the flow is live.
- **Don't move to the Backlog without asking why.** Move to Backlog opens `MoveToBacklogModal`, whose feedback is required.
- **Don't add a second menu to the same page header.** This is the one for the AV.
