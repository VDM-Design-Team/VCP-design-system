# NotificationItem *(component)*

One line in a list of notifications: who did what to which Added Value, when, and
whether it has been read.

Read off Figma's `Notification_Item` (`2428:4412`): Default, Hover and Focused,
each with and without a comment preview. The message is `_Message_Content`, its
fourteen kinds of event; `_Alert_Dot` is the unread dot and `_Mark_Read_Unread` the
hover button. Two more kinds, about flows, are not in Figma: they were designed on the
FigJam board (AV · 12 An AV’s life on a flow, approved 3 Dec 2026).

## Composed of

| Piece | Tier | Role here |
|---|---|---|
| `Avatar` | atom | The actor, 36 (`lg`), initials or a photo, with the avatar's white outline (`ring`) as Figma's `Profile_Initials` draws it |
| `Button` | atom | "Show more" / "Show less" on a long comment preview (`tertiary`, `sm`), and Reply / Save / Cancel in the composer |
| `Tooltip` | atom | Names the mark-read button after a half-second rest: "Mark as read" or "Mark as unread" |
| `EmojiReactionPicker` | component | The reactions row: thumbs-up, the palette and the pills |
| `MentionInput` | atom | The field a reply is written in, with @-mentions, and the `MentionTag` a posted reply draws |
| `Icon` | atom | The check-circle in the mark-read button |

## When to use

| Use | For |
|---|---|
| `NotificationItem` | A row in the notification popover, or in any list of events about Added Values |
| `Toast` | A transient message about something the user just did. A notification is a record that stays until read |
| The same `NotificationItem`, in a page-length list | A full inbox: the page the popover's footer link (`inboxHref`) goes to. The system has no inbox page of its own yet; build one from these rows |

## The sixteen kinds

**The component owns the sentence**, the way `StatusTag` owns status → tone, so no
call site writes "John moved … to the backlog" itself. Bold is the design's 700;
the subject is regular.

| `kind` | Reads as |
|---|---|
| `commented` | **John commented on** *Title*. |
| `mention` | **John mentioned you in a comment on** *Title*. |
| `moved` | **John moved** *Title* **to Status.** (`status`, required for this kind) |
| `pending` | **John submitted** *Title* **for approval. Pending.** |
| `accepted` | **John accepted** *Title*. |
| `updated` | **John made an update to** *Title*. |
| `rejected` | **John rejected** *Title*. |
| `rejected-feedback` | **John rejected** *Title* **with feedback.** |
| `assigned` | **John assigned you** *Title*. |
| `backlog` | **John moved** *Title* **to the backlog.** |
| `handoff` | **John handed off** *Title***. Ready for Review.** |
| `completed` | **John accepted & completed** *Title*. |
| `viewer` | **John added you as a viewer to** *Title*. |
| `reacted` | **John reacted to your comment on** *Title*. Pass the comment as `preview` and its `reactions`, so the row shows what was reacted to |
| `discarded` | **John discarded** *Title*. The row **never opens**: the Added Value has no page any more, so `href` and `onSelect` are ignored (AV · 02, decided 10 Nov 2026) |
| `flow-arrived` | **John handed off** *Title* **to Development, the next step of its flow. Pending.** (`domain`: where it went) |
| `flow-stopped` | **John rejected** *Title***, so its flow stopped at Development.** (`domain`: where it stopped) |

Every sentence ends in a full stop, the component adds it, so a one-sentence line and a two-sentence one end the same way.

Then the time, 12 regular `text.tertiary`, at the end of the same line. It follows the full stop, so its first letter is shown capitalised ("A few seconds ago") whatever the caller passes; the accessible name keeps the text as given. The text is
English; to localise, wrap the component and pass your own sentence, not edit call
sites.

### Who gets it

Which kinds notify whom is the product's rule (BESA in-app communication), not the component's:
the component only draws the row it is given. **No one is notified of a status change they caused
themselves.**

| `kind` | Sent to | Red dot | Prior status | Why |
|---|---|---|---|---|
| `pending` | Admin(s) | Yes | Draft | An Added Value in Pending is waiting to be accepted or rejected |
| `accepted` | Initiator(s) | Yes | Pending | Their Added Value is accepted and ready to be designed |
| `rejected` (from Pending) | Initiator(s) | Yes | Pending | Their pending Added Value was rejected. A reason is required; it shows as a banner at the top of the Added Value page or as a tooltip there |
| `moved` (In Progress, Design Review) | Initiator(s), Assignee(s) | No | Accepted → In Progress; In Progress → Design Review | The status moved. Design Review usually coincides with the Design Review meeting |
| `handoff` (Ready for Review) | Initiator(s), Assignee(s), Admin(s) | Yes | Design Review | Moved to Review: the Initiator(s) (who is not also an assignee) or an Admin can accept or reject. Assignees who did not cause the change are informed but cannot accept or reject |
| `completed` | Initiator(s), Assignee(s), Admin(s) | Yes, except Admin(s) | Review | Completed. It is copied over to the Dev domain |
| `rejected` (from Review) | Initiator(s), Assignee(s), Admin(s) | Yes, except Admin(s) | Review | Rejected; the reason shows as a banner on the Added Value page or a tooltip in the table |
| `backlog` | Initiator(s), Assignee(s), Admin(s); only Initiator(s) if it was in Draft or Pending | Yes, except Admin(s) | Any: Backlog can be applied at any point | Moved to the backlog |
| `assigned` | The user who was assigned | Yes | — | It was assigned to them and they should work on it |
| `commented` | Initiator(s), Assignee(s), anyone @mentioned, and anyone who has commented on it before | Yes | — | A comment was added to an Added Value they initiated, are assigned to, are mentioned on, or have commented on (decided 9 Nov 2026). The author is never told of their own comment |
| `mention` | Anyone mentioned | Yes | — | They were mentioned in a comment with @ |
| `viewer` | Anyone added as a viewer | Yes | — | They were added as a viewer |
| `reacted` | The comment's author | Yes | — | Someone reacted to their comment or reply (decided 9 Nov 2026). Not when they react to their own |
| `discarded` | Whoever had been told about it: the Admin(s) of a Pending one. Their earlier row turns into this one | Yes | Draft or Pending | The Added Value was discarded (AV · 02), so the earlier notification says so and no longer opens it |
| `flow-arrived` | Initiator(s) | Yes | The step's own stages, before Handoff | A step that isn't the flow's last was handed off: its AV is Completed and the System copied it to the next domain, Pending (decided 2 Dec 2026). The actor is whoever handed it off |
| `flow-stopped` | Initiator(s) | Yes | Pending | The next domain's Admin rejected its step, so the flow stopped there, on every AV on it; reopening resumes it. Nobody stops a flow on purpose (decided 3 Dec 2026) |

A **Project Manager** (VCP v2; decided 9 and 10 Dec 2026, Figma's Project Manager section, Note · 14)
gets an Admin's rows on the Added Values of the projects they manage, each only while the right
behind it is on (`PROJECT_MANAGER_RIGHTS`): `pending`, and the `discarded` it turns into, with
*Accept or reject pending AVs*; `handoff`, `completed` and `rejected` (from Review) with *Accept or
reject a handoff*; `backlog` with *Move to Backlog or Pending, reopen rejected AVs*. The last three have
no red dot, as for an Admin. On every other Added Value they are told only what a User is. What reaches
them as an initiator, an assignee, a viewer or in comments is theirs whatever the rights.

Both `rejected` rows use the same sentence for now. `updated` and `rejected-feedback` are not in that document.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `kind` | `NotificationKind` | required | Picks the sentence. The props are a union on `kind`: `moved` needs `status` |
| `actor` | `{ name, src? }` | required | Who did it. The avatar is decorative; the name is in the sentence |
| `subject` | `string` | required | The Added Value's title |
| `domain` | `string` | — | For `flow-arrived` (the domain it was handed off to) and `flow-stopped` (where the flow stopped). Pass it with those two: without it the sentence leaves the domain out ("…, so its flow stopped."). Optional in the types, so a list that passes any `NotificationKind` keeps compiling. Ignored on the other kinds |
| `status` | `string` | — | For `moved`: the status it moved to. **Required with `moved`**: leaving it off is a type error. It is typed `string \| undefined`, so a row built from data (`status={event.status}`) type-checks; if it is undefined at runtime the sentence ends at the title, with no "to …" and never a placeholder. Ignored on the other kinds. Any status label works: one of the ten shared statuses (`AVStatus`) or a step the Added Value's domain defines (Design Review, For QA, Confirmed prod …), which is the domain's data, so the type is `string` |
| `time` | `string` | required | Already formatted: "5 minutes ago" |
| `unread` | `boolean` | `false` | The dot, and "Unread:" in the row's name |
| `onToggleRead` | `() => void` | — | Renders the mark-read / mark-unread button. Omit for a list that cannot be marked |
| `href` | `string` | — | The whole row is a link |
| `onSelect` | `() => void` | — | The whole row is a button, when it does not navigate |
| `preview` | `string` | — | The comment, as the design's preview card |
| `previewActions` | `ReactNode` | — | Below the preview and its reply row: any other controls the caller owns |
| `reactions` | `EmojiReaction[]` | — | Under the preview, as `EmojiReactionPicker` takes them |
| `onToggleReaction` | `(emoji) => void` | — | A pill, or the thumbs-up button, was pressed |
| `onSelectEmoji` | `(emoji) => void` | — | An emoji was chosen from the palette |
| `reply` | `{ author, value }` | — | The one reply to the comment, when there is one. `value` is `MentionSegment[]` |
| `onReply` | `(value, ids) => void` | — | Turns replying on: renders "Reply" and the composer it opens. Receives who was mentioned |
| `onEditReply` | `(value, ids) => void` | — | Renders "Edit" on the reply; fires when the edit is saved |
| `onDeleteReply` | `() => void` | — | Renders "Delete" on the reply |
| `members` | `{ id, name }[]` | `[]` | Who can be mentioned in a reply |
| `currentUser` | `{ name, src? }` | the actor | Who is replying: the composer's avatar |
| `defaultReplyShown` | `boolean` | `false` | Show the reply from the start. It is hidden by default |
| `className`, `ref`, rest | | | On the root `<div>` |

## Tokens

Row `surface.elevated`; hover `neutral.outline.surface.hover`, focused
`neutral.outline.surface.pressed`; 16 padding, 16 between avatar and text. The
sentence is `body-sm-bold` for the bold runs and `body-sm-regular` for the subject,
`text.primary`; the time is `caption-md-regular` `text.tertiary`. The unread dot is
8, `surface.brand.strong` (Figma binds `text.brand.medium`, the same blue). The
trailing 40 box (pulled back 8 on every side, so the icon sits where a 24 box would put it) holds a 20 check-circle in `stroke.focused`, `text.brand.strong` on
hover (a darker blue in light, a lighter one in dark): **outlined** on an unread row (the mark-read button, which the dot dissolves
into on hover and on the button's focus) and **filled** on a read row (the mark-unread button, which
dissolves in on hover and focus; the box is empty at rest), as `_Mark_Read_Unread` draws
it. Every change in that box, and the row's fill, is a 200ms dissolve (none under
reduced motion). The preview is `surface.elevated` with a 1 `stroke.default` border, `radius.md`, 12 / 8 padding, `body-sm-regular`
`text.primary`, indented 52 on the left (past the avatar) and 24 on the right (past the
dot). While "Show more / less" follows, the text has no bottom padding, so the two sit
close; with no button the text keeps its 8.

## Accessibility

- **The whole row is one target**, a real `<a>` or `<button>` named from the
  sentence: "Unread: John commented on *Title*. a few seconds ago". The unread state
  is in the name as text, not only as a dot.
- **The comment preview is not part of that target.** A click on the comment card does **not** open the
  item: it is content to read and select. Only "Show more" / "Show less" and the controls in `previewActions` respond
  there, and they stay in the tab order after the row and its mark-read button. Around the card is still the row: the
  column under the avatar, the strip to its right and the gaps between the card and its controls open the item.
- **The mark-read button is a separate control**, named "Mark as read: *Title*" or "Mark as
  unread: *Title*" (so a list of them is not a list of identical names), reachable by Tab even when it is not visible. On an unread row it
  dissolves in where the dot was when the row is hovered or the button itself is
  focused; on a read row it dissolves in as the filled check. The right side is empty
  at rest on a read row. The row never shifts.
- **The dot only makes way for that button.** Focus on the row, on "Show more" or on a
  `previewActions` control leaves the dot where it is, and so does hover on a row
  with no `onToggleRead`: with no button to take its place, it never disappears into
  nothing.
- **The check and the dot clear 3:1 in both themes**, against the row at rest and against
  its hover and pressed fills (`stroke.focused` 6.18 / 5.64 / 5.01 in light, 6.33 / 4.48 /
  3.28 in dark; the dot is the same blue). Figma binds the check to `stroke.brand.medium`,
  which in dark is `#1a56db`: 2.37:1 on the row and 1.68:1 on its hover fill, so the icon
  all but vanished. `stroke.focused` is the lightest blue that holds in both themes; in
  light it is darker than Figma's default, which is the cost.
- **Focus** is the `stroke.focused` ring drawn inside the row, plus Figma's pressed
  fill. The fill alone (1.2:1 against the row) would not be a visible indicator.
- **The tooltip** (`Tooltip`, 500ms on hover, immediate on focus, opening to the left of the button) says the action in short: "Mark as read". It opens to the left because the button sits on the row's right edge, the popover on the screen's, and Tooltip does not flip; to the left it covers only its own row. The button's own name is longer (it adds the title), so the description is not a repeat.
- The mark-read target is 40, the system's touch minimum, with the 20 icon centred in it. On a
  touch screen there is no hover, so the button is invisible until focused but still tappable;
  the unread dot is what shows there.
- **The preview's** "Show more" is a real button with `aria-expanded` and
  `aria-controls`. It appears only when the comment really overflows three lines. Its focus
  ring is drawn inside it, because the preview card clips its overflow and the button sits on
  the card's bottom edge.
- Put items in a `<ul>` / `<li>`; the root is a `<div>` so it works in either.

## Reacting and replying

Under a comment preview, as Figma's `Notification_Popover_Comment_Reply` draws it:

| State | What shows |
|---|---|
| **No reply** | "↩ Reply" on the left; the reactions on the right |
| **Replying** | A composer in place of that row: the avatar, the field (with @-mentions), "Reply" and "Cancel" |
| **Replied, hidden** | "⌄ Show Reply" where "Reply" was, and the reactions. Hidden by default |
| **Replied, shown** | "⌃ Hide Reply", and the reply as a card with "Edit" and "Delete" under it |
| **Editing** | The composer, filled with the reply, with "Save" and "Cancel" |

There is **one reply** per comment. Sending a new reply starts it hidden; Cancel backs out
of either composer; Delete takes the reply away and brings "Reply" back. The reply and the
reactions are the caller's data, passed in; the component owns only which of these views is
showing, and reports what the user did (`onReply`, `onEditReply`, `onDeleteReply`,
`onToggleReaction`, `onSelectEmoji`).

The reply control, the composer and the reply card are **parts of this component, not
exported pieces**. They are drawn to the notification popover's own design (a 24 avatar and
a bordered card), which differs from the comment section's thread (a 32 avatar, a thread
line), so they are not called "comment" pieces: that would suggest the comments page can
use them. If that page is built and the designs converge, what they share can be pulled out
then, under a name that fits both. The field and the mention tag are the shared part, and
are `MentionInput`'s.

The reactions work as `EmojiReactionPicker` does: the thumbs-up toggles yours, the smiley
opens the palette, each pill toggles yours, and extras collapse into "+N".

"Show Reply" / "Hide Reply" carry `aria-expanded` and `aria-controls` for the reply card, and stay on one line.

**Focus never falls to the page.** Each step of the flow puts it on a control that is still there (the control that had it goes with the view):

| After | Focus goes to |
|---|---|
| **Reply** (sent) | "Show Reply" (the new reply starts hidden) |
| **Cancel** a new reply | "Reply", the control that opened the composer |
| **Save** an edit, or **Cancel** one | "Edit" |
| **Delete** | "Reply", which comes back in place of the reply |

The component waits for that control to be on screen (the reply is the caller's data, so it may arrive a render after `onReply`), then focuses it. The `ReplyFlow` and `CancelReply` stories assert `document.activeElement`.

## The comment preview

The preview sits above the row's link, so a click anywhere on the comment card does **not** open the item.
Only "Show more" / "Show less" and the reply controls respond. Everything else on the row is the target,
including the space around the card: the column under the avatar, the strip to its right, and the gaps
between the card, its Reply and reactions row, and `previewActions` (until 26 Nov 2026 those were dead).

While a panel is open from a row's comment (the emoji palette), that comment goes up a layer, so the panel opens
over the next row's comment and reactions rather than under them. Every row's comment is otherwise on the same
layer, and the later row would win.

## Don't

- **Don't write the sentence yourself.** Add a `kind` here, so every list says it
  the same way.
- **Don't carry unread by colour alone.** The dot is decoration; the name says it.
- **Don't nest your own link or button in the row.** The row is the target; the only
  controls inside it are the mark-read button, the reply and reaction controls under a
  preview, and anything you pass as `previewActions`.
- **Don't send a `moved` row without its `status`.** The types ask for it; without
  one the sentence stops at the title.
- **Don't send a flow row without its `domain`, or put the domain in `status`.** The
  flow kinds read `domain` only; `status` is the status a `moved` row went to.
