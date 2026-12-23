# ConfirmDeleteAVModal

The confirmation an Added Value has to pass before it is deleted.

Read off the Figma `Confirm_Delete_AV_Popup` (`7829:105404`, audit batch 4,
11 September 2026).

## Composed of

| Piece | Tier | Role here |
|---|---|---|
| `Modal` | component | The dialog itself — portal, focus trap, Escape, inert background |
| `Field` | component | Labels the read-only AV title |
| `Banner` | component | Something changed while the dialog was open (`notice`) |
| `Input` | atom | Shows the AV title, read-only |
| `Textarea` | atom | Shows several AV titles, one per line, read-only (`avTitles`) |
| `Icon` | atom | The warning glyph above the question |

The import rows are checked against the real imports — `npm test` fails if this
list drifts, and fails a pattern composing fewer than two pieces.

## When to use

| Use | For |
|---|---|
| `ConfirmDeleteAVModal` | Deleting an Added Value, where the user must see which one |
| `Modal` with `role="alertdialog"` | Any other destructive confirmation — this one knows about AVs |
| A `Toast` with an undo | An action cheap enough to reverse. A confirmation is the expensive option |

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `open` | `boolean` | required | You own it. The dialog never closes itself |
| `onClose` | `() => void` | required | Escape or Cancel. **Never** a backdrop click |
| `onConfirm` | `() => void` | required | The user answered yes |
| `avTitle` | `string` | one of the two | Shown read-only, so nobody deletes the wrong AV (a single one). Use `avTitles` for several |
| `avTitles` | `string[]` | — | **Deleting several at once** (the bulk action bar's Delete): one line each, "VCP-12345 Added Value Title Here", in a read-only field that **grows to eight lines** and then scrolls (the dialog scrolls too when the window is too short). Instead of `avTitle` |
| `title` | `string` | "Are you sure you want to delete?" | The question, **and** the accessible name |
| `description` | `ReactNode` | the consequence sentence | Wired to `aria-describedby` |
| `confirmLabel` | `string` | `'Delete'` | See the deviation below |
| `cancelLabel` | `string` | `'Cancel'` | |
| `loading` | `boolean` | `false` | Spins the destructive button while the delete is in flight |
| `notice` | `BannerProps` | — | Between the consequence and the list, read out when it appears: an AV dropped out of the list |

## Deleting permanently

From Deleted Values, for one AV or several, it is this dialog with other words (AV VCP-14510, approved 23 Dec 2026). `permanentDeletion()` writes them:

```tsx
<ConfirmDeleteAVModal {...permanentDeletion({ avs, dropped })} open={open} onClose={close} onConfirm={remove} loading={busy} />
```

| Option | What it does |
|---|---|
| `avs` | What will go, one line each. One: “Delete permanently?” Several: “Delete 3 Added Values permanently?” |
| `dropped` | References that left the list while the dialog was open. Take them out of `avs`; the notice says “1 Added Value was taken off this list … Nothing has been deleted yet.” |
| `removes` | A sentence on what goes with the AV (comments, files, history). **Not known yet: Development has to confirm it.** Until then leave it out; the dialog says “This can’t be undone.” |

## It does not use `Modal`'s header

The design is an **alert layout**: a warning glyph, the question, the
consequence, all centred, with the AV's title underneath. `Modal` draws a
left-aligned title beside a close button, which is a different thing. So
`title` is omitted on `Modal`, `showClose` is `false`, and the heading lives in
the body.

The dialog is named by `aria-labelledby`, pointing at the `<h2>` this pattern
renders — so the announced name *is* the visible question. `Modal` gained that
third naming option on 11 September 2026 for exactly this layout; before it,
an alert-layout dialog had to repeat its heading as an `aria-label`.

## Accessibility

- **`role="alertdialog"`** (from `Modal`'s `tone="critical"`, which also drops the ✕), the footer buttons are `ModalCancel` (grey) and `ModalConfirm` (red) at `md`, and `description` is wired to `aria-describedby`,
  so the consequence is part of the initial announcement rather than something
  the user has to go looking for.
- **A backdrop click does nothing.** `dismissible={false}`, because the
  accidental gesture must not delete anything. Escape still closes it — taking
  that away is how keyboard users get sealed in.
- **Focus starts on the panel**, which is `Modal`'s default, so the first Tab
  is Cancel and the destructive button is two stops away rather than one.
- **The warning glyph is decorative.** The question carries the meaning; an
  announced "warning" before it adds nothing.
- **The AV title is `readOnly`, not `disabled`**, so it stays selectable and
  copyable — a disabled field cannot be read out or copied from.
- **Interaction test.** `AnsweringIt` is a `play` story and runs under
  `npm test`: it proves the backdrop does nothing, Escape cancels, focus
  returns to the trigger, and the destructive answer reports itself.

## Deviations from the design

| The design | Ours | Why |
|---|---|---|
| ~~The destructive button read **"Complete"**~~ — **fixed in Figma, 11 Sep 2026** | `confirmLabel`, defaulting to **"Delete"** | It was a copy error, almost certainly pasted from another modal, and the file now says "Delete" too. The prop stays so a caller can override the wording |
| ~~Cancel is a **neutral** outlined button~~ — **no longer a deviation** | `Button variant="neutral"` | The system had no neutral outlined button; `neutral.outline.*` was imported from Figma on 11 Sep 2026 and `Button` gained the variant. The values match the design exactly |
| Field border `stroke.default` (1.48:1) | `Input`'s own `stroke.strong` (4.76:1) | A form control's boundary has to be perceivable — the same correction `Input` already carries against the export |
| Dialog width 561 | `size="md"` (512) | Widths ride the spacing scale; 512 is the nearest step, as `Modal` documents |

## Don't

- **Don't make it dismissible.** The whole point is that the accidental
  gesture cannot delete anything.
- **Don't point `initialFocusRef` at the destructive button.** It is two Tab
  stops away on purpose.
- **Don't close it yourself on confirm.** `onConfirm` reports the answer; the
  caller closes when the delete actually succeeds, which is also what lets
  `loading` mean anything.
- **Don't reuse it for a non-AV delete.** It names an Added Value. A generic
  confirmation is `Modal` with `role="alertdialog"`.
