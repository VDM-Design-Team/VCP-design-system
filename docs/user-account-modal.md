# UserAccountModal *(pattern)*

Adds a user, or edits one, from the Accounts page. Built to Figma's `Accounts_Page_User_Modal` (`Type=Existing User` — "Edit User" — and
the empty "Add New User").

## Composed of

| Piece | Tier |
|---|---|
| `Avatar` | atom |
| `Button` | atom |
| `Checkbox` | atom |
| `Divider` | atom |
| `Input` | atom |
| `Select` | atom |
| `Stepper` | atom |
| `DomainAccessTable` | component |
| `Field` | component |
| `Modal` | component |
| `ModuleRow` | component |
| `SearchSelect` | component |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `UserAccountModal` | Adding or editing a user's account, their per-domain access, and whether they are a Project Manager |
| `Modal` | Any other dialog |

## Two modes

| | `mode="new"` (Add New User) | `mode="edit"` (Edit User) |
|---|---|---|
| Title | "User" | The user's name |
| Fields | Empty | Filled from `initial` |
| Capacity Points | Not shown | Shown, with its own **Save** |

Both share the body: a photo with **Upload**, **Status**, **Name**, **Email**, **Proficiency**, the "Domain Access & Admin Rights" table and
**Submit**. With `roles`, a Roles checklist stands in for Proficiency and the table. With `projectOptions`, a **Project Manager** switch
follows the table (see below).

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `open` / `onClose` | `boolean` / `() => void` | required | You own `open`; the dialog asks to close on Escape and the ✕ |
| `mode` | `new \| edit` | `new` | |
| `initial` | `{ status, name, email, proficiency, capacityPoints, avatarSrc, projectManager, projects }` | — | The starting values. The dialog keeps its own draft |
| `domains` | `DomainAccessRow[]` | — | The domains and what the user can do in each: the Domain Access & Admin Rights table |
| `roles` | `{ value, label }[]` | — | **Instead of `domains`**: a Roles checklist (the Settings Users tab's dialog), and **no Proficiency field**. Ticked values are `initial.roles` and `draft.roles` |
| `statusOptions` | `Array<string \| { value, label }>` | required | The Status list. **Pass `ACCOUNT_STATUS_OPTIONS`** (Approved, Pending, Inactive) from `AccountStatusTag`, the owner of account statuses |
| `proficiencyOptions` | `Array<string \| { value, label }>` | — | The Proficiency list; the page passes it in. Not needed with `roles` |
| `onSubmit` | `(draft) => void` | required | Valid, it gets the whole draft — the fields (trimmed), every domain's access or the ticked `roles`, `projectManager` and `projects` with `projectOptions` (`[]` while the switch is off), and `avatarRemoved: true` when the photo was removed. Saves nothing itself |
| `onSaveCapacity` | `(points: number \| null) => void` | — | Edit only: the Save beside Capacity Points, which saves **the points alone** |
| `onUploadAvatar` | `(file: File) => void` | — | A photo was chosen |
| `submitting` | `boolean` | — | The button spins and every field locks |
| `errors` | `Partial<Record<'status' \| 'name' \| 'email' \| 'proficiency' \| 'projects', string>>` | — | What only the server knows, shown under the field |
| `title` | `string` | name / "User" | |
| `projectOptions` | `Array<string \| { value, label }>` | — | The Super Admin's Projects list. Pass it and the **Project Manager** switch shows under the domain table, with **Projects they manage** while it is on. Not with `roles` |
| `onInvalid` | `(reason: 'missing-projects') => void` | — | Submit was blocked for a reason the page says with a toast: the switch is on and no project is chosen. Raise `toast(missingInput('project', 'select-any'))` |

## One dialog for Accounts and Settings

Settings' "Create New User" / "View User" is this dialog with **`roles`**: a Roles checklist in place of Proficiency and the domain table. **Roles
only** (decided with design, 6 Nov 2026): Figma's View User draws both Proficiency and Roles, and the roles already carry seniority. Give it a
`title` ("Create New User") where Figma's differs.

`draft.roles` and `draft.avatarRemoved` are optional, so a caller written before them still type-checks.

Anything only the server can know ("already in use") comes in through `errors`.

## Upload

**Upload** opens the browser's file picker (images only) and hands the chosen `File` to `onUploadAvatar`; the image shows in the dialog at once.
Once there is a photo (a chosen image counts at once) the buttons are **Change** and **Remove**, on every user dialog. **Remove takes effect on
Submit** (decided with design, 6 Nov 2026): it clears the picture in the dialog and puts **Upload** back (focus stays on it), and the draft handed
to `onSubmit` carries `avatarRemoved: true`. Nothing is deleted until the page saves, so **Cancel undoes it** and there is no confirm step. Choosing
a new photo after Remove is not a removal. There is **no crop or edit**. With no photo and no name the avatar is the blank silhouette.

## Project Manager

VCP v2, Figma section `Project Manager` (2394:2471, screens 01–04, 08, 09), called final on 9 Dec 2026; FigJam *Admin · 08 Project
Managers*. A Project Manager has Admin rights on the Added Values of the projects they manage, in the domains they can open, as far as the
Super Admin's Permissions page allows. Pass **`projectOptions`** and the dialog shows it, in both modes:

- **A `ModuleRow` under the domain table**: "Project Manager", the line "Admin rights on the Added Values of the projects they manage.", and a
  switch, off for everyone until a Super Admin turns it on (`initial.projectManager`).
- **On, "Projects they manage" shows**: a `SearchSelect` of several picks, each a tag with ✕, placeholder "Choose projects".
- **Its helper says where the projects count**, from the domain table as it is ticked now (it follows the ticks):

  | The table | The helper |
  |---|---|
  | A User in some domains | "In the domains John can open: Product. What a Project Manager can do is set on the Permissions page." |
  | A User in some, an Admin in others (Figma 09) | "In the domains Sarah can open as a User: BESA Content. In Product Sarah is an Admin, which already covers every AV there. What a Project Manager can do is set on the Permissions page." |
  | An Admin wherever they can go | "In Product Sarah is an Admin, which already covers every AV there. The projects count only where Sarah is a User. …" |
  | No domain yet | "John can’t open any domain yet. The projects count only in the domains John can open. …" |

  **Admin wins** (decided 9 Dec 2026): where they are an Admin they already have every right on every AV, so the projects add rights only where
  they are a User. The last two rows are not drawn as screens: they follow the drawn two, and Figma 03's note carries
  them (decided in the review of #561, 9 Dec 2026).
- **On with no project, Submit is blocked** (Figma 04): "Choose at least one project." under the field, the helper still under it, focus on the
  field, and `onInvalid('missing-projects')`, where the page raises `toast(missingInput('project', 'select-any'))` ("Please select at least one
  project before submitting."). A Project Manager whose last project was deleted from the Projects list stays one with none, and is asked the
  same at the next Submit (decided 9 Dec 2026).
- **Off keeps the picks while the dialog is open**, so turning it back on brings them back. Submit sends `projects: []` while it is off.
- **Not with `roles`**: the Settings Users tab's dialog has no domain table, so no switch.

The rights themselves are not here: they are the Permissions page's, one set for every Project Manager.

## Capacity Points

Edit only. A `Stepper` with its own **Save** beside it and the line "Points allocated for this user in the current domain." Figma draws the
points as saving **apart from Submit**, so `onSaveCapacity` is a separate call; why they are separate is a question for design.

## Tokens

None of its own: the fields are `Input`, `Select` and `Stepper`; the section heading is `body-lg-medium` in `text.primary` (20.17:1 light /
14.63:1 dark); the helper is `caption-md-regular` in `text.tertiary` (7.58:1 / 9.85:1). The dialog is `Modal` at its `lg` size (Figma's 628).

The two selects are `emphasis="regular"`, like the inputs beside them: Figma draws all four fields regular.

**Differences from Figma, on purpose.** Capacity Points' Stepper and Save are both 40 high (Figma's Save is a 36 small button). The photo is 48, as Figma
draws it: the avatar's `3xl` size (Figma's XXL).

## Accessibility

- `Modal`'s: a named dialog (the title), focus trapped and returned, Escape closes.
- Every field has a visible label; an error sits under its field and is announced (`aria-invalid`, `role="alert"`).
- **Upload** is named "Upload profile photo" (it contains its visible word); the file input behind it is hidden from assistive tech.
- The access table's boxes are named for their row and column ("Product access").
- The Project Manager switch is named by its title and described by the line under it (`ModuleRow`), so it is heard once: "Project Manager,
  switch, off, Admin rights on the Added Values…".
- **Projects they manage** is labelled by its `Field`; its error is the select's own, in its `aria-describedby` with the helper, and Submit
  moves focus to it when it is the field that needs fixing.
- In the story tests, axe reads a label that is scrolled out of the dialog's body as hidden, and then reports the switch as labelled by its
  description only (`label-title-only`). A screen reader names it either way; the Project Manager stories end with the switch in view.

## Don't

- **Don't fetch or save inside it.** It hands the draft to `onSubmit` and the points to `onSaveCapacity`.
- **Don't hard-code the status list.** Pass `ACCOUNT_STATUS_OPTIONS`; `AccountStatusTag` owns account statuses. Pass the proficiency list in too, so the product can change it.
- **Don't delete a photo when Remove is pressed.** Delete it when the submitted draft says `avatarRemoved`.
- **Don't encode access rules here.** The table applies none; the page decides what a combination of ticks means.
- **Don't put the Project Manager's rights in this dialog.** Who is one, and for which projects, is here; what they can do is the Permissions
  page's, the same for all of them.
- **Don't check the projects yourself before Submit.** The dialog does, and tells you with `onInvalid('missing-projects')`: raise the Missing
  input toast there, once per blocked Submit.
