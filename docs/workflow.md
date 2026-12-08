# How we work — the VCP Design System workflow

The rules of the road for everyone who changes this repo. Written to scale:
responsibilities are **roles**, and the [Current holders](#current-holders)
table maps roles to people — growing the team means editing that table, not
this document.

## Principles

1. **`main` is always the latest approved, working design system.** The
   published Storybook builds from it on every merge.
2. **Every change travels the same road**: short-lived branch → pull request →
   automated checks → Storybook preview → review → merge. No exceptions, no
   direct pushes, for anyone in any role.
3. **Small beats big.** A PR should be reviewable in 15–30 minutes. If a
   component takes longer than that to review, split it into independently
   mergeable PRs.

## Designing something new

A new design or a redesign is settled in Figma before anything else moves.
Each step starts only once the one before it is final, so a change costs one
edit, not one in every place.

1. **The design, in Figma.** Claude designs the screens in Figma, in
   [VCP Pages - Flows](https://www.figma.com/design/4tz6pVmHvyEV6KXVCrXVvs/VCP-Pages---Flows),
   with the components of the
   [VCP Design Library](https://www.figma.com/design/k0XgoZM8Q23EP4489CqwIc/VCP-Design-Library).
   Anything the library doesn't have yet is drafted from its parts and
   tokens and marked as new. The lead and Claude go through **every
   detail**: each part, each component, each state. The design changes here,
   and only here, until the lead says it's final.
2. **The flow, in FigJam.** From the final design, Claude draws the flow on
   the [VCP Flows & Scenarios](https://www.figma.com/board/Jl6ANWtBbRbTTo4ItjtdoQ/VCP-Flows---Scenarios)
   board: a page with the flow, then its screens one by one, in the board's
   format (a numbered key, violet for what the user presses, red dashed for
   what the system shows, a big name above each flow). The lead goes through
   it until they say it's good.
3. **The components**, if the design needs new ones or changes to existing
   ones. They join this repo the usual way (branch, PR, checks, review,
   below).
4. **The prototype**: the screens, built from those components.
5. **The scenarios**, last: the prototype's cases and their write-ups.

**Nothing downstream moves while the design is changing.** No PR is opened
and nothing is merged for it, and the FigJam flow, the prototype and the
scenarios are not updated after each change: each is made once, when the
step before it is final. A design change that comes up later, while it's
being built, goes back to the Figma design first. Bug fixes, and changes
that raise no design question, skip these steps. Once it's built, this repo
is the source of truth again, and Figma and the board follow it
(see [The Figma leg](#the-figma-leg)).

  > "Design a way to cancel a flow halfway. Start in Figma: just the design,
  > every detail, before any flow or code."

## Contributing from outside the design team

Developers, and anyone else outside the design team, can design using any
tool or any flow they want, and the deliverable can be anything. The only
rule: **use this repo to design**, its components and tokens as they are on
`main`. Using it minimizes the mistakes: the work stays visually coherent
with the rest of VCP, and it brings the UX built into the system (states,
focus, spacing, wording) with it.

What they make is a **sketch** (or draft). It comes as a pull request like
any other: a branch, the template, the checks, opened as a draft PR and
marked ready for review when it's done.

The design team then takes it through
[Designing something new](#designing-something-new): the design in Figma,
the flow in FigJam, then the components, the prototype and the scenarios.
Some sketches only need a review; others need a full redesign.

- **The PM decides what contributors touch.** Ask before starting on
  anything that hasn't been given to you.
- **Say early what you're working on.** Features get built at the same
  time. An issue assigned to you, or a word to the PM, shows the overlap
  before two PRs collide.
- **A sketch never changes these on its own:** a new component, pattern or
  token; an existing component's props; the prototype's screens or
  scenarios; releases or `CHANGELOG.md`. If the idea needs one, the PR
  says so, and it comes out of the design team's steps.
- **Fixes that raise no design question** (a bug, an accessibility fix, a
  test, a docs correction) aren't sketches: they're reviewed as they are.
- Either way, a designer or the owner reviews the PR, then the lead
  approves.

  > "I'm a developer. This screen needs a bulk export. Sketch it from the
  > design system's components and open a PR for the design team."

## Branches

Branches are named for the **change**, never the person:

```
feat/avatar-status          a new component, variant, or capability
fix/select-disabled-state   correcting behaviour or appearance
tokens/spacing-scale        token-only changes
docs/tooltip-usage          documentation only
```

- Branch from a **fresh** `main` — run `/latest` (or tell Claude to update
  main first) before creating one.
- Keep branches alive **no more than 2–3 working days**. Long-lived branches
  rot: this repo once had a branch sit 28 commits ahead of `main` with no PR,
  and untangling it cost more than the work it contained.
- No personal branches (`ali-work`), no shared permanent branches
  (`design-development`). If two people must collaborate on one change, share
  one branch deliberately and name **one** branch owner.

## The daily rhythm

**Morning**
- Run `/vcp-morning` (anywhere) or `/morning` (inside the repo). In order, it
  gives you: **what's waiting on you** (questions asked of you, review
  requests, unanswered comments on your PRs), **your open PRs** and their
  state, **what merged**, **which components changed** with Storybook links,
  and **what to do first**.
- Answer questions and review comments **before** starting new work — someone
  is blocked on them.

**Questions between design and engineering are GitHub issues.** When a
decision can't be made on one side — a status with no name, a colour with no
token, a variant with no design — it is filed as an issue and **assigned to
the person who can answer**. That is what puts it at the top of their morning
brief. Two rules make it work:

- **Assign it, don't just mention it.** An unassigned issue is nobody's.
- **Nothing chases an issue.** A PR has checks, reviewers and a merge button
  pushing it along; an issue has none of that, which is why the brief reports
  every open one regardless of age, and why answering is a morning job rather
  than a someday job.
- Starting a task? Fresh `main`, new branch. You don't run git yourself —
  you tell Claude what you're starting, in product terms:

  > "I'm starting a new task: secondary buttons need a subtle variant for
  > the settings page. Update main and create a branch for it, then let's
  > build it — stories and docs included. Only touch the files this needs."

  Claude pulls the latest `main`, creates `feat/button-subtle-variant`,
  and keeps the change scoped. Naming the task in product terms up front
  also becomes your PR description later.

**During the day**
- Push your branch at least before lunch and at end of day. Pushed work is
  backed up and visible; unpushed work is neither. Pushing is one sentence
  to Claude:

  > "Save my progress — commit what we have with a sensible message and
  > push the branch."

- Open a **draft PR as soon as the structure exists.** Draft PRs are how
  overlapping work gets discovered while it's still cheap. High-impact token
  or foundation work is announced by its draft PR — open it first, build
  second.

  *What's a pull request?* Your work, packaged for a decision: the changes,
  the Storybook preview, and your description in one place on GitHub, where
  the team looks before anything joins `main`. A **draft** PR is the same
  thing marked "not finished — but look" ; nobody reviews it yet, everyone
  can see it coming.

  > "Open a draft PR for this branch — fill in the template from what
  > we've built so far and note what's still missing."

- **When the work is finished**, have Claude run the checks and turn the
  draft into a real review request:

  > "The subtle Button variant is done. Run the tests, make sure stories
  > and docs are complete, then finish the PR — fill in the template in
  > product terms, attach the Chromatic preview, and mark it ready for
  > review."

- Before starting anything large, review someone else's waiting PR.
  **Review is every designer's job**: reading the change,
  clicking through its Storybook preview, asking questions. Who must
  *approve* which kind of change is the role matrix below — and nobody
  approves their own PR.
- **After your change lands, walk the team through it.** A few minutes with
  the lead and the other designers — what changed, why, and where to see it
  in Storybook — so everyone hears about the change from you rather than
  stumbling into it later.

**Before merge**
- Bring `main` into your branch (`merge`, not `rebase` — no force-pushes),
  resolve conflicts, let the checks run green.
- Approved PRs merge the **same day**. A merged branch is deleted.

## Pull requests

Every PR answers five questions — the template asks them:

1. What changed?
2. Why?
3. Which components and tokens are affected?
4. Is it breaking?
5. How does the reviewer test it?

Every PR gets a **🔍 Visual review** comment automatically (see Reviews,
below). Attach anything else that makes review fast: before/after screenshots,
the Figma link if one exists. Describe the change in **product terms** —
"secondary buttons need a subtle variant for settings" — not CSS terms.

## Reviews

**Review starts from the pictures, not the code.** Every PR carries a
**🔍 Visual review** comment, posted automatically and updated on every push,
with the link a review starts from: **the live Storybook for the branch**, the
real components, clickable, for trying hover, focus, dark theme, and mobile
widths yourself. It opens on the piece the PR changed. It is public: anyone
with the link can open it, no account needed.

There are no automatic before/after diffs: Chromatic's visual tests are off
since 8 December 2026 (see *Chromatic* under Checks). Compare the branch's
Storybook with [`main`'s](https://main--6aba746352fe3d50eea0cdab.chromatic.com)
by eye, and for a visual change the author attaches before/after screenshots.
Click through the branch's Storybook first; read the code diff last.

The checklist:

- Matches the intended design?
- Existing variants still correct?
- Tokens used — no hardcoded values?
- All states present (hover, focus, disabled, loading, error)?
- Is the component API guessable (`variant`, `size`, `fullWidth`, `loading`)?
- Works at mobile widths and in dark theme?
- Keyboard, focus ring, contrast handled?
- Stories and `docs/<name>.md` updated?

**Reviewing** (reading, commenting, asking questions) is every designer's
job. **Approving and merging** belongs to the seats:

- **Lead** — approves every change. **No PR joins `main` without the lead's
  approval**, whoever wrote it and however small; GitHub enforces it (see
  [Protecting `main`](#protecting-main)). The lead merges any change.
- **Design-system owner** — reviews every change first and merges it once
  the lead has approved. The owner's own PRs are approved by the lead, like
  everyone's.
- **Designers** — review and comment on any PR, but do not merge. A
  designer's review is what the lead reads first on a **contributor's**
  change (the owner or lead then does the merge). Consistently good reviews
  are the path to the owner seat.
- **Contributors** — anyone outside the design team, developers included.
  They never review, approve, or merge. What they bring, and how it
  travels, is in
  [Contributing from outside the design team](#contributing-from-outside-the-design-team).

A **big change** is any of: a new component or pattern, a change to core or
semantic tokens, or a breaking change (rename/removal). Everything else —
fixes, docs, adjustments and new variants of existing components — is a
normal change.

| Change | Who approves the merge |
|---|---|
| Normal change | Lead (the owner reviews first) |
| Normal change **from a contributor** | Lead, after a designer's or the owner's review |
| New component or pattern | Lead |
| Core or semantic tokens | Lead |
| Breaking change (rename/removal) | Lead, plus the engineering owner |
| Accessibility-sensitive change | As above, plus the accessibility owner |

Nobody approves their own PR, and a green check is not an approval: a PR
whose checks pass still waits for the lead. The one edge case that creates:

- The **lead's** own PRs are not held up by the approval rule, since nobody
  outranks the lead to formally approve. The lead's big changes get the
  owner's review on the PR before the lead merges — a documented second pair
  of eyes.

Whether a PR looks right is the PR's **reviewer**'s call, never its
author's.

### Current holders

| Role | Held by |
|---|---|
| Lead | Ali |
| Design-system owner | Eve |
| Engineering owner | Ali |
| Accessibility owner | Ali |
| Designers | Ali · Eve · Marvin |
| Contributors | — (added here as they join) |

One person may hold several roles; the rule stays the same when they stop
being the same person. Update this table as the team grows.

## Automated checks

What runs on every PR **today**:

| Check | What it catches |
|---|---|
| Token rebuild + stale-`dist/` | Generated files that don't match `tokens/` |
| `lint:tokens` | Hardcoded colors, px values, arbitrary Tailwind classes (a PR number like `#212` in a comment is not a colour) |
| `lint:composition` | A "Composed of" section that doesn't match the real imports, an import that points up a tier, a pattern built from fewer than two pieces |
| `lint:plugin-version` | The plugin's two version lines disagreeing: a half-done release bump |
| `lint:stories` | A story with `decorators: []`, which removes nothing (a story's decorators add to the meta's) |
| `check:contract` | Semantic colour names that drift from GDL's contract |
| `check:field-contrast` | A field edge under 3:1 in either theme: at rest, in error, with a warning, focused |
| `lint:changes` | A PR that touches `src/` or `tokens/` with no `changes/` entry, an edit to `CHANGELOG.md`, an entry with no valid `bump` or `###` heading, a `major` with no `Migration:` note |
| Typecheck | Type errors across components and stories |
| Story tests (`test:flows`) | Every story renders in a real Chromium; a story's `play` function runs as an interaction test; axe checks each story and **fails** it on a violation, including the house rule that a description must not repeat the name (`vcp-description-repeats-name`) |
| Chromatic | Builds and publishes the branch's Storybook and posts its link in the 🔍 Visual review comment. No visual tests (see below) |

The story tests are the Storybook Vitest addon in browser mode. Run them
locally with `npm run test:flows`, or from the Storybook sidebar. `npm test`
runs every check above except the `dist/` check and Chromatic; if you changed
`tokens/`, run `npm run tokens` first and commit what it rebuilds.

Deliberately deferred, with the trigger that un-defers it:

- **Merge queue** — when several approved PRs regularly wait simultaneously.
- **Visual tests (Chromatic)** — turned off on 8 December 2026 (UI Tests and
  UI Review off on the Chromatic project's Manage page). The free plan's
  5,000 snapshots a month ran out within days at our pace, and a token change
  alone snapshots every story; publishing Storybook has no limit, so it stays
  free for every product. What we give up: nothing flags a change that shifts
  a piece the PR didn't mean to touch, so review by eye is the only check on
  looks (the story tests still catch behaviour and accessibility). Turn them
  back on, on a paid plan, when a visual regression reaches `main` that review
  missed.

## Protecting `main`

The `Protect main` ruleset (bypass list **empty** — applies to everyone):
restrict deletions, require a PR, require checks to pass, **require the code
owner's review**, block force pushes. `.github/CODEOWNERS` names the lead as
the owner of every file, so that review is the lead's approval; a PR the lead
wrote is the one case it does not hold up. Merged branches are deleted. As the
team grows, CODEOWNERS can name more owners, and a merge queue switches on per
the trigger above.

## Avoiding collisions

The collision hotspot in this repo is **`src/index.ts`** — every new
component's export lands there. Small conflicts there are normal; resolve by
keeping both sides.

**The changelog is not a hotspot any more:** each PR writes its entry as its
own file in `changes/` instead of editing `CHANGELOG.md`, so two PRs never
touch the same lines. `npm run changelog` folds the files into `CHANGELOG.md`
at release. `changes/README.md` has the format; `npm test` and CI fail a PR
that changes `src/` or `tokens/` without one, or that edits `CHANGELOG.md`
directly.

- One person owns a component's structural change at a time.
- One PR = one concern. Don't combine unrelated components.
- If task B depends on task A, merge A first — don't build B on A's branch.
- Tell Claude exactly which files a task may touch; no drive-by renames,
  reformatting, or reorganizing (see CLAUDE.md).

## Releasing

A release is a PR like any other, and merging it is what publishes.

1. Branch from a fresh `main` (`release/<version>`) and run
   `npm run changelog`. It folds `changes/` into `CHANGELOG.md` and sets the
   next version in `package.json`. Open the result as the release PR.
2. **Merge the release PR; the Publish workflow publishes it.** It runs on
   every merge to `main`, and publishes only when the version in
   `package.json` isn't on GitHub Packages yet, so ordinary merges do
   nothing. It uses the repository's own token: no one's personal token is
   involved. Watch it under **Actions → Publish**.

If a version is on `main` but not on the registry (a run failed, or it was
merged before the workflow existed), **Actions → Publish → Run workflow** on
`main` publishes it.

Fallback, only if the workflow can't run: on a freshly pulled `main`, with a
personal `write:packages` token, `npm ci && npm run build && npm publish`.
Pull first: building an old `main` publishes the wrong version.

## The Figma leg

This repo is the source of truth; Figma mirrors it. **When a token PR merges,
the matching Figma variables are updated the same week** — the PR template has
a checkbox so it can't be silently forgotten. A Figma file that drifts from
`main` is a bug.

## Where the rules for Claude live

`CLAUDE.md`, in this repo, versioned like everything else. It encodes this
workflow so every Claude session follows it without being told.

A visual copy of this document lives in Notion for the team:
[VCP Design System — How We Work](https://wholesale-piccolo-010.notion.site/VCP-Design-System-How-We-Work-e58fbfcc3ae082759885011915b9848a).
**Any PR that changes this file also updates that Notion page** — same change,
same day. The repo stays canonical: if the two ever disagree, this file wins
and the Notion page gets corrected to match.
