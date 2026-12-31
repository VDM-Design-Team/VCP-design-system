---
bump: minor
---
### `PlanningPage` / `FilterBar` — Planning gets live's filter row (December 2026)

Figma's `_Planning_Filter_Bar`, approved on VCP-design-system#572 (22 Dec 2026). Planning's filter row is now `FilterBar`, as on every other list: search, Reset Filters, Filters and View Cycles, then **Assignee, Initiator, Type, Urgency, Status and Domain**, labelled and hidden behind Filters to start.

- `PlanningPage` takes `filterBar` (`PlanningFilterBarProps`): the page sets the order and the labels, you pass the values, and `onViewCycles` draws View Cycles.
- `FilterBar` gains `type` ("All Types") and `domain` ("Select domain") fields and an `actions` slot for buttons after Filters.
- `FilterBar`'s priority placeholder follows its label: labelled "Urgency", it says "Select urgency", not "Select priority".
- Deprecated: `PlanningPage`'s `filters` and `PlanningFilters`. They still work and are removed in the next major release.
