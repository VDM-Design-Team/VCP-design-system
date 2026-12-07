import * as React from 'react';
import { cn } from '../../lib/cn';
import { Avatar } from '../../atoms/avatar';
import { Button } from '../../atoms/button';
import { Icon } from '../../atoms/icon';
import { EmojiReactionPicker, type EmojiReaction } from '../emoji-reaction-picker';
import type { MentionMember, MentionSegment } from '../../atoms/mention-input';
import { Tooltip } from '../../atoms/tooltip';
import { ReplyCard, ReplyComposer, ReplyControl } from './NotificationReply';

/**
 * NotificationItem — one line in a list of notifications: who did what to which
 * Added Value, when, and whether it has been read.
 *
 * Read off Figma's `Notification_Item` (`2428:4412`): Default, Hover and Focused,
 * each with or without a comment preview. The message is Figma's
 * `_Message_Content`, fourteen kinds of event, plus two about flows that Figma
 * doesn't draw (`flow-arrived`, `flow-stopped`; FigJam AV · 12). The sentences are
 * **this component's** — the way `StatusTag` owns status → tone — so no call site
 * writes "John moved … to the backlog" itself, and the bold and regular runs are
 * the same everywhere.
 *
 * The whole row is the target: pass `href` and it is a link, or `onSelect` and it
 * is a button, and a click anywhere on it opens the item **except on the comment
 * preview**: the comment is content to read, select and expand, not part of the
 * target, so only "Show more" / "Show less" (and the caller's `previewActions`)
 * respond there. The unread dot is on the right until the row is hovered or the
 * mark-read button is focused, when it makes way for the design's mark-read /
 * mark-unread button; with no button (no `onToggleRead`) it stays. The comment
 * preview is the design's: three lines, then "Show more".
 *
 * **Reacting and replying** live under the preview, as the design's
 * `Notification_Popover_Comment_Reply` draws them. The row under the card holds
 * "Reply" (or, once there is a reply, "Show Reply" / "Hide Reply") on the left and the
 * reactions on the right, exactly as `EmojiReactionPicker` draws them. "Reply" swaps the
 * row for a composer; a posted reply is one card, hidden until shown, with Edit
 * and Delete under it; Edit puts the composer back, filled. There is **one reply** per
 * comment. The reply and the reactions are the caller's data and come in as props; the
 * component owns only which of those views is showing.
 *
 * Every class below resolves to a design token from the VCP Figma variables.
 * If you need a value that isn't here, add the token in `tokens/` first —
 * never hardcode a hex, px value, or arbitrary Tailwind class. ds-lint-ignore
 */
export type NotificationKind =
  | 'commented'
  | 'mention'
  | 'moved'
  | 'pending'
  | 'accepted'
  | 'updated'
  | 'rejected'
  | 'rejected-feedback'
  | 'assigned'
  | 'backlog'
  | 'handoff'
  | 'completed'
  | 'viewer'
  | 'reacted'
  | 'discarded'
  | 'flow-arrived'
  | 'flow-stopped';

/**
 * Kind → the sentence, in two parts: the `verb` that follows the actor's name
 * ("commented on"), and an optional `trail` after the subject ("to the
 * backlog"). Every sentence ends in a full stop, added here. The strings are the design's; localise by passing your own through a
 * wrapper, not by editing call sites.
 */
/* A sentence ends in one full stop: none is added after a subject or a status that already
   ends in its own (a title "Is this ready?" reads "… Is this ready? A few seconds ago"). */
const endSentence = (text: string) => (/[.!?…]$/.test(text) ? text : `${text}.`);

const NOTIFICATION_PHRASES: Record<
  NotificationKind,
  { verb: string; trail?: (event: { status?: string; domain?: string }) => string | undefined }
> = {
  commented: { verb: 'commented on' },
  mention: { verb: 'mentioned you in a comment on' },
  /* With no status the sentence stops at the subject. The types ask for one, but
     a placeholder ("to [Status]") must never reach a user. */
  moved: { verb: 'moved', trail: ({ status }) => (status ? `to ${status}` : undefined) },
  pending: { verb: 'submitted', trail: () => 'for approval. Pending' },
  accepted: { verb: 'accepted' },
  updated: { verb: 'made an update to' },
  rejected: { verb: 'rejected' },
  'rejected-feedback': { verb: 'rejected', trail: () => 'with feedback' },
  assigned: { verb: 'assigned you' },
  backlog: { verb: 'moved', trail: () => 'to the backlog' },
  handoff: { verb: 'handed off', trail: () => '. Ready for Review' },
  completed: { verb: 'accepted & completed' },
  viewer: { verb: 'added you as a viewer to' },
  /* Decided 9 Nov 2026: the author hears of a reaction to their comment. The comment, with its reactions, is the preview. */
  reacted: { verb: 'reacted to your comment on' },
  /* The Added Value was thrown away (AV · 02): it has no page any more, so the row never opens. */
  discarded: { verb: 'discarded' },
  /* A step that isn't the flow's last was handed off: the System copied the AV to the next domain, Pending. Like
     `moved`, a missing domain leaves the sentence shorter, never a placeholder. */
  'flow-arrived': {
    verb: 'handed off',
    trail: ({ domain }) => (domain ? `to ${domain}, the next step of its flow. Pending` : '. The next step of its flow is Pending'),
  },
  /* The next domain's Admin rejected its step, so the flow stopped there. */
  'flow-stopped': { verb: 'rejected', trail: ({ domain }) => (domain ? `, so its flow stopped at ${domain}` : ', so its flow stopped') },
};

export interface NotificationActor {
  name: string;
  /** Photo. Without it the avatar draws initials. */
  src?: string;
}

/**
 * What happened: `kind` picks the sentence, and `moved` must also say where to.
 * Leaving `status` off a `moved` row is a type error. It is typed
 * `string | undefined` rather than `string` so a row built from data
 * (`status={event.status}`) still type-checks; an undefined status leaves the
 * "to …" off at runtime.
 *
 * The flow kinds (decided 3 Dec 2026, FigJam AV · 12) name a `domain`. It is
 * optional in the types, so a list that passes any `NotificationKind` keeps
 * compiling; pass it, or the sentence leaves the domain out.
 */
type NotificationEvent =
  | {
      /** What happened. Picks the sentence. */
      kind: Exclude<NotificationKind, 'moved'>;
      /** Only `moved` uses it; ignored here. */
      status?: string;
      /** `flow-arrived`: the domain it was handed off to. `flow-stopped`: where the flow stopped. Ignored on the other kinds. */
      domain?: string;
    }
  | {
      /** What happened. Picks the sentence. */
      kind: 'moved';
      /** The status it moved to ("to Confirmed prod"). Required for `moved`. */
      status: string | undefined;
      /** Only the flow kinds use it; ignored here. */
      domain?: string;
    };

export interface NotificationItemBaseProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children' | 'onSelect'> {
  /** Who did it. */
  actor: NotificationActor;
  /** The Added Value it happened to — its title. */
  subject: string;
  /** When, already formatted: "5 minutes ago". */
  time: string;
  /** Not yet read. Draws the dot and names the row "Unread". */
  unread?: boolean;
  /**
   * Renders the mark-read / mark-unread button and fires when it is pressed. Omit
   * it for a list that cannot be marked.
   */
  onToggleRead?: () => void;
  /** Makes the whole row a link. */
  href?: string;
  /** Makes the whole row a button, when it does not navigate. */
  onSelect?: () => void;
  /** The comment, when the event is about one. Drawn as the design's preview card. */
  preview?: string;
  /** Below the preview and its reply row: any other controls the caller owns. */
  previewActions?: React.ReactNode;
  /** Reactions under the preview, as `EmojiReactionPicker` takes them. */
  reactions?: readonly EmojiReaction[];
  /** A reaction pill or the thumbs-up button was pressed. */
  onToggleReaction?: (emoji: string) => void;
  /** An emoji was chosen from the palette. */
  onSelectEmoji?: (emoji: string) => void;
  /** The one reply to the comment, when there is one. */
  reply?: NotificationReply;
  /**
   * Turns replying on: renders "Reply" under the preview, and the composer it opens.
   * Fires with the words and the ids of everyone mentioned.
   */
  onReply?: (value: MentionSegment[], mentionedIds: string[]) => void;
  /** Renders "Edit" on the reply, and fires when the edit is saved. */
  onEditReply?: (value: MentionSegment[], mentionedIds: string[]) => void;
  /** Renders "Delete" on the reply, and fires when it is pressed. */
  onDeleteReply?: () => void;
  /** Who can be mentioned in a reply. */
  members?: readonly MentionMember[];
  /** Who is replying: the composer's avatar. */
  currentUser?: NotificationActor;
  /** Show the reply from the start. It is hidden by default, as the design draws it. */
  defaultReplyShown?: boolean;
}

/** The one reply to a comment. */
export interface NotificationReply {
  author: NotificationActor;
  value: readonly MentionSegment[];
}

export type NotificationItemProps = NotificationItemBaseProps & NotificationEvent;

export const NotificationItem = React.forwardRef<HTMLDivElement, NotificationItemProps>(
  function NotificationItem(
    {
      className,
      kind,
      actor,
      subject,
      status,
      domain,
      time,
      unread = false,
      onToggleRead,
      href,
      onSelect,
      preview,
      previewActions,
      reactions,
      onToggleReaction,
      onSelectEmoji,
      reply,
      onReply,
      onEditReply,
      onDeleteReply,
      members = [],
      currentUser,
      defaultReplyShown = false,
      ...props
    },
    ref,
  ) {
    /* Which view of the reply flow is showing. The data is the caller's; this is only
       the screen: the row, the composer for a new reply, or the composer for an edit. */
    const [mode, setMode] = React.useState<'idle' | 'replying' | 'editing'>('idle');
    const [replyShown, setReplyShown] = React.useState(defaultReplyShown);
    const replyId = React.useId();
    /* Focus must never fall to the page when the control that had it goes (CLAUDE.md: "Never drop focus"). Each step of the reply flow says which control focus belongs on next; the effect below
       puts it there as soon as that control is on screen (the reply's data comes from the caller, so it may arrive a render later). */
    const replyButton = React.useRef<HTMLButtonElement>(null);
    const showButton = React.useRef<HTMLButtonElement>(null);
    const editButton = React.useRef<HTMLButtonElement>(null);
    const focusNext = React.useRef<'reply' | 'show' | 'edit' | null>(null);
    React.useEffect(() => {
      const target = focusNext.current;
      if (!target) return;
      const el = { reply: replyButton, show: showButton, edit: editButton }[target].current;
      if (!el) return;
      focusNext.current = null;
      el.focus();
    }, [mode, reply, replyShown]);
    const hasReactions = Boolean(reactions || onToggleReaction || onSelectEmoji);
    const composerUser = currentUser ?? actor;

    const phrase = NOTIFICATION_PHRASES[kind];
    const trail = phrase.trail?.({ status, domain });
    const markLabel = `${unread ? 'Mark as read' : 'Mark as unread'}: ${subject}`;
    /* A discarded Added Value has no page: its row stays, says so, and opens nothing, whatever is passed. */
    const opens = kind !== 'discarded';
    const interactive = opens && Boolean(href || onSelect);

    /* The spaces are text nodes of their own: a space at the start of an inline
       `<span>` is dropped when the accessible name is computed, which ran the
       words together ("John Kestrel commented onChange the notification"). */
    const message = (
      <>
        {unread && <span className="sr-only">Unread: </span>}
        <span className="text-body-sm-bold">{`${actor.name} ${phrase.verb}`}</span>{' '}
        <span className="text-body-sm-regular">{trail ? subject : endSentence(subject)}</span>
        {trail && (
          <>
            {!/^[.,]/.test(trail) && ' '}
            <span className="text-body-sm-bold">{endSentence(trail)}</span>
          </>
        )}{' '}
        {/* Capitalised for display: it follows the sentence's full stop, so it starts a
            sentence of its own. `first-letter` needs a block-level box. */}
        <span className="inline-block text-caption-md-regular text-text-tertiary first-letter:uppercase">
          {time}
        </span>
      </>
    );

    /* The stretched element: an empty `::after` covers the row, so the whole row
       is the target while the buttons inside it stay separately reachable above. */
    const stretch = cn(
      'min-w-0 flex-1 text-left text-body-sm-regular text-text-primary outline-none',
      'after:absolute after:inset-0',
      'focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-stroke-focused',
    );

    return (
      <div
        ref={ref}
        data-unread={unread || undefined}
        className={cn(
          /* A named group, so an outer `group` (a list row, a card) cannot drive
             the dot and the mark-read button. */
          'group/notification relative flex flex-col gap-2 bg-surface-elevated p-4 font-sans',
          'transition-colors duration-200 ease-out motion-reduce:transition-none',
          interactive && [
            'hover:bg-neutral-outline-surface-hover',
            /* Figma's focused row: the pressed surface. The ring above is what
               makes focus visible; this is the fill that goes with it. */
            'has-[[data-main]:focus-visible]:bg-neutral-outline-surface-pressed',
          ],
          className,
        )}
        {...props}
      >
        <div className="flex items-center gap-4">
          {/* `ring` is the avatar's white outline (a `surface.elevated` ring), as Figma's
              `Profile_Initials` draws its white stroke. */}
          <Avatar name={actor.name} src={actor.src} size="lg" ring className="shrink-0" />
          {href && opens ? (
            <a data-main href={href} className={stretch}>
              {message}
            </a>
          ) : onSelect && opens ? (
            <button data-main type="button" onClick={onSelect} className={stretch}>
              {message}
            </button>
          ) : (
            <p className="min-w-0 flex-1 text-body-sm-regular text-text-primary">{message}</p>
          )}

          {/* The trailing slot: one 40 box, so the click area is a comfortable
              target, pulled back by 8 on every side (`-m-2`) so the text and the
              icon sit where a 24 box would put them. The dot and the check share
              the box's centre, so they swap in place. Unread: the dot at rest,
              which dissolves into an outlined check-circle (mark as read) when the
              row is hovered or the button focused. Read: empty at rest; a filled
              check-circle (mark as unread) dissolves in. Every change is a
              dissolve, not a jump. With no `onToggleRead` the dot just stays. */}
          <span className="relative -m-2 flex size-10 shrink-0 items-center justify-center">
            {unread && (
              <span
                aria-hidden="true"
                data-unread-dot
                className={cn(
                  'size-2 rounded-full bg-surface-brand-strong',
                  'transition-opacity duration-200 ease-out motion-reduce:transition-none',
                  /* It only makes way for the mark-read button, so it only goes when
                     there is one, and only for that button's focus: focus on the row
                     or on "Show more" leaves it, as nothing takes its place. */
                  onToggleRead &&
                    'group-hover/notification:opacity-0 group-has-[[data-read-mark]:focus-visible]/notification:opacity-0',
                )}
              />
            )}
            {onToggleRead && (
              /* After a half-second rest, the design's tooltip names the action.
                 The wrapper fills the box, over the dot, so the button inside
                 keeps the box's whole area. It opens to the left: the button sits on
                 the row's right edge (and the popover the rows live in on the
                 screen's), and Tooltip does not flip, so a bubble centred above it
                 could run off the screen; to the left it covers only its own row,
                 not the row or the header above. */
              <Tooltip
                content={unread ? 'Mark as read' : 'Mark as unread'}
                /* The button's name ("Mark as read: …") already says it. */
                describe={false}
                openDelay={500}
                placement="left"
                className="absolute inset-0 z-10 flex"
              >
                <button
                  data-read-mark
                  type="button"
                  onClick={onToggleRead}
                  aria-label={markLabel}
                  className={cn(
                    'flex size-full items-center justify-center rounded-pill',
                    'text-stroke-focused hover:text-text-brand-strong',
                    'opacity-0 group-hover/notification:opacity-100 focus-visible:opacity-100',
                    'transition-[opacity,color] duration-200 ease-out motion-reduce:transition-none',
                    'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-stroke-focused',
                  )}
                >
                  <Icon name={unread ? 'check-circle' : 'check-circle-fill'} size="md" />
                </button>
              </Tooltip>
            )}
          </span>
        </div>

        {preview && (
          /* Lifted above the row's stretched target (`z-10`), so a click on the comment does
             not open the item: the comment can be read and its text selected, and only "Show
             more", the reply controls and the caller's `previewActions` respond. Only those
             take the pointer (`*:pointer-events-auto`, and again a level down, where `!` beats
             the parent's `*:`): the column under the avatar, the strip to the right and the
             gaps between them fall through to the row, so a click there opens it, as a click
             on the line above does.
             Every row's comment is lifted the same, so a later row's comment would paint over a
             panel opened from this one (the emoji palette ran under the next comment and its
             reactions). While something in it is open (`aria-expanded`), this one goes up a
             step, above the rest. "Show less" and "Hide Reply" lift it too, which changes nothing. */
          <div className="pointer-events-none relative z-10 flex flex-col gap-3 pr-6 pl-13 *:pointer-events-auto has-[[aria-expanded=true]]:z-20">
            <div className="pointer-events-none! flex flex-col gap-1 *:pointer-events-auto">
              <CommentPreview text={preview} />

              {/* The row under the card. Gone while a composer is open, as the
                  design draws the Replying and Editing states. */}
              {mode === 'idle' && (onReply || reply || hasReactions) && (
                <div className="pointer-events-none! flex items-center justify-between gap-4 *:pointer-events-auto">
                  {reply ? (
                    <ReplyControl
                      ref={showButton}
                      kind={replyShown ? 'hide' : 'show'}
                      label={replyShown ? 'Hide Reply' : 'Show Reply'}
                      aria-expanded={replyShown}
                      aria-controls={replyId}
                      onClick={() => setReplyShown((shown) => !shown)}
                    />
                  ) : onReply ? (
                    <ReplyControl ref={replyButton} kind="reply" label="Reply" onClick={() => setMode('replying')} />
                  ) : (
                    <span />
                  )}
                  {hasReactions && (
                    <EmojiReactionPicker
                      className="shrink-0"
                      reactions={reactions}
                      onToggle={onToggleReaction}
                      onSelect={onSelectEmoji}
                    />
                  )}
                </div>
              )}
            </div>

            {mode === 'replying' && onReply && (
              <ReplyComposer
                autoFocus
                user={composerUser}
                members={members}
                submitLabel="Reply"
                onSubmit={(value, ids) => {
                  onReply(value, ids);
                  /* A new reply starts hidden, as the design draws it; focus goes to "Show Reply". */
                  focusNext.current = 'show';
                  setReplyShown(false);
                  setMode('idle');
                }}
                onCancel={() => {
                  focusNext.current = 'reply';
                  setMode('idle');
                }}
              />
            )}

            {reply && mode === 'editing' && (
              <ReplyComposer
                autoFocus
                user={reply.author}
                members={members}
                submitLabel="Save"
                defaultValue={reply.value}
                onSubmit={(value, ids) => {
                  onEditReply?.(value, ids);
                  focusNext.current = 'edit';
                  setMode('idle');
                }}
                onCancel={() => {
                  focusNext.current = 'edit';
                  setMode('idle');
                }}
              />
            )}

            {reply && replyShown && mode !== 'editing' && (
              <ReplyCard
                id={replyId}
                author={reply.author}
                value={reply.value}
                actions={
                  <>
                    {onEditReply && (
                      <ReplyControl ref={editButton} kind="edit" label="Edit" onClick={() => setMode('editing')} />
                    )}
                    {onDeleteReply && (
                      <ReplyControl
                        kind="delete"
                        label="Delete"
                        onClick={() => {
                          onDeleteReply();
                          /* The reply, its card and this button go; "Reply" is what is left to land on. */
                          focusNext.current = 'reply';
                          setReplyShown(false);
                        }}
                      />
                    )}
                  </>
                }
              />
            )}

            {previewActions}
          </div>
        )}
      </div>
    );
  },
);
NotificationItem.displayName = 'NotificationItem';

/**
 * The design's comment preview: the comment in a bordered card, three lines of it,
 * and "Show more" when there is more. `Show less` puts it back. Whether there is
 * more is measured, not guessed from the string, so a wide card and a narrow one
 * each decide for themselves.
 */
function CommentPreview({ text }: { text: string }) {
  const id = React.useId();
  const textRef = React.useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = React.useState(false);
  const [overflowing, setOverflowing] = React.useState(false);
  const hasToggle = overflowing || expanded;

  React.useLayoutEffect(() => {
    const el = textRef.current;
    if (!el || expanded) return;
    const measure = () => setOverflowing(el.scrollHeight > el.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [text, expanded]);

  return (
    <div className="flex flex-col overflow-hidden rounded-md border border-stroke-default bg-surface-elevated">
      {/* No bottom padding while "Show more / less" follows, so the text and the
          button sit close; with no button the text keeps its 8. */}
      <div className={cn('relative px-3 pt-2', hasToggle ? 'pb-0' : 'pb-2')}>
        <p
          id={id}
          ref={textRef}
          className={cn(
            'text-body-sm-regular text-text-primary',
            !expanded && 'line-clamp-3',
          )}
        >
          {text}
        </p>
        {overflowing && !expanded && (
          /* A fade over the last line, so the cut reads as "there is more". */
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-linear-to-t from-surface-elevated to-transparent"
          />
        )}
      </div>
      {hasToggle && (
        <div className="flex justify-center">
          <Button
            variant="tertiary"
            size="sm"
            /* The focus ring is drawn inside the button: the card clips its overflow and the
               button sits on its bottom edge, so a ring outside showed only its two sides. */
            className="focus-visible:-outline-offset-2"
            aria-expanded={expanded}
            aria-controls={id}
            onClick={() => setExpanded((open) => !open)}
          >
            {expanded ? 'Show less' : 'Show more'}
          </Button>
        </div>
      )}
    </div>
  );
}
