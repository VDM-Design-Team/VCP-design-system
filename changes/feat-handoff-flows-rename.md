---
bump: major
---
### Handoff Flows — the Flows feature is renamed, code names included (December 2026)

The lead's call, 8 December 2026: the feature is **Handoff Flows**, V2's own name, everywhere. This reverses
2 December's "Flows", which was chosen because Handoff already means delivering finished work. A single flow is still
"a flow" (Add Flow, Remove from flow, the Flow card), as in V2.

What people read:

- The sidebar row and the page title are **Handoff Flows** (`Sidebar`'s `flows` row, `HandoffFlowsPage`'s and
  `HandoffFlowLibrary`'s default `title`).
- `DomainSettingsPage` asks "Turn off Handoff Flows for Product?", and the confirm button reads **Turn off Handoff
  Flows**.
- A blocked domain reads "Handoff Flows is off in Quality Assurance." In a list it reads "Quality Assurance (Handoff
  Flows is off)".
- The load error is "Handoff Flows couldn't load".
- The module and page names in the stories are **Handoff Flows** and the **Handoff Flows page**. They're data, so an
  app passes its own.

Storybook titles, folders and docs follow, for example `Patterns/HandoffFlowsPage`, `src/patterns/handoff-flows-page`
and `docs/handoff-flows-page.md`.

Migration: every export with "Flow" in its name now says "HandoffFlow", and every import from the package root changes
to match. Props, their values and data keys keep their names: `flow`, `flows`, `owner`, `unavailableDomains`,
`'flows-off'`, the sidebar's `flows` key. The pieces:

- `FlowsPage` → `HandoffFlowsPage`
- `FlowLibrary` → `HandoffFlowLibrary`
- `FlowEditorModal` → `HandoffFlowEditorModal`
- `FlowStepsEditor` → `HandoffFlowStepsEditor`
- `FlowChoice` → `HandoffFlowChoice`
- `FlowJourney` → `HandoffFlowJourney`
- `FlowAVList` and `FlowAVListToggle` → `HandoffFlowAVList` and `HandoffFlowAVListToggle`
- `FlowRoute` → `HandoffFlowRoute`
- `RemoveFromFlowModal` → `RemoveFromHandoffFlowModal`

Each piece's `…Props` type follows its piece.

The other types:

- `FlowEditorResult`, `FlowEditorFlow` and `FlowEditorMode` → `HandoffFlowEditorResult`, `HandoffFlowEditorFlow` and
  `HandoffFlowEditorMode`
- `FlowLibraryFlow` and `FlowLibraryDomainFilter` → `HandoffFlowLibraryFlow` and `HandoffFlowLibraryDomainFilter`
- `FlowsPageSaveContext` → `HandoffFlowsPageSaveContext`
- `FlowChoiceFlow`, `FlowChoiceValue`, `FlowChoiceSuggestion` and `FlowChoiceLocked` → `HandoffFlowChoiceFlow`,
  `HandoffFlowChoiceValue`, `HandoffFlowChoiceSuggestion` and `HandoffFlowChoiceLocked`
- `FlowJourneyVisit` and `FlowJourneyStatus` → `HandoffFlowJourneyVisit` and `HandoffFlowJourneyStatus`
- `FlowAV` → `HandoffFlowAV`
- `FlowStep`, `FlowStepsCheck` and `FlowRouteCheck` → `HandoffFlowStep`, `HandoffFlowStepsCheck` and
  `HandoffFlowRouteCheck`
- `FlowDomainBlock` and `FlowUnavailableDomains` → `HandoffFlowDomainBlock` and `HandoffFlowUnavailableDomains`
- `AVTableFlow` → `AVTableHandoffFlow`
- `AcceptFlowOptions` → `AcceptHandoffFlowOptions`

The helpers:

- `initialFlowChoice` → `initialHandoffFlowChoice`
- `flowChoiceComplete` → `handoffFlowChoiceComplete`
- `whereFlowAVIs` and `sortFlowAVs` → `whereHandoffFlowAVIs` and `sortHandoffFlowAVs`
- `removeFromFlowMessage` → `removeFromHandoffFlowMessage`
- `checkFlowSteps` → `checkHandoffFlowSteps`
- `flowStepStages` → `handoffFlowStepStages`
- `newFlowStep` → `newHandoffFlowStep`
- `toFlowSteps` → `toHandoffFlowSteps`
- `checkFlowRoute` → `checkHandoffFlowRoute`
- `FLOW_STAGE` → `HANDOFF_FLOW_STAGE`
- `flowBlocks`, `flowBlockCause`, `flowBlockReason` and `flowBlockLabel` → `handoffFlowBlocks`,
  `handoffFlowBlockCause`, `handoffFlowBlockReason` and `handoffFlowBlockLabel`
- the toast recipe `removedFromFlow` → `removedFromHandoffFlow`

A test that finds the page by its heading or the module by its switch name looks for "Handoff Flows".
