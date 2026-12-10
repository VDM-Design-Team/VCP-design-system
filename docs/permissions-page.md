# PermissionsPage *(pattern)*

The Super Admin's **Permissions** page: what a **Project Manager** can do on the Added Values of the projects they manage, one list for
all of them, under **one save bar**. It goes in `AppShell`'s `page` slot, behind the **Permissions** row of the Super Admin's rail
(under Accounts); the shell draws the sidebar, the top bar and the footer.

Built to Figma's Project Manager section (VCP Pages - Flows, node `2394:2471`: screen 05 `2394:2624`, screen 06 `2398:7318`, called
final 9 Dec 2026) and the FigJam flow Admin · 08. Part of VCP v2's Project Manager role.

## Composed of

| Piece | Tier |
|---|---|
| `PageTitle` | component |
| `PermissionsTable` | component |
| `SaveBar` | component |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `PermissionsPage` | The Permissions page, opened from the Super Admin's rail |
| `UserAccountModal` | Who is a Project Manager, and for which projects (Accounts) |
| `DomainSettingsPage` | One domain's modules, page access and settings |
| `PermissionsTable`, `SaveBar` on their own | The same parts inside something else |

## The page, top to bottom

| Part | What it is |
|---|---|
| The title | `PageTitle`: "Permissions", the page's `h1`. No ←: it is a top-level page |
| The card | A `section` named by its heading, **Project Manager**, 880 wide |
| The intro | "What a Project Manager can do on the Added Values of the projects they manage, in the domains they can open. On every other AV they are a User. Admins can always do all of it." |
| The table | `PermissionsTable` with `PROJECT_MANAGER_RIGHTS`: ten rights in five groups, a Project Manager switch each, and Admins **Always** |
| The footnote | "Saved changes apply to every Project Manager at once. Who is a Project Manager, and for which projects, is set in Accounts." |
| The save bar | `SaveBar`: "No unsaved changes" (05) or "1 unsaved change" (06), Cancel, Save Changes |

The rights, in order:

| Group | Rights |
|---|---|
| Incoming AVs | Accept or reject pending AVs · Move to Backlog or Pending, reopen rejected AVs |
| While the work runs | Edit any of the project’s AVs, not only their own · Assign and remove people · Move stages without being assigned, or skip one |
| Cycles | Move AVs into a cycle |
| Handoffs and flows | Accept or reject a handoff · Choose or change an AV’s Handoff Flow · Remove an AV from its flow |
| Removing | Delete AVs |

Until a Super Admin changes them, a Project Manager has every one but **Delete AVs** (`PROJECT_MANAGER_DEFAULT_RIGHTS`).

## What it guarantees

- **Nothing changes until Save Changes.** The page holds a draft; the bar counts each switch that differs from what is saved, so a
  switch flipped back drops off the count.
- **Cancel puts every switch back** to what is saved and stays on the page: there is no list to go back to. It doesn't ask first: only the flips since the last save are lost, each one click to redo (decided 9 Dec 2026, in the review of #571; written into Figma's Note · 06).
- **While a save is in flight** the switches lock and Save Changes spins.
- **Saved rights that change underneath** (a save landed, or they loaded late) are followed by a page with no edits; a page with edits
  keeps them.
- **Leaving with unsaved changes is asked.** The browser asks before the tab closes; `onDirtyChange` tells the app, which asks the
  system's leave question before the rail takes the person elsewhere (Figma 06's note).
- **Focus is never dropped.** Save Changes stays focusable when nothing is left to save; Cancel stays where it is.

## What the app does

It is **controlled for the saved rights and holds only the draft**. The app owns the rights, the save, the toasts and the route.

| Moment | What the app passes and does |
|---|---|
| Save Changes | `onSave(next)`: every right, as it should be saved. Return a promise and Save Changes spins until it settles |
| **Saved** | Pass the new `rights`, and show `toast(changesSaved())`, "Changes saved". The draft now matches, so the count goes to none |
| **The save fails** | Leave `rights` alone, so the edits stay, reject the promise, and show `toast(changesNotSaved())` |
| The rail, with changes unsaved | From `onDirtyChange(true, n)`: ask `ConfirmModal` with `confirmations.leavePage()`. Confirm leaves (the edits go); Cancel stays |
| What a Project Manager is offered | Follows the saved rights, by the same ids: their bulk bar (`PROJECT_MANAGER_BULK_RIGHTS`), their AV page (`PROJECT_MANAGER_AV_RIGHTS`; see `docs/status-progression.md` and `docs/detail-card-menu.md`). Without *Assign and remove people*, the edit page's Assignee is locked with `PROJECT_MANAGER_ASSIGNEES_LOCKED` (see `docs/detail-card.md`). Without *Choose or change an AV's Handoff Flow*, a bulk Accept's line says only where the AVs go (`proposedFlows.canChange: false`; see `docs/bulk-action-confirm-modal.md`). On the Kanban Board, a card of their projects moves as `progression` allows on its status (see `docs/kanban-board.md`); and an Admin's notifications about their projects' AVs reach them by the same rights (see *Who gets it* in `docs/notification-item.md`) |

```tsx
<AppShell
  sidebar={<Sidebar userType="super-admin" active="permissions" onNavigate={go} />}
  topBar={<TopBar user={user} />}
  page={<PermissionsPage rights={rights} onSave={save} onDirtyChange={setDirty} />}
/>
```

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `rights` | `ProjectManagerRights` | required | What is saved: each right on or off, by id |
| `onSave` | `(next) => void \| Promise` | required | |
| `saving` | `boolean` | `false` | A save in flight, for an app that tracks it rather than returning a promise |
| `onDirtyChange` | `(dirty, changes) => void` | — | Each time either changes, and once on mount |
| `title` | `string` | `Permissions` | The page's `h1` |
| `groups` | `ProjectManagerRightGroup[]` | `PROJECT_MANAGER_RIGHTS` | The rights, in groups |
| `className`, rest | | | On the wrapping `div` |

## Tokens

The card is 880 wide (`max-w-220`), 32 in from the sides, `surface.elevated` with `radius.md`, as Figma draws it. Its heading is
`body-lg-medium` `text.primary`, 8 from the top and 24 in; the panel is 24 in, 24 above and 16 below; the intro and the table, and the
table and the footnote, are 16 apart. Intro `body-md-regular` `text.secondary`; footnote `body-sm-regular` `text.secondary` (Figma 05's
grey). The save bar sits under a `stroke.subtle` rule. On a narrow screen the table scrolls
in its own box rather than squeezing. No new tokens.

## Accessibility

- "Permissions" is the page's `h1`; the card is a `section` named by its heading, **Project Manager**.
- The table is named "What a Project Manager can do"; each switch by its right and its column ("Delete AVs Project Manager"). Admins'
  **Always** is words, not a control.
- The count in the save bar is a polite status, and describes Save Changes.
- The leave question is the system's `alertdialog` (the app's `ConfirmModal`): it takes focus in and gives it back.

## Don't

- **Don't save a switch on the spot.** Everything waits for Save Changes, so the count and the leave question stay true.
- **Don't write the rights again.** They live in `PROJECT_MANAGER_RIGHTS`; a new right is added there.
- **Don't set rights per Project Manager here.** The page sets them for all of them at once; who is one, and for which projects, is Accounts'.
- **Don't drop the edits when a save fails.** Leave `rights` as it was and say so in a critical toast.
