---
bump: minor
---
### `FlowJourney` — a flow that stopped (December 2026)

V2 Flows (AV · 11, VCP-14289), from the AV lifecycle on the VCP-UX board: a domain's Admin can reject the visit the flow
sends them, and the flow then goes no further.

- **`flowStatus="stopped"`** (new), with `activeId` naming the visit where it stopped: "Flow stopped at Quality
  Assurance, step 3 of 4." with a critical icon; that visit is labelled **"Stopped here"** (filled critical tag, critical
  marker) instead of "Now here"; the visits after it say **"Not reached"**, not "Not reached yet".
- **Seen from an earlier visit whose part was done**: "Development’s part is completed. The flow stopped at Quality
  Assurance."
- Like `completed`, it comes from the flow's own record, never from a Rejected visit (which can be reopened).
- Docs: the Tokens table in `docs/flow-journey.md` is whole again (a note had split it in two).
