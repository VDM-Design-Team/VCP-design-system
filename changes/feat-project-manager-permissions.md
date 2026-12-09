---
bump: minor
---
### `PermissionsPage`, `PermissionsTable`, `Sidebar` — the Permissions page for Project Managers (December 2026)

VCP v2's Project Manager role, part 2 (Figma's Project Manager section, screens 05 and 06, called final 9 Dec 2026):

- **`PermissionsPage`** (new pattern): the Super Admin's page that sets what a Project Manager can do on the AVs of the projects they
  manage, for all of them at once. A card with the rights, a footnote and one save bar; nothing changes until Save Changes, Cancel puts
  the switches back, and leaving with changes asks the leave question (from `onDirtyChange`). The save and the toasts are the app's.
- **`PermissionsTable`** (new component): a row per right, in groups, with the role's switch and a lock with "Always" for Admins.
- **`PROJECT_MANAGER_RIGHTS`** and **`PROJECT_MANAGER_DEFAULT_RIGHTS`**: the ten rights in their five groups, in Figma's words, and the
  default (everything but Delete AVs). One owned list for the page and, next, the Project Manager's own screens.
- **`Sidebar`**: the Super Admin's rail has **Permissions** under Accounts.
- **`Icon`**: `shield-check` and `shield-check-fill`.
