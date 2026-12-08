# DomainAddressPreview *(component)*

Under a new domain's name, the address the name makes: **read-only, never typed**, with whether it can be had. Built for
"Add a new Domain" (`TagManagementModal`), to Figma's `_Domain_Address_Preview` (VCP Pages - Flows → Domain Page, "Domain
settings · VCP v2", designed 3 Dec 2026). V2 Domains AV VCP-14294, audit brief SA-D14.

## Composed of

| Piece | Tier |
|---|---|
| `Button` | atom |
| `Icon` | atom |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `DomainAddressPreview` | A value the system makes from what is typed, shown read-only with the result of a check: a new domain's address |
| `Field` + `Input` | Anything the person types |
| `CopyText` | A value already made, to copy |

## The states

| `state` | Address box | Line under it |
|---|---|---|
| `empty` | "Type a name to see its address" | — |
| `checking` | the address | "Checking the address…" |
| `available` | the address | ✓ "Available", green |
| `taken` | the address | ⓘ "Product already has this address. Choose another name." (`takenBy`), red |
| `invalid` | "—" | ⓘ "This name can’t make an address: …" (`invalidReason`), red |
| `failed` | the address | ⚠ "The address couldn’t be checked." and **Try again** (`onRetry`). The sentence stays grey, only the icon is amber; Try again keeps its underline, since blue on the grey sentence is 2.1:1 and colour alone wouldn't mark it as a link |

Under every state: "Made from the name as you type it. It can’t be edited, and it stays the same if the domain is renamed later."

**The page sets the state**: it makes the address from the name and checks it. Typing again goes back to `checking`, never an
old result. **It never blocks Submit**: Submit checks again, and a taken or invalid address comes back as this state.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `state` | `'empty' \| 'checking' \| 'available' \| 'taken' \| 'invalid' \| 'failed'` | required | |
| `address` | `string` | — | "design-ops.valuechainplus.com". Not shown for `empty` and `invalid` |
| `takenBy` | `string` | `Another domain` | `taken`: the domain that has the address |
| `invalidReason` | `string` | — | `invalid`: the rule the name breaks, as the system enforces it |
| `onRetry` | `() => void` | — | `failed`: draws **Try again** |
| `label` | `string` | `Address` | |
| `hint` | `string` | the line above | |
| `className`, `ref`, rest | | | On the outer `<div>` |

## Tokens

`stroke.subtle` and `surface.neutral.subtle` for the read-only box; `text.secondary` for the hint and the empty line;
`accent.success.outline.content`, `accent.critical.outline.content` and `accent.warning.outline.content` for the states, as a
field's messages are coloured. No new tokens. Dark comes for free.

## Accessibility

- **It is not a field.** There is nothing to type, so there is no input to tab to: a label, the address as text, and the line under it.
- The state line is a polite live region, so Checking → Available is heard while focus stays in the name.
- Every state is words with an icon beside it, never colour alone. Try again is a real button.

## Placeholders

The address pattern (`name.valuechainplus.com`) and the Invalid rule are placeholders until engineering confirms how domains are
provisioned. The component takes both as data, so neither is hardcoded here.

## Don't

- **Don't make the address editable.** It is made from the name, and it stays the same if the domain is renamed.
- **Don't turn Submit off on a taken or failed address.** Submit checks again.
- **Don't show an old result while the person types.** Set `checking` on every change.
