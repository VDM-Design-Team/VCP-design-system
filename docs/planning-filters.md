# PlanningFilters

> **Deprecated (December 2026).** Planning's filter row is `FilterBar` now: pass `PlanningPage`'s `filterBar` (Assignee, Initiator, Type, Urgency, Status, Domain, as Figma's `_Planning_Filter_Bar` draws it, approved on VCP-design-system#572). This piece stays until a major release removes it. See `docs/planning-page.md`.

The row above the Planning list: a search box, a status filter, a priority filter, Reset, and the View Cycles button.
Built to Figma's `_Planning_Filters` (`4617:56260`) and the Planning Page frame.

It is **only what that page needs**. The library's Filters page draws a much larger bar (tags, a period, user filters, a
Filters toggle, a mobile layout); that is a separate piece, `FilterBar`, and none of it is here.

## Composed of

| Piece | Tier |
|---|---|
| `Button` | atom |
| `Icon` | sub-atomic |
| `Input` | atom |
| `SearchSelect` | component |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `PlanningFilters` | Above the Planning list (`PlanningTable`) |
| `FilterBar` (to build) | A page with tags, a period, users and a collapsible panel |
| `SearchSelect` | A single dropdown in a form |

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `value` | `{ search, status, priority }` | required | Strings; `''` is none. The bar holds no state |
| `onChange` | `(value) => void` | required | The next value, on every keystroke and pick. Debounce the search on your side if the list is on a server |
| `statusOptions` | `(string \| { value, label, group? })[]` | required | The domain's steps — Product and Development differ |
| `priorityOptions` | same | Low, Normal, High, Urgent | |
| `onReset` | `() => void` | required | The page clears its filters |
| `onViewCycle` | `() => void` | — | Omit it and the button is not drawn. What it opens is the page's |
| `statusPlaceholder` / `priorityPlaceholder` / `searchPlaceholder` | `string` | "Select status" / "Select priority" / "Search by title or ID" | A picker says *Select*, a search box says *Search* |
| `resetLabel` / `viewCycleLabel` | `string` | "Reset Filters" / "View Cycles" | |

## Layout

Search on the left (up to 300 wide), then the status (160) and priority (176) selects, Reset (a ghost button) and View Cycles (primary,
with the calendar glyph) on the right. The row wraps on a narrow screen rather than overflowing.

## Accessibility

- The selects use the neutral resting edge (`edge="neutral"`, about 2.6:1 on white), the same deliberate exception as `FilterBar`'s fields: a row of filters is quieter beside a table, each is also identified by its chevron and label, and focus and error edges are unchanged. Fields in a form keep the full edge.

- A `role="search"` region named "Filter the planning list"; the search is a real `type="search"` field named by its placeholder text.
- The two selects are `SearchSelect`s (keyboard, listbox, announcements — see docs/search-select.md), named "Status" and "Priority". They read **regular** weight (`emphasis="regular"`), as every filter does: a chosen value in a form is medium, but a row of filters sits quietly.
- The priority placeholder reads "Select priority", the system's wording for a picker. Figma's frame says "Search priority", though
  the dropdown is a short pick list with no search box — a copy slip, not a design choice.

## Don't

- **Don't put tags, a date period or user filters here.** That is `FilterBar`.
- **Don't filter inside the bar.** It reports the value; the page (or the server) filters the list.
