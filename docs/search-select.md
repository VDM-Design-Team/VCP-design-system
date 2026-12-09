# SearchSelect

The system's dropdown for picking from a list that is too long, or too rich, for the native
`Select`: people, tags, statuses. **One field, one panel.** The field shows what is picked;
pressing it opens a panel with an optional search box over the rows.

## Composed of

| Piece | Tier |
|---|---|
| `Avatar` | atom |
| `Button` | atom |
| `Checkbox` | atom |
| `Icon` | atom |
| `Input` | atom |
| `Spinner` | atom |
| `Tag` | atom |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `SearchSelect` | A list that needs search, several picks, groups, avatars, icons or tags in the rows, or a Clear all / Apply step |
| `Select` | One value from a short list — the native popup wins |
| `RadioGroup` | One of 2 to 5 options worth seeing at once |
| `TagEditor` | Labels the user invents rather than picks |

**Do not build another dropdown with options.** A status filter, a tag filter, an assignee
picker and a watcher list are all this component with different props. If something is missing
(a new row type, a new footer), extend this component; do not fork a second one.

## Decisions — read before changing the shape

These were settled on purpose (October 2026). Each has a reason; if you want to reverse one,
bring a case the reason does not cover.

### 1. Search lives in the panel, never in the field

- **The designs draw it there.** Figma's Edit Viewers dropdown and the user menu put the search
  box inside the panel. No Figma component searches in the field.
- **The field has a better job.** It shows the value: a name, "3 selected", or a removable tag per
  pick. A field that is also the search box has to show a typed query *or* the value, never both.
  The previous `SearchSelect` was exactly that: it cleared itself after a pick, so it could not
  say who was chosen, and needed a count badge on the right to compensate.
- **Tags in the field and typing do not mix.** A caret between removable tags, a half-typed word
  and a ✕ you might hit by mistake is a worse control than a search box one step away.
- **One keyboard and ARIA model.** Every dropdown is a button that opens a panel. With search, focus
  moves into the search box (the combobox); without it the button itself is the select-only combobox.
  Two patterns, chosen by one prop, not two components.
- **What would justify a second pattern:** a list too large to hold in the browser (typing asks a
  server), or typing a *new* value into the list. The first is now an option here (`onSearch`),
  not a second pattern; the second is not in the designs, and if it arrives it is an option too
  (`creatable`). Do not move search back into the field for the cases that work today.

### 2. One component, not one per kind of list

`MultiSelect` and a people-specific `UserSelect` were built first and turned out to be the same
component: a field with a panel over rows with a mark. They differed only in search, avatars,
groups and an Apply footer, all of which are options. Two near-copies means two keyboard models,
two sets of ARIA fixes and two looks to keep in step. People, tags and statuses are
configurations: `rows="avatar"` for people, `group` for tags, `confirm` for statuses.

### 3. What a row looks like is one prop with four presets, plus an escape hatch

Plain text is the default. A people list is not the default case, so avatars are never on unless
asked for (`rows="avatar"`). The four presets cover what we draw today: `text`, `avatar`
(initials or a photo), `icon` (a glyph and text) and `tag` (each row drawn as a `Tag` in the
option's `tone`, and the tags in the field wear it too). For anything else, `renderOption` draws a
row's content. The presets and `renderOption` only change the *content*: the checkbox or check, the
hover and pressed states, the keyboard model and the ARIA stay the component's, so a custom row can
never break accessibility. Do not add a boolean per kind of row (`avatars`, `icons`, `tags`…): that
grows into a pile of flags that can contradict each other. If a fifth kind of row is needed twice,
make it a preset; once, use `renderOption`.

### 4. Tags stay on one line, "+N" opens them out in place

With `display="tags"` the field keeps one line (Figma draws the filled Tags field as a single 40-tall
row): the tags that fit show, and a "+N" stands for the rest. Pressing "+N" opens the field out so
**every tag shows and can be removed where it stands**; "Show less", a click away, Escape or Tab out
fold it back. A long label is cut with "…" and its ✕ stays inside the field.

- **Why not let the field grow?** In a filter bar a field that gets two or three lines tall pushes
  every other field around, and on a phone it takes over the screen. A fixed height is what the bar
  is built on.
- **Why not make "+N" open the dropdown?** Then a hidden tag could only be removed by opening the
  panel and unticking it. Opening out in place keeps removal one click, and keeps "show me what I
  picked" separate from "change what I picked" (pressing the field itself).
- **Why folding back must not follow a removal.** If the field folded after every ✕, a tag that
  was in the hidden group would disappear into "+N" and the user could not tell what they had
  removed. So removing a tag leaves the field as it is, and focus moves to the neighbouring ✕ (a
  polite announcement says what was removed), so keyboard users keep their place. It folds back
  only when the user leaves (click away, Escape, Tab out) or presses "Show less".
- **When everything fits** there is no "+N" and no "Show less"; nothing to fold.
- There is no `wrap` option. A place that wants every tag always visible should use the panel's
  checkboxes, or show the picks beside the field; do not add a second overflow mode.

### 5. One pick has a trailing check; several picks have checkboxes

- Hover and pressed tint the row (`brand.faint`, `brand.subtle`). A selected *fill* would collide
  with one of them, and selected-by-text-colour alone is too close to the resting text. A separate
  mark never blurs into the states.
- A checkbox says "you can tick several" before anyone clicks; a lone check does not. It is what
  Figma's status menu draws. A single pick has no box to tick, because picking closes the panel.
- The checkbox is `CheckboxMark` (the checkbox's own box and tick, no input), because an `<input>`
  inside an `option` is invalid.
- **Select all** (`selectAll`, 8 December 2026, for Handoff Flows' Assign to) is a row like the others, first, over a
  `stroke.subtle` rule. Its box is mixed (`CheckboxMark indeterminate`, a dash) while some options are picked. It acts
  on every option that can be picked, never a disabled one. It hides while a search is typed: "all" would then mean
  "all of these matches", which reads like all of them. **It stays on top while the rows scroll** (decided 8 December
  2026), and the list is taller by its row, so the rows under it keep the usual 256 and part of the next one shows
  that there is more. Without that, Select all and five rows filled the list exactly, and the rows that can't be
  picked sat out of sight.

### 6. The panel is `Menu`'s dropdown, plus the viewers dropdown's search box

The panel follows `Menu`'s dropdown (the same surface, `stroke.default` edge, `radius.md`,
`shadow.menu` and 4 of padding; rows built like `Menu`'s items), so a dropdown of options looks the
same wherever it appears. The boxed search field comes from Figma's Edit Viewers dropdown
(`7457:91275`), so any dropdown with a search box looks the same. The numbers are in "The panel"
below; reuse them. A click inside the panel that lands on nothing (a heading, a gap) does
nothing: the field keeps focus and the panel stays open.

### 7. Why `SearchSelect` was rebuilt rather than removed

It was ported from the Claude Design export, which had no Figma component behind it, and was used
nowhere. We kept the *name* and replaced the *design*: the old one is not coming back.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `options` | `Array<string \| { value, label, group?, disabled?, src?, unassigned?, icon?, tone? }>` | `[]` | Strings are shorthand. `label` is a string: the row, search and avatar initials use it, and the field and tags too unless `shortLabel` is set (a concise form for the field when the row is long, e.g. a cycle's code for a row that reads "C33 (25/05/2026 - 08/06/2026)"; search still matches the full label). `group` sections rows under a heading (in order first seen; ungrouped rows lead). Per-preset extras: `src` (a photo) and `unassigned` (the person glyph) for `avatar`; `icon` for `icon`; `tone` for `tag` |
| `multiple` | `boolean` | — | Several picks. Switches `value` and `onChange` to arrays |
| `value` / `onChange` | `string` / `(value: string) => void`; or with `multiple`, `string[]` / `(value: string[]) => void` | — | Uncontrolled when `value` is omitted. `''` shows the placeholder |
| `searchable` | `boolean` | `true` | The search box in the panel. Turn it off for a short list. **It matches every word you type, in any order** ("Aug 2026" finds "C37 (Jul 20, 2026 - Aug 03, 2026)"); one word is a plain contains, case-insensitive |
| `searchPlaceholder` | `string` | `Search` | Also the search box's accessible name. Say what is searched: "Search by name" |
| `rows` | `'text' \| 'avatar' \| 'icon' \| 'tag'` | `text` | What a row looks like: plain labels, an avatar, a glyph, or a `Tag` |
| `renderOption` | `(option, { selected, active }) => ReactNode` | — | Draws a row's content, replacing what `rows` would. The checkbox or check, states, keyboard and ARIA stay the component's — keep it to content, no buttons or links |
| `display` | `'summary' \| 'tags'` | `summary` | `multiple` only: "Amy Lee" / "3 selected", or a removable tag per pick |
| `clearable` | `boolean \| string` | — | One pick only: with a value, a ✕ before the caret empties the field (`onChange('')`) and gives focus back to it (Figma's Manage filters, `940:171256`). Named "Clear" and the field's `aria-label` ("Clear Assignee"), or the string you pass. A sibling of the trigger, never inside it |
| `selectAll` | `boolean \| string` | — | `multiple` only: a first row, "Select all" (or the text given), that ticks every option that can be picked, or clears them once all are; mixed while some are. Disabled options keep their state. Hidden while a search is typed; not with `collapsibleGroups` |
| `confirm` | `boolean` | — | `multiple` only: ticks are a draft behind a Clear all / Apply footer. `onChange` fires on Apply; Escape or a click away discards |
| `onePerGroup` | `boolean` | — | `multiple` with grouped options: one pick in each group, no checkboxes, each pick closes the panel. See *One pick per group*. Not with `selectAll`, `confirm` or `collapsibleGroups` |
| `applyLabel` / `clearLabel` | `string` | `Apply` / `Clear all` | — |
| `placeholder` | `string` | `Select…` | Shown in the field while nothing is picked |
| `emptyText` | `string` | `No matches` | What the panel says when there are no rows |
| `edge` | `strong \| neutral` | `strong` | The resting edge: `stroke.strong` (3:1) or `neutral.outline.border.default` (about 2.6:1 on white, lighter). `neutral` is a deliberate exception for a row of filters; an error, a warning and focus still win |
| `invalid` | `boolean` | — | Critical border + `aria-invalid`. Pair with a visible message, or use `error` |
| `error` | `ReactNode` | — | A message under the field in the critical colour (`accent.critical.outline.content`, as `Field`'s). Implies `invalid` and is announced with the field (`aria-describedby`) |
| `warning` | `ReactNode` | — | A caution under the field in the warning colour (`accent.warning.outline.content`), with an amber border: the pick is allowed but worth a second look. `error` wins if both are set. Announced with the field |
| `collapsibleGroups` | `boolean` | — | Group headings become buttons (`aria-expanded`, a caret). A folded group's rows leave the list — and the arrow keys. A search query unfolds every group that has a match |
| `defaultCollapsedGroups` | `string[]` | — | Group names that start folded |
| `renderGroupHeading` | `(name, { collapsed }) => ReactNode` | — | Draws a heading's content (a status dot beside the name). The button, caret and ARIA stay the component's |
| `panelNotice` | `ReactNode` | — | A line above the rows inside the panel, with a divider under it |
| `disabled` | `boolean` | — | No opening; tags lose their ✕ |
| `emphasis` | `'medium' \| 'regular'` | `medium` | The weight of a chosen value in the field. **A filter passes `regular`**, so a row of filters sits quietly; the default is what a chosen value in a form reads as. The placeholder is regular either way |
| `valuePrefix` | `string` | — | Words before what is picked, once something is: "Assignee" makes the field read "Assignee: Amy Lee" (or "Assignee: 2 selected"), so a filled field still says what it filters. The placeholder is unchanged. Drawn only: the trigger is already named by its label and then its value, so a screen reader is not told twice |
| `leadingIcon` | `IconName` | — | A glyph before the value, in `text.subtle`: the calendar on the Kanban Board's cycle field. Decorative; the field is still named by its label and value. Not with `display="tags"` |
| `valueGlyph` | `(value) => ReactNode` | — | The picked value's own glyph before it, drawn by the caller, so the field shows what its row showed: `DetailCard`'s Type and Urgency pass the type's and the urgency's glyph. Draw it `aria-hidden`; the field is still named by its label and value. One pick only; while something is picked it takes the place of `leadingIcon` |
| `size` | `'sm' \| 'compact' \| 'md'` | `md` | 32 / 36 / 40 tall, as `Select`. `sm` and `compact` are under the 40 touch minimum, the same exception `Select` makes for its small size; `compact` (36) is for a toolbar beside a small Button, as the dashboard's header row has it |
| `fullWidth` | `boolean` | `false` | Fill the container, as `Input` and `Select`. Off, the field hugs its content (at least 12rem); the panel still grows to its longest row |
| `loading` | `boolean` | — | The rows are on their way: `aria-busy`, a spinner in place of the caret, and the panel says "Loading…" instead of the rows |
| `onSearch` | `(query: string) => void` | — | Search is on your server: called with the text on every change (and `''` when the panel opens), and the component stops filtering `options` itself, so you pass what matches. Debounce on your side and pair it with `loading` while the request runs. A pick keeps its name after it drops out of `options`: the field remembers every option it has been given. For a value set before any search (a saved form), include its option in the first `options` |
| `loadingText` | `string` | `Loading…` | What the panel says while `loading` |
| `inline` | `boolean` | — | Draws the button as plain text in a bar instead of a bordered field: no border or fill, the value semibold with a brand caret, a tint on hover. The panel is unchanged. For a picker inside another control's toolbar (the Gantt chart's period bar); the field hugs its value and centres in the width you give the control, and the panel opens from that width's left edge |
| `id`, `aria-label`, `aria-labelledby` | | | On the trigger button, so a `Field` label's `htmlFor` reaches it |
| `className`, `ref`, rest | | | On the wrapper, which the panel positions against |

There is no built-in "clear" for a single pick. For "no one in particular" add an option that
says so ("Anyone", "Unassigned") — it is then a choice the user can see.

## One pick per group

`onePerGroup`, for the AV's **Tags** field (AV VCP-14316, designed in Figma on 8 Dec 2026, `2357:23717`): one list in
groups, one pick in each ("Category · pick one", "Domain Tags · optional").

- **No checkboxes.** A box says "tick as many as you like"; here a group takes one. Each group's pick is the highlighted
  row instead (`surface.brand-faint`, its words `text.brand-strong`, as Figma draws it), and it is still `aria-selected`.
- **A pick closes the panel**, focus back on the field, and the field shows it as a tag. The next pick is a new opening
  of the list, where search is still on (decided 8 Dec 2026: you see each tag land before choosing the next).
- **A pick in a group replaces that group's pick.** The highlighted row again changes nothing; a pick goes by its tag's ✕.
- **The picks keep the rows' order**, so a category picked after a domain tag still shows first.
- The value is still a list (`multiple`): one entry per group that has a pick.

Storybook: *Components/Forms/SearchSelect → One Per Group*; in use, *Patterns/DetailCard → New, choosing a Project and Tags*.

## Collapsible groups

`collapsibleGroups` is for a long list whose groups matter more than the rows — assignees by
availability, where the people who can take the work should lead and the rest can fold away.
Each heading is a real `<button>` with `aria-expanded`, so folding works with a pointer or the
keyboard: **Tab** from the search box walks the headings (the panel stays open while focus is in
it), **Enter** or **Space** folds one, **Escape** closes the panel from anywhere in it. The arrow
keys only ever visit rows that are on screen, so a folded group is never a hidden stop. While
the user is searching, groups with matches show whether folded or not — a search must not hide
its own results.

## The panel

| Part | Spec |
|---|---|
| Panel | `surface.elevated`, 1 `stroke.default`, `radius.md`, `shadow.menu`, 4 of padding all round — `Menu`'s |
| Width | As wide as its longest row: at least the field's width, at most 24rem (`max-w-96`), anchored to the field's left edge. A narrow field does not cut its options off; a longer label is cut with "…" |
| Search | The `Input` atom (40 tall) with a `magnifying-glass`, 8 inside the panel's 4 (12 from the edge) |
| Rows | `Menu`'s item: at least 40 tall, `radius.sm`, 12 either side, `label-sm-medium`; a 16 checkbox first when `multiple`, then the row's content (`text`: the name in `body-sm-medium` / `text.secondary`; `avatar`: a 24 avatar and the name; `icon`: a small glyph and the name; `tag`: a `Tag size="sm"`); a trailing check when single |
| Row states | rest transparent in `text.secondary`; hover or keyboard-active `surface.brand.faint` with `text.primary`; pressed `surface.brand.subtle` |
| Group heading | `caption-md-semibold` in `text.tertiary` over a `stroke.subtle` rule |
| Select all | A row as above, first, then a `stroke.subtle` rule with 4 either side of it; on `surface.elevated`, pinned while the rows scroll. The list grows from 256 to 304 (`max-h-76`) |
| Empty | `caption-md-semibold` in `text.tertiary`, outside the list |
| Apply footer | A `stroke.subtle` rule across the full panel width, then Clear all (secondary) and Apply (primary), small |

The field is `Input`'s and `Select`'s shell (`stroke.strong` border that turns `stroke.focused` on focus, with the `stroke.focused` ring; the critical border, held through focus, when invalid; `surface.elevated`; at least 40 tall, growing
as tags wrap) with the picked name in `body-sm-medium` and the placeholder in `text.subtle`. Tags
are `Tag size="sm"` with `onRemove`. In a **disabled** field the tags would blend into the grey fill, so they take `surface.elevated` with a `stroke.subtle` outline there (the `Tag` itself is unchanged). The "+N" and "Show less" buttons are 24 tall: `surface.neutral.subtle` and `text.secondary`, and `text.brand.strong` for "Show less". No new tokens.

Contrast, measured (4.5:1 for text, 3:1 for graphics), light / dark:

| Pair | Ratio |
|---|---|
| Name on a resting row | 10.35 / 11.87 |
| Name on a hovered row (`brand.faint`) | 8.90 / 10.73 |
| Name on a pressed row (`brand.subtle`) | 7.03 / 7.34 |
| Single's check on a resting / hovered / pressed row | 13.23 / 11.37 / 8.97 light; 9.93 / 8.97 / 6.14 dark |

## Accessibility

- The trigger is a `<button aria-haspopup="listbox">` with `aria-expanded` and `aria-controls`.
  **With search**, opening moves focus to the search box, which is the combobox (`aria-controls`,
  `aria-activedescendant`, `aria-autocomplete="list"`) over a `listbox` of `option`s
  (`aria-multiselectable` when `multiple`). **Without search**, the trigger is `role="combobox"`
  and keeps focus. A picked row has `aria-selected`.
- Keyboard: Enter, Space or ArrowDown on the trigger opens; arrows move (skipping disabled rows);
  Home and End jump (when the trigger has focus); Enter or Space picks the active row; Escape closes and
  puts focus back on the trigger, from the trigger, the search box or anything inside the panel (Clear all,
  Apply, a group heading); Tab closes (with `confirm` or `collapsibleGroups`, Tab instead walks on into the
  panel, and the panel closes when focus leaves the control); a click away closes. Arrow order is the drawn order: ungrouped rows first, then each group. With `confirm`, Escape and a
  click away discard the draft.
- **The trigger is named by its label and its value** ("Assignee Amy Lee"): the label through `aria-label`, `aria-labelledby` or a `Field`'s `<label for>`, then the picked text. The active row scrolls into view as the arrows move it.
- Every click opens the panel, whatever is behind it (a mouse, a screen reader, voice control, `element.click()`); Enter and Space are handled on key down.
- Rows pick on a prevented `mousedown`, so a click never blurs the field mid-pick.
- "+N" is a real button (`aria-expanded`, `aria-controls` the tags, named "Show 3 more"); opened out it becomes "Show less". A removed tag is announced politely ("Removed Bug, 4 selected") and focus moves to the neighbouring ✕.
- In a `Field`, its helper or error describes the trigger (`aria-describedby`), as it does any control (fixed
  December 2026: it used to be dropped).
- With `error`, the message is tied to the field with `aria-describedby`, and the border and text turn critical; colour is never the only signal, because the message says what is wrong.
- **Select all is an `option`** in the same listbox, the first stop for the arrow keys. It is `aria-selected` once
  every option that can be picked is; its mixed box is decoration, since an option can't be "mixed". What it did is
  announced politely: "All 5 selected", "None selected".
- The checkbox squares, avatars and icons are decorative: each row is named by its label alone, and the
  row, not a nested input, is the control.
- With `display="tags"` each tag's ✕ is a real button named `Remove <label>`, beside the trigger and
  never inside it. While tags carry the value, the trigger's text says how many are picked.
- When there are no rows the message sits outside the listbox, which is hidden: a listbox may hold
  only options.
- The trigger is a `<button>` so a `Field` label can name it. Without one, pass `aria-label`. Clicking the
  label focuses the field, as it does a native `Select`; it does not open the panel.

## Differences from the designs

- **Picked rows are marked, not sectioned.** The viewers dropdown lists assigned people under a
  "3 Viewers" heading with a remove button on each, and searches *to add* people. A filter needs
  everyone visible with their state, so a check (single) or a checkbox (multiple) marks the picked
  rows. Assigning watchers is a separate feature built on top of this one.
- **The search box is the `Input` atom.** Figma fills it with an "elevated secondary" surface the
  system has no token for; the Input's `surface.elevated` is used.
- **Group headings fold only when asked.** Figma's tags menu draws a caret on them, and `collapsibleGroups` draws it too (off by default, so the headings of a short list stay plain text).
- **The scrollbar is the browser's.** `Menu_Dropdown` in Figma draws a slim custom scrollbar; this panel scrolls with the platform's.
- **The tags menu's blue highlighted row** (a single-pick look) is replaced by the checkbox,
  because the field now allows several tags.
- **The panel floats and flips.** It is placed from the field's position on screen (`position: fixed`), so a dialog or a panel that scrolls cannot cut it off. It opens under the field, or above it when the screen has no room below and more above; the side is chosen as it opens and kept while it is open, so filtering does not make it jump. When neither side has room for all of it, it takes the roomier one and the list gets shorter and scrolls, so the search box stays on screen. It grows to the right if its content is wider than the field, and moves left rather than run off the screen. (Until November 2026 it always opened under the field and was clipped by an `overflow: hidden` ancestor or the screen's edge; the `OpensAboveNearTheBottom` story is the regression test.)

## Don't

- **Don't move search into the field.** See Decision 1.
- **Don't add a second dropdown-with-options component.** Extend this one (Decision 2).
- **Don't let the tags field grow without limit, or add a `wrap` mode.** See Decision 4.
- **Don't use it for a handful of plain options** — that is a `Select`.
- **Don't fetch inside it.** Without `onSearch`, search filters the `options` you pass. For a list too
  large to load whole, use `onSearch` and `loading`: the page fetches (debounced) and passes the matches.
- **Don't put who-may-be-picked rules in here** — eligibility is the page's business.
