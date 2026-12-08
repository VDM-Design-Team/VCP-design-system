---
bump: minor
---
### `HandoffFlowEditorModal`, `HandoffFlowStepsEditor` — an Admin's flow starts in their domain; Customize keeps its heading (December 2026)

The lead's calls, 8 December 2026 (Figma, *Handoff Flows* page, section 2346:4771; FigJam Admin · 05):

- **An Admin's flow starts in their own domain.** In Add Flow and Duplicate, the Start step is set, not chosen: a
  locked field with the domain, "Your domain" and a lock, and the Steps card says "It starts in Development, your
  domain. A domain can come back later, never twice in a row." Duplicating another domain's flow puts the Admin's
  domain first. Editing keeps the Start step that was saved. A Super Admin still chooses every step.
- The Admin's line "This flow will be created only in Development." is gone: the locked Start step says it.
- **Customize keeps only its heading**, "Stages in Development at this step", and the boxes. The "Untick a stage…" line,
  the "Completed always stays" line (still heard by a screen reader on Completed's box) and the route under the boxes
  are gone. Closed, a step that leaves stages out still says "2 stages left out:" and what it keeps.
- The hint "You can customize the steps in Development, your domain." shows once a step that can't be customized is
  there, not before.

New: `HandoffFlowStepsEditor`'s `lockedStart` (`{ note?: string }`). Nothing is renamed or removed.
