# DetailCard *(pattern)*

The facts about one Added Value, down the right of its page: who started it and who is on it, the
dates, the cycle, the status, how urgent it is, what kind, its project and its tags. Read it, or
edit it in place.

Read off Figma's `Detail_Card` (`6499:48858`: four types) and its `_Detail_Card_Item_*` rows.

## Composed of

| Piece | Tier |
|---|---|
| `Avatar` | atom |
| `Badge` | atom |
| `Button` | atom |
| `Icon` | atom |
| `Input` | atom |
| `Tag` | atom |
| `Tooltip` | atom |
| `Chip` | atom |
| `AssigneeSelectionDropdown` | component |
| `CycleTag` | component |
| `DatePicker` | component |
| `DueDateTag` | component |
| `Popover` | component |
| `SearchSelect` | component |
| `StatusTag` | component |
| `TypeTag` | component |
| `UrgencyTag` | component |
| `ViewersPicker` | component |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `DetailCard` | The details column of an Added Value page |
| `DetailCardMenu` | The ⋮ menu above it: Edit, Delete and the moves between statuses. A separate piece: the page composes the two |
| `DetailRow` | Label/value facts about some other object, with the label beside the value |

## The four cards

**`type` picks the card, and the card is a fixed list of fields**, as the design draws them:

| Field | `viewing` | `initiated` | `editing` | `new` |
|---|---|---|---|---|
| Initiator (one or several) | ✓ | ✓ | ✓ (+) | ✓ |
| Assignee | ✓ | | ✓ (+) | |
| Start Date | ✓ | | ✓ | |
| Due Date | ✓ | | ✓ | |
| Cycle (Development only) | ✓ | | ✓ | |
| Initiated to | | ✓ | | |
| Status | ✓ | ✓ | | |
| Urgency | ✓ | ✓ | ✓ | ✓ |
| Type | ✓ | ✓ | ✓ | ✓ |
| Project (one) | ✓ | ✓ | ✓ | ✓ |
| Tags (Category, then a Domain Tag) | ✓ | ✓ | ✓ | ✓ |
| Capacity Points | ✓ | | ✓ | |
| Deployment Date | ✓ | ✓ | | |
| Date Initiated · Date Accepted | ✓ | ✓ | | |

**Initiated to** is one grey-edged box per domain the AV was initiated to, with the domain's name on the left and its
current status on the right, in the order given. Initiating to another domain adds another box under it. The domain
names are the page's data (the same list `InitiateToOtherDomain` takes: Product, Development, Content,
Governance, Partners, Quality Assurance), and a status is a spine status or a domain's own step.

**`domain`** trims it: **Product has no Cycle**; Development has every field. A field with no value is
left out of a read card.

## Project and Tags

AV VCP-14316 ("Project Selection Refinement"), designed in Figma on 8 Dec 2026 (VCP Pages - Flows → AV Details Card,
section `2357:23109`) and drawn on the FigJam board as AV · 13. It replaced the multi-pick **Projects**, the separate
**AV Category** and the free **Tags**:

| Field | Holds | Picks | Required | Edited | Read |
|---|---|---|---|---|---|
| **Project** | `value.project`, from `options.projects`: the same list in every domain (today's Global Tags, moved over) | One. Picking closes the list; another replaces it | Yes | Its name in the field, as Type | A brand tag |
| **Tags** | `value.category`, from `options.categories` (Bug, Improvement, New Feature), then `value.tags`, from `options.tags` (the domain's own) | One list in two groups, **"Category · pick one"** and **"Domain Tags · optional"**: one pick in each (`SearchSelect`'s `onePerGroup`). No checkboxes: a group's pick is the highlighted row. A second pick in a group replaces the first, and each pick closes the list, so the tag shows before the next | The category, yes; a domain tag, never | Removable tags in the field: the category, then the domain tag | Grey tags, the category first |

- **The Super Admin keeps the Projects and Categories lists** (on the Domains page: see `docs/domains-page.md`); a
  domain's Admins keep its Domain Tags. The card takes them as `options`.
- **Submitting without them** is the page's to refuse: it sets `errors.project` ("Please select a project before
  submitting.") and `errors.category` ("Please select a category before submitting.", shown under Tags), and raises one
  Missing input toast per missing field from the recipe (`toast(missingInput('Project'))`, `toast(missingInput('Category'))`).
- `value.tags` stays a list so an older AV with several tags still reads; the field keeps one, and the next pick replaces them.

Storybook: *Patterns/DetailCard → New, choosing a Project and Tags* and *New, without a Project or a Category*.

Not built here: **UI Changes** (the Modify / New UI / No UI section) is not wanted in an AV's detail card any more (design, 16 Nov 2026; confirmed 17 November 2026), and
**Estimated Duration** (drawn, but placed in no card) is undecided: do not build it until design says it is wanted.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `type` | `'viewing' \| 'initiated' \| 'editing' \| 'new'` | required | Which card; fixes the fields |
| `domain` | `'design' \| 'development'` | `development` | Product (`'design'`) has no Cycle |
| `value` | `DetailCardValue` | required | Every field optional; the card draws the ones its type has. Dates are ISO `yyyy-mm-dd` |
| `onChange` | `(value) => void` | — | Editing and new: the whole value, changed |
| `options` | `{ people, roles, cycles, projects, categories, tags }` | — | The dropdowns' choices. `people` and `roles` feed the add / edit form (roles default to QA, Design and Assignee). A cycle carries its code and dates, so the read card draws a `CycleTag`. `projects` and `categories` are the Super Admin's lists; `tags` the domain's own (see *Project and Tags*) |
| `errors` | `{ [field]: string }` | — | Editing and new: a message under the field, which marks it invalid. A missing category is `errors.category`, shown under **Tags**. **Initiator** and **Assignee** (`errors.initiators`, `errors.assignees`) show it under their chips, with the group described by it (not an alert, like the other fields' errors: the page's toast announces it once) |
| `readOnly` | `DetailCardField[]` | — | Editing and new: fields shown but locked — the dropdowns and dates in the list can't be opened or changed. A multipart part's edit page locks Project, Tags, Type and Urgency, the fields it takes from its parent (Figma `1404:132644`). `'tags'` or `'category'` locks the whole Tags field |
| `viewers` | `ViewersPickerProps` | — | The viewers pill on the read cards, with its hover list and its picker to add and remove people (see `docs/viewers-picker.md`) |
| `viewerCount`, `onViewers` | `number`, `() => void` | — | Just the bare pill and a press, for a page with no list yet. `viewers` wins when both are given |
| `lockAssignees` | `boolean \| string` | when `initiatedTo` is set | Editing: the Assignee **+** is dimmed and explains why (see *Assignee availability*). Defaults on for an AV with `initiatedTo`, which locks only adding. A sentence instead locks the whole field for that reason: the **+** says it, and the chips have no pencil and no ✕ (`PROJECT_MANAGER_ASSIGNEES_LOCKED`) |
| `dueSoonWithinDays` | `number` | `3` | Due dates this near or nearer read as due soon |
| `className`, `ref`, rest | | | On the `<section>` |

## People: add, edit, remove

As the design's flow draws it, inside the card:

- **Add:** the + beside Initiator or Assignee opens a small form under the chips: a user, for an assignee a role
  and capacity points (the same dropdown), then Cancel and Add. The roles are QA, Design and Assignee. The + is dimmed while a form is open.
- **Edit:** hovering a chip shows a pencil and a ✕ (they are also there for a keyboard). The pencil turns that chip
  into the same form **in its own place**, between the chips before and after it (the second of three stays
  second), with Cancel and Save.
- **Remove:** the ✕ takes the chip out.
- **Several people can be Initiators.** An initiator has no pencil: it is removed and added again, and adding appends.

The chips are `Chip`'s people recipes (`tone="brand"`; `variant="outline"` with `actions="hover"` while editing). The
changes come out through `onChange` as the whole `value`; the form's users come from `options.people`.

### Focus never falls to the page

Opening the form disables the **+** that had focus, closing it removes the form, and removing a chip removes its buttons — in each case the control that had focus goes. So each step moves it on purpose:

| After | Focus goes to |
|---|---|
| The **+** opens the add form (or a pencil opens the edit form) | The form's **"Select user"** field |
| **Cancel** or **Add** on the add form | The **+** |
| **Cancel** or **Save** on an edit | That chip's **pencil** (an initiator has none: its ✕) |
| A chip's **✕** removes it | The **next chip's** pencil (or ✕), or the **+** when it was the last |

The chips' buttons are named for the person ("Edit Jane Doe", "Remove Jane Doe"), so a row of chips is not a row of identical buttons. The `EditingPeople` story asserts `document.activeElement` at each step.

## Hovering a chip

Editing, a chip's edit and remove buttons appear on hover and widen it by about 50. Left to wrap freely, a chip
that only just fits at the end of its line would wrap to the next line, away from the pointer; with no pointer
over it, it would narrow, fit again, jump back under the pointer and widen again, for as long as the pointer stays
still.

So the lines break at rest as if the widest-growing chip on each line were already showing its buttons, and hold.
Hovering only ever widens a chip into room its line already has: nothing changes line, for Initiators and
Assignees alike. The cost is that a chip can start a new line it would have fitted at rest.

**Decided 26 Nov 2026** (option 3 of three). It matches Figma's Edit Hover, and nothing is hidden. Laying the
buttons over the chip's end instead was turned down: it covers the points and the end of the name exactly when
you are about to edit them. An extra line now and then is fine.

Storybook: *Patterns/DetailCard → Chips Hold Their Lines On Hover*.

## Assignee availability

**Development only** (Product is not checked): availability comes from capacity planning, which only Development has. Decided 13 Nov 2026, together with the rules below. The repo's behaviour, not the older Figma frame (`Assignee Busy Warning`, which draws assignees as rows), is the reference.

Give a person in `options.people` an `availability` (`'available' | 'busy' | 'unavailable'`) and, for busy or unavailable, `until` ("May 17": when they are free again). With any of them set, the Assignee form uses `AssigneeSelectionDropdown` instead of the plain user field; without, nothing changes.

| State | What the card does |
|---|---|
| **No cycle, and not both a start and a due date yet** | The list says "Assignee availability is unknown. Select a start and due date, or a cycle, first to view availability." and shows everyone, so no one is blocked on missing information. One date is not enough: being free on the start day says little about a job with no end |
| **Dates set** | The list is grouped Available, Busy, Unavailable (folded), each with when they are free |
| **A busy person picked** | Amber edge and "This assignee is busy during the selected dates, but can still be assigned." Add or Save stays on |
| **An unavailable person picked** | Red edge and "This assignee is not available during the selected dates and cannot be assigned." Add or Save is off |
| **Dates change after people were added** | Each chip that is now busy or unavailable takes the warning's colour on its **edge** (amber or red) and says so under it, **by name**: "Jane Doe is busy during the selected dates, but can still be assigned." The chip still hugs its content; only the note sits under it |
| **An initiated AV** (it has `initiatedTo`) | The Assignee **+** is dimmed (`aria-disabled`, still focusable) with a tooltip: "Assignees can't be added to an initiated Added Value. Assign them on its domain copy instead." Set `lockAssignees` to force it either way. Its chips can still be edited and removed |
| **A Project Manager without *Assign and remove people*** (an AV they didn't raise; decided 9 Dec 2026, Figma Note · 12) | `lockAssignees={PROJECT_MANAGER_ASSIGNEES_LOCKED}`: the **+** is dimmed the same way, with "Project Managers can't add or remove assignees here. Ask an Admin.", and the chips show who is on it with no pencil and no ✕. A pencil can change the person, so it is locked too. The Initiator field is not part of the lock |

Submitting with an unavailable assignee still on the card is the page's to refuse: show its "Unavailable Assignee" toast. The card marks the chip; it does not block `onChange`.

## Tag sizes

Every tag in the card is **large** (28 tall: GDL's Large, our `md`, the default): the date and cycle tags, status, urgency, type, project
and tags. The people chips are their own size. Urgency is drawn tonal (a pale fill) and type in the "Faint Fill" style (a white fill, a light grey edge) with the ⓘ, as the
Detail card does in Figma. Capacity Points is a `Badge` (`lg`: 32 tall, 14 type, as Figma draws the number) when read and a `SearchSelect` dropdown of **0, 1, 2, 3, 5, 8, 13** when edited; dates are an `Input` with a calendar icon and a `DatePicker`. No field is new: each is an existing piece.

## Type and Urgency, edited

Decided 8 Dec 2026, from the live product's pickers (Figma's `Detail_Card` draws both fields closed and plain). Each
row carries its glyph, as `TypeTag` and `UrgencyTag` draw it when read, and the field shows it before the pick
(`SearchSelect`'s `renderOption` and `valueGlyph`, with `TypeGlyph` and `UrgencyGlyph`):

- **Type**: a row is the glyph, the full name in semibold ("Type 1 - Core / Direct KPI Value", `AV_TYPE_NAME`) and what
  the type covers under it (`AV_TYPE_DESCRIPTION`). The field says only "Type 1". Three such rows are taller than the
  panel's list, so it scrolls, as the live picker does.
- **Urgency**: a row is the glyph and the word: Low, Normal, High, Urgent (not V2's "Medium").

Read, the Type tag's tooltip says the same full name and description (`tooltip="full"`), as the live AV page's ⓘ does.

## Tokens

`surface.elevated`, `radius.md`, **24** padding and 24 between fields (the Figma's), a field's label
`title-sm-semibold` `text.primary` with its value 8 under it. The muted dates are `text.tertiary`.
Everything else is the composed pieces' own. No new tokens.

## Read-only fields

`readOnly` lists fields that show their value but can't change, as Figma greys them on a multipart part's edit page (the part takes
them from its parent: Project, Tags, Type and Urgency). It uses each control's own disabled state (`SearchSelect`, the date field), so a locked field is skipped by
Tab and announced as unavailable, and its tokens are the system's disabled ones. People (Initiator, Assignee) aren't covered: no
design locks them.

## Accessibility

- A `<section>` named "Details"; each field is a group named by its label ("Initiator", "Due Date"),
  so a screen reader says what each value is.
- Editing fields are real controls with names (`SearchSelect`, `Input`, the date button), and a field
  with an `errors` entry is `aria-invalid` with the message tied to it.
- A busy or unavailable chip says so in words under it, named for the person; the amber or red edge is only a second cue. The dimmed **+** on an initiated AV stays in the tab order and is announced as unavailable.
- The + beside Initiator and Assignee is 20 to look at and 40 to press, named "Add initiator" and
  "Add assignee". The chips' pencil and ✕ are real buttons in the tab order, shown on hover or focus.
- Dates read **dd/mm/yyyy** ("01/10/2025"), like every date in the system, or the person's locale when the product
  sets one (`DateFormatProvider`). The due date's colour (soon, overdue) is also in `DueDateTag`'s own text.

## Don't

- **Don't pick fields on the page.** Choose the `type` and `domain`; the card knows what it has.
- **Don't put the ⋮ menu inside the card.** The page composes `DetailCardMenu` above it.
- **Don't show availability by colour alone.** The named note under the chip is the signal; the edge only backs it up.
- **Don't compute the due-soon colour on the page.** Pass the date; the card does it.
- **Don't give an AV several projects, or a category of its own row.** One Project; the category is the Tags field's first group.
- **Don't require a domain tag.** Only the Project and the Category stop a Submit.
- **Don't write a lock's reason at the call site.** A Project Manager's comes from `PROJECT_MANAGER_ASSIGNEES_LOCKED`; an initiated AV's is the card's own.
