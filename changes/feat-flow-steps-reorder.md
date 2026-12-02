---
bump: minor
---
### `FlowStepsEditor` — steps move by a grip, and the Last step can be removed (December 2026)

Design review of the 4.0.0 Steps card, 2 Dec 2026:

- **Every step but the first has a grip** at its left. Drag it onto another step, or focus it and press Space to pick the
  step up, ↑ / ↓ to move it, Space to drop it, Escape to put it back. The first step never moves and nothing goes above
  it; names follow the place, so a step moved to the end is the Last step. Each move is announced, and a keyboard move
  keeps focus on the grip and reaches `onChange` only when dropped. With one step after the first there is no grip.
- **The Last step has a ✕** too, once there are three steps or more: the step before it becomes the Last step, the
  change is announced ("… Content is the last step now."), and focus goes to the new Last step's ✕.
- `dragImageOfRow(event, row?)` takes the row to picture when only a grip inside it is draggable.
