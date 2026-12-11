# Handoff

Where the design system stands, what is waiting on a person, and what to pick
up next. **Written in roles, not names** — who holds each seat is the
"Current holders" table in [workflow.md](workflow.md), the one place a role
maps to a person.

Last updated **9 December 2026**. Start with "Where things stand on
9 December"; "Where things stand on 2 December" under it is kept as it was
written. Everything from 3 November and earlier is under
[History](#history) at the end.

---

## At a glance

**These rows link rather than state.** Every one of them changes on the
next merge — including the merge that lands an edit to this file, which is how
an earlier version managed to be wrong about itself ninety seconds after it
landed. A link is still true tomorrow; a number is a claim with a shelf life.
If you are tempted to paste today's values in, don't: the prose below is where
dated facts belong.

| | |
|---|---|
| `main` | [latest commit and its checks](https://github.com/VDM-Design-Team/VCP-design-system/commits/main) |
| Open PRs | [all open](https://github.com/VDM-Design-Team/VCP-design-system/pulls) · [waiting on your review](https://github.com/VDM-Design-Team/VCP-design-system/pulls?q=is%3Apr+is%3Aopen+review-requested%3A%40me) |
| Open issues | [all open](https://github.com/VDM-Design-Team/VCP-design-system/issues) · [assigned to you](https://github.com/VDM-Design-Team/VCP-design-system/issues?q=is%3Aissue+is%3Aopen+assignee%3A%40me) |
| Releases | [CHANGELOG.md on `main`](https://github.com/VDM-Design-Team/VCP-design-system/blob/main/CHANGELOG.md) · [entries waiting for the next one](https://github.com/VDM-Design-Team/VCP-design-system/tree/main/changes) |
| Published package | [`@vdm-design-team/vcp-design-system` on GitHub Packages](https://github.com/orgs/VDM-Design-Team/packages/npm/package/vcp-design-system) |
| Published Storybook | [always the current `main`](https://main--6aba746352fe3d50eea0cdab.chromatic.com) |
| Plugin released | [`version` in the manifest on `main`](https://github.com/VDM-Design-Team/VCP-design-system/blob/main/plugin/.claude-plugin/plugin.json) |
| Shared prototype | [VCP-prototype repo](https://github.com/VDM-Design-Team/VCP-prototype) · [open PRs](https://github.com/VDM-Design-Team/VCP-prototype/pulls) · [the site](https://vcp-prototype.pages.dev) (team login) |

**Pieces:** [inventory.md](inventory.md) lists every piece by tier, what is
still to build and the known gaps (refreshed on 1 December in
[#472](https://github.com/VDM-Design-Team/VCP-design-system/pull/472)).

**How to build anything here:** [playbook.md](playbook.md), from tokens to
publishing.

**`npm test`** runs every check CI runs; the "Automated checks" table in
[workflow.md](workflow.md) lists them, and the `npm test` row of
[CLAUDE.md](../CLAUDE.md) names them in one line.

---

## Where things stand on 9 December

**6.0.1 is the current release.** Sixteen releases followed 3.4.0 between 2
and 9 December, every one published by the Publish workflow when its release
PR merged. Three were majors, each with a `Migration:` note in
[CHANGELOG.md](../CHANGELOG.md):

- **4.0.0 (2 December, [#498](https://github.com/VDM-Design-Team/VCP-design-system/pull/498)):** a handoff flow is assigned to a domain,
  and its steps are a card.
- **5.0.0 (8 December, [#545](https://github.com/VDM-Design-Team/VCP-design-system/pull/545)):** the Flows feature is renamed **Handoff
  Flows**, code names included, and a Super Admin can give one flow to several
  domains, a copy each.
- **6.0.0 (9 December, [#551](https://github.com/VDM-Design-Team/VCP-design-system/pull/551)):** `DetailCard` has one **Project**
  (`value.projects` → `value.project`), and Tags is a Category plus a Domain
  Tag (Project and Tags, below).

Two merged PRs wait for the next release: [#484](https://github.com/VDM-Design-Team/VCP-design-system/pull/484) (the dashboard's
filter row) and [#548](https://github.com/VDM-Design-Team/VCP-design-system/pull/548) (Access Denied).

**What the others carried, by feature:**

- **Handoff Flows** (AV VCP-14289): 3.6.0 and 3.7.0 ([#493](https://github.com/VDM-Design-Team/VCP-design-system/pull/493), [#495](https://github.com/VDM-Design-Team/VCP-design-system/pull/495): a proposed and a stopped journey), 4.1.0
  ([#502](https://github.com/VDM-Design-Team/VCP-design-system/pull/502): steps move by a grip), 4.3.0 ([#517](https://github.com/VDM-Design-Team/VCP-design-system/pull/517): an AV's life on a flow),
  4.4.0 ([#527](https://github.com/VDM-Design-Team/VCP-design-system/pull/527): flows that are off or inactive, and Remove from flow),
  4.5.0 ([#533](https://github.com/VDM-Design-Team/VCP-design-system/pull/533): bulk Accept onto a flow), 4.6.0 ([#537](https://github.com/VDM-Design-Team/VCP-design-system/pull/537): bulk Handoff
  warns about an inactive next domain).
- **Domains** (AV VCP-14294): 4.2.0 ([#512](https://github.com/VDM-Design-Team/VCP-design-system/pull/512)): the Domains list with one ⋯ per
  row, and a domain's own settings page.
- **Kanban** (AV VCP-14299): 4.3.0 ([#517](https://github.com/VDM-Design-Team/VCP-design-system/pull/517)): the board, its card and column,
  and its page.
- **The rest:** 3.5.0 ([#490](https://github.com/VDM-Design-Team/VCP-design-system/pull/490)): `aboveModal`, a layer of the app's own
  that stays usable above a dialog; 4.5.0 also replaced "Design (BESA)" and "Design" with the
  Product domain, whose label became PD with a package in 4.5.1 ([#534](https://github.com/VDM-Design-Team/VCP-design-system/pull/534));
  4.7.0 ([#539](https://github.com/VDM-Design-Team/VCP-design-system/pull/539)): Type and Urgency pickers with their glyphs; 4.8.0
  ([#543](https://github.com/VDM-Design-Team/VCP-design-system/pull/543)): the user's Settings has a Manuals tab, and the rail and bar no
  longer scroll away.

**Project and Tags (AV VCP-14316), end to end on 8 and 9 December.** Today's
Global Tags become a required **Project** (one per AV, the same list in every
domain), and **Tags** keeps two groups: a required **Category** (Bug,
Improvement, New Feature) and an optional **Domain Tag**, one pick in each.
Super Admins keep both lists; a domain's Admin keeps only its Domain Tags.

- **Figma:** VCP Pages - Flows, section
  [`2357:23109`](https://www.figma.com/design/4tz6pVmHvyEV6KXVCrXVvs/VCP-Pages---Flows?node-id=2357-23109),
  screens 01–07. Approved by the lead on 8 December.
- **FigJam:** VCP Flows - Scenarios, page
  [AV · 13 Project and Tags](https://www.figma.com/board/Jl6ANWtBbRbTTo4ItjtdoQ/VCP-Flows---Scenarios?node-id=279-425).
  Its seven screens were re-shot from the prototype on 9 December, C1 on
  6.0.1. The stickies under them name what neither Figma nor the design
  system shows yet (see "What to build next").
- **Design system:** [#546](https://github.com/VDM-Design-Team/VCP-design-system/pull/546) (`DetailCard`, and `SearchSelect`'s new
  `onePerGroup`: no checkboxes, each pick closes the list) and [#547](https://github.com/VDM-Design-Team/VCP-design-system/pull/547) (the
  Super Admin's Domains page keeps Projects and Categories; a domain Admin's
  has no Projects), released in 6.0.0. Then [#552](https://github.com/VDM-Design-Team/VCP-design-system/pull/552), released in 6.0.1
  ([#553](https://github.com/VDM-Design-Team/VCP-design-system/pull/553)): `TagManagement` goes to three columns from 64rem, so a 1440
  screen shows the three lists in one row, as Figma does; each card is then 365
  wide, and the longest rows are cut with "…" (the lead's call: as built).
- **Prototype:** [VCP-prototype#97](https://github.com/VDM-Design-Team/VCP-prototype/pull/97) (6.0.0, and the scenario AV · 13 with three cases:
  choose, missing, lists) and [VCP-prototype#98](https://github.com/VDM-Design-Team/VCP-prototype/pull/98) (6.0.1), both merged and live.
- **The live AV:** [VCP-14316](https://valuechainplus.com/tasks/14316) was
  accepted in Product on 9 December and got four Deliverables links (Figma,
  FigJam, Storybook `DetailCard`, the prototype's AV · 13). It was then handed
  off: it is Initiated in Product, and its Development copy,
  [VCP-14355](https://valuechainplus.com/tasks/14355), is Pending there. An
  Initiated AV shows no Deliverables card, so the same four links are a
  comment on VCP-14355. Accepting VCP-14355 is the Development domain's call:
  accepting in Development creates a Jira ticket.

---

## Where things stand on 2 December

From 3 November to 1 December: 226 merged PRs, and fourteen releases after
0.1.0. Four more followed on 1 and 2 December: two patches about toasts, then
two minors for the first V2 feature, Handoff Flows:

- **3.2.1 (1 December,
  [#475](https://github.com/VDM-Design-Team/VCP-design-system/pull/475)):** a
  toast over a dialog can be clicked
  ([#469](https://github.com/VDM-Design-Team/VCP-design-system/pull/469)). It
  was drawn above the dialog but **inert**, so a click on its ✕ fell through to
  the backdrop and closed the dialog. The toast stack now renders at the end of
  `<body>`, and `Modal` leaves it out of what it makes inert.
- **3.2.2 (2 December,
  [#477](https://github.com/VDM-Design-Team/VCP-design-system/pull/477)):** a
  press on an icon's glyph is no longer lost
  ([#476](https://github.com/VDM-Design-Team/VCP-design-system/pull/476)).
  `Icon` gave React a new glyph object on every render, so a control that
  re-renders on press (a toast's ✕ pausing its timer) rebuilt the shape under
  the pointer and the browser dropped the click. The ✕ often needed two clicks.
- **3.3.0 (2 December,
  [#485](https://github.com/VDM-Design-Team/VCP-design-system/pull/485)):**
  **Handoff Flows** (AV VCP-14289), reusable named routes that send an Added Value
  through several domains in order. Seven pieces in four PRs: `HandoffFlowRoute` and
  `HandoffFlowLibrary` ([#480](https://github.com/VDM-Design-Team/VCP-design-system/pull/480)),
  `HandoffFlowStepsEditor`, `HandoffFlowEditorModal` and `HandoffFlowsPage`
  ([#481](https://github.com/VDM-Design-Team/VCP-design-system/pull/481)),
  `HandoffFlowChoice` in the AV form and the accept dialog
  ([#482](https://github.com/VDM-Design-Team/VCP-design-system/pull/482)), and
  `HandoffFlowJourney` on the AV page
  ([#483](https://github.com/VDM-Design-Team/VCP-design-system/pull/483)).
  `AcceptPendingAVModal` and `AVPage` take them as optional props, so a product
  that passes nothing new sees no change.
- **3.4.0 (2 December,
  [#487](https://github.com/VDM-Design-Team/VCP-design-system/pull/487)):**
  `Sidebar` has a **Handoff Flows** row
  ([#486](https://github.com/VDM-Design-Team/VCP-design-system/pull/486)):
  after Task Log Trail for an admin, before Contact List for the super admin.
  A user's rail has none yet (see "What to build next").

**3.4.0 is the current release, and publishing is automatic now.** 0.2.0 to
2.0.1 were published by hand. Since
[#430](https://github.com/VDM-Design-Team/VCP-design-system/pull/430)
(19 November) the Publish workflow publishes the package when a release PR
merges, so nobody needs a `write:packages` token on their machine; 2.1.0
onwards all went out that way. A release is still a PR: a `release/<version>`
branch from a fresh `main`, `npm run changelog`, review, merge
([workflow.md](workflow.md) has the steps). The version comes from the highest
`bump:` in `changes/`. When to cut one is in [playbook.md](playbook.md), "When
to release" ([#305](https://github.com/VDM-Design-Team/VCP-design-system/pull/305)):
weekly on Thursdays, at once when someone is blocked, mid-week at about fifteen
entries.

**Three majors went out, each with a `Migration:` note in
[CHANGELOG.md](../CHANGELOG.md):**

- **1.0.0 (12 November):** destructive buttons say `critical-primary` and
  `critical-tertiary`, not `danger`
  ([#376](https://github.com/VDM-Design-Team/VCP-design-system/pull/376)), and
  `HandoffAVModal` takes an ISO date, which is now required
  ([#279](https://github.com/VDM-Design-Team/VCP-design-system/pull/279)).
- **2.0.0 (19 November):** `DuplicateToOtherDomain` is `InitiateToOtherDomain`
  ([#394](https://github.com/VDM-Design-Team/VCP-design-system/pull/394)); toasts
  stack top-right and a critical toast stays until it is dismissed
  ([#398](https://github.com/VDM-Design-Team/VCP-design-system/pull/398));
  `DescriptionCardTitle` moved from atom to component
  ([#409](https://github.com/VDM-Design-Team/VCP-design-system/pull/409)).
- **3.0.0 (25 November):** `AVHeader` is gone, and an Added Value's title is
  `PageTitle` `size="sm"`
  ([#444](https://github.com/VDM-Design-Team/VCP-design-system/pull/444)); only
  a problem can be added or removed in a description section
  ([#434](https://github.com/VDM-Design-Team/VCP-design-system/pull/434)).

**The system draws whole screens now.** Page patterns arrived for the
dashboard ([#378](https://github.com/VDM-Design-Team/VCP-design-system/pull/378)),
the Added Value lists ([#380](https://github.com/VDM-Design-Team/VCP-design-system/pull/380))
and page ([#381](https://github.com/VDM-Design-Team/VCP-design-system/pull/381)),
Planning ([#392](https://github.com/VDM-Design-Team/VCP-design-system/pull/392)),
Settings ([#371](https://github.com/VDM-Design-Team/VCP-design-system/pull/371)),
the Domain Budget edit page ([#390](https://github.com/VDM-Design-Team/VCP-design-system/pull/390)),
the super admin's Domain page ([#402](https://github.com/VDM-Design-Team/VCP-design-system/pull/402))
and Accounts, Contacts, Holiday Registry and Task Log
([#399](https://github.com/VDM-Design-Team/VCP-design-system/pull/399)). They
live in `src/patterns/` and go in `AppShell`'s `page` slot
([#438](https://github.com/VDM-Design-Team/VCP-design-system/pull/438)), placed
flush because each brings its own inset ([app-shell.md](app-shell.md));
`AppShell` is still the only template. Under them:
tables drawn by `TableCard`
([#308](https://github.com/VDM-Design-Team/VCP-design-system/pull/308)), bar and
line charts ([#322](https://github.com/VDM-Design-Team/VCP-design-system/pull/322)–[#324](https://github.com/VDM-Design-Team/VCP-design-system/pull/324)),
bulk actions in the AV table
([#279](https://github.com/VDM-Design-Team/VCP-design-system/pull/279)),
multipart values ([#272](https://github.com/VDM-Design-Team/VCP-design-system/pull/272),
[#275](https://github.com/VDM-Design-Team/VCP-design-system/pull/275)),
notifications, Announcements, Tag Management, the Holiday Registry and the
Gantt chart ([#204](https://github.com/VDM-Design-Team/VCP-design-system/pull/204)).
On 2 December `src/` held 34 atoms · 91 components · 73 patterns · 1 template
(33 · 88 · 70 · 1 before Handoff Flows; 20 · 33 · 10 · 1 on 11 September).

**V2 is being designed here, one feature at a time.** An audit of the live
product against V2 became a list of feature AVs on the live site. Each one is
designed from the audit and this system, built here as pieces, reviewed piece
by piece with the lead, released, and then built in the prototype. V2 is a
reference, not a spec: Handoff Flows keeps V2's route rules but says what V2 did
silently (a starting domain that clashes with step 2 blocks Save instead of
being skipped). The lead's decisions, most of them also in the 3.3.0 and 3.4.0
entries of [CHANGELOG.md](../CHANGELOG.md): the feature was first called **Flows**,
because Handoff already means delivering finished work, and on 8 December it was
renamed **Handoff Flows**, V2's own name, code names included (5.0.0); the super admin and a domain's
admins manage flows; the initiator and the admin both choose one; an AV keeps
the route it started with when its flow is edited; and with Multipart, each
part goes through the flow.

**Every change to `main` needs the lead's approval.** CODEOWNERS
([#377](https://github.com/VDM-Design-Team/VCP-design-system/pull/377)) makes
the lead the reviewer of everything, and `main`'s rule requires that review plus
the `verify` and `chromatic` checks; workflow.md and the playbook say the same
([#379](https://github.com/VDM-Design-Team/VCP-design-system/pull/379)). The
lead's own PRs are not held up. The prototype repo has the same rule.

**Both repos are public.** The org's free plan cannot protect `main` on a
private repo, so the prototype went public on 12 November to get the review
rule. The npm package is still private. Anything written in either repo — PR
text, docs, this file — is public.

**The prototype has every scenario and runs on 3.3.0.** All twenty scenarios
(AV · 01–10, Planning · 01–03, Activity · 01–03, Admin · 01–04) were built as
guided walk-throughs and merged into the prototype's `main` on 12 November. It
moves to each release in a PR of its own and its screens get clicked through on
that PR's preview. On 2 December
[VCP-prototype#54](https://github.com/VDM-Design-Team/VCP-prototype/pull/54)
took 3.2.1 and dropped its own toast workaround (`viewportClassName="z-60"`),
[#56](https://github.com/VDM-Design-Team/VCP-prototype/pull/56) took 3.2.2 and
[#57](https://github.com/VDM-Design-Team/VCP-prototype/pull/57) took 3.3.0;
[#59](https://github.com/VDM-Design-Team/VCP-prototype/pull/59) moves it to
3.4.0 and is still open. The Handoff Flows screens are not in the prototype yet.

**Every role has the domain switcher now.** On 2 December the lead asked for
it in the User and Super Admin rails too, not only the admin's
([VCP-prototype#55](https://github.com/VDM-Design-Team/VCP-prototype/pull/55)):
a user and an admin pick from the domains they're in, the super admin from
every domain. It needed nothing from the design system, since `Sidebar`'s
`showDomainSelector` was already there; the prototype only turned it on for
every role. What a user's or the super admin's pick should change is item 10
under "Waiting on a person".

**What used to be "user flows" are Scenarios now.** "Handoff Flows" names the product
feature, so on 2 December the prototype's user flows were renamed
**Scenarios**, and the cards inside each (one set of conditions, such as
"Submit with a field missing") **Cases**
([VCP-prototype#58](https://github.com/VDM-Design-Team/VCP-prototype/pull/58)).
A shared link is `/scenarios/<scenario>/<case>`, and `/flows` is the product's
Handoff Flows page. Read "flow" in History below, in older PRs and on the FigJam pages
as "scenario".

**The September questions are settled:**

- **`AV_Header` and `Page_Title` are one component** (20 November), and
  `AVHeader` is removed (#444, above).
- **The "Already Reviewed" popup is built** as `AlreadyReviewedModal`
  ([#413](https://github.com/VDM-Design-Team/VCP-design-system/pull/413)).
- **The AV table is built on semantic tokens.** The raw colours are gone and
  [issue #80](https://github.com/VDM-Design-Team/VCP-design-system/issues/80) is
  closed.
- **`DomainLabel` uses one colour for every domain**, so it needed no new ramps,
  and the rail's domain switcher is Figma's dropdown
  ([#167](https://github.com/VDM-Design-Team/VCP-design-system/pull/167)).
- **The Notion copy of workflow.md is in sync.** It was synced on 12 November
  (#379) and on 19 November (#430), and workflow.md has not changed since.
- **The prototype's access is settled:** the design-system owner has Write,
  and the lead reviews every PR.

---

## Waiting on a person

**1. Two design-system drafts from the lead, opened 8 December: deactivating a
domain.** [#549](https://github.com/VDM-Design-Team/VCP-design-system/pull/549) (the look-only AV page for a Super Admin in an
inactive domain) and [#550](https://github.com/VDM-Design-Team/VCP-design-system/pull/550) (an inactive domain stays listed, greyed,
in Initiate to other Domains) wait on review. Their sibling [#548](https://github.com/VDM-Design-Team/VCP-design-system/pull/548)
(the Access Denied page and "Choose a domain") merged on 9 December and waits
for the next release. All three build Figma's 12a–12d and FigJam Admin · 06
row E, both approved on 8 December. Both dashboard PRs that were here, #470 and
#484, have merged.

**2. Nine prototype PRs from the design-system owner, opened 30 November to 3
December,** all waiting on the lead:
[open PRs](https://github.com/VDM-Design-Team/VCP-prototype/pulls).
[VCP-prototype#70](https://github.com/VDM-Design-Team/VCP-prototype/pull/70) (Settings on `SettingsPage` and `TagManagement`) and [VCP-prototype#72](https://github.com/VDM-Design-Team/VCP-prototype/pull/72) (bulk
Handoff) have changes requested; their design-system halves have shipped since
(the Manuals tab in 4.8.0, bulk Handoff's next step in 4.6.0), so both can move
to 6.0.1. The others are [VCP-prototype#52](https://github.com/VDM-Design-Team/VCP-prototype/pull/52), [VCP-prototype#68](https://github.com/VDM-Design-Team/VCP-prototype/pull/68), [VCP-prototype#71](https://github.com/VDM-Design-Team/VCP-prototype/pull/71), [VCP-prototype#77](https://github.com/VDM-Design-Team/VCP-prototype/pull/77) and [VCP-prototype#80](https://github.com/VDM-Design-Team/VCP-prototype/pull/80), and
the drafts [VCP-prototype#76](https://github.com/VDM-Design-Team/VCP-prototype/pull/76) and [VCP-prototype#82](https://github.com/VDM-Design-Team/VCP-prototype/pull/82). #70 also meets Project and Tags: Settings'
tag lists changed in 6.0.0.

**3. Chromatic's snapshot plan — decided 8 December: visual tests off.** The
account reached its snapshot limit on 27 October, and again within days of
the 1 December reset, so the "UI Tests" status mostly sat at pending, which
looked like visual changes waiting for approval but meant no tests ran. The
lead chose to turn visual tests off rather than pay: UI Tests and UI Review are
off on the Chromatic project's Manage page, and `chromatic.yml` only builds and
publishes Storybook, which has no limit and stays free for every product.
Review is by eye from the branch Storybook. The required checks are still
`verify` and the `chromatic` job.

**4. Where do the email templates and the website header and footer live?**
[Issue #404](https://github.com/VDM-Design-Team/VCP-design-system/issues/404)
is decided (9 Dec 2026): the emails are a docs-only page here,
[email-templates.md](email-templates.md), with the HTML living with the mail
sender; the marketing site lives outside this repo and imports this package.
No `EmailLayout` or `MarketingHero` is built here.

**5. Five Accept-modal field molecules are still assembled into nothing.**
`_Accept_Modal_Fields` (Due Date, Worked out thoroughly, Pre-consultation of
domains involved, Impact of the Added Value, Development Points) has zero
instances anywhere in the file. They are not ported, on purpose: either the
accept dialog is meant to collect them, or they belong to a form elsewhere on
the AV page. **This is the difference between a dialog with one decision and one
with six**, so it is a design call, not a guess. See
[accept-pending-av-modal.md](accept-pending-av-modal.md).

**6. Is the top bar 60 or 64?** Still open. Ours is 64, measured from the
library; the pages file's `Top_NavBar` is 60. Whichever way it goes, it changes
`TopBar` alone.

**7. The plugin release still needs announcing by hand.** The manifest's
version has not moved since 28 September. Everyone needs this once:

```bash
claude plugin update vcp-design-system@vcp
```

Then restart Claude and start a fresh conversation. The self-update notice
cannot announce the version that introduces it, so this has been overdue since
September.

**8. Onboarding messages for the two designers who had not had them.** Carried
since an earlier handoff, when the lead wanted the design-system owner to hear
about the owner seat directly. Nothing in the repo says whether it happened:
confirm it or drop this item.

**9. One Notion leftover.** A retired copy of the How We Work page was still
published at `ivory-slope-836.notion.site` on 3 November. Unpublish it so nobody
reads it by mistake. Syncing the live page only works when the Notion connector
is signed in to **"BESAdigital OÜ's Workspace"**.

**10. What should a user's or the super admin's domain change?** Since
[VCP-prototype#55](https://github.com/VDM-Design-Team/VCP-prototype/pull/55)
every rail has the domain switcher, but only an admin's screens follow it (its
Dashboard, Manage and Settings). For a user and the super admin, picking a
domain changes the switcher and nothing else. The lead's call: which of a
user's lists (My Values, Assigned, Drafts…) and which of the super admin's
pages should show only the picked domain? It may be settled with the Domains
feature (AV VCP-14294, "What to build next"). The prototype's
`scenarios/admin-01-budgets.md` asks the same.

---

## Loose ends in the code

**[inventory.md](inventory.md) was a September snapshot until 1 December.**
[#472](https://github.com/VDM-Design-Team/VCP-design-system/pull/472) rebuilt
it from `src/`. Its "Still to build" is now short: `EmailLayout` and
`MarketingHero` wait on issue #404, and five export pieces (`RoleBadge`,
`AvailabilityGrid`, `PeriodSelector`, `FeatureCard`, `WatchersList`) need a
check that the design still wants them. Its known gaps add one: `CopyText`,
`InlineEdit` and `InlineDateEdit` have no stories of their own. Every new piece
adds its row there.

**Two follow-up issues need triage.**
[#288](https://github.com/VDM-Design-Team/VCP-design-system/issues/288) (from
the 5 November reviews) has 2 of 14 boxes left.
[#170](https://github.com/VDM-Design-Team/VCP-design-system/issues/170) (from
the 14 October DataTable review) has no box ticked, but at least its first item
is done: `CopyText` and `InlineEdit` are exported.

**Behaviour tests:** [issue #94](https://github.com/VDM-Design-Team/VCP-design-system/issues/94)
(`play` stories for every piece with behaviour; its title still says "Handoff Flows")
has 30 boxes left and 7 done.

**Play functions must wait for what appears.** Chromatic runs the production
build without `act`, so a dialog is not there on the first render. Use
`await findByRole(...)` or `waitFor`, not `getByRole` straight after a render or
a click (#467 has the causes, grouped).

**Layers have no tokens yet.** #469 puts toasts at `z-60`, one above a
dialog's `z-50`, and the lead accepted that as a patch. The `layer.*` family
(overlay, modal, menu, toast) is its own PR later, moving every layer at once.

**A test click does not prove a real click lands.** A click dispatched in a
`play` reaches the button even when it is inert or covered. When a story's
point is that something on top can be clicked, ask the browser what a real
pointer hits there (`document.elementFromPoint`) before clicking, as #469's
`AboveADialog` story does.

**Closing a toast with a click drops focus.** Seen in the prototype on 3.2.1:
over an open dialog, a click on a toast's ✕ removes the focused button and
focus falls to `<body>`. One Tab brings it back into the dialog, so it is
small, but CLAUDE.md's "Never drop focus" asks for focus to be moved on
purpose.

**`DatePicker`'s popover story still shows only its trigger.** `InAPopover`
starts closed and has no `play`, so Chromatic and axe never see the open panel.
`EmojiReactionPicker`, the other piece flagged in September, now has a
`PaletteOpen` story with a `play`.

**`color.neutral.*` is still dead weight.** It now comes from GDL with the
other colour families, and **zero** semantic tokens alias it; the greys are
`color.slate.*`. `docs/color-tokens.md` warns about it.
[Issue #103](https://github.com/VDM-Design-Team/VCP-design-system/issues/103)
(GDL as a real upstream layer) is mostly done by the move onto GDL in October
([#172](https://github.com/VDM-Design-Team/VCP-design-system/pull/172),
[#190](https://github.com/VDM-Design-Team/VCP-design-system/pull/190)) but is
still open: close it, or write down what is left.

**The Claude Design export cannot be trusted.** It invented statuses, states
and controls the design does not have. Audit against Figma *before* porting;
`docs/figma-audit.md` says how.

---

## Standing debt — Figma is behind the repo

The repo is the source of truth ([CLAUDE.md](../CLAUDE.md)); these are the
places the design file has not caught up.

**The VCP Design Library was last synced to 3.0.0, on 25 November**, and
published by the lead. Nothing records a sync since, so 3.0.1 to 3.4.0 are
unchecked against Figma. That includes the seven Handoff Flows pieces, which were
designed here first: nothing records them being drawn in the library. One
known difference: Figma still draws the AV table's multipart title in two
columns (`_AV_Table_Item_AV_Title_Multipart`), where the code puts it on one
line
([#443](https://github.com/VDM-Design-Team/VCP-design-system/pull/443)).

**Some differences are deliberate and recorded**, so do not "fix" them in
either direction: `TypeTag`'s ⓘ is a step smaller than its glyph
([#400](https://github.com/VDM-Design-Team/VCP-design-system/pull/400)),
`PageTitle` keeps its small size
([#411](https://github.com/VDM-Design-Team/VCP-design-system/pull/411)), and the
neutral tag fill stays slate-100
([#415](https://github.com/VDM-Design-Team/VCP-design-system/pull/415)). Each
piece's doc says why.

---

## What to build next

Nothing is blocked on a missing piece. In order:

1. **Clear the review queue**: items 1 and 2 above.
2. **Project and Tags' open ends** (AV VCP-14316), each Figma first: filtering
   and sorting AV lists by Project and by Tags, which the AV asks for; a domain
   Admin's Admin Panel with its Domain Tags (the prototype has none yet); what
   existing AVs get (one with no Project, or with an AV Category set); and
   capacity per Project, a Desired Outcome with no screen.
3. **Domains: deactivating a domain** (AV VCP-14294): review #549 and #550
   (item 1 above), release them with #548, then the prototype. Handoff Flows' rejected and cancelled
   journeys are still not designed; the audit never ran them.
4. **Two follow-ups from the lead's answers on VCP-prototype#50.** A set on an
   Added Value is one problem, one solution, one acceptance criterion and **one
   Desired Outcome**: the AV page here first, then the prototype's form. And
   rejecting a handed-off AV at Review **sends it back to Pending** to be
   reworked: a prototype scenario PR.
5. **Issue #404 is decided**: the emails are `docs/email-templates.md`
   (docs only); the website is built outside this repo.
6. **Triage #288 and #170** (stories for `CopyText` and `InlineEdit` are
   in #170), then the behaviour tests in #94.
7. **Sync Figma to 3.4.0**, Handoff Flows included.
8. **Settle inventory.md's "Still to build"**: build or drop each of the five
   export pieces it lists.

**Flagged in the audit and still unscheduled:** `RichTextToolbar`'s
Full-Featured vs Inline-Editor compositions, and `FileAttachment`'s card size
(93 × 69 is off the 4px grid and needs a design call). `DatePicker`'s dual-view
and mobile variants have been built since; check its month and footer-button
variants against Figma before scheduling them.

---

## Picking this up

1. `npm run latest` (or `/latest` in Claude) — fresh `main`, Storybook running.
2. **`npx playwright install chromium`** if you have not, or `npm test` fails
   on the browser step.
3. Read [playbook.md](playbook.md) for how pieces are built, tested and
   released, [inventory.md](inventory.md) for what exists and what is left, and
   [figma-audit.md](figma-audit.md) before touching anything the audit flagged.
4. One branch per task, draft PR early, and the changed-file list confirmed
   against the task's scope before committing — [workflow.md](workflow.md) has
   the full version. The lead approves every PR to `main`.
5. **Audit before you port.** If the piece exists in `_source/claude-design/`,
   read the Figma first — `download_assets` returns the real geometry *with the
   layer names attached*. The export is a sketch of intent, not a
   specification.
6. **Ship the stories that prove it.** A fixed story for each state so
   Chromatic and axe can see it, and a `play` story for anything with
   behaviour, written to wait for what appears.
   [saving-states.md](saving-states.md) is the worked example.
7. **After a release**, move the prototype to it in its own PR and click
   through every screen on that PR's preview link.

**Keep this file current.** A handoff that describes last week is worse than
none, because it is believed.

---

## History

Earlier updates, kept as they were written. Read them as a record of that day,
not as the current state: much of what they call open is settled above.

### What happened on 3 November

**The design system is a package now, and 0.1.0 is published.**
[#202](https://github.com/VDM-Design-Team/VCP-design-system/pull/202) made it
publishable (tsup build, a `"use client"` bundle, a Tailwind-free
`theme.css`). [#245](https://github.com/VDM-Design-Team/VCP-design-system/pull/245)
exported the three pieces #202 missed (`InlineEdit`, `RejectionReason`,
`StatusProgression`) and stopped stories and team-process docs shipping.
[#246](https://github.com/VDM-Design-Team/VCP-design-system/pull/246) was the
release: `npm run changelog` folded 86 entries into `CHANGELOG.md` as 0.1.0.
It also fixed `scripts/changelog.mjs`, which sorted any entry first written
during a merge to the top; each entry is now dated by the oldest commit that
touches it. A fresh install, a server render, the Tailwind theme compile and a
type check all passed on the published package.

- **The package is private, on purpose.** It inherits access from this repo,
  so installing it needs repo access plus a GitHub token with
  `read:packages`. The README's "For engineering" section has the steps.
  Making it public can't be undone.
- **Publishing stays manual.** From a clean, freshly pulled `main`: a release
  PR with `npm run changelog`, then `npm run build` and `npm publish`. Publishing
  needs a token with `write:packages`; the engineering owner's `gh` login has it
  (`npm publish --//npm.pkg.github.com/:_authToken="$(gh auth token)"`).
- **The README's token names were wrong**, and an app following them got no
  styling: `text-content-*`, `border-line-*` and `p-md` produce nothing. Fixed in
  [#247](https://github.com/VDM-Design-Team/VCP-design-system/pull/247)
  (`text-text-*`, `border-stroke-*`, Tailwind's numeric spacing).

**`AppShell` has a Playground story** —
[#251](https://github.com/VDM-Design-Team/VCP-design-system/pull/251): twenty
controls that switch each piece of the shell (rail variant and state, top-bar
parts, title band, theme). Documented in [app-shell.md](app-shell.md).

**The dev-team contributor has read access** to this repo: they can comment,
review and request changes, but not push. That is deliberate.

**There is a shared clickable prototype: VCP Prototype.** Screens are designed
in their own private repo,
[VDM-Design-Team/VCP-prototype](https://github.com/VDM-Design-Team/VCP-prototype),
not in Storybook. Storybook stays the catalogue of pieces; the prototype is
where they become screens.

- **What it is:** Next.js 16 (`output: "export"`, a static site) built only
  from the published package, pinned at `0.1.0`. One route per rail row: the
  Dashboard (`/`) and Drafts (its empty state) are built; My Values, Assigned and Task Log are
  "Not designed yet" placeholders. Its `CLAUDE.md` holds the rules: build only
  from the package, a missing piece is a PR here rather than a local component,
  and real token names only.
- **Hosting:** Cloudflare Pages (project `vcp-prototype`, free). CI lints,
  builds and deploys on every push: `main` goes to
  [vcp-prototype.pages.dev](https://vcp-prototype.pages.dev), and every other
  branch gets its own preview link in the run's summary. CI reads the package
  through the package's **Manage Actions access**, where VCP-prototype has
  Read. It deploys with two repo secrets, `CLOUDFLARE_API_TOKEN` (the
  "VCP Prototype" token, Pages Edit) and `CLOUDFLARE_ACCOUNT_ID`. Without the
  token, CI just builds.
- **Who can open it:** Cloudflare Access (Zero Trust, free up to 50 users)
  guards both the production address and every preview. The policy
  **"Team email domains"** allows any `@vdm.technology` or
  `@creativextechlabsinc.com` email, which signs in with a one-time code.
  To add one person: Zero Trust → Access controls → Applications →
  *vcp-prototype – Cloudflare Pages* → Edit → Policies → that policy → add an
  **Emails** rule → save the policy, then the app.
- **Why not GitHub Pages:** on the org's free plan, Pages only serves public
  repos, and only Enterprise Cloud can put a Pages site behind a login.

---

### The biggest change this week: stories are tests

Since [#90](https://github.com/VDM-Design-Team/VCP-design-system/pull/90), the
Storybook Vitest addon runs **every story in a real Chromium** on every PR and
on `npm test`. Three consequences worth knowing before you touch anything:

1. **You need a browser once.** `npx playwright install chromium`, or
   `npm test` fails on the browser step with nothing else wrong.
2. **A story that renders nothing tests nothing.** `Modal`'s seven stories all
   started closed, so Chromatic had been diffing a *button* since the component
   shipped and axe had never seen a dialog — every focus-contract claim in its
   doc was unverified. Fixed in
   [#96](https://github.com/VDM-Design-Team/VCP-design-system/pull/96). The
   same blindness probably affects `EmojiReactionPicker`, whose palette never
   renders, and `DatePicker`'s popover story.
3. **The accessibility check fails the build.** It had been declared but
   unenforced; switching it on found 22 stories in breach, ten of them real.
   Fixed in [#92](https://github.com/VDM-Design-Team/VCP-design-system/pull/92).

The backlog of pieces that still need behaviour tests is
[issue #94](https://github.com/VDM-Design-Team/VCP-design-system/issues/94) —
35 boxes left, ordered.

---

### What shipped on 11 September

A long day on the AV modals and the four things they needed first.

**All seven AV modals are built.** `ConfirmDeleteAVModal`,
`ReportProblemModal` and `AcceptPendingAVModal`
([#99](https://github.com/VDM-Design-Team/VCP-design-system/pull/99),
[#104](https://github.com/VDM-Design-Team/VCP-design-system/pull/104)), then
`HandoffAVModal` ([#106](https://github.com/VDM-Design-Team/VCP-design-system/pull/106)),
`RejectPendingAVModal` ([#107](https://github.com/VDM-Design-Team/VCP-design-system/pull/107)),
`ReviewAVModal` ([#109](https://github.com/VDM-Design-Team/VCP-design-system/pull/109))
and `ChangeLogModal` ([#110](https://github.com/VDM-Design-Team/VCP-design-system/pull/110)).

The survey of all seven is `docs/figma-audit.md` **batch 4**. **None of them
was in the inventory**, and none is in the Claude Design export — nothing in
this repo knew they existed until the audit.

**Four prerequisites, each found by the audit and each fixed before the modal
that needed it:**

- [#100](https://github.com/VDM-Design-Team/VCP-design-system/pull/100) —
  `Modal` accepts `aria-labelledby`, so a dialog that renders its own heading
  can point at it instead of repeating the string.
- [#101](https://github.com/VDM-Design-Team/VCP-design-system/pull/101) — a
  `neutral` button, grey-outlined, for the Cancel beside a destructive answer.
  It needed the `neutral.outline.*` tokens, which are imported name-for-name.
- [#102](https://github.com/VDM-Design-Team/VCP-design-system/pull/102) —
  `RejectionReason`, built **once** for the two modals that both need it with
  different reason sets.
- [#108](https://github.com/VDM-Design-Team/VCP-design-system/pull/108) — **a
  dialog can open a dialog.** `ReviewAVModal` draws a rejection dialog over
  itself, and two `Modal`s open at once did not work: Escape closed the *outer*
  one and left the inner orphaned, and Tab died. Measured before fixing, and
  the `NestedDialog` story is the regression test.

**`Carousel` is new** — a component, not an atom, because the composition lint
fails any atom that imports another piece except `Icon`. It does not render its
own dots: `ChangeLogModal` puts them below its footer buttons, which a
self-contained carousel could not have drawn, so it is controlled and the
caller places `PaginationDots`. It wraps at both ends and **never
auto-advances**. It is in the VCP Figma too, on the Pagination page.

**`Card` is gone** — [#98](https://github.com/VDM-Design-Team/VCP-design-system/pull/98),
the lead's call, on the grounds that it was doing the same job as `Modal`.
There is no drop-in replacement and the changelog says so, carrying the markup
it used to render so a call site can paste it.

**`Modal` got three fixes**: its stories render the dialog
([#96](https://github.com/VDM-Design-Team/VCP-design-system/pull/96)), its
footer lost its tint and divider and gained symmetric padding (same PR), and
its close button is neutral rather than brand blue
([#97](https://github.com/VDM-Design-Team/VCP-design-system/pull/97)).

**`Toggle` got the saving states** —
[#95](https://github.com/VDM-Design-Team/VCP-design-system/pull/95) — and with
them the contract is written down once, in
[saving-states.md](saving-states.md), with a shared `SavingStatus` type and a
`useFakeSave` story helper.

---

### What shipped on 10 September

**Stories became tests** — see the section above.
[#90](https://github.com/VDM-Design-Team/VCP-design-system/pull/90) added the
runner, [#92](https://github.com/VDM-Design-Team/VCP-design-system/pull/92)
fixed the 22 findings it surfaced and made the check fail the build.

Two of those findings were visible to users: `SidebarItem`'s selected row named
a `text.brand` token **that does not exist**, so the label inherited black —
2.32:1 on the dark tint. And `Dropzone`'s "Choose files" kept link blue on the
error tint at 4.11:1. A scan of all 480 colour utilities found no other class
naming a missing token.

**`SegmentedControl` got the saving states** —
[#93](https://github.com/VDM-Design-Team/VCP-design-system/pull/93) — the
repo's first interaction tests.

**The visual-review comment lands on the pieces a PR touches** —
[#91](https://github.com/VDM-Design-Team/VCP-design-system/pull/91). It used to
open Storybook at the front page, which reads as a broken link.

---

### What shipped on 9 September

**`AppShell`, the first template** —
[#85](https://github.com/VDM-Design-Team/VCP-design-system/pull/85). The rail
full-height down the left, the bar across the top of what remains, the title
band and body beneath, the copyright line at the end. The rail, bar and title
band are **slots**, so each piece keeps its own API and the shell owns only the
geometry. It takes no side on either open design question.

**`Final Completed` is gone** —
[#86](https://github.com/VDM-Design-Team/VCP-design-system/pull/86). Design
ruled there is one `Completed` tag and it is green, so the 8 September split is
reverted: `AVStatus` is ten values, `pendingDeploy` is back.

Also: `preview/out.css` is untracked
([#84](https://github.com/VDM-Design-Team/VCP-design-system/pull/84)), the
Figma write tool is allowed for the team
([#87](https://github.com/VDM-Design-Team/VCP-design-system/pull/87)), and the
sidebar icon swap is recorded
([#88](https://github.com/VDM-Design-Team/VCP-design-system/pull/88)).
