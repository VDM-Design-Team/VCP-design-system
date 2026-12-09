---
bump: minor
---
### `UserAccountModal` / `AccountsTable` — the Project Manager, where a Super Admin gives the role (December 2026)

VCP v2's new user type (Figma section `Project Manager` 2394:2471, called final 9 Dec 2026; FigJam *Admin · 08 Project Managers*,
approved 9 Dec 2026). A Project Manager has Admin rights on the Added Values of the projects they manage, in the domains they can open.
This is the first of the role's pieces: who is one, and for which projects.

- **`UserAccountModal` — `projectOptions`.** Pass the Super Admin's Projects list and a **Project Manager** switch (`ModuleRow`) shows under
  the domain table, in Edit User and Add New User. On, **Projects they manage** shows: several picks, each a tag with ✕. Its helper says
  where the projects count, from the table as it is ticked: the domains the person opens as a User, and where they are already an Admin,
  which covers every AV there (Admin wins). The draft carries `projectManager` and `projects` (`[]` while the switch is off).
- **On with no project, Submit is blocked**: "Choose at least one project." under the field, focus on it, and the new
  **`onInvalid('missing-projects')`**, where the page raises `toast(missingInput('project', 'select-any'))`. A Project Manager whose last
  project was deleted is asked the same at the next Submit (decided 9 Dec 2026).
- **`errors.projects`** shows what only the server knows under the field.
- **`AccountsTable` — a Project Manager column** between Domains and Date Added: one neutral tag per project (`AccountRow.projects`, optional).
  Empty for everyone else. The columns are now 32 / 22 / 22 / 14 / 10 %.

Nothing changes for a caller that passes no `projectOptions` and no `projects`, apart from the new, empty column in the Accounts table.
