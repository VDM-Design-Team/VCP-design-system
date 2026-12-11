# Email templates *(docs only)*

The emails VCP sends: one shared layout and 14 types. **This page is the spec, not the code.** Emails are plain HTML with inline styles and
table layout, which no component in this package can render and which the token lint forbids here, so **the HTML lives with whatever sends
the mail**. Build it from this page, and change this page first when the design changes (decided on VCP-design-system#404, 9 Dec 2026).

Read off Figma's **VCP Design Library › Email Communication**: the layout `Email_Communication` (`7181:704`), its card `_Email_Content`
(`7181:920`) and the 14 types in `Email_Communication_Types` (`7181:1827`, called `BESA_Email_Communication` until 11 Dec 2026). The
wording decided on 11 Dec 2026 is drawn in the review copy `Email_Communication_Types_Review` (`9281:1710`) until it is merged into the set.

## The layout

From the outside in:

1. **The background**: `surface.brand.faint`, 24 padding on every side. The card and the footer are centred in it, 24 apart.
2. **The card**: 600 wide, `surface.elevated`, `radius.8`, 32 padding, its parts 32 apart, top to bottom:
   - **The logo**: the VCP logo, full version, light mode, medium size (29 high), on the left.
   - **A divider**: 1, `stroke.default`, the card's full width.
   - **The message**: the greeting, then the type's text 20 below it.
     - The greeting is "Hi [User's Name]," (the person's first name).
     - All of it is `body-sm-medium` in `text.primary`. A quoted reason or comment sits on its own line, after an empty line.
   - **The button**: the primary button, the card's full width (536), 40 high. Its words and link are the type's.
   - **The sign-off**: "VCP Team", `body-sm-medium` in `text.primary`.
3. **The footer**, under the card, centred, its two lines 8 apart, both `caption-md-medium` in `text.tertiary`:
   - "Don’t want these emails? Unsubscribe": "Unsubscribe" links to the person's email settings.
   - "© [current year] VCP. All rights reserved."

Light mode only: email clients don't reliably honour a dark theme, so every email uses the light values below.

## Tokens, and the values to inline

| Where | Token | Light value |
|---|---|---|
| Background | `surface.brand.faint` | `#e8eefb` |
| Card | `surface.elevated` | `#ffffff` |
| Divider | `stroke.default` | `#cbd5e1`, 1 |
| Message, greeting, sign-off | `text.primary` | `#020617` |
| Footer | `text.tertiary` | `#475569` |
| Button surface | `action.primary.surface.default` | `#1a56db` |
| Button words | `action.primary.content.default` | `#ffffff` |
| Card corners | `radius.8` | 8 |
| Button corners | `radius.sm` | 6 |
| Background padding, card-to-footer gap | `space.24` | 24 |
| Card padding, gap between its parts | `space.32` | 32 |
| Greeting to text | `space.20` | 20 |
| Footer line gap | `space.8` | 8 |

| Text | Type token | Size / line / weight / tracking |
|---|---|---|
| Greeting, message, sign-off | `body-sm-medium` | 14 / 20 / 500 / 0.4 |
| Button | `label-sm-medium` | 14 / 18 / 500 / 0.2 |
| Footer | `caption-md-medium` | 12 / 16 / 500 / 0.3 |

The font is **Poppins**, with `system-ui, sans-serif` after it: many email clients won't load a web font, and the fallback is fine. The
values are `tokens/` resolved for the light theme as of December 2026; when a token changes, update this table.

## The 14 types

`[User's Name]`, `“Added Value Name”`, `“User Name”`, `“User A”`, the reason and the preview are filled in per email. The status word
is bold (shown here in bold). The wording was decided on 11 Dec 2026; see "What changed" below.

| Type | Text | Button |
|---|---|---|
| Pending (Awaiting Review) | The Added Value “Added Value Name” was submitted by “User Name” and is **Pending**. Please accept or reject it. | Review Added Value |
| Pending Accepted | The pending Added Value “Added Value Name” has been **Accepted**. | View Added Value |
| Pending Rejected, with a message | The pending Added Value “Added Value Name” was **Rejected** for the following reason: ⏎⏎ “Rejection reason here” | View Added Value |
| Pending Rejected, no message | The pending Added Value “Added Value Name” was **Rejected**. | View Added Value |
| Ready for Review | The Added Value “Added Value Name” is **Ready for Review**. Please accept or reject it. | Review Added Value |
| Completed | The Added Value “Added Value Name” has been accepted and moved to **Completed**. | View Added Value |
| Review Rejected, with a message | Your Added Value “Added Value Name” was **Rejected** for the following reason: ⏎⏎ “Rejection reason here” | View Added Value |
| Review Rejected, no message | Your Added Value “Added Value Name” was **Rejected**. Find out why using the button below. | View Added Value |
| Backlogged, with a message | Your Added Value “Added Value Name” was **Backlogged** for the following reason: ⏎⏎ “Backlog reason here” | View Added Value |
| Backlogged, no message | Your Added Value “Added Value Name” was **Backlogged**. | View Added Value |
| Assigned, Product | The Added Value “Added Value Name” has been **Assigned** to you. Please prepare the required design for this Added Value and move it forward as needed. | View Added Value |
| Assigned, Development | The Added Value “Added Value Name” has been **Assigned** to you. | View Added Value |
| New Comment | You have a **new comment** from “User Name” on the Added Value “Added Value Name”. ⏎ “Comment preview here” | View Added Value |
| Mention | “User A” just **mentioned** you in a comment or in the description of the Added Value “Added Value Name”. ⏎ “Comment preview or description snippet here” | View Added Value |
| Reset Password | You have requested to reset your password. Please click the button below to reset your password. | Reset Password |

Assigned is the only type whose wording depends on the domain (Figma's `Domain` property): Product's asks for a design, which doesn't fit
Development. Every other type reads the same in every domain.

⏎ is a line break. Every button except Reset Password opens the Added Value's page; Reset Password opens the reset page. Reset Password's
sign-off has a line above it: "If you did not make this request, please ignore this email."

### Who gets which, and the subject line

From the team's communication specs, "Updated BESA communication" (the Product domain) and "Dev VCP communication" (the
Development domain), both Google Docs. **No one gets an email about a change they made themselves.**

| Type | Sent to | Subject |
|---|---|---|
| Pending (Awaiting Review) | Admins | Added Value Pending: “Added Value Name” |
| Pending Accepted | Initiators | Added Value Accepted: “Added Value Name” |
| Pending Rejected | Initiators | Added Value Rejected: “Added Value Name” |
| Ready for Review | Initiators, Admins. Assignees get the in-app notification only | Ready for Review: “Added Value Name” |
| Completed | Initiators, Assignees. An AV initiated from another domain goes to that domain's initiator | Completed: “Added Value Name” |
| Review Rejected | Initiators, Assignees | Added Value Rejected: “Added Value Name” |
| Backlogged | Initiators; Assignees too once the AV has been Accepted. From Draft or Pending, the initiator only | Added Value Backlogged: “Added Value Name” |
| Assigned | The person assigned | Added Value Assigned to you: “Added Value Name” |
| New Comment | Initiators, Assignees, and anyone who commented on it before (an addition to the specs: the in-app rule from 9 Nov 2026, kept for the email on 11 Dec 2026). Someone @mentioned in the comment gets the Mention email instead, not both | New Comment: “Added Value Name” |
| Mention | Anyone mentioned | Mentioned by “User A”: “Added Value Name” |
| Reset Password | The person who asked | Not in the specs |

The sender's name is **"VCP"** in every domain. The Product spec says "BESA VCP"; BESA is now the Product domain, and VCP is enough (decided 11 Dec 2026).

**No email** for the moves to In Progress and Design Review (or a domain's own statuses in between), or for being added as a viewer: those
notify in the app only (`docs/notification-item.md`).

### What changed (11 Dec 2026)

Figma's first wording differed from the team's communication specs. Decided by the design lead:

- **The sign-off is "VCP Team"**, as the newer emails say (it was "Value Chain Team" in Figma, "BESA team" and "The Value Chain Team"
  in the specs).
- **Ready for Review** follows the handoff message the lead set on 1 Dec 2026 ("is ready for review", no "awaiting your decision").
- **Completed** drops "It will now be automatically moved to Dev’s VCP…": with Handoff Flows an AV doesn't move to Development by itself.
- **New Comment** names who commented; **Mention** says "in a comment or in the description" (the Product spec's words).
- "Added Value Name" is capitalised everywhere, Mention and Reset Password end with a full stop, and Development's Mention email gets the
  "View Added Value" button like every other.
- **Reset Password** keeps Figma's wording; it isn't in either spec.

- **The footer says "© [year] VCP. All rights reserved."** (it said "Value Chain").
- **The Ready for Review and Completed subject lines** drop the Product spec's "Design…", so they read the same in every domain.

## Don't

- **Don't build the emails in this package.** No React email components, no email tokens in `tokens/`: the HTML lives with the sender.
- **Don't use a dark theme**, and don't take values from the dark token files.
- **Don't change an email's words only in the HTML.** Change them here and in Figma, so the three agree.
