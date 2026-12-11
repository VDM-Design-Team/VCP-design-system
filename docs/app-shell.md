# AppShell

The design system's first template: the whole-screen frame every signed-in
page sits in. The rail at full height down the left, the app bar across the top
of what remains, the page's title band and body beneath it, and the copyright
line at the end.

Read off the Figma `Page_Template` (1920 × 1027, 8 Sep 2026; audit in
[figma-audit.md](figma-audit.md) and PR #82's description).

```
Page_Template
├── VCP_SideBar    256 wide, full height
└── Main Section   from x=256
    ├── Top_NavBar
    └── Content ......................... slot
        ├── Page_Title
        ├── padded body  32 each side ... slot
        └── Footer
```

Both `Content`s are Figma **slots**, so the design already draws this as a
shell with a hole in it. That hole is `children`.

**A whole page goes in `page`.** The page patterns (`AccountsPage`,
`AVListPage`, `AVPage`, `ContactsPage`, `DashboardPage`,
`DomainBudgetEditPage`, `DomainsPage`, `HolidayRegistryPage`, `PlanningPage`,
`SettingsPage`, `TaskLogPage`) are the title band and the body together, and
each brings its own 32 at the sides. `page` places one flush, in place of
`header` and `children`:

```tsx
<AppShell sidebar={<Sidebar … />} topBar={<TopBar … />} page={<AccountsPage table={{…}} />} />
```

In `children` the same page would get the body's 32 as well and land 64 in.
(Before this slot, the page patterns' docs said to do exactly that.)

## Composed of

| Piece | Tier | Role here |
|---|---|---|
| `Footer` | atom | The copyright line, placed by the shell unless `footer` says otherwise |

The import rows are checked against the real imports — `npm test` fails if
this list drifts.

## Slots

The rail, the bar and the title band arrive as elements, not as props the
shell forwards:

| Slot | Expects | Why a slot |
|---|---|---|
| `sidebar` | `Sidebar` | Four user types and a collapsed twin — its API is its own |
| `topBar` | `TopBar` | Two variants (primary action or logo) — likewise |
| `header` | `PageTitle` | An Added Value's page is `PageTitle` `size="sm"`, with the status buttons in its `actions`; the shell does not decide |
| `children` | The page's body | Inset 32 from each side, as the design's body slot is |
| `page` | A page pattern (`AccountsPage`, `PlanningPage`, …) | It is the title band and the body together, with its own 32, so it is placed flush in place of both |
| `footer` | `Footer` | Defaults to the system one. Pass your own, or `null` for none |

**Why slots.** The Claude Design export mirrored twenty of `Sidebar`'s and
`TopBar`'s props onto the shell so it could render both itself. That is one
more surface to keep in step every time either pattern changes, and it is how
the export ended up with a role badge the bar does not draw and a footer CTA
the rail does not have. Here each piece keeps its own API and the shell owns
only the geometry.

## Trying it in Storybook

**Templates → AppShell → Playground** builds the shell from the Controls
panel, so you can try any combination of its pieces instead of picking a fixed
story. Every control sets a prop or preset its piece already has; the shell
itself forwards nothing, so the story builds each slot and hands it over, as a
page would.

| Group | Control | Sets |
|---|---|---|
| Sidebar | User type | `Sidebar`'s `userType`: User, Admin, Admin Dev, Super Admin |
| | Collapsed | `collapsed`, the 76-wide rail. The rail's own toggle flips it too |
| | Groups open | `defaultOpen` with Archive and Planning (hidden for Super Admin, which has neither) |
| | Domain switcher | `showDomainSelector`, with Product and Development |
| Top bar | Left side | `primaryAction` (the "Create Added Value" `Button`), the logo with or without `homeHref`, or `showLeftSide={false}` |
| | Bell | `notifications`: 3 unread, 0, or left out (no bell) |
| | Mode switch | `theme`. Flipping it changes the story's theme |
| | Account | `onUserMenuSelect` (the built-in account menu), `onUserMenu` (a button for the app's own menu), a `user` alone, or no user |
| Page header | Title band | The `header` slot: `PageTitle`, or nothing |
| | Size, Subtitle, Back link, Actions | `PageTitle`'s `size`, `subtitle`, `backHref`, `actions` (shown when the band is `PageTitle`) |
| | AV type, Role, Status, Status buttons | `PageTitle`'s `size` (`sm` for an AV, `md` for a new one) and, in its `actions`, `StatusProgression`'s `role`, `status` (or a `step` on the Development chain) |
| Page | Content | `children`: the dashboard, a page long enough to scroll, or an empty page |
| | Footer | The `footer` slot: the default, a `Footer` with a pinned year, or `null` |
| Theme | Theme | Light or dark. Follows the toolbar until you pick one here; then this story's control wins |

The Playground is left off the Docs page (setting the theme there would
re-theme every story on it) and out of Chromatic (as it opens, it is
`Default`). Axe passed for every combination of each group's controls in both
themes when it was added.

## When to use

| Use | For |
|---|---|
| `AppShell` | Every signed-in page. Give it the rail, the bar and the title band, and put the page's body in `children` |
| `AppShell` with `page` | A page that has a page pattern: put the pattern in `page`, with no `header` or `children` |
| `Sidebar` / `TopBar` alone | Nothing, once the shell exists — both assume the parent it provides |
| `docs/email-templates.md` | Mail. Different chrome entirely, and built outside this package (docs only, #404) |

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `sidebar` | `ReactNode` | — | A `Sidebar`. Full height, down the left. Left out, the page has no rail (Figma's notification inbox page: see `docs/notification-inbox.md`) |
| `topBar` | `ReactNode` | required | A `TopBar`. Across the top of everything right of the rail |
| `header` | `ReactNode` | — | The title band, inside `<main>` so its `h1` is the page's |
| `children` | `ReactNode` | — | The page's body, inset 32 from each side. Not drawn when `page` is given |
| `page` | `ReactNode` | — | A whole page pattern, placed flush (it brings its own 32). Use it instead of `header` and `children`; when it is given, those two are not drawn |
| `footer` | `ReactNode` | `<Footer />` | Your own, or `null` for none |

Everything else spreads onto the root `<div>`. `className` merges, so
`className="h-auto overflow-visible"` hands scrolling back to the document.

## What it assumes, and what it does not

The handoff asked this build to say which answer it took on each open design
question. It takes neither, on purpose:

- **Are `AV_Header` and `Page_Title` one component?** Yes: an Added Value's page
  is `Page_Title`'s `Viewing AV Page Title` type, so it is `PageTitle` `size="sm"`
  in the `header` slot (settled 20 November 2026).
- **Is the top bar 60 or 64?** The shell adds no height of its own — the bar
  is whatever `TopBar` renders. That answer lands in one place.

One behaviour is added beyond the geometry, because a Figma frame is static
and cannot say it: **the rail and the bar stay put; the page scrolls.** The
title band, body and footer move together in a scroll region under a bar that
does not move. On a page shorter than the viewport the footer sits at the
bottom of the screen rather than under the last card. The scroll region is
`relative`, so anything absolutely placed inside the page without a positioned
parent (an `sr-only` label, most often) stays in it: placed against the
document instead, it would sit below the window and make the whole page, rail
and bar included, scroll.

**The page draws no scrollbar**, as Figma draws none (8 Dec 2026). A visible
one (Windows, or a Mac with a mouse) takes 15–17 off the page's width, which
is the room the dashboard's filters need to stay beside its title at 1440; a
Mac's overlay scrollbars take none, so without this the same page laid out
differently on the two. The page still scrolls by wheel, trackpad, touch and
keyboard. `LongPage` checks that the scroll region scrolls and that no
scrollbar takes its width.

The export's fixed 390-wide detail column is left out. No page in the pages
file draws one. It can be added when one does, as a second slot.

## Measurements

| | Design | Ours |
|---|---|---|
| Rail | 256, full height | `Sidebar`'s own: 256, or 76 collapsed |
| Body inset | 32 each side | 32 (`px-8`) |
| Body, vertical inset | none drawn | none — the title band's 16 below and the footer's band supply it |
| Top bar | 60 in the pages file, 64 in the library | `TopBar`'s own, 64 — flagged in PR #82 |
| Footer | 72 | `Footer`'s own, 72 |

## Accessibility

- **One of each landmark, in the right order.** `TopBar`'s `<header>` is the
  page's banner, `Sidebar` is `<aside>` around a named `<nav>`, the title band
  and body are inside `<main>`, and `Footer` is `<footer>`. A screen reader
  can jump between the four and skip the rail.
- **The `h1` is inside `<main>`.** `PageTitle` renders it, for an Added Value's page too;
  `TopBar` deliberately has none.
- **The title band's `<header>` is not a second banner.** Inside `<main>` it
  is plain sectioning content, which is why the slot lives there.
- **Scrolling is keyboard-reachable.** The scroll region is a focusable
  `group` named "Page", so a page of plain text still scrolls with the arrow
  keys once it has focus; Tab into anything inside it and the browser scrolls
  that into view too. It is a group rather than a `region` landmark on
  purpose: a landmark there would nest `main` and the footer inside it and
  demote both. (Found by the story tests, 10 Sep 2026.) With no scrollbar
  drawn, this focus is also what lets someone without a wheel or trackpad
  scroll the page.
- **Desktop only, as the design is.** There is no mobile frame in
  `Page_Template`. The narrow-width answer today is the collapsed rail; a
  drawer is a design call, not a default to invent.

## Don't

- **Don't forward `Sidebar` or `TopBar` props through the shell.** Configure
  the piece and pass the element. The export did the forwarding and drifted.
- **Don't add a second `Footer` in `children`.** The shell already ends with
  one; pass `footer` to change it.
- **Don't put the title band in `children`** to skip the slot. The body is
  already inset 32, and the band carries its own 32, so it lands 64 in.
- **Don't put a page pattern in `children`** (or in `header`). It carries its
  own title band and its own 32: it goes in `page`.
- **Don't add the 390-wide detail column** until a page in the pages file
  draws one.
- **Don't fix the top bar's height here.** If design settles on 60, that
  change belongs in `TopBar`.
