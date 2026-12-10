---
bump: minor
---
### `BulkActionConfirmModal` — a Project Manager's bulk Accept line (December 2026)

Bulk Accept's line for the Added Values that go onto their initiator's flow ends "To change a flow, or keep one in Development, accept that
Added Value on its own." A Project Manager without *Choose or change an AV's Handoff Flow* can't do that: accepted alone, the AV asks them
nothing about its flow either. `proposedFlows` takes `canChange`; with `false` the line says only where they go, "2 go onto the flow their
initiator chose." (decided 10 Dec 2026, Figma's Project Manager section, Note · 11). Pass it from `PROJECT_MANAGER_AV_RIGHTS.page.flow`,
whose note now says so. Default `true`: nothing changes for anyone else.
