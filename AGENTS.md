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
   props table, accessibility notes, and a "Don't" list.
5. **Accessibility is not optional.** 4.5:1 contrast on text, 3:1 on UI borders,
   visible focus ring, 40px minimum target for touch, `aria-label` on icon-only
   controls.
6. **Changes are versioned.** Adding a token or variant is a minor bump. Renaming
   or removing one is a major bump and needs a migration note. Every PR that
   touches `src/` or `tokens/` adds its changelog entry as **its own file in
   `changes/`** (`changes/<branch-name>.md`, with `bump: patch|minor|major`) —
   never edit `CHANGELOG.md` directly; `npm run changelog` writes it at
   release. `npm run lint:changes` (part of `npm test`) enforces it, and a
   `major` entry must carry a `Migration:` note. See `changes/README.md`.

## Naming

- Semantic colors follow the VCP Figma variables exactly:
  `surface.*` (backgrounds), `text.*` (text/icons), `stroke.*` (borders),
  `action.{primary|secondary|tertiary}.{surface|content|border}.{state}` (controls),
  `accent.{critical|success|warning|info|…}.{filled|outline|tonal}.{surface|content|border}.{state}` (status).
  Tailwind utilities: `bg-surface-canvas`, `text-text-primary`, `border-stroke-default`,
  `bg-action-primary-surface-default`, `bg-accent-critical-tonal-surface-default`.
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
| `npm test` | Token lint + GDL contract + typecheck (what CI runs) |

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
