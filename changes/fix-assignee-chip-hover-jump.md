---
bump: patch
---
### `DetailCard` — a people chip no longer jumps between lines on hover (November 2026)

Editing, an Initiator or Assignee chip at the end of a line widened on hover to show its buttons, wrapped away
from the pointer, narrowed, came back and widened again, over and over. The chips' lines now break at rest as if
each chip were already wide, so hovering only ever widens a chip into room its line already has. A chip can start
a new line a little earlier than before.
