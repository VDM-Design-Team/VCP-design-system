---
bump: minor
---
### `StatusProgression` / `DetailCardMenu` — a Project Manager's AV page follows their rights (December 2026)

VCP v2's Project Manager role, the AV page (decided 9 Dec 2026, option A; Figma VCP Pages - Flows, Project Manager section,
Note · 12). On an AV of a project they manage, a Project Manager gets the Admin AV page with only what the Permissions page
allows them. Which right each control needs is one owned list beside the bulk bar's: **`PROJECT_MANAGER_AV_RIGHTS`**
(`progression` for the status buttons, `menu` for the ⋮ items, `page` for the controls the app draws: parts, assignees,
the Cycle field, the Handoff Flow choice).

- **`StatusProgression`** takes `projectManager={{ rights, as? }}` with `role="admin"`: the Admin's buttons where the status's
  right is on, otherwise only what their own role on the AV gives them (`as`), or none. `avTransitions` takes it too.
- **`DetailCardMenu`** takes `projectManager={{ rights }}` with `role="admin"`: the moves, Edit, Remove from flow and Delete each
  follow their right; an initiator keeps their own items whatever the rights; with nothing left there is no ⋮. With the
  default rights that is the Admin's menu without Delete. For a Project Manager `initiator` defaults to `false`.
- **`AVPage`** takes `header.projectManager={{ rights, as? }}` and passes it to both, so a page sets it once.
- **`MultipartSection`** needs nothing new: its doc says to leave out `onAddPart` and `onEditPartTitle` where
  `PROJECT_MANAGER_AV_RIGHTS.page.parts` is off.
