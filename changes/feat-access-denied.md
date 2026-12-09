---
bump: minor
---
### `AccessDenied` (new); `Sidebar` — "Choose a domain"; `Icon` — `lock` (December 2026)

What someone sees when their domain is deactivated while they are in it (V2 Domains AV VCP-14294; decided 8 Dec 2026,
Figma 12a and 12b):

- **`AccessDenied`**, a new component: the page shown in place of one that can't be opened. A red lock, Access Denied,
  what was refused ("Domain: Product"), and a red-edged box with why and what to do; Go Back only with `onBack`. It goes
  in `AppShell`'s `page` slot. `autoFocus` moves focus to its title when a page that was open is refused.
- **`inactiveDomainAccess({ domain, otherDomains })`** writes its words for a switched-off domain: "Product is inactive,
  so its pages can’t be opened right now.", then where to go (another domain, or a Super Admin when it was the only one).
- **`Sidebar`'s `domainPlaceholder`**: with no `domain`, the switcher says "Choose a domain" (it was empty) and is named
  "Choose a domain. No domain chosen".
- **`Icon`** gains Phosphor's `lock` and `lock-fill`.

Nothing is renamed or removed.
