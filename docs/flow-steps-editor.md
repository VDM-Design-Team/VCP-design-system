# FlowStepsEditor *(component)*

The **Steps** card of a flow: a **Start step** and a **Last step**, each a domain to choose ("First step" and "Last step"
until one is), a **+** between them to add steps in between, and **Customize** on a step to leave out some of its
domain's stages.

Part of the V2 **Flows** feature (AV VCP-14289), redesigned on 2 December 2026 (4.0.0). Before, the owning domain was a
locked step 1 and the steps after it moved up and down; now every step is chosen, and a flow can start at any domain.

## Composed of

| Piece | Tier |
|---|---|
| `Button` | atom |
| `Checkbox` | atom |
| `FlowRoute` | atom |
| `Icon` | atom |
| `IconButton` | atom |
| `Select` | atom |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `FlowStepsEditor` | Building or changing a route, inside `FlowEditorModal` or anything else that edits a flow |
| `FlowRoute` | Showing a route, read-only |
| `checkFlowSteps` (`lib/flow-route`) | Checking a route without drawing it: before a save, on the server's answer |
| `flowStepStages` (`lib/flow-route`) | The stages of one step, in order, to know what a `skip` can name |
| `toFlowSteps` (`lib/flow-route`) | Steps from a saved route; with nothing, an empty Start and Last |

## The rules

They live in one place, `checkFlowSteps(steps)` in `src/lib/flow-route.ts`.

| Rule | What the card does |
|---|---|
| A route has a Start and a Last step | Both are always there and have no ✕. "First step" and "Last step" until a domain is chosen |
| Steps go between them | **+** adds an empty step right before the Last step and takes focus to it. A step between has a ✕ |
| Every step names a domain | Once a save was tried (`showErrors`): "Choose the domain this flow starts at.", "Choose a domain for step 3, or remove it.", "Choose the domain this flow ends at." A card that has just opened says nothing |
| A domain may come back later | Allowed: Start and Last can be the same domain, with a step between |
| …but never twice in a row | Shown at once, at the second: "Development comes twice in a row. Choose another domain, or add a step between them." (on a step between: "…for step 3, or remove it.") |
| Only one domain per step | A select, not a list of checkboxes (decided 2 Dec 2026) |

**Nothing is fixed silently.** A repeat stays where it was put until the person changes it.

To change the order, choose another domain at a step: with a Start, a Last and a few steps between, a route is quicker
to re-pick than to drag.

## Customize: the stages of a step

**Customize** opens a step's stages under it, ticked: an AV at that step goes through each. Untick one to leave it out,
and the AV goes from the stage before it straight to the next one: a step can go from Draft straight to Completed.

| Stage | Where |
|---|---|
| Draft | The **Start step** only: an AV is drafted where its flow starts |
| Pending, In Progress | Every step |
| The domain's own stages | `domainStages[domain]`: Development's For review, For QA, In QA, Ready for deploy, Confirmed prod; Design's In design, Design review |
| Handoff | Every step |
| Completed | Every step, **always kept**: the step ends there (its box is ticked and disabled, and says why) |

Under the boxes, the stages the step keeps, in order (`FlowRoute`). Closed again, a step that leaves stages out says so:
"2 stages left out:" and what it keeps. Choosing another domain at a step clears what it left out: the stages are
another domain's.

**Who may customize is the caller's** (`canCustomize(domain)`): a Super Admin every step, an Admin the steps in their
own domain. A step that may not be customized keeps its **Customize**, inert, and is described by `customizeHint`
("You can customize the steps in Development, your domain."); a step with no domain yet has it disabled. Leave
`canCustomize` out for no Customize at all.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `steps` | `FlowStep[]` | required | `{ id, domain, skip? }`, Start first, Last last: always two or more. `id` is stable across edits. `toFlowSteps()` for a new flow |
| `onChange` | `(steps) => void` | required | The whole new list after every change. It is controlled |
| `domains` | `string[]` | required | Every domain a step can be, in the order to list them |
| `canCustomize` | `(domain) => boolean` | — | Which steps may be customized. Leave it out for no Customize |
| `customizeHint` | `ReactNode` | — | Who may customize what, under the description. The inert Customize buttons point to it |
| `domainStages` | `Record<domain, string[]>` | `{}` | Each domain's own stages after In Progress |
| `showErrors` | `boolean` | `false` | Say which steps still need a domain. Set it once a save was tried |
| `title` | `string` | `Steps` | The card's heading |
| `description` | `ReactNode` | "The work goes through these domains in order. A domain can come back later, never twice in a row." | Under the heading |
| `disabled` | `boolean` | `false` | Every select and button: while a save is in flight |
| `className`, rest | | | On the `<section>` |

## Tokens

| Part | Token | Utility |
|---|---|---|
| Card | `surface.elevated`, `stroke.default`, `radius.md` | `bg-surface-elevated border-stroke-default rounded-md` |
| Step number | `surface.neutral.faint`, `text.secondary`, `caption-md-medium` | `bg-surface-neutral-faint text-text-secondary text-caption-md-medium` |
| **+** | `neutral.outline` (Button `neutral`), dashed | `border-dashed` |
| Stages panel | `surface.neutral.faint`, `radius.md` | `bg-surface-neutral-faint rounded-md` |
| Description, hint, "2 stages left out" | `text.tertiary` | `text-text-tertiary` |

The dark theme comes for free: every colour is a semantic token.

## Accessibility

- **One region, one name.** A `section` named by its heading ("Steps"). The steps are an ordered list.
- **Every control is named for its step**: the selects "First step", "Step 2", "Last step"; "Customize the stages of last
  step, Development"; "Remove step 2, Content"; the **+** "Add a step before the last step". The step number beside each
  is decoration: the name already says it.
- **Customize says whether it is open** (`aria-expanded`, `aria-controls`). Its stages are a group named "Stages in
  Development at this step"; Completed's box is described by why it can't be unticked.
- **An inert Customize stays a tab stop** (`aria-disabled`, not `disabled`), so the reason it is described by is heard.
- **Errors are at their select** (Select's `error`: `aria-invalid`, described by the message), so `focusFirstInvalid`
  brings a blocked save to the first.
- **Never drops focus.** **+** takes focus to the new step's select. Removing a step gives focus to the ✕ of the step now
  in its place, else the one before, else the **+**.
- **Each change is announced** in a polite status: "Step 3 added before the last step. Choose its domain.", "Step 2,
  Content, removed."

## Don't

- **Don't fix a route for the person.** Don't merge a repeat or drop an empty step on save; show it and let them decide.
- **Don't offer several domains for one step.** A step is one domain.
- **Don't let Completed be left out.** A step ends there.
- **Don't hide Customize from an Admin on another domain's step** without saying why: keep it inert with `customizeHint`.
- **Don't show "Choose a domain" errors on open.** Only after a save was tried.
- **Don't re-check the rules at the call site.** Use `checkFlowSteps`: the rules live there.
