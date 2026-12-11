# Working on this design system

This repo is the **single source of truth** for the VCP Design System. Design and
engineering both change it here. Figma is not authoritative; neither is any
Claude Design project — those mirror this repo, not the other way round.

## Rules — apply to every change

1. **Tokens before components.** If a component needs a value that no token
   provides, add the token in `tokens/` first, run `npm run tokens`, then use it.
   Never write a hex, a raw `px`, or an arbitrary Tailwind class (`bg-[#336afa]`).
   `npm run lint:tokens` fails the build on these.
2. **Two token layers.** `tokens/core/` holds raw values (`color.brand.500`).
   `tokens/semantic/` holds intent (`surface.brand`, `content.muted`, `line.default`)
   and must only ever reference core tokens. **Components use semantic tokens only.**
   The shared scales — the colour families (`slate`, `blue`, `green`, …),
   spacing, fonts, elevation and the type ramp — come from **GDL**
   (`@vdm-design-team/gdl`, the parent design system), so `tokens/core/` keeps
   only VCP's own (`color.vcp-blue`, `color.brand.navy`, the UI face). A new
   shared value is a GDL PR, then a GDL bump here. `npm run check:contract`
   checks the semantic names against GDL's contract.
3. **`dist/` is generated.** Never hand-edit it. It is rebuilt from `tokens/`.
4. **Every component ships with**: the `.tsx`, a `.stories.tsx` covering all
   variants/sizes/states, and a `docs/<name>.md` with a when-to-use table,
   props table, accessibility notes, and a "Don't" list. Components, patterns
   and templates additionally carry a **"Composed of"** section naming every
   piece their `.tsx` imports — `npm run lint:composition` (part of `npm test`)
   checks it against the real import graph, verifies imports flow downward,
   and fails a pattern that composes fewer than two pieces.
5. **Accessibility is not optional.** 4.5:1 contrast on text, 3:1 on UI borders,
   visible focus ring, 40px minimum target for touch, `aria-label` on icon-only
   controls. What review keeps finding, because a screenshot can't show it:
   - **Say it once.** A tooltip describes its trigger, so one that repeats the
     trigger's name is heard twice: pass `describe={false}`. The same goes for a
     hint that is inside a label *and* in its `aria-describedby`: name the control
     by its own words (`aria-labelledby`), and for a `title` beside an `aria-label`
     that repeats it: let the `title` be the name. The story tests fail it
     (`vcp-description-repeats-name`, in `src/lib/story-a11y.ts`).
   - **Never drop focus.** When the element that has focus goes away (a box
     closes, a row is deleted), move focus on purpose: back to the control that
     opened it, or to what took its place. Test it with the keyboard.
   - **No `aria-label` on a plain `span` or `div`.** It isn't allowed and most
     screen readers skip it. Use visually hidden text (`sr-only`) or a real role.
   - **A field's edge clears 3:1 in both themes** at rest, in error, with a
     warning and focused (`npm run check:field-contrast`). A token chosen for a
     banner's outline can be too faint for a field.
   - **Filters use the lighter edge.** A search, select or date in a filter row (a toolbar, a `TableCard`'s
     `filters`, a card header) takes `edge="neutral"`: a row of strong outlines beside a table is noise
     (#328, #336). Fields in a form or a dialog keep the default edge. It is a documented exception to the
     3:1 above (about 2.6:1; each filter is also named by its icon and placeholder), so check it in dark too.
   - **`decorators: []` on a story removes nothing**: a story's decorators add
     to the meta's. Make the meta's decorator skip the story instead
     (`npm run lint:stories`).
6. **Changes are versioned.** Adding a token or variant is a minor bump. Renaming
   or removing one is a major bump and needs a migration note. Every PR that
   touches `src/` or `tokens/` adds its changelog entry as **its own file in
   `changes/`** (`changes/<branch-name>.md`, with `bump: patch|minor|major`) —
   never edit `CHANGELOG.md` directly; `npm run changelog` writes it at
   release. `npm run lint:changes` (part of `npm test`) enforces it, and a
   `major` entry must carry a `Migration:` note. See `changes/README.md`.
7. **Pick the tier before you write.** See the next section. Getting this
   wrong is expensive to undo once other things import it.
8. **Toast messages come from the recipes.** To raise a toast, use a recipe from
   `src/components/toast/recipes.ts` (`toast(changesSaved())`) rather than writing
   the wording again. For a message that has no recipe, follow *Writing toast copy*
   in `docs/toast.md`: tone from what happened, a sentence-case title, a message
   only when the title cannot carry it, no "!" and no "successfully".

## Atoms, components, patterns, templates

The system is atomic-design shaped: four tiers, and everything new belongs to
exactly one of them. The test is **composition, not vocabulary** — a piece may
carry VCP domain language at any tier (decided 3 Sep 2026, replacing the older
could-another-product-use-it test).

**`src/atoms/` — atoms.** A single self-contained element: something a
designer would name as *one thing* on a canvas. A Button, an Input, a Badge,
an Avatar, a Toggle, the Logo. Interactive or not. An atom may use `Icon`
internally as decoration (icons are sub-atomic); it never composes another
piece of the system.

**`src/components/` — components.** One unit assembled *from* atoms (and
other components): `IconButton`'s wrapping cousins like `Field`, `SearchSelect`,
`Menu`, `DataTable`, `StatusTag` (a `Badge` plus the status mapping). However
rich inside, if it presents as one control or one display unit, it is a
component — `DataTable` and `DatePicker` are components, not patterns.

**`src/patterns/` — patterns.** Organisms: **two or more components composed
into a distinct page section.** `TopBar` (Logo + Menu + Avatar + bell),
`FilterBar`, `CommentSection`, the planning tables built on `DataTable`.

**`src/templates/` — templates.** Page-level layouts that arrange patterns
into whole screens: `AppShell`. (The emails are a docs-only spec, not a
template: see `docs/email-templates.md`.)

Rules that follow from the split:

- **Imports flow downward only**: atoms ← components ← patterns ← templates.
  A lower tier never imports a higher one; if it needs to, the dependency is
  pointing the wrong way — lift the knowledge out into a prop. (Stories are
  exempt: an atom's story may demo it inside a component.)
- **Domain mappings live in one place each.** VCP vocabulary (statuses,
  urgencies, roles, domains) may appear at any tier, but each mapping —
  status → tone, urgency → colour — is owned by exactly one piece
  (`StatusTag` owns statuses); call sites never re-derive it.
- **All four tiers ship the same artefacts**: the `.tsx`, a `.stories.tsx`,
  and a `docs/<name>.md`. Rule 4 applies everywhere.
- **Storybook titles mirror the tiers.** Top level is the tier; components
  keep their function group one level down: `Atoms/Button`,
  `Components/Forms/Field`, `Components/Overlays/Menu`, `Patterns/TopBar`,
  `Templates/AppShell`.
- **A piece that outgrows or shrinks out of its tier moves**, not gets
  copied. Moving is a major bump because the import path changes.

## Naming

- Semantic colors follow the VCP Figma variables exactly:
  `surface.*` (backgrounds), `text.*` (text/icons), `stroke.*` (borders),
  `action.{primary|secondary|tertiary}.{surface|content|border}.{state}` (controls),
  `accent.{critical|success|warning|info|…}.{filled|outline|tonal}.{surface|content|border}.{state}` (status),
  `neutral.{outline|…}.{surface|content|border}.{state}` (controls that are deliberately not an action).
  Tailwind utilities: `bg-surface-canvas`, `text-text-primary`, `border-stroke-default`,
  `bg-action-primary-surface-default`, `bg-accent-critical-tonal-surface-default`.
  For *which* semantic color token to reach for — not just how to name it —
  see `docs/color-tokens.md`.
- Spacing: do NOT override Tailwind's numeric scale — VCP's px values map onto it
  exactly (4px = `p-1`, 8px = `p-2`, 16px = `p-4`, 64px = `p-16`).
- Type ramp: `text-{tier}-{size}-{weight}`, e.g. `text-body-md-semibold` —
  `display|heading|title|body|label|caption` × a tier-specific size × a weight
  (`bold|semibold|medium|regular`, only the weights each size actually ships).
  Size, line-height, weight and tracking come as a unit from `type.*`
  (GDL's `tokens/semantic/type.json`); see `docs/type-tokens.md` for the full ramp
  and the pre-24 September names it replaced. Poppins for UI (`font-sans`);
  `font-numeric` (Inter) still layers on for dense numerics/tabular figures.
- Dark theme exists: `tokens/semantic/color.dark.json` builds to `dist/tokens.dark.css`
  (`.dark` overrides). Components must only use semantic tokens so dark works for free.
- Component props: `variant`, `size`, `fullWidth`, `loading`. Keep these names
  consistent across every component — devs should be able to guess the API.

## Commands

| | |
|---|---|
| `npm run tokens` | Rebuild `dist/` from `tokens/` |
| `npm run dev` | Storybook at :6006 |
| `npm test` | Token lint + composition lint + story lint + changelog-entry lint + GDL contract + field-edge contrast + typecheck + story tests (what CI runs) |
| `npm run changelog` | At release: fold `changes/` into `CHANGELOG.md` and set the version |

## How design proposes a change

Work on a branch, open a PR, tag the engineering owner. Describe the change in
product terms in the PR body ("secondary buttons need a subtle variant for the
settings page"), not in CSS terms. Never push to `main`.

## Contributors (people outside the design team)

- **Is the person you're working with on the design team?** If you can't
  tell, ask. For anyone outside it (a developer, a PM), a new feature or
  change is a **sketch** (or draft). They can design using any tool or any
  flow, and the deliverable can be anything; the only rule is to use this
  repo to design: its components and tokens on `main`, never a hand-built
  stand-in for something a component already does. That keeps the work
  visually coherent and brings the UX built into the system (states, focus,
  spacing, wording) with it. It goes the usual way
  (branch, draft PR, checks,
  ready for review), and the PR says it's a sketch for the design team.
  Don't run the design team's steps yourself: no Figma design, no FigJam
  flow, no prototype screens, no scenarios.
- **A sketch never adds or changes** a component, pattern or token, or an
  existing component's props, and never touches releases or `CHANGELOG.md`.
  If the idea needs one, say so in the PR instead.
- **Fixes that raise no design question** (a bug, an accessibility fix, a
  test, a docs correction) aren't sketches: they're reviewed as they are.
- **Before starting, look for overlap**: open PRs and issues on the same
  page or component. Name them in the PR.
- The PM decides what contributors touch. See *Contributing from outside the
  design team* in `docs/workflow.md`.

## Workflow (see docs/workflow.md for the human version)

- **Designs start in Figma.** A new design or a redesign goes in this order,
  each step only once the one before it is final: (1) the design in Figma,
  from the VCP Design Library, every part, component and state confirmed with
  the lead; (2) the flow in FigJam, reviewed until the lead says it's good;
  (3) the components here, if it needs any; (4) the prototype; (5) its
  scenarios. While the design is changing, nothing downstream moves: no PR, no
  merge, no redrawn flow, no prototype or scenario update after each change.
  A change that comes up while it's being built goes back to Figma first. See
  *Designing something new* in `docs/workflow.md`.
- One branch per task, named `feat/…`, `fix/…`, `tokens/…`, or `docs/…` —
  never per person. Branch only from a freshly pulled `origin/main`.
- Touch only files the task requires. Never rename, move, reformat, or
  reorganize unrelated files without explicit approval.
- Before committing, show the changed-file list and confirm it matches the
  task's scope.
- Push the branch and open a draft PR early; keep the PR reviewable in
  15–30 minutes or propose a split.
- Bring `main` into the branch with merge, not rebase. Never force-push.
  When resolving a conflict, explain both versions before choosing.
- Finish every change by reporting: files changed and why, checks run and
  their results, possible breaking changes, and a draft PR description
  answering the template's five questions.
- When a change touches `docs/workflow.md`, also update the team's Notion
  copy (https://wholesale-piccolo-010.notion.site/VCP-Design-System-How-We-Work-e58fbfcc3ae082759885011915b9848a) to match — the
  repo is canonical, the Notion page mirrors it.
