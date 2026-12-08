import * as React from 'react';
import { cn } from '../../lib/cn';
import { CommentComposer } from '../../components/comment-composer';
import { CommentReplyThread } from '../../components/comment-reply-thread';
import { CommentSortChip, type CommentSort } from '../../components/comment-sort-chip';
import { EmojiReactionPicker, type EmojiReaction } from '../../components/emoji-reaction-picker';
import type { MentionMember, MentionSegment } from '../../atoms/mention-input';

/**
 * CommentSection — a whole comment list, the way an Added Value page has one: the
 * "Comments" title with the sort switch, the box to write a new comment, and under it
 * every comment with its replies, each with the things you can do to it.
 *
 * **This is the piece to reach for.** `CommentComposer`, `CommentReply`,
 * `CommentReplyThread`, `CommentActions` and the rest are its building blocks, and
 * they are all exported, but putting them together by hand means keeping track of
 * which replies are open, which comment is being replied to and which is being edited,
 * and getting the thread lines and the author-only buttons right. This does all of that.
 * You give it **the comments as data** and **what to do when someone adds, replies,
 * edits, deletes or reacts**; it draws the thread and holds the rest.
 *
 * **What it holds for you** (the screen state, never your data):
 * which threads are open, which comment has a reply box open, which is being edited,
 * and (unless you control it) the sort order. At most one reply or edit box is open at
 * a time, and a reply, once sent, opens its thread so it is seen.
 *
 * **What it works out for you:** Edit and Delete appear only on the current user's own
 * comments (`author.id === currentUser.id`); a thread's reply count and toggle follow
 * its replies; the thread line follows the replies; and top-level comments sort by
 * `createdAt` when it is given, and replies read oldest first, as a conversation does (by
 * `createdAt` when every reply has it, otherwise in the order you give them).
 *
 * **What stays yours:** the data, the sorting of anything you page in from a server,
 * and confirming a delete (`onDelete` just says "delete this"; ask first if you need to).
 * Every handler may be async: the box waits, shows its spinner, and **keeps what was
 * typed if the promise rejects**, so report the failure in your own handler.
 *
 * Every class below resolves to a design token from the VCP Figma variables.
 * If you need a value that isn't here, add the token in `tokens/` first —
 * never hardcode a hex, px value, or arbitrary Tailwind class. ds-lint-ignore
 */
export interface CommentData {
  /** Stable and unique across the whole list, replies included. */
  id: string;
  /** Who wrote it. `id` is compared with `currentUser.id` to decide who may edit and delete. */
  author: { id: string; name: string; src?: string };
  /** When, as it should read: "an hour ago". */
  time: string;
  /** The exact time, ISO. Used for the `<time>` element and, if every top-level comment has one, for sorting. */
  createdAt?: string;
  /** What it says: the segments `MentionInput` writes. */
  body: readonly MentionSegment[];
  /** The reaction counts, as `EmojiReactionPicker` takes them. */
  reactions?: readonly EmojiReaction[];
  /** Its replies. They read oldest first: by `createdAt` when every one has it, otherwise as you give them. A reply can have replies of its own. */
  replies?: readonly CommentData[];
}

export interface CommentSectionProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'children' | 'title' | 'onChange'> {
  /** Who is looking: drives the avatar by the new-comment box and which comments they may edit and delete. */
  currentUser: { id: string; name: string; src?: string };
  /** Who can be mentioned. */
  members: readonly MentionMember[];
  /** The comments, as a tree. */
  comments: readonly CommentData[];

  /** Someone sent a new, top-level comment. */
  onAddComment?: (body: MentionSegment[]) => void | Promise<void>;
  /** Someone replied to the comment `parentId`. */
  onReply?: (parentId: string, body: MentionSegment[]) => void | Promise<void>;
  /** The author saved an edit to the comment `id`. Giving this shows Edit on their comments. */
  onEdit?: (id: string, body: MentionSegment[]) => void | Promise<void>;
  /** The author asked to delete the comment `id`. Giving this shows Delete on their comments. It does not confirm. */
  onDelete?: (id: string) => void;
  /** Someone picked or toggled an emoji on the comment `id`. Giving this shows the reaction buttons. */
  onReact?: (id: string, emoji: string) => void;
  /** What Copy Link copies for the comment `id`. Giving this shows Copy Link. */
  getLink?: (id: string) => string;
  /**
   * The comments can be read, not added to: no box to write in, and no Reply, Edit, Delete or reactions, whatever
   * handlers are given. Copy Link and the sort stay. For a page the person may only look at: a Super Admin in an inactive
   * domain (decided 8 Dec 2026, Figma 12c).
   */
  readOnly?: boolean;

  /** The text above the box. Default "Comments". */
  title?: string;
  /** The heading level of the title: 2 (default), 3 or 4. */
  headingLevel?: 2 | 3 | 4;
  /** The sort order, controlled. Leave it off and the section holds it. */
  sort?: CommentSort;
  /** The sort order the section starts in. Default `newest`. */
  defaultSort?: CommentSort;
  /** The order changed. */
  onSortChange?: (sort: CommentSort) => void;
  /** Whether threads start open. Default `false` (collapsed, "Show N Replies"). */
  defaultRepliesOpen?: boolean;
  /** What shows under the box when there are no comments. Nothing, by default. */
  emptyState?: React.ReactNode;
  /**
   * The comment to land on, by id: what a notification or a copied link points at. The threads it sits in open, it
   * scrolls to the middle of the screen, takes focus, and is tinted for two seconds, then the tint fades. Each new id
   * lands again; the same one does not.
   */
  highlightId?: string;
}

/* How long a landed-on comment keeps its tint before it fades (the fade itself is `CommentReply`'s second). */
const HIGHLIGHT_MS = 2000;

/* The ids of the comments `id` is a reply to, outermost first; `null` when it is not in the list. */
const pathTo = (list: readonly CommentData[], id: string, trail: string[] = []): string[] | null => {
  for (const c of list) {
    if (c.id === id) return trail;
    const found = c.replies ? pathTo(c.replies, id, [...trail, c.id]) : null;
    if (found) return found;
  }
  return null;
};

const byTime = (order: CommentSort) => (a: CommentData, b: CommentData) => {
  const x = Date.parse(a.createdAt ?? '');
  const y = Date.parse(b.createdAt ?? '');
  return order === 'newest' ? y - x : x - y;
};

export const CommentSection = React.forwardRef<HTMLElement, CommentSectionProps>(
  (
    {
      className,
      currentUser,
      members,
      comments,
      onAddComment,
      onReply: replyHandler,
      onEdit: editHandler,
      onDelete: deleteHandler,
      onReact: reactHandler,
      getLink,
      readOnly = false,
      title = 'Comments',
      headingLevel = 2,
      sort,
      defaultSort = 'newest',
      onSortChange,
      defaultRepliesOpen = false,
      emptyState,
      highlightId,
      ...props
    },
    ref,
  ) => {
    /* Read-only drops every way to add or change a comment, so no page has to strip the handlers one by one. */
    const onReply = readOnly ? undefined : replyHandler;
    const onEdit = readOnly ? undefined : editHandler;
    const onDelete = readOnly ? undefined : deleteHandler;
    const onReact = readOnly ? undefined : reactHandler;
    const headingId = React.useId();
    const [ownSort, setOwnSort] = React.useState<CommentSort>(defaultSort);
    const order = sort ?? ownSort;
    const [open, setOpen] = React.useState<Record<string, boolean>>({});
    const [replyingTo, setReplyingTo] = React.useState<string | null>(null);
    const [editing, setEditing] = React.useState<string | null>(null);

    /* A deleted comment takes the focus with it. Once it has gone from the list, the focus goes
       to the comment that took its place: the next one, else the one before, else the one it
       replied to, else the new-comment box. It waits for the comment to go, so a delete the page
       confirms first, or one that is cancelled, is left alone. */
    const root = React.useRef<HTMLElement | null>(null);
    const afterDelete = React.useRef<{ gone: string; next: string | null } | null>(null);
    React.useEffect(() => {
      const pending = afterDelete.current;
      const section = root.current;
      if (!pending || !section || section.querySelector(`[data-comment-id="${pending.gone}"]`)) return;
      afterDelete.current = null;
      if (document.activeElement && document.activeElement !== document.body) return;
      const target = pending.next ? section.querySelector<HTMLElement>(`[data-comment-id="${pending.next}"]`) : null;
      (target ?? section.querySelector<HTMLElement>('[role="textbox"]'))?.focus();
    }, [comments]);

    /* Landing on `highlightId`. Opening the threads it sits in takes a render, and the comments may arrive after the
       id, so the scroll waits (in `landing`) until the comment is on the page. */
    const [highlighted, setHighlighted] = React.useState<string | null>(null);
    const landing = React.useRef<string | null>(null);
    React.useEffect(() => {
      landing.current = highlightId ?? null;
      if (!highlightId) return;
      const path = pathTo(comments, highlightId);
      if (path?.length) setOpen((o) => ({ ...o, ...Object.fromEntries(path.map((id) => [id, true])) }));
      // eslint-disable-next-line react-hooks/exhaustive-deps -- a new id lands; new comments alone do not
    }, [highlightId]);
    React.useEffect(() => {
      const id = landing.current;
      const target = id ? root.current?.querySelector<HTMLElement>(`[data-comment-id="${CSS.escape(id)}"]`) : null;
      if (!id || !target) return;
      landing.current = null;
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
      target.focus({ preventScroll: true });
      setHighlighted(id);
    });
    React.useEffect(() => {
      if (!highlighted) return;
      const timer = window.setTimeout(() => setHighlighted(null), HIGHLIGHT_MS);
      return () => window.clearTimeout(timer);
    }, [highlighted]);

    const isOpen = (id: string) => open[id] ?? defaultRepliesOpen;
    const toggle = (id: string) => setOpen((o) => ({ ...o, [id]: !(o[id] ?? defaultRepliesOpen) }));

    const sortable = comments.length > 0 && comments.every((c) => c.createdAt);
    const top = sortable ? [...comments].sort(byTime(order)) : comments;

    const Heading = `h${headingLevel}` as const;

    /* Replies are a conversation: oldest first, by time when they all carry one. */
    const replies = (list: readonly CommentData[] | undefined, parent: string) =>
      list &&
      (list.every((r) => r.createdAt) ? [...list].sort(byTime('oldest')) : list).map((reply, i, shown) =>
        render(reply, i, shown, parent),
      );

    /* `shown` is the comment's siblings in the order they are drawn, for where the focus goes after a delete. */
    const render = (
      comment: CommentData,
      i: number,
      shown: readonly CommentData[],
      parent: string | null = null,
    ): React.ReactNode => {
      const mine = comment.author.id === currentUser.id;
      return (
        <CommentReplyThread
          key={comment.id}
          data-comment-id={comment.id}
          tabIndex={-1}
          highlighted={highlighted === comment.id}
          author={comment.author}
          time={comment.time}
          dateTime={comment.createdAt}
          body={comment.body}
          members={members}
          reactions={
            onReact ? (
              <EmojiReactionPicker
                reactions={comment.reactions}
                onToggle={(emoji) => onReact(comment.id, emoji)}
                onSelect={(emoji) => onReact(comment.id, emoji)}
              />
            ) : undefined
          }
          link={getLink?.(comment.id)}
          repliesOpen={isOpen(comment.id)}
          onToggleReplies={() => toggle(comment.id)}
          onEdit={
            mine && onEdit
              ? () => {
                  setReplyingTo(null);
                  setEditing(comment.id);
                }
              : undefined
          }
          onDelete={
            mine && onDelete
              ? () => {
                  afterDelete.current = { gone: comment.id, next: shown[i + 1]?.id ?? shown[i - 1]?.id ?? parent };
                  onDelete(comment.id);
                }
              : undefined
          }
          editing={editing === comment.id}
          onCancelEdit={() => setEditing(null)}
          onSubmitEdit={async (body) => {
            await onEdit?.(comment.id, body);
            setEditing(null);
          }}
          replying={replyingTo === comment.id}
          onReply={
            onReply
              ? () => {
                  setEditing(null);
                  setReplyingTo(comment.id);
                }
              : undefined
          }
          onCancelReply={() => setReplyingTo(null)}
          onSubmitReply={async (body) => {
            await onReply?.(comment.id, body);
            setReplyingTo(null);
            /* A reply that was just sent should be seen. */
            setOpen((o) => ({ ...o, [comment.id]: true }));
          }}
        >
          {replies(comment.replies, comment.id)}
        </CommentReplyThread>
      );
    };

    return (
      <section
        ref={(node) => {
          root.current = node;
          if (typeof ref === 'function') ref(node);
          else if (ref) ref.current = node;
        }}
        aria-labelledby={headingId}
        className={cn('flex flex-col gap-4 font-sans', className)}
        {...props}
      >
        <div className="flex min-h-8 items-center justify-between gap-2">
          <Heading id={headingId} className="m-0 text-title-sm-semibold text-text-primary">
            {title}
          </Heading>
          <CommentSortChip
            sort={order}
            onSortChange={(next) => {
              if (sort === undefined) setOwnSort(next);
              onSortChange?.(next);
            }}
          />
        </div>
        {!readOnly && <CommentComposer user={currentUser} members={members} onSubmit={onAddComment} />}
        {comments.length === 0 ? emptyState : <div className="flex flex-col">{top.map(render)}</div>}
      </section>
    );
  },
);
CommentSection.displayName = 'CommentSection';
