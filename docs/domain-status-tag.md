# DomainStatusTag *(component)*

A domain's status as a tag: **Active** (green) or **Inactive** (grey). A `Tag` plus the status mapping.

**It is the one owner of domain statuses**: which there are, what each is called and which colour it wears. It is to domains what
`AccountStatusTag` is to accounts. Part of the V2 Domains AV (VCP-14294, audit brief SA-D05), designed in Figma on 3 Dec 2026
(VCP Pages - Flows → Domain Page, "Domain settings · VCP v2") and drawn on the FigJam board as Admin · 06 Domain settings.

## Composed of

| Piece | Tier |
|---|---|
| `Tag` | atom |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `DomainStatusTag` | A domain's status: each row of the Domains list (`DomainItem`'s `status`), a domain's own page beside its address |
| `AccountStatusTag` | A user account's status |
| `StatusTag` | An Added Value's status |
| `Tag` / `Badge` | Generic classification with no VCP meaning |

## The statuses

| `status` | Reads | Colour |
|---|---|---|
| `active` | Active | green (`success`) |
| `inactive` | Inactive | grey (`neutral`) |

**There is no red domain status.** A deactivated domain keeps its AVs, members, flows and settings, so it is grey, not red.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `status` | `'active' \| 'inactive'` | required | |
| `size` | `Tag`'s | `sm` | As the Domains list draws it |
| `className`, `ref`, rest | | | On the `<span>` |

Also exported: `DOMAIN_STATUSES` (both, in order) and `domainStatusLabel(status)`.

## Tokens

`Tag`'s own, by tone: `accent.success.*` and `neutral.*`. No new tokens. Dark comes for free.

## Accessibility

- Plain text in a `<span>`: it takes no focus and fires no events.
- The status is written out, never colour alone: inactive domains stay in the list, and the word is what tells them apart.

## Don't

- **Don't pick a domain status's colour at a call site.** Pass the status; the mapping lives here.
- **Don't make Inactive red.** Nothing in an inactive domain is lost; it comes back as it was.
- **Don't use it for an account or an Added Value.** Those are `AccountStatusTag` and `StatusTag`.
