# HandoffFlowStepsEditor *(component)*

The **Steps** card of a flow: a **Start step** and a **Last step**, each a domain to choose ("First step" and "Last step"
until one is), a **+** between them to add steps in between, a grip on every step but the first to move it, a ✕ to
remove it, and **Customize** on a step to leave out some of its domain's stages.

Part of the V2 **Handoff Flows** feature (AV VCP-14289), redesigned on 2 December 2026 (4.0.0). Before, the owning domain was a
locked step 1 and the steps after it moved up and down; now every step is chosen, and a flow can start at any domain.
Later the same day (4.1.0), steps after the first can be moved again by their grip, and the Last step can be removed.
On 8 December 2026 an Admin's flow got its locked start back: it starts in their own domain (`lockedStart`, see *A
locked Start step*). A Super Admin still chooses every step.

## Composed of

| Piece | Tier |
|---|---|
| `Button` | atom |
| `Checkbox` | atom |
| `HandoffFlowRoute` | atom |
| `Icon` | atom |
| `IconButton` | atom |
| `Select` | atom |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `HandoffFlowStepsEditor` | Building or changing a route, inside `HandoffFlowEditorModal` or anything else that edits a flow |
| `HandoffFlowRoute` | Showing a route, read-only |
| `checkHandoffFlowSteps` (`lib/handoff-flow-route`) | Checking a route without drawing it: before a save, on the server's answer |
| `handoffFlowStepStages` (`lib/handoff-flow-route`) | The stages of one step, in order, to know what a `skip` can name |
| `toHandoffFlowSteps` (`lib/handoff-flow-route`) | Steps from a saved route; with nothing, an empty Start and Last |
| `handoffFlowBlocks`, `handoffFlowBlockReason`, `handoffFlowBlockLabel` (`lib/handoff-flow-route`) | Which domains on a route can't take new AVs, and the words for why |

## The rules

They live in one place, `checkHandoffFlowSteps(steps)` in `src/lib/handoff-flow-route.ts`.

| Rule | What the card does |
|---|---|
| A route has a Start and a Last step | Both are always there. "First step" and "Last step" until a domain is chosen |
| Steps go between them | **+** adds an empty step right before the Last step and takes focus to it |
| Every step but the first can be removed | Its ✕, the Last step's too (decided 2 Dec 2026): the step before it becomes the Last step. With only two steps there is no ✕: a route needs both |
| Every step but the first can move | By the grip at its left: see *Moving a step*. Nothing goes above the first step |
| Every step names a domain | Once a save was tried (`showErrors`): "Choose the domain this flow starts at.", "Choose a domain for step 3, or remove it.", "Choose the domain this flow ends at." A card that has just opened says nothing |
| A domain may come back later | Allowed: Start and Last can be the same domain, with a step between |
| …but never twice in a row | Shown at once, at the second: "Development comes twice in a row. Choose another domain, or add a step between them." (on a step between: "…for step 3, or remove it.") |
| Only one domain per step | A select, not a list of checkboxes (decided 2 Dec 2026) |

**Nothing is fixed silently.** A repeat stays where it was put until the person changes it.

**Names follow the place.** A step moved or left at the end is the Last step; the selects, the ✕ and the grips are named
for where each step is now.

## Read-only: a flow in use

`readOnly` draws the route as it is, to read, not change: each step a number and its domain, with no domain lists,
grips, Customize, ✕ or **+**. The description shortens to "The work goes through these domains in order." Say why in
`notice`, under it. `HandoffFlowEditorModal` uses it for a flow AVs use (decided 7 December 2026): "It's in use on 3 AVs, so
its steps can't change." The stages each step leaves out are kept as saved and not shown. `onChange` is never called.

## A domain that can't take new AVs

`unavailableDomains` names the domains where Handoff Flows is off or that are inactive: `{ Marketing: 'inactive', Content:
'flows-off' }` (decided 7 December 2026). A flow through one can't take new AVs, so the card:

| Where | What |
|---|---|
| Each step's list | Still lists the domain, in its place, as an option that can't be chosen: "Marketing (inactive)", "Content (Handoff Flows is off)" (`handoffFlowBlockLabel`) |
| A step already on one | Keeps it, with an amber edge and a **warning**, not an error: "Marketing is inactive. While this step is here, the flow can't take new AVs. Choose another domain, or remove the step." On a step that can't be removed (a route of two), the last sentence is "Choose another domain." Handoff Flows off reads "Handoff Flows is off in Content." |
| Saving | Still allowed: the warning blocks nothing. The flow keeps its route, and the Handoff Flows page tags it "Can't take new AVs" |

Choosing another domain clears the warning; focus stays on the select. Read-only (a flow in use) shows no warning: its
steps can't change, and the Handoff Flows page says why the flow can't take new AVs.


Every step after the first has a grip (`dots-six-vertical`) at its left (decided 2 Dec 2026, reversing the 4.0.0 "re-pick
the domain instead"). The first step never moves, and nothing can be put above it: it is where the work starts.

| With | How |
|---|---|
| A pointer | Drag the grip onto another step: the step takes that place. The row follows the pointer (`dragImageOfRow`), stays shaded where it was, and the step under it is tinted. The first step is no place to drop |
| The keyboard | Focus the grip. **Space** or **Enter** picks the step up, **↑ / ↓** move it, **Space** or **Enter** drops it, **Escape** or tabbing away puts it back. An arrow key alone moves nothing |

A keyboard move reaches `onChange` only when it is dropped, so Escape needs nothing undone. With one step after the first
there is nothing to swap: no grip, and an empty column keeps the fields lined up.

## Customize: the stages of a step

**Customize** opens a step's stages under it, ticked, under one heading: "Stages in Development at this step". Nothing
else is written around the boxes (decided 8 December 2026). An AV at that step goes through each stage. Untick one to
leave it out, and the AV goes from the stage before it straight to the next one: a step can go from Draft straight to
Completed.

| Stage | Where |
|---|---|
| Draft | The **Start step** only: an AV is drafted where its flow starts |
| Pending, In Progress | Every step |
| The domain's own stages | `domainStages[domain]`: Development's For review, For QA, In QA, Ready for deploy, Confirmed prod; Design's In design, Design review |
| Handoff | Every step |
| Completed | Every step, **always kept**: the step ends there (its box is ticked and dimmed; a screen reader hears "Completed always stays: the step ends there.") |

Closed again, a step that leaves stages out says so: "2 stages left out:" and what it keeps, in order (`HandoffFlowRoute`).
Open, the boxes say it: the "Untick a stage…" line, the "Completed always stays" line and the route under the boxes went
on 8 December 2026. Choosing another domain at a step clears what it left out: the stages are
another domain's.

**Who may customize is the caller's** (`canCustomize(domain)`): a Super Admin every step, an Admin the steps in their
own domain. A step that may not be customized keeps its **Customize**, inert, and is described by `customizeHint`
("You can customize the steps in Development, your domain."), shown under the description once such a step is there;
a step with no domain yet has it disabled.

## A locked Start step

**An Admin's flow starts in their own domain** (decided 8 December 2026). With `lockedStart`, the Start step isn't a
list: it is a field to read, the domain, then `note` ("Your domain") and a lock, in `surface.neutral.subtle` like a
disabled field. It can't be moved or removed (no Start step can) and is never missing. Its **Customize** works as
`canCustomize` says. A screen reader hears "First step: Development, Your domain, can't be changed". Say it in the
description too: "It starts in Development, your domain. A domain can come back later, never twice in a row."

**A Super Admin's flow for several domains** (draft A, 8 December 2026) starts in each of them: each domain gets its own
copy. Then `lockedStart.label` is what the field says, "Each assigned domain", and the step has no domain of its own (pass
it empty: no error asks for one). Its **Customize** is inert and described by `lockedStart.hint`, shown with an info icon
under the steps: "Step 1's stages are set in each domain's copy, once it's added."
 Leave
`canCustomize` out for no Customize at all.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `steps` | `HandoffFlowStep[]` | required | `{ id, domain, skip? }`, Start first, Last last: always two or more. `id` is stable across edits. `toHandoffFlowSteps()` for a new flow |
| `onChange` | `(steps) => void` | required | The whole new list after every change. It is controlled |
| `domains` | `string[]` | required | Every domain a step can be, in the order to list them |
| `canCustomize` | `(domain) => boolean` | — | Which steps may be customized. Leave it out for no Customize |
| `customizeHint` | `ReactNode` | — | Who may customize what, under the description, once a step that can't be customized is there. Those Customize buttons point to it |
| `lockedStart` | `{ note?, label?, hint? }` | — | The Start step is set, not chosen: shown locked with `note` ("Your domain"). An Admin's flow. With `label` ("Each assigned domain") it stands for several domains: it needs no domain, and its Customize is inert, described by `hint` under the steps |
| `domainStages` | `Record<domain, string[]>` | `{}` | Each domain's own stages after In Progress |
| `showErrors` | `boolean` | `false` | Say which steps still need a domain. Set it once a save was tried |
| `title` | `string` | `Steps` | The card's heading |
| `description` | `ReactNode` | "The work goes through these domains in order. A domain can come back later, never twice in a row." (read-only: the first sentence only) | Under the heading |
| `disabled` | `boolean` | `false` | Every select and button: while a save is in flight |
| `readOnly` | `boolean` | `false` | The route to read, not change: numbered domains, no controls. Say why in `notice` |
| `notice` | `ReactNode` | — | Under the description, above the steps: why they can't change, and anything that goes with it |
| `unavailableDomains` | `Record<domain, 'flows-off' \| 'inactive'>` | `{}` | Domains a flow can't take new AVs through: listed but not choosable, and a warning on a step already on one. See above |
| `className`, rest | | | On the `<section>` |

## Tokens

| Part | Token | Utility |
|---|---|---|
| Card | `surface.elevated`, `stroke.default`, `radius.md` | `bg-surface-elevated border-stroke-default rounded-md` |
| Step number | `surface.neutral.faint`, `text.secondary`, `caption-md-medium` | `bg-surface-neutral-faint text-text-secondary text-caption-md-medium` |
| Grip | `text.tertiary`; `text.primary` on hover and while picked up; `stroke.focused` ring | `text-text-tertiary hover:text-text-primary` |
| Step picked up or dragged | `surface.neutral.subtle`, `radius.md` | `bg-surface-neutral-subtle rounded-md` |
| Step a drag is over | `surface.brand.faint` | `bg-surface-brand-faint` |
| **+** | `neutral.outline` (Button `neutral`), dashed | `border-dashed` |
| Stages panel | `surface.neutral.faint`, `radius.md` | `bg-surface-neutral-faint rounded-md` |
| Description, hint, "2 stages left out" | `text.tertiary` | `text-text-tertiary` |
| A step on a domain that can't take new AVs | `accent.warning.outline.border` edge, `accent.warning.outline.content` message (Select's `warning`) | — |

The dark theme comes for free: every colour is a semantic token.

## Accessibility

- **One region, one name.** A `section` named by its heading ("Steps"). The steps are an ordered list.
- **Read-only, the route is a list named "Route"**, each step read as "Step 1: Development". There is nothing to tab to
  in the card but what the caller puts in `notice`.
- **A locked Start step is read, not operated**: a plain field with no tab stop, heard as "First step: Development, Your
  domain, can't be changed". Its lock is decoration.
- **Every control is named for its step**: the selects "First step", "Step 2", "Last step"; "Customize the stages of last
  step, Development"; "Remove step 2, Content", "Remove last step, Development"; "Move step 2, Content"; the **+** "Add a
  step before the last step". The step number beside each is decoration: the name already says it.
- **Moving is not drag-only, and not accidental.** The grip is a real toggle `<button>` (`aria-pressed` while picked up),
  described by a hidden hint: "Press space to pick up, then the up or down arrow keys to move, space to drop, escape to
  cancel". Escape while a step is picked up puts it back and stops there: it doesn't close the dialog around the card.
- **Touch:** HTML drag and drop does not fire from touch, and the arrow-key path needs a keyboard. As in `DomainItem`, a
  touch alternative (move up / move down buttons) is an open design question; VCP has no mobile version yet.
- **Customize says whether it is open** (`aria-expanded`, `aria-controls`). Its stages are a group named "Stages in
  Development at this step"; Completed's box is described by why it can't be unticked.
- **An inert Customize stays a tab stop** (`aria-disabled`, not `disabled`), so the reason it is described by is heard.
- **Errors are at their select** (Select's `error`: `aria-invalid`, described by the message), so `focusFirstInvalid`
  brings a blocked save to the first.
- **A warning is at its select too** (Select's `warning`: described by the message, not `aria-invalid`), so it is heard
  with the step and doesn't stop a save. A domain that can't be chosen is a `disabled` option whose label says why
  ("Marketing (inactive)"): the reason isn't colour or greying alone.
- **Never drops focus.** **+** takes focus to the new step's select. Removing a step gives focus to the ✕ of the step now
  in its place, else the one before (removing the Last step: the new Last step's ✕), else the **+**. A step moved with the
  keyboard keeps focus on its grip in its new place.
- **Each change is announced** in a polite status: "Step 3 added before the last step. Choose its domain.", "Step 2,
  Content, removed.", "Last step, Quality Assurance, removed. Content is the last step now.", "Development picked up, at
  step 2. …", "Development moved to step 3.", "Development dropped at the last step.", "Move cancelled. Development is back
  at step 2."

## Don't

- **Don't fix a route for the person.** Don't merge a repeat or drop an empty step on save; show it and let them decide.
- **Don't offer several domains for one step.** A step is one domain.
- **Don't let Completed be left out.** A step ends there.
- **Don't let the first step move, or anything go above it.** It is where the work starts.
- **Don't give an Admin a list for the Start step.** Their flow starts in their domain: pass `lockedStart`.
- **Don't remove a step from a route of two.** A route always has a first and a last step.
- **Don't draw a flow in use as a disabled editor.** Greyed-out lists say "not now"; `readOnly` says "this is the
  route", with the reason beside it.
- **Don't hide Customize from an Admin on another domain's step** without saying why: keep it inert with `customizeHint`.
- **Don't show "Choose a domain" errors on open.** Only after a save was tried.
- **Don't hide a domain that can't take new AVs**, and don't make its step an error. List it with the reason, warn on a
  step already there, and let the Admin save.
- **Don't re-check the rules at the call site.** Use `checkHandoffFlowSteps`: the rules live there.
