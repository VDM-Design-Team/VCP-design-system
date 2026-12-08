# Inventory — what exists, which tier, and what is left

Every piece in `src/`, by tier, with the PR that first shipped it, and the list
of what is still to build. Last checked against `src/` on **1 December 2026**:
33 atoms · 88 components · 70 patterns · 1 template.

This file started as the worklist for porting the Claude Design export
(`VCP Design System.zip`: 1,632 files, 660 raw Figma imports, **83 curated
pieces**). That port is finished. Most of what has shipped since came from the
VCP Design Library in Figma and the prototype's flows, and the export's
leftovers are accounted for under "Still to build".

Tier is decided by the composition test in CLAUDE.md (atomic approach,
adopted 3 Sep 2026): **atom** = a single self-contained element; **component**
= one unit assembled from atoms; **pattern** = 2+ components forming a page
section; **template** = a page-level layout. Domain vocabulary may live at any
tier — each mapping is owned by exactly one piece.

**Keeping it current:** a PR that adds a piece adds its row here (step 6 of
"Add a piece" in [playbook.md](playbook.md)'s Recipes). A piece that moves tier moves
its row and says so in Notes. "First PR" is where the piece first landed,
under whatever name or tier it had then; Notes say what changed since.

## Atoms

| Piece | First PR | Notes |
|---|---|---|
| `AssigneeStatus` | #229 | |
| `Avatar` | #15 | |
| `Badge` | #15 | |
| `Button` | 0.1.0 | |
| `ChangelogItem` | #271 | The export's `ChangelogCard`, with `SystemChangelog` and `ChangeLogModal` |
| `Checkbox` | #7 | |
| `Chip` | #38 | Moved from components |
| `CopyText` | #149 | Moved from components. No stories of its own yet ([#170](https://github.com/VDM-Design-Team/VCP-design-system/issues/170)) |
| `Divider` | #15 | |
| `DonutChart` | #47 | |
| `Dropzone` | #46 | Moved from components |
| `HandoffFlowRoute` | #480 | V2 Handoff Flows (AV VCP-14289): a flow's route, domains in order |
| `Footer` | #82 | |
| `Icon` | #10 | |
| `IconButton` | #15 | |
| `Input` | #7 | |
| `LegendItem` | #203 | |
| `Logo` | #52 | |
| `MentionInput` | #178 | |
| `MetricTile` | #269 | |
| `Pagination` | #39 | Moved from components |
| `PaginationDots` | #39 | |
| `ProgressBar` | #38 | |
| `RadioGroup` | #7 | |
| `RemoveButton` | #212 | |
| `SegmentedControl` | #4 | |
| `Select` | #46 | |
| `Skeleton` | #15 | |
| `Spinner` | #15 | |
| `Stepper` | #46 | Moved from components |
| `Tag` | #117 | |
| `Textarea` | #7 | |
| `Toggle` | #7 | |
| `Tooltip` | #16 | Moved from components |

## Components

Grouped as Storybook groups them (`Components/<group>/<Piece>`).

**Actions**

| Piece | First PR | Notes |
|---|---|---|
| `StatusProgression` | #58 | Re-tiered down from pattern when built: one `Button` used twice, one control. Owns status → transitions, the way `StatusTag` owns status → tone |

**Comments**

| Piece | First PR | Notes |
|---|---|---|
| `CommentActions` | #193 | |
| `CommentComposer` | #195 | |
| `CommentFormActions` | #193 | |
| `CommentReply` | #195 | |
| `CommentReplyThread` | #195 | |
| `CommentSortChip` | #193 | |

**Display**

| Piece | First PR | Notes |
|---|---|---|
| `AccountStatusTag` | #267 | |
| `AssigneeWithStatus` | #229 | |
| `AttachmentPreview` | #48 | |
| `Attachments` | #364 | |
| `AvatarGroup` | #15 | |
| `BarChart` | #322 | |
| `CapacityBar` | #319 | |
| `CardHeader` | #349 | |
| `ChartLegend` | #324 | |
| `ConnectionCard` | #264 | |
| `CycleSummary` | #250 | |
| `CycleTag` | #191 | |
| `DataTable` | #43 | |
| `DeliverableLink` | #221 | |
| `DetailRow` | #38 | |
| `DomainBudgetSummary` | #252 | |
| `DomainItem` | #226 | |
| `DomainLabel` | #221 | One colour for every domain; no new tokens |
| `DueDateTag` | #112 | Was `DueDatePill` until #150 |
| `EmojiReactionPicker` | #48 | |
| `EmptyState` | #38 | |
| `FileAttachment` | #48 | |
| `HandoffFlowChoice` | #482 | V2 Handoff Flows (AV VCP-14289): keep an AV in its domain or send it through a flow; the AV form and the accept dialog |
| `HandoffFlowJourney` | #483 | V2 Handoff Flows (AV VCP-14289): the AV page's Flow card, the route with the AV's step and its status (redesigned in #506) |
| `HandoffFlowStepsEditor` | #481 | V2 Handoff Flows (AV VCP-14289): a flow's steps, owner locked, V2's route rules |
| `HolidaySourceBadge` | #285 | |
| `HolidayTypeTag` | #285 | |
| `InCaseYouMissedItCard` | #237 | |
| `LineChart` | #323 | |
| `MultipartParentChip` | #275 | |
| `MultipartRow` | #272 | |
| `MultipartTableTag` | #275 | |
| `MyValuesStats` | #259 | |
| `SourceTag` | #191 | |
| `SprintMetrics` | #322 | |
| `StatCard` | #47 | |
| `StatusHistory` | #212 | |
| `StatusTag` | #54 | Was `StatusPill` until #150. Owns status → tone |
| `TableCard` | #308 | |
| `TableEmpty` | #369 | |
| `Timeline` | #47 | |
| `TruncatedText` | #283 | |
| `TypeTag` | #112 | |
| `UrgencyTag` | #112 | |
| `UserLabel` | #189 | |

**Feedback**

| Piece | First PR | Notes |
|---|---|---|
| `Banner` | #16 | |
| `NotificationBell` | #174 | |
| `NotificationItem` | #176 | With `NotificationReply` |
| `Toast` | #16 | With `ToastProvider`; messages come from the recipes in `toast/recipes.ts` |

**Forms**

| Piece | First PR | Notes |
|---|---|---|
| `AssigneeSelectionDropdown` | #229 | |
| `DateField` | #233 | |
| `DatePicker` | #50 | |
| `DeliverableLinkForm` | #221 | |
| `DescriptionCard` | #212 | Covers the export's `ProblemCard` |
| `DescriptionCardTitle` | #293 | Moved from atoms in #409 |
| `DescriptionSection` | #212 | |
| `DomainAccessTable` | #260 | |
| `DropdownStepper` | #201 | |
| `Field` | #7 | |
| `InitiateToOtherDomain` | #212 | Was `DuplicateToOtherDomain` until #394 |
| `PasswordField` | #266 | |
| `PasswordStrength` | #199 | |
| `RejectionReason` | #102 | |
| `RichTextToolbar` | #49 | |
| `SearchSelect` | #51 | |
| `TagEditor` | #49 | ⚠️ No Figma source and matches no design — see [tag-editor.md](tag-editor.md) |
| `ViewersPicker` | #410 | |

**Navigation**

| Piece | First PR | Notes |
|---|---|---|
| `Accordion` | #39 | |
| `Breadcrumb` | #39 | |
| `Carousel` | #110 | |
| `PageTitle` | #82 | `size="sm"` is an Added Value's title (#444) |
| `SidebarItem` | #76 | |
| `Tabs` | #5 | |

**Overlays**

| Piece | First PR | Notes |
|---|---|---|
| `AlreadyReviewedModal` | #413 | |
| `AttachmentViewer` | #221 | |
| `ConfirmModal` | #421 | |
| `DetailCardMenu` | #216 | |
| `GanttTooltip` | #204 | |
| `InfoHint` | #329 | |
| `Menu` | #16 | |
| `Modal` | #16 | |
| `Popover` | #16 | |
| `UserMenu` | #187 | |

**No Storybook entry yet**

| Piece | First PR | Notes |
|---|---|---|
| `InlineEdit`, `InlineDateEdit` | #149 | Shown only inside `DataTable`'s Inline Editing story ([#170](https://github.com/VDM-Design-Team/VCP-design-system/issues/170)) |

## Patterns

Storybook lists them flat (`Patterns/<Piece>`); the groups here are by area.

**Shell**

| Piece | First PR | Notes |
|---|---|---|
| `Sidebar` | #78 | The domain switcher inside it is the export's `DomainSelector` (#167) |
| `TopBar` | #55 | |

**Whole pages** — each goes in `AppShell`'s `page` slot (#438)

| Piece | First PR | Notes |
|---|---|---|
| `AccountsPage` | #399 | |
| `AVListPage` | #380 | My Values, Assigned, Drafts, Manage, Archive |
| `AVPage` | #381 | |
| `ContactsPage` | #399 | |
| `DashboardPage` | #378 | |
| `DomainBudgetEditPage` | #390 | |
| `DomainsPage` | #402 | The super admin's Domain page |
| `HandoffFlowsPage` | #481 | V2 Handoff Flows (AV VCP-14289): a domain's flows (Admin) or every domain's (Super Admin) |
| `HolidayRegistryPage` | #399 | |
| `PlanningPage` | #392 | |
| `SettingsPage` | #371 | Covers the export's `SettingsSection` |
| `TaskLogPage` | #399 | |

**Added Value page sections**

| Piece | First PR | Notes |
|---|---|---|
| `CommentSection` | #195 | |
| `DeliverablesCard` | #221 | |
| `DetailCard` | #216 | |
| `MultipartSection` | #272 | With `ChildPartModal`, covers the export's `MultipartEditor` |

**Added Value dialogs**

| Piece | First PR | Notes |
|---|---|---|
| `AcceptPendingAVModal` | #104 | |
| `AttachmentsModal` | #287 | |
| `ChangeLogModal` | #110 | |
| `ChildPartModal` | #272 | |
| `ConfirmDeleteAVModal` | #99 | |
| `HandoffAVModal` | #106 | |
| `HandoffForm` | #279 | Shared by single and bulk handoff |
| `MoveAVToCycleModal` | #233 | |
| `MoveToBacklogModal` | #286 | |
| `RejectPendingAVModal` | #107 | |
| `ReportProblemModal` | #99 | |
| `ReviewAVModal` | #109 | Covers the export's `ReviewPanel` |

**Bulk actions**

| Piece | First PR | Notes |
|---|---|---|
| `BulkActionBar` | #279 | |
| `BulkActionConfirmModal` | #279 | |
| `BulkActionFailedModal` | #279 | |
| `BulkActionHandoffModal` | #279 | |

**Tables and filters**

| Piece | First PR | Notes |
|---|---|---|
| `AccountsTable` | #262 | |
| `AnnouncementsTable` | #269 | |
| `AVTable` | #113 | |
| `BudgetTable` | #255 | |
| `ContactsTable` | #263 | |
| `FilterBar` | #183 | |
| `HolidayTable` | #285 | |
| `ManualsTable` | #268 | |
| `PlanningFilters` | #234 | |
| `PlanningTable` | #232 | The one table not drawn by `TableCard` (#314) |
| `TaskLogTrail` | #276 | |
| `UsersTable` | #267 | |

**Dashboard, charts and planning**

| Piece | First PR | Notes |
|---|---|---|
| `CycleBurndown` | #323 | |
| `CyclePerformance` | #322 | |
| `DashboardFilters` | #346 | |
| `DashboardHeader` | #346 | |
| `GanttChart` | #204 | |
| `InCaseYouMissedIt` | #237 | |
| `SuperAdminMetrics` | #258 | |
| `TeamCapacity` | #319 | |
| `UserCapacity` | #319 | |
| `ValueCards` | #348 | |

**Settings and admin**

| Piece | First PR | Notes |
|---|---|---|
| `AddManualModal` | #367 | |
| `AnnouncementModal` | #270 | |
| `AnnouncementsOverview` | #269 | |
| `AnnouncementsPanel` | #386 | |
| `ChangePasswordForm` | #266 | |
| `ConfirmDeleteModal` | #262 | The generic delete confirmation |
| `DomainCard` | #226 | |
| `HolidayModal` | #285 | Covers the export's `HolidayForm` |
| `PersonalInfoForm` | #264 | |
| `SystemChangelog` | #271 | |
| `TagManagement` | #374 | |
| `TagManagementModal` | #226 | |
| `UserAccountModal` | #261 | |

**Handoff Flows** — the V2 feature (AV VCP-14289)

| Piece | First PR | Notes |
|---|---|---|
| `HandoffFlowEditorModal` | #481 | Add, edit or duplicate a flow; the Super Admin's bulk Add for several starting domains |
| `HandoffFlowLibrary` | #480 | The Handoff Flows page's list: a domain's flows (Admin) or every domain's with owners and a filter (Super Admin) |

**Notifications**

| Piece | First PR | Notes |
|---|---|---|
| `NotificationInbox` | #177 | |
| `NotificationPopover` | #176 | |

## Templates

| Piece | First PR | Notes |
|---|---|---|
| `AppShell` | #85 | Slots for `sidebar`, `topBar`, `header`, `children` and `page`; places its own `Footer` |

## Removed

| Piece | Was | Removed in | Use instead |
|---|---|---|---|
| `Card` | component | #98 | No drop-in; the changelog carries the markup it rendered |
| `AVHeader` | pattern | #444 | `PageTitle` `size="sm"` plus its buttons |

## Still to build

Nothing on this list is blocked by a missing piece. Two items wait on a
decision; the rest are export pieces nobody has asked for since, so check the
design wants them before starting.

| Piece | Tier | Status |
|---|---|---|
| `EmailLayout` | template | **Waits on [issue #404](https://github.com/VDM-Design-Team/VCP-design-system/issues/404)**: Figma has 14 email types, and it is undecided whether they live in this repo |
| `MarketingHero` | pattern | **Waits on issue #404**, with the website header and footer |
| `RoleBadge` | component | Not built. Roles show as plain text, for example in `UsersTable` |
| `AvailabilityGrid` | pattern | Not built. Capacity is `TeamCapacity` and `UserCapacity`, and assignee availability is in `DetailCard` (#387). Check Figma for a day-by-day grid before building one |
| `PeriodSelector` | component | Not built. Periods are picked with selects in `DashboardFilters`, `PlanningFilters` and `DomainBudgetSummary` |
| `FeatureCard` | component | Not built. Nothing in `src/` uses one |
| `WatchersList` | pattern | Not built, and probably not wanted: neither the design nor the live product has a watcher role. Viewers are `ViewersPicker` |

## Known gaps carried forward

- **`SegmentedControl`'s selected surface** is 1.1:1 against its track in light and
  1.4:1 in dark. The state is carried by the label colour change plus `shadow.card`,
  which is a non-colour cue. Defensible and documented; raising the *surface* to 3:1
  would need a new token.
- **Dark theme inverts the segmented control's depth** — `surface.elevated`
  (slate-800) is darker than `surface.neutral.subtle` (slate-700) in dark, so the
  selected segment reads as a recess rather than a raised thumb. A token-semantics
  question.
- **Dead spacing classes** — `gap-sm`, `mb-xs`, `mb-2xs` appear in
  `Button.stories.tsx` and `Foundations.stories.tsx`. There are no `--spacing-*`
  tokens, so Tailwind emits nothing for them and the layout silently loses its gaps.
  New files use the numeric scale.
- **`CopyText`, `InlineEdit` and `InlineDateEdit` have no stories of their own**,
  against rule 4 ([#170](https://github.com/VDM-Design-Team/VCP-design-system/issues/170)).

**Settled since September:**

- **`DomainLabel`'s six domain colours** needed no new ramps: one colour for every
  domain, with the glyph and letters telling them apart
  ([domain-label.md](domain-label.md)).
- **`DomainSelector`** is no longer blocked; it shipped as the dropdown inside
  `Sidebar` (#167).
- **The seven unnamed Figma progression variants** are named and modelled
  ([status-progression.md](status-progression.md), "Resolved: issue #60's seven
  unnamed Figma variants").
- **No 400-weight partner at 13px or 11px:** the type rebuild of 24 September
  rounded those rungs to 14 and 12, which do have regular weights
  ([type-tokens.md](type-tokens.md)). [detail-row.md](detail-row.md) still cites
  the old gap.
