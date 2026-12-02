---
bump: minor
---
### `FlowJourney` — where an AV on a flow stands, for the V2 Flows feature (December 2026)

The fourth part of **Flows** (AV VCP-14289): the journey on the AV page.

- **`FlowJourney`** (component): every visit of the AV's flow in order, each with its own status, assignee, dates and
  points, and the flow's progress above them ("In progress: now at Development, step 2 of 4"). The visit you are viewing
  and the visit the flow is at are labelled apart; when your domain's part is done and the flow carries on, it says so.
  "Flow completed" shows only when the flow's own record says so, never worked out from the visits. A domain that comes
  back is its own visit; a visit not reached yet says so; a missing value says "Not set", never 0. Loading and a failed
  load have their own states.
- **`AVPage`** takes an optional **`journey`** (`FlowJourneyProps`): when reading, the Flow card under the detail card.
