# AccessDenied *(component)*

What a page shows in place of itself when it can't be opened: a red lock, **Access Denied**, what was refused ("Domain:
Product", "Page: Kanban Board"), then a red-edged box with why and what to do, and **Go Back** when there is somewhere to go
back to. It is the live site's Access Denied page, redrawn in Figma (VCP Pages - Flows: Kanban K14 and K18; the inactive
domain's 12a and 12b, approved 8 Dec 2026). Part of the V2 Domains AV (VCP-14294).

## Composed of

| Piece | Tier |
|---|---|
| `Button` | atom |
| `Icon` | atom |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `AccessDenied` | A whole page the person can't open: a domain that was switched off, a page their access doesn't cover |
| `PageOff` | A page whose module is off for the domain (the Dashboard off, the Kanban Board with Cycles off). Nobody is refused |
| `EmptyState` | A panel with nothing in it. Nothing was refused |
| `Banner` | A page that opens, with something to say about it (an inactive domain the Super Admin can still look at) |
| `Toast` | An action that failed. The page stays |

## Recipes

The words are written once, in `recipes.ts`. Spread one into the component:

```tsx
<AppShell sidebar={…} topBar={…} page={<AccessDenied {...inactiveDomainAccess({ domain: 'Product', otherDomains: true })} />} />
```

| Recipe | When | What it says |
|---|---|---|
| `inactiveDomainAccess({ domain, otherDomains: true })` | A domain was deactivated; the person's next request in it is refused, and they have other domains (12a) | "Product is inactive, so its pages can’t be opened right now." · Choose another of your domains in the domain menu. · Your AVs in Product are kept. They come back when a SUPER ADMIN activates it. |
| `inactiveDomainAccess({ domain, otherDomains: false })` | The same, and it was their only domain (12b) | The same reason · Your AVs… are kept… · Product is your only domain. Contact a SUPER ADMIN if you need it sooner. |
| `noPageAccess({ page, domain })` | Page access doesn't give the person this page, and they arrived by a saved link or an open tab (Kanban K18; 13a, 13c). Pass `onBack` too | Page: Task Log Trail · "You don’t have permission to view this page. To access it, you need:" · Access to the **Task Log Trail** page in the **Product Domain**. · Please contact a **SUPER ADMIN** for page access. |

**No Go Back for an inactive domain.** Every page in it refuses, so the last page would too. The way out is the domain
menu: pass the `Sidebar` no `domain`, and it says "Choose a domain". Someone with no other domain has no menu at all.

**Go Back for a page.** One page refused leaves the rest of the domain open, so `noPageAccess()` goes with `onBack`. The
page has no row in the `Sidebar` either: pass its key in `hiddenRows` (decided 9 Dec 2026; Domain settings 13a–13c). A page
whose *module* is off is not refused: it says so with `PageOff`.

Kanban K14 still takes its words directly (`subject`, `reason`, `steps`), with `onBack`.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `subject` | `ReactNode` | — | What was refused, under the title |
| `reason` | `ReactNode` | required | The first line in the box: why |
| `steps` | `ReactNode[]` | — | A bulleted list under the reason: what to do, or what still holds |
| `onBack` | `() => void` | — | Draws **Go Back** (outlined, with ←) |
| `backLabel` | `string` | `Go Back` | |
| `title` | `ReactNode` | `Access Denied` | |
| `headingLevel` | `1 \| 2 \| 3` | `1` | On its own, this is the page, so its title is the `h1` |
| `autoFocus` | `boolean` | `false` | Focus the title when it appears |
| `className`, `ref`, rest | | | On the outer `div` |

## Tokens

The lock: a 96 circle, `accent.critical.tonal.surface`, with a 48 `lock` glyph in `accent.critical.tonal.content`. The title
`heading-md-bold` `text.primary`; the subject `body-sm-regular` `text.secondary`. The box: `accent.critical.tonal.surface`,
a 1 `accent.critical.outline.border` edge, `radius.md`, 20 by 24 in, `body-sm-regular` `text.primary`, 8 between the
reason and the list, 4 between the bullets. 16 between the lock, the title, the box and Go Back; the block is centred in
the page and at most 720 wide. No new tokens; the `lock` glyph (Phosphor's, as Figma's) joins the icon set. Dark comes for
free.

## Accessibility

- The title is a real heading, the page's `h1` by default, so a screen reader lands on it and the page has a name.
- The lock is decoration (`aria-hidden`): the title says it.
- The bullets are a real list, so "list, 2 items" is heard; the bullet marks are hidden.
- **Never drop focus.** When a page that was open is refused on the person's next request, the control they pressed may
  be gone. Pass `autoFocus`, and focus moves to the title (it takes focus with `tabIndex={-1}`, so it is not a tab stop).
- Go Back is a real button with its words.

## Don't

- **Don't add Go Back for an inactive domain.** It goes back to a page that refuses too.
- **Don't write the words at the call site.** Use the recipe, or add one.
- **Don't show it as a dialog.** It replaces the page; the sidebar and top bar stay.
- **Don't put it in a panel.** For an empty panel, use `EmptyState`.
