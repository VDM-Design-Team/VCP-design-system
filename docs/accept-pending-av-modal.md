# AcceptPendingAVModal

The confirmation an admin answers to accept a pending Added Value, and the
decisions that come with it: whether the value is **multipart**, and (with
flows) whether it stays in the domain or goes through a **flow**.

Read off the Figma `Accept_Added_Value_Modal` (`5939:149041`, audit batch 4,
11 September 2026). The node carries a designer's note — *"Used by Admins to
accept a pending AV"* — which is why this is scoped to admins rather than
offered as a general accept dialog.

## Composed of

| Piece | Tier | Role here |
|---|---|---|
| `Modal` | component | The dialog — header, focus trap, Escape, inert background |
| `HandoffFlowChoice` | component | Keep it in the domain, or send it through a flow (with `flow`) |
| `Checkbox` | atom | The multipart decision; its label is the whole card |
| `Button` | atom | Cancel and Confirm; each part's **Preview** toggle |
| `Icon` | atom | The Preview toggle's caret |
| `Input` | atom | Each part's optional title |

The import rows are checked against the real imports — `npm test` fails if this
list drifts, and fails a pattern composing fewer than two pieces.

## When to use

| Use | For |
|---|---|
| `AcceptPendingAVModal` | An admin accepting a pending AV |
| `ConfirmDeleteAVModal` | The destructive counterpart — different layout, different Cancel |
| `Modal` | Any other confirmation; this one knows about multipart |

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `open` | `boolean` | required | You own it. The dialog never closes itself |
| `onClose` | `() => void` | required | Escape, Cancel, or a backdrop click |
| `onConfirm` | `({ multipart, titles?, flowId? }) => void` | required | Accepted, **carrying the decisions**. `titles` (one per part, trimmed, `''` for "use the default") comes with `parts` and multipart ticked. `flowId` is the flow chosen; absent, it stays in the domain |
| `multipart` | `boolean` | `false` | Controlled |
| `onMultipartChange` | `(multipart: boolean) => void` | — | The tick |
| `showMultipart` | `boolean` | `true` | The design's own boolean — it draws the dialog both ways. **This is Figma's `Domain` variant**: `Development` is the dialog with the Multipart card (`showMultipart`), `Non-Development` is the question and the two buttons alone (`showMultipart={false}`). The page knows the domain and passes the boolean, so there is no `domain` prop to keep in step with it |
| `parts` | `{ label, preview? }[]` | — | The parts a multipart value would become, one per problem set ("Problem Set 1"). Ticking multipart then shows **Rename Individual parts**. Fewer than two: multipart is disabled, with a hint |
| `flow` | `{ domain, flows, suggested?, status?, onRetry?, unavailableDomains? }` | — | Ask whether it stays in the domain or goes through one of its flows. `flows` are the AV's domain's; `suggested` is the initiator's choice from the form (`{ flowId, name, by }`); `status` is whether they have loaded; `unavailableDomains` the domains where Handoff Flows is off or that are inactive (see *The flow*). Leave it out and there is no flow choice |
| `title` / `confirmLabel` / `cancelLabel` | `string` | the design's wording | |
| `loading` | `boolean` | `false` | Spins Confirm while the accept is in flight |

**The decision travels with the answer.** `onConfirm` is handed
`{ multipart }` rather than leaving the caller to read it back off its own
state, so there is no window where the two disagree.

## Naming the parts

Figma's "Accepting AV with Multipart + Custom Titles" (`1666:263661`): once **Multipart Value** is ticked, the dialog lists
**Rename Individual parts**, one per problem set, each with:

- its label ("Problem Set 1"), the title field's name;
- a **Preview** toggle (when the part has a `preview`) that shows the set's text, two lines at most; the first starts open, as drawn. It is the grey text button (`neutral-tertiary`), not the brand-blue one: it only shows or hides text, so it should not look like an action on the AV (decided 25 November 2026);
- an optional title: "Enter a title, or leave blank for “Part (X/X) Parent Title”." The default is the page's to work out — it
  knows the count and the parent's title — so a blank title reaches `onConfirm` as `''`.

The titles are typed fresh each time the dialog opens, and untick-and-tick keeps them while it's open.

**Fewer than two parts** (one problem set): there is nothing to split, so **Multipart Value** is disabled and adds "It needs at least
two problem sets to split." to its description (decided 9 Nov 2026). `onConfirm` then always gets `multipart: false`.

## The flow

V2 Handoff Flows (AV VCP-14289, audit brief ADMIN-D23-01). With `flow`, the dialog asks a second question under multipart:
**Keep it in Product**, or **Send it through a flow**, then which flow, with its route and the domain it goes to after
this one, before Confirm (see `docs/handoff-flow-choice.md`).

- **It opens on the initiator's choice.** The initiator can pick a flow in the AV form; the dialog opens on it and its
  option says who chose it: "Build in Development (chosen by Ali H.)". The Admin keeps it, changes it, or keeps the work
  in the domain. Without a choice from the initiator it opens on keeping it in the domain, as accepting always has.
- **It never decides for the Admin.** If the initiator's flow is no longer offered, nothing is chosen in its place: a
  warning names it, and Confirm says what is missing and moves focus to **Which flow**. It does not quietly accept as
  local work, and it does not route anywhere the Admin didn't choose.
- **Loading and failure.** While the flows load, or if they fail, no flow can be confirmed; "Keep it in Product" still can.
- **A proposed flow that can't take new AVs** (decided 7 December 2026, Figma VCP Pages - Flows, 04). With
  `flow.unavailableDomains`, a flow through a domain where Handoff Flows is off or that is inactive can't be chosen. If the
  initiator proposed one, the dialog still opens on it, with the error already showing under **Which flow**: "Marketing
  first can't take new AVs: Marketing is inactive. Choose another flow, or keep it in Product." The Admin sees it before
  pressing anything. **Confirm** only moves focus there until they choose another flow or keep it in Product; the error
  goes as soon as they do.
- **The choice travels with the answer** as `flowId`, and is fresh each time the dialog opens.

Multipart and a flow are separate questions and the dialog asks both. **With both, each part goes through the flow**
on its own, along the same route; the parent only tracks overall progress, as it does without a flow (decided 2
December 2026). The dialog draws nothing extra for it: `onConfirm` carries `multipart` and `flowId` together, and the
app sends each part along the flow.

## Benign, and drawn that way

This is the confirmation that *is not* destructive, and the design distinguishes
it from `ConfirmDeleteAVModal` in three ways worth keeping:

| | Accept | Delete |
|---|---|---|
| Layout | `Modal`'s own header, title left | Alert layout — centred glyph, question, consequence |
| Cancel | `secondary`, brand-outlined | `neutral`, grey-outlined |
| Backdrop click | Closes it | Does nothing |

The Cancel difference is the one to remember: a brand-outlined button beside a
benign Confirm reads as a peer, which is right. Beside "Delete" it would read
as a second call to action, which is why that one is grey. See
`docs/button.md`.

## Accessibility

- **The card is the checkbox's label**, so the whole 500-odd-pixel block is a
  target rather than just the 20px box (`Checkbox` `size="md"`). The title and the explanation are both 14 medium, in `text.primary` and `text.tertiary`.
- **The announced name is the title alone** — "Multipart Value" — with the
  explanation wired as `aria-describedby`. Reading a twenty-word explanation as
  part of the *name* would bury it; as a description it arrives after.
- **No close button**, matching the design: the two answers are the way out,
  plus Escape, which every dialog keeps.
- **Focus starts on the panel**, which is `Modal`'s default, so the first Tab is
  the checkbox rather than an answer.
- **Each part's title field is named by its label** ("Problem Set 1", a real `label`). The Preview toggle is a button with
  `aria-expanded` and `aria-controls`, named "Preview Problem Set 1" so a list of them can be told apart.
- **Interaction test.** `NamingPartsFlow` ticks multipart, checks the fields' names and the previews, and confirms two of three titles.
  `AcceptingIt` is a `play` story and runs under
  `npm test`: it checks the name and description, ticks the card by clicking
  the explanation, confirms the decision travels with the answer, and checks
  the backdrop closes it.

## Deviations from the design

| The design | Ours | Why |
|---|---|---|
| Title at `title-sm` (16/semibold) | `Modal`'s `heading-md` (20) | `Modal` owns its title's size. A 16 title would need a size prop on `Modal`, which one dialog does not justify — if a third wants it, that is the trigger |
| Dialog width 564 | `size="md"` (512) | Widths ride the spacing scale; 512 is the nearest step |
| Card radius 8, padding 16, gap 12 | `rounded-md`, `p-4`, and `Checkbox`'s own `gap-2` (8) | Radius and padding are exact. The box-to-label gap is 8 everywhere (design review, October 2026), so the card no longer overrides it |

## ⚠️ Five field molecules exist in the design and are used nowhere

The same page carries `_Accept_Modal_Fields` with five types — Due Date, Worked
out thoroughly, Pre-consultation of domains involved, Impact of the Added
Value, Development Points. **A search of every page in the file finds zero
instances of any of them.** They are drawn but assembled into nothing, exactly
like the `Status` sidebar preset was.

They are deliberately not ported. Either the accept dialog is meant to collect
those five values and the design was never finished, or they belong to a form
elsewhere in the AV page. That is a design question, recorded in
`docs/figma-audit.md` batch 4.

## Don't

- **Don't close it yourself on confirm.** `onConfirm` reports the answer; the
  caller closes when the accept succeeds, which is what lets `loading` mean
  anything.
- **Don't use the grey `neutral` Cancel here.** This confirmation is benign and
  the design draws the brand-outlined one.
- **Don't add the five unassembled fields** until design says where they go.
- **Don't reuse it for a non-admin accept.** The design note scopes it to
  admins.
- **Don't preselect a flow the initiator didn't choose**, and don't fall back to
  local when their flow has gone. Let the Admin decide.
