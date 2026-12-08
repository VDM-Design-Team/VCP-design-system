---
bump: minor
---
### `SettingsPage` — the user's Settings has a Manuals tab (December 2026)

Everyone reads the manuals; only an admin manages them (decided 10 Nov 2026, kept 7 Dec 2026). `SETTINGS_TABS.user` is now
**Personal Info · Manuals · Changelog · Password**, as Figma's user Settings now draws it (VCP Pages - Flows `2316:23837`). Before, it was
Personal Info · Password · Changelog. The user's Manuals tab is the same `ManualsTable` as the admin's, and it is read-only: the table
has no row actions, and Add Manual stays the admin's top-bar action.

A page that passes a `manuals` panel for a user now shows the tab. A page that doesn't, doesn't. No prop was renamed or removed. New
stories: `UserManuals`. `User` and `SwitchAudience` check the new order. `SwitchAudience` also checks that Manuals stays open
when the audience changes.
