# StatusTag

An Added Value's status, worn as a tag — a component composing `Tag`,
and the owner of VCP's status vocabulary: this file and its `.tsx` are where
the status → tone mapping lives, and nowhere else.

**The vocabulary is open.** An AV's flow is a fixed spine wrapped around a
per-domain middle (issue #68). Ten spine statuses are fixed and shared by
every domain; the middle is whatever a domain defines — Product and
Development are the two defined today, and Content, Partners,
Governance or Product defines, renameable at will. So this component knows
ten statuses by name and accepts any number it has never heard of.

## Composed of

| Piece | Tier |
|---|---|
| `Tag` | atom |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `StatusTag` | Any surface showing an AV's status: tables, cards, detail panels |
| `Badge` | Generic classification with no VCP vocabulary |
| The options dropdown *(to port)* | **Changing** a status — this tag only shows one |

**The tier rule, demonstrated.** StatusTag composes one atom (`Tag`) into
one richer unit — a component, per CLAUDE.md's composition test. The VCP
vocabulary it carries doesn't change its tier; it changes its *ownership*:
the status → tone mapping lives here and only here.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `status` | `AVStatus` | — | A spine status. Ten values; a typo is a compile error |
| `custom` | `string` | — | A domain step, by whatever name the domain gives it |
| `actionable` | `boolean` | `false` | Draw the design's button style. Today only `Review` differs |
| `onClick` | `() => void` | — | With `actionable` on `Review`: the tag is a real `<button>` and this is its press. Ignored on every other tag |
| `actionLabel` | `string` | the status | The button's name. In a list, name it for its AV ("Review Audit every empty state…") |
| `size` | `'sm' \| 'md'` | `'md'` | Inherited from `Tag` |

**`status` and `custom` are mutually exclusive**, enforced by the type. Exactly
one is required. That is the whole API: a domain label can never silently take
a spine treatment, and a misspelled spine status can never silently fall
through to the custom one.

```tsx
<StatusTag status="Draft" />          // spine — its own tone
<StatusTag custom={step.label} />     // domain — the shared tone
```

`AV_STATUSES` exports the spine vocabulary in lifecycle order for pickers,
legends and tests. Domain steps are not in it and cannot be — they live in the
domain's own configuration, which this repo does not own.

## The mapping

**Ten spine statuses** — the Figma `Status_Tag_General` set, less the
`Review No Action` variant, which is not a state but `Review`'s second
treatment (confirmed 7 Sep 2026) and is being renamed in Figma — every fill below is the design's, matched to the
token that already carried that exact hex. **One exception: Draft and Backlog.** Figma fills them `#e2e8f0` (slate-200); the system draws
every neutral tonal tag one step lighter, `#f1f5f9` (`surface.neutral.subtle`, slate-100), on the same `#334155` text. The lighter grey
was looked at beside Figma's and kept on purpose (decided 17 November 2026; see `docs/due-date-tag.md`).

| Status | Treatment | Figma fill / text |
|---|---|---|
| Draft | neutral tonal | `#e2e8f0` / `#334155` |
| Initiated | warning tonal | `#fef9c2` / `#a65f00` |
| Pending | warning tonal | `#fef9c2` / `#a65f00` |
| Accepted | info tonal | `#dbeafe` / `#1447e6` |
| In Progress | info tonal | `#dbeafe` / `#1447e6` |
| Review | info tonal | `#dbeafe` / `#1447e6` |
| Review *(actionable)* | **info filled** | `#155dfc` / `#ffffff` |
| Completed | success tonal | `#dcfce7` / `#008236` |
| Rejected | critical tonal | `#ffe2e2` / `#9f0712` |
| Reopened | info tonal | `#dbeafe` / `#1447e6` |
| Backlog | neutral tonal | `#e2e8f0` / `#334155` |

**`Review` is drawn twice**, and both tags are in the library. Tonal is the
label style — what everyone else sees. Filled is the button style, for the
reviewer: the AV's initiator, or an admin of its domain (decided 27 Nov 2026).
Same status; only who is looking changes.

```tsx
<StatusTag status="Review" />                                   // everyone else sees a label
<StatusTag status="Review" actionable />                        // the reviewer sees a call to act
<StatusTag status="Review" actionable onClick={openReview} />   // …and in the AV table, presses it
```

**With `onClick` the filled tag is a button.** The AV table uses it to open the
handoff review (see *The reviewer decides from the table* in `docs/av-table.md`).
The button is 40 high around the 24 tag, given back with a negative margin so a
row does not grow, and its focus ring goes round the tag you see.

`actionable` on any other status is a no-op. The design draws one treatment
for each of them, and this component will not invent a filled variant nobody
has drawn — when design draws another, it gets a row in
`ACTIONABLE_TREATMENT`. That is also why `Tag` has a `variant`: the
treatment belongs to the atom, and this component composes it.

**Every domain step wears one treatment:** the info tonal, `#dbeafe` on
`#1447e6`, 5.60:1. Design's call, 7 Sep 2026. The reasoning is that this
component knows nothing about a step it did not define, so calling one a
"warning" would assert a meaning it cannot have.

⚠️ **Three spine statuses share that fill** — `Accepted`, `In Progress` and
`Reopened` are also info tonal, so they are not distinguishable from a domain
step by colour. Their text is, which is why there is no dot and never
was: the word is the signal. Worth knowing before anyone builds a legend that
groups by colour.

## What changed on 7 September

`AVStatus` held seventeen values until this change. Six of them were domain
steps — `For Review`, `For QA`, `In QA`, `Ready for Deploy`, `Confirmed Prod`,
`Design Review` — added on 4 September when the audit found the progression
buttons moving AVs through states this tag set could not label.

**The Figma library is the model, one for one.** `Status_Tag_General`'s eleven
types are `AVStatus`; `Status_Tag_Design_Only` and
`Status_Tag_Development_Only` are those domains' chains. `In Progress` is in
General, so it is spine — it appears inside every domain's chain on the flow
board because every domain passes through it, not because any domain owns it.

That was correct while the flow had two hardcoded domains. It stopped being
correct once domains could add and rename their own steps: a `Record<AVStatus,
Treatment>` keyed by name cannot be indexed by a name that arrives as data,
and a renamed status breaks it with no compile error.

The six are gone from the union. They now render through `custom`, and all
six wear the one shared treatment — which changes five of them visually:
`For Review`, `For QA`, `Ready for Deploy` and `Design Review` were warning,
`Confirmed Prod` was success. See CHANGELOG.md for the migration.

**What this costs.** `StatusProgression`'s `AVProgressionStatus` was an
`Extract<AVStatus, …>`, which made "a lifecycle state with no tag" a compile
error. Seven of its eleven members were domain steps, so that guarantee does
not survive — there is nothing left to extract from. It was the right
guarantee for a closed vocabulary and there is no equivalent for an open one.

**Answered 7 September.** The library draws two Review tags, and the second
is named `Review No Action` — which is not a state and never was. It is one
status with two treatments: a label for a user, the button style for someone
who can act. So `Review No Action` is gone from `AVStatus` and `actionable`
carries the difference. The Figma variant is being renamed.

This also settles the colour-alone worry the earlier note raised: the two
tags are the same status, so nothing is being distinguished by colour that
the text should be carrying.

## Accessibility

- Everything Tag guarantees, inherited: no focus, no events, truncation,
  AA contrast per tone. The one exception is below.
- The status word is the signal — there is no dot (the design has none), so
  two statuses sharing a fill are still told apart by their text.
- **A label is never clickable.** The export offered `interactive`/`onClick`
  on a span; Tag's rule holds — changing status is the options dropdown's
  job (`AV_Options_Dropdown` in docs/figma-annotations.md), which will be its
  own component with real menu semantics.
- **The one exception is the reviewer's filled Review tag** (`actionable` with
  `onClick`). It is a real `<button>`, not a clickable span: in the tab order,
  pressed with Enter or Space, named by `actionLabel`, with the focus ring and a
  40 target. Every other tag ignores `onClick`.

## Don't

- **Don't map statuses to tones anywhere else.** `tone={status === 'Blocked'
  ? 'critical' : …}` at a call site means this file failed; add here instead.
- **Don't add a domain step to `AVStatus`.** The union is the spine — the
  statuses every domain shares and the application branches on. A step that
  belongs to one domain goes through `custom`, whatever it is called.
- **Don't reach for `custom` to dodge a type error.** If a spine status won't
  compile, the name is wrong; fix the name. `custom="Draft"` renders the
  wrong colour and silently leaves the spine.
- **Don't wrap it in an `onClick`** — that control can't be reached by
  keyboard, which is why this piece refuses to be one.
- **Don't use it for anything but AV status** — urgency is `UrgencyTag`,
  roles are `RoleBadge` (both to port).
