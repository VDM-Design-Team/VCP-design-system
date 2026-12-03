---
bump: minor
---
### `DomainSettingsPage`, `ModuleRow`, `PageAccessTable`, `SaveBar`, `Button` `critical-secondary` — a domain's own page (December 2026)

The Super Admin's page for one domain, built to the design approved in Figma and FigJam on 3 Dec 2026 (VCP Pages - Flows →
Domain Page, "Domain settings · VCP v2"; FigJam Admin · 06). Part of the V2 Domains AV (VCP-14294).

- **`DomainSettingsPage`** (pattern): ← and the domain's name, its status and address with **Deactivate domain** (or **Activate
  domain**), and a card with three tabs, **Modules**, **Page access** and **Settings**, under one save bar. Nothing changes until
  Save Changes, and switching tabs keeps the edits. Turning Flows off asks first ("Turn off Flows for Product?", blue, with the flows
  it touches counted); leaving with unsaved changes asks the system's leave question (`confirmations.leavePage()`), for Cancel and
  for ←; Deactivate asks in red and applies at once; Activate applies at once. An inactive domain says so in an info banner and can
  still be changed. "Announcements to other domains" shows the domains to post to, and Save Changes stays off until one is ticked.
  The app owns the data, the saves and the toasts; `onSave`, `onDeactivate` and `onActivate` may return a promise, and
  `onDirtyChange` lets the app ask before the sidebar leaves.
- **`ModuleRow`** (component): an area's title, a line on what it is and a switch named by the title, with an optional note
  ("Off when you save. Nothing in it is deleted.") that is announced when it appears.
- **`PageAccessTable`** (component): who opens which page, a row per page grouped by area, with Admin and User switches. Admins-only
  pages show a lock and "Admins only" instead of the User switch; a group whose area is off locks, with a readable line saying why.
- **`SaveBar`** (component): "N unsaved changes" or "No unsaved changes", Cancel and Save Changes. Save Changes is off by
  `aria-disabled`, so it keeps focus after a save.
- **`Button` `critical-secondary`**: outlined in red, from `accent.critical.outline.*`, for a destructive action that is not the
  page's main one (Deactivate domain). Its label clears 4.5:1 and its edge 3:1 on the page and on a card in both themes; hovered and
  pressed, the label takes a darker step.

No new tokens.
