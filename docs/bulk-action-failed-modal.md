# BulkActionFailedModal *(pattern)*

When some of a bulk change did not go through: **"Added Values Failed to Update"**, "2 of 5 added values failed to update Urgency to High", each failure with **why** in red, and **Got it**.
Built to Figma's `Bulk_Action_Failed_Update_Summary_Popup`.

## Composed of

| Piece | Tier |
|---|---|
| `Icon` | atom |
| `Modal` | component |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `BulkActionFailedModal` | Naming the Added Values that failed, and why |
| `Toast` | Saying the rest worked ("Added Values updated") |

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `open` / `onClose` | `boolean` / `() => void` | required | **Got it** and ✕ both ask to close |
| `total` | `number` | required | How many were in the change |
| `property` / `value` | `string` | required | "Urgency" / "High" |
| `action` | `'restore' \| 'delete-permanently'` | — | **In place of `property` and `value`**, for Deleted Values: “Some Added Values weren’t restored”, “2 of 5 weren’t restored. They stay selected.” |
| `admin` | `boolean` | `false` | The person looking is an Admin of the domain: what a failure without a reason says (below). Not for a Project Manager |
| `failures` | `{ ref, title, reason? }[]` | required | **Which AVs and why** (Figma's note). `reason` is the server's words |

It lists only the ones that failed; a toast already said how many worked.

## When the system gives no reason

The line is never empty (Ali and Eve, 23 Dec 2026):

| Who | What it says |
|---|---|
| Anyone, a Project Manager included | Something went wrong. Contact your domain admin. |
| An Admin (`admin`), who can't contact themselves | Something went wrong. Try again, or report a problem. |

On Deleted Values an Admin gets the second and a Project Manager the first: they have a domain admin to contact (decided 23 Dec 2026). A reason from the system always wins.

## Tokens

`Modal` (`lg`; Figma draws 592) with its ✕; **Got it** is the dialog's `ModalConfirm` (40 high, as every dialog's footer); the reason is `accent.critical.outline` text with a filled warning glyph.

## Accessibility

- A `dialog` named by its title, described by the count line. The reason is words, not just the colour: the glyph is decoration.

## Don't

- **Don't list the ones that worked.**
- **Don't paraphrase the reason.** The server knows why.
