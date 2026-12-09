# PageOff *(component)*

What a page shows in place of itself when its module is off for the domain: a Prohibit tile, **The Dashboard is off**,
and why. Nobody is refused and nothing is lost: the domain turned the module off, and turning it on brings the page back
as it was. Drawn first for the Kanban Board with Cycles off (VCP Pages - Flows: Kanban K17 and K20), then for any page
(Domain settings 13b, decided 9 Dec 2026). Part of the V2 Domains AV (VCP-14294).

## Composed of

| Piece | Tier |
|---|---|
| `Button` | atom |
| `Icon` | atom |
| `EmptyState` | component |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `PageOff` | A page whose module is off for the domain: the Dashboard off, the Kanban Board with Cycles off. The domain's choice; nothing is lost |
| `AccessDenied` | A page the person may not open: Page access doesn't give it to them (`noPageAccess()`), or the domain is inactive |
| `EmptyState` | A panel with nothing in it yet. The page works |

**Off is not refused.** A Super Admin can turn a module back on, and the person's added values haven't changed, so the
page says that rather than "Access Denied".

```tsx
<AppShell sidebar={<Sidebar hiddenRows={['dashboard']} … />} topBar={…} page={<PageOff page="Dashboard" domain="Product" />} />
```

## What it says

The words are written here, once. They follow the props:

| Case | Props | Description |
|---|---|---|
| The page is the module (13b) | `page="Dashboard" domain="Product"` | It’s turned off for Product. Your added values haven’t changed. Ask a Super Admin if it should be on. |
| The same, for a Super Admin | `+ onOpenDomainSettings` | It’s turned off for Product. Turn it on in Product’s Domain settings to bring it back as it was. **+ Open Domain settings** |
| The page needs another module (K17) | `page="Kanban Board" noun="board" module="Cycles" domain="Development"` | Cycles is turned off for Development, and the board needs it. Your added values haven’t changed. Ask a Super Admin if it should be on. |
| The same, for a Super Admin (K20) | `+ onOpenDomainSettings` | … Turn Cycles on in Development’s Domain settings to bring the board back as it was. **+ Open Domain settings** |

The title is always "The {page} is off".

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `page` | `string` | required | The page, as the sidebar names it. The title is "The {page} is off" |
| `domain` | `string` | required | The domain it is off in |
| `module` | `string` | — | The module that is off, when it isn't the page's own ("Cycles" for the Kanban Board) |
| `noun` | `string` | `page` | What the page is called after the title, with `module`: "the board needs it" |
| `onOpenDomainSettings` | `() => void` | — | A Super Admin only: the words say how to turn it on, and Open Domain settings is drawn |
| `className`, `ref`, rest | | | On the outer `div` |

## Where it sits

It is the page: it fills the space `AppShell`'s `page` slot gives it and centres the state in it, with 24 around. There
is no page title or filters above it; its title is the page's `h1`. The rail has no row for the page (pass its key in
the `Sidebar`'s `hiddenRows`), so someone reaches it only by a saved link or a tab left open.

## Tokens

`EmptyState`'s, unchanged: the 48 tile in `surface.brand.base` with a `prohibit` glyph in `text.brand.medium`, the title
`title-sm-semibold` `text.primary`, the description `body-sm-regular` `text.tertiary` at most 384 wide, and a secondary
`Button`. No new tokens. Dark comes for free.

## Accessibility

- The title is the page's `h1`, so a screen reader lands on it and the page has a name.
- The tile is decoration (`aria-hidden`): the title says it.
- Open Domain settings is a real button with its words.

## Don't

- **Don't use it for a page the person may not open.** That is `AccessDenied` with `noPageAccess()`.
- **Don't give `onOpenDomainSettings` to an Admin or a User.** Only a Super Admin can turn a module on; everyone else is
  told to ask one.
- **Don't write the words at the call site.** Give the page, the domain and the module; add a case here if one is missing.
- **Don't put a page title or filters above it.** It is the whole page.
