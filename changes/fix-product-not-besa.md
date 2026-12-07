---
bump: patch
---
### The Product domain replaces "Design (BESA)" and "Design" (December 2026)

VCP has one name for this domain now: **Product** (decided 7 Dec 2026). It used to appear as "Design (BESA)" and as plain
"Design".

- **`DomainLabel`** shows **Product** for the `design` key, in both its short and full name. The key itself, its `DS`
  code and its pen-nib glyph are unchanged, so no call site changes.
- **Stories and docs** that named the domain now say Product: the flow stories (`FlowChoice`, `FlowJourney`,
  `FlowStepsEditor`, `FlowEditorModal`, `FlowsPage`), `InitiateToOtherDomain`, `NotificationItem`, `AVTable`,
  `DetailCard`, `DomainAccessTable`, `DomainAddressPreview`, `StatusTag`, `StatusProgression`, `AccountsTable`,
  `AccountsPage`, `AVPage`, `DashboardHeader`, `DeliverablesCard`, `BulkActionBar`, `TagManagement`, `Sidebar`,
  `UserAccountModal` and others, and their docs. Prop comments that explained the `design` key now call it Product.
  Stories named after the domain are renamed too (`DetailCard` · Product Has No Cycle, `TagManagement` · Product Admin,
  `DeliverablesCard` · Viewing/Editing Product, `DashboardHeader` · Product User, `BulkActionBar` · Status Menu Product,
  `BulkActionConfirmModal` · Accept Product, `PlanningFilters` · Product Domain Statuses).
- **Where a list or route would have had Product twice**, the duplicate is gone: `DomainCard`'s and `TagManagement`'s
  domain lists and `DomainSettingsPage`'s announcement list drop their Design entry. `FlowJourney`'s "Proposed, its
  domain not on the route" is now a Content AV, and `flow-choice`'s "A flow that starts at another domain" starts at
  Development.

Flow names ("Design first", "Design, then build"), stage names ("In design", "Design review"), the design team, and the
`design` keys of `DomainLabel`, `DetailCard`, `DeliverablesCard`, `ReviewAVModal` and `BulkActionConfirmModal` keep their
names.
