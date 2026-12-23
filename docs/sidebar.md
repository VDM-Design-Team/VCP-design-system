# Sidebar

The app's primary navigation rail: logo, the nav set for whoever is looking,
and "Report a problem" pinned to the bottom, with at least 32 above it so it
never reads as the last nav item, even in a rail with no room to spare. The
last piece `AppShell` was waiting on.

Read off the Figma `SideBar` section (`2349:935`, audit batch 3, 8 Sep 2026).

## Composed of

| Piece | Tier | Role here |
|---|---|---|
| `SidebarItem` | component | Every row, including the pinned footer row |
| `Tooltip` | atom | The label of a collapsed row, which has no visible one |
| `Menu` | component | The domain switcher's dropdown, when shown |
| `Logo` | atom | The wordmark, or the diamond alone when collapsed |
| `Icon` | atom | The collapse toggle's double chevron |

The import rows are checked against the real imports — `npm test` fails if
this list drifts, and fails a pattern composing fewer than two pieces.

## When to use

| Use | For |
|---|---|
| `Sidebar` | The app's primary navigation |
| `TopBar` | App chrome above the page — they stack, they don't replace |
| `Tabs` | Sections of one page |
| `Menu` | A temporary list of choices over a trigger |

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `userType` | `SidebarUserType` | `'user'` | Which rail the design draws. Ignored when `items` is given |
| `items` | `SidebarNavItem[]` | — | Override the nav set, for a rail the design hasn't drawn |
| `hiddenRows` | `string[]` | — | Keys of the rows this person can't open here (Page access, or a module that's off). Each is left out; a group with no rows left goes too. See below |
| `givenRows` | `string[]` | — | Keys of the Admin rows Page access gives a domain's Users (`'manage'`, `'planning/planning-list'`, `'planning/gantt-chart'`). Each comes in where the Admin rail has it. `user` and `user-dev` only; ignored with `items`. See below |
| `projectManager` | `boolean` | `false` | The person is a Project Manager here: a User's rail gets **Manage**, where the Admin rail has it. `user` and `user-dev` only (Admin wins); ignored with `items`. See below |
| `active` | `string` | — | The `key` of the current row — top-level (`'drafts'`) or a sub-row (`'planning/gantt-chart'`). A sub-row's group starts open in the expanded rail |
| `defaultOpen` | `string[]` | — | Keys of rows with sub-items that start open — `'archive'`, `'planning'` |
| `onNavigate` | `(key: string) => void` | — | A row press, for rows without an `href`: a top-level row's key, or a sub-row's (`'archive/completed'`) |
| `collapsed` | `boolean` | `false` | The 76-wide rail |
| `onToggleCollapse` | `() => void` | — | Omit to hide the floating toggle entirely |
| `showDomainSelector` | `boolean` | `false` | **Off by default** — see below |
| `domain` / `domains` / `onDomainChange` | — | — | The switcher's value and options. No `domain`: the switcher shows `domainPlaceholder` |
| `domainPlaceholder` | `string` | `Choose a domain` | What the switcher says while no domain is chosen |
| `label` | `string` | `'Main'` | The `<nav>`'s accessible name |

## It owns the nav vocabulary, and that is deliberate

`NAV_BY_USER_TYPE` maps each of the four user types to its rows. That looks
like the thing issue #68 spent a day pulling *out* of `StatusTag` and
`StatusProgression`, and the difference is worth stating.

**A domain names its own workflow steps.** They are configured, renameable,
and unknowable at build time, so the components had to take them as data.

**The design names the nav rows.** `_VCP_SideBar_Item_Preset` is twelve named
presets, and which of them each user type sees is *drawn* — four rails, eight
variants with their minimised twins. That is design vocabulary, not product
configuration, so it lives in one place here the way status → tone lives in
one place in `StatusTag`.

`items` is the escape hatch for a rail the design has not drawn yet. If it
starts being used routinely, the vocabulary has moved and this should follow.

| User type | Rows |
|---|---|
| `user` | Dashboard, My Values, Assigned, Drafts, Task Log Trail, Holiday Registry, Archive▾ |
| `user-dev` | + Kanban Board, after My Values |
| `admin` | Dashboard, My Values, Manage, Assigned, Drafts, Task Log Trail, Handoff Flows, Archive▾ |
| `admin-dev` | + Kanban Board, after My Values; + Planning▾ |
| `super-admin` | Dashboard, Accounts, Permissions, Domains, Domain Budget, Handoff Flows, Contact List |

▾ = has sub-items. `Archive` opens Completed / Rejected / Backlogs;
`Planning` opens Planning List / Gantt Chart / Holiday Registry.

**A user's Holiday Registry is a top-level row** (decided 9 Nov 2026). A user reads the registry but has no
Planning group, so the row stands on its own, after Task Log Trail, with the `calendar-dots` glyph. Its key is
the Planning sub-row's, `planning/holiday-registry`: one page and one route for everyone, and `active` marks
whichever row the rail has. (Figma's user rail drew the entry twice and no Planning group; this is the
resolved version.)

**A super admin's Domain Budget** (`domain-budget`, the `wallet` glyph) is where every domain's points for a quarter
are set, as Figma's super admin rail draws it (Domain Budget Edit, `696:54963`).

**Handoff Flows** (`flows`, the `git-branch` glyph) is where an Admin or the super admin manages the routes that send an AV
through several domains (V2 Handoff Flows, AV VCP-14289; the page is `HandoffFlowsPage`). An Admin's sits after Task Log Trail; the
super admin's before Contact List, where V2 had it (decided 2 December 2026). A user's rail has none yet: letting a
domain's users see its flows waits on the Domains AV (VCP-14294).

**Kanban Board** (`kanban`, the `kanban` glyph) is the Development domain's board of a cycle's stages (V2 Kanban,
AV VCP-14299; the page is `KanbanPage`). It sits right after My Values for the domain's Admins and its Users, as the
Kanban frames draw it (K1, K11; decided 3 December 2026). Only Development has it, so it is in the two `-dev` rails,
and `user-dev` exists for it: a Development user's rail is a user's plus this row. Page access can still turn the
page off for a domain's Users or Admins; then the rail drops the row (pass `items`).

## Sub-rows are destinations

Every built-in sub-row has a key, the parent's key and its own joined by a
slash, so it routes like a top-level row:

| Group | Sub-row keys |
|---|---|
| `archive` | `archive/completed`, `archive/rejected`, `archive/backlogs`, and `archive/deleted` (**Deleted**, the Deleted Values page) in every rail that has Archive (AV VCP-14510, 23 Dec 2026) |
| `planning` | `planning/planning-list`, `planning/gantt-chart`, `planning/holiday-registry` |

Pressing one calls `onNavigate` with its key; passing it as `active` marks it
the current page (`aria-current="page"`) and opens its group in the expanded
rail. Collapsed, the group is a flyout, so it stays shut until it is pressed.
In an `items` override a sub-row (`SidebarNavSubItem`) may carry a `key` the
same way; one with its own `href`, `onNavigate` or `selected` keeps them.

**`admin-dev` is not in the Claude Design export.** The export had three
roles; the design has four, and `Admin Dev` is the only rail with `Planning`.
`user-dev` came later, with the Kanban Board (3 December 2026).

**`Status` is not a nav item.** It exists in the preset set, with its own
dropdown, and appears in no rail — confirmed 8 Sep 2026. It is deliberately
absent here, so nobody re-derives it from the presets.

## Rows that are off aren't there

The rail shows only what the person can open (decided 9 Dec 2026; VCP Pages - Flows, Domain settings 13a–13c). Pass
`hiddenRows` the keys of the rows that are off for them in this domain, and each is left out:

- **A page Page access turns off** for their column (Admin or User): Task Log Trail off for Product's Users is
  `hiddenRows={['task-log']}`.
- **A page whose module is off** for the domain: the Dashboard off is `['dashboard']`; Cycles off takes its pages
  (`'planning/planning-list'`, `'planning/gantt-chart'`) and the Kanban Board (`'kanban'`).
- **A sub-row** goes on its own and its group stays for the rows left (Gantt Chart off: Planning keeps Planning List and
  Holiday Registry). **A group with no rows left goes too**, so there is never an empty Planning.

`hiddenRows` works on `items` as well. The app decides what is off; the rail only leaves it out. The rest of what was decided
is the app's, not the rail's:

- **A saved link or an open tab** to a page that's off still arrives. Page access refuses it with `AccessDenied` and
  `noPageAccess()` (with Go Back); a page whose module is off says so with `PageOff`.
- **With the Dashboard off**, signing in, switching to the domain and the logo open My Values, its first row.
- **A change shows at the person's next request**: the rail isn't redrawn under them while they are on a page.

## Rows a User is given

Page access can give a domain's Users a page that only the Admins' rails draw: Manage AVs, or a Planning page. Pass
`givenRows` those keys, and each row comes in **where the Admin rail has it** (decided 9 Dec 2026; VCP Pages - Flows,
Domain settings 13e). A Development User's rail takes its places from Admin Dev's, a User's from Admin's:

- **Each row goes just after the nearest row above it in the Admin rail that the User rail has too.** Given Manage AVs and
  Planning List in Development, Planning comes after Kanban Board, then Manage; the rest keeps its order.
- **A Planning page brings the Planning group with only what was given.** Planning List given, Gantt Chart not: Planning
  holds Planning List, and not Gantt Chart.
- **The group takes in the User's own Holiday Registry row**, so the page is listed once, inside Planning. Without a
  given Planning page, Holiday Registry keeps its own row.
- A key the Admin rail doesn't have, or a row the User rail has already, changes nothing.

**A page that is both given and off isn't given**, and brings nothing with it: with Cycles off, a given Planning List
doesn't pull Holiday Registry into a Planning group of one (decided 9 Dec 2026, in #564's review). `givenRows` is for the
`user` and `user-dev` rails; an `items` override is already the whole list, so it is ignored there.

## A Project Manager's rail

A Project Manager is a User with Admin rights on the AVs of the projects they manage (VCP v2; Figma's Project Manager section
`2394:2471`, called final 9 Dec 2026). Their rail is **a User's, plus Manage** (screen 10, `2407:2314`), which lists only
their projects' AVs. Pass `projectManager`, and Manage comes in the way a given row does: where the Admin rail has it, after
My Values (after Kanban Board in Development). Everything else is the User's own, **Holiday Registry included**.

- **An Admin who is also a Project Manager keeps the Admin rail** (screen 09: Admin wins where they are an Admin).
  `projectManager` adds nothing there, so Manage is listed once.
- `hiddenRows` still wins: a Manage the person can't open isn't there.
- **Holiday Registry stays**: the rail is a User's (decided 9 Dec 2026, in the review of #576). Figma's screens 10 and 11
  first drew the library's Admin variant as a stand-in; they now draw this rail, laid over the template's as screens 01–06
  do for Permissions.

## Collapsed

**The logo doesn't move or resize.** Collapsed, the diamond is 20 wide — the size it
is inside the expanded 200 lockup — and in both states the logo starts 22 in, which
centres the diamond on the nav glyphs' axis (x = 32). Toggling the rail only shows or
hides the wordmark beside it (design review, 7 Oct 2026).

At 76 the labels go and the glyphs stay on one axis. Every row hugs its glyph with
8 either side; a row with sub-items adds a 12 chevron (52 wide), and
opening it shows a flyout beside the row (`SidebarItem` documents it) — the rail does
not reflow. Two things keep the rail usable:

- **`aria-label` on every row**, which `SidebarItem` does — an icon-only link
  would otherwise announce as nothing.
- **A `Tooltip` on every row**, which *this* does. `SidebarItem` deliberately
  does not wrap itself: a tooltip on every row of an expanded rail would be
  noise, and the expanded rail already shows its labels. The promise its docs
  make is kept here.

**A parent row shows when the current page is inside it.** With `active` on a
sub-row, its parent wears the selected fill whenever the sub-row can't be seen:
always in the collapsed rail (the sub-rows live in the flyout), and in the
expanded rail while the group is closed (`SidebarItem` documents it).

The collapse toggle straddles the rail's right edge and uses the design's
**double** chevron (« »), not a single one. Omit `onToggleCollapse` and it
does not render — a rail nobody can collapse should not draw the control.

## The domain selector is off by default

`_Domain_Selection_Dropdown` sits inside the rail in the design as a
`hidden="true"` layer — present, not part of the default variant. So
`showDomainSelector` defaults to `false` and the rail matches what the design
draws.

The switcher is Figma's `_Domain_Selection_Dropdown`: a filled
trigger (`surface.neutral.subtle` with a 1px `neutral.outline.border` stroke, radius 8,
12 horizontal padding and a 40 height, the minimum target, 14 medium in `text.secondary`) with a 20 up-down caret that follows the border's colour through every state, opening the
system's `Menu` flush to the trigger's width (placed `absolute` inside the rail, so its `w-full` is the trigger's; a `fixed` panel's would be the screen's). The stroke is an addition to the design (design review): it takes the neutral outline family's states, so the border steps darker on hover and holds the pressed step while the menu is open; it is disabled when there are no domains. It is not the native `Select`,
whose popup the platform draws and a design cannot style. The trigger is named
"Domain: Product. Change domain" so the current value is announced. The open list marks
the current domain too: each item passes `selected`, so it is a `menuitemradio`
with `aria-checked` and a check icon, not only the trigger.

**No domain chosen.** Leave `domain` out and the switcher says `domainPlaceholder`, "Choose a domain" by default, and
nothing in the list is marked. It is for someone whose domain was switched off while they were in it: their next
request shows `AccessDenied` (`inactiveDomainAccess()`), and they pick another here (decided 8 Dec 2026, Figma 12a).
The trigger is then named "Choose a domain. No domain chosen": the words it shows come first.

## Accessibility

- One `<nav>` with an accessible name (`label`), so a screen reader can jump
  to it and say which navigation it is.
- Every row is a real link or button with `aria-current="page"` on the current
  one — see `docs/sidebar-item.md`.
- The collapse toggle is a real button with `aria-expanded` and a name that
  says what it will do ("Expand navigation" / "Collapse navigation"), not what
  it looks like.
- Sub-item groups are `aria-expanded` + `aria-controls` disclosures.
- 40-tall rows, meeting the touch minimum.

## Don't

- **Don't re-derive the nav set at a call site.** `NAV_BY_USER_TYPE` is the
  one place. Use `items` only for a rail the design has not drawn.
- **Don't add `Status`** — it is a preset with no rail, confirmed not a nav
  item.
- **Don't grey out a row that's off, or leave it to refuse on press.** Pass it
  in `hiddenRows`: the rail shows only what opens.
- **Don't hand-build a User's rail through `items` to add a page they were
  given.** Pass it in `givenRows`, and it goes where the Admin rail has it.
- **Don't give a Project Manager the Admin rail.** Pass `userType="user"` (or
  `user-dev`) with `projectManager`: they get Manage, not Handoff Flows or
  Planning.
- **Don't wrap the whole rail in a `<nav>` yourself** — it already is one, and
  nesting landmarks makes both harder to navigate.
- **Don't render it without `AppShell`** — the rail assumes a
  full-height flex parent and a `TopBar` beside it.
