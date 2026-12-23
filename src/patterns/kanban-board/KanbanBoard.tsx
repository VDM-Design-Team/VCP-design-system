import * as React from 'react';
import { cn } from '../../lib/cn';
import { KanbanCard, type KanbanCardProps } from '../../components/kanban-card';
import { KanbanColumn, type KanbanDropState } from '../../components/kanban-column';

/**
 * KanbanBoard — the stages of a cycle side by side, each with its Added Values as cards, and the moves between
 * them: drag a card with the pointer, or pick it up with the keyboard; or use the card's ⋯ → Move to….
 *
 * Read off the Kanban Board frames K1–K18 (VCP Pages - Flows → Kanban, decided 3 Dec 2026, V2 AV 13
 * VCP-14299): V2's board, drawn with our pieces. 256 columns, 16 apart, as tall as the board; the row scrolls
 * sideways when the stages do not fit.
 *
 * **The board decides; the card and column draw.** From each card's data it works out what this person may
 * do: whether the card can be picked up (`moveTo` is not empty), where it may land (only the stages in
 * `moveTo`: the others fade while it is dragged), and the ⋯ menu (Copy › Copy ID, Copy Link; View Details;
 * Edit when `canEdit`; Move to… › the `moveTo` stages; Delete when `canDelete`). The rules themselves (the
 * person's role, the workflow) are the page's: it passes the answers in.
 *
 * **It is controlled and holds no data.** A drop, a keyboard drop or Move to… calls `onMove`; the page moves
 * the card (or first opens what the move needs, such as the review dialog for Handoff → Completed, and
 * returns `false` so the board does not say it moved). The menu's other choices call `onAction`.
 *
 * **Dragging (K5):** the card leaves its stage and follows the pointer, tilted. Its stage gets the dashed edge (drop
 * it back and it goes back where it was), the stages it may go to get the dashed edge too, the one under it a solid
 * edge with the gap where it would land, and the others fade. The counts follow the card. The board holds the
 * pointer for the whole drag, so letting go anywhere ends it.
 *
 * **Keyboard:** Space on a focused card picks it up; Left and Right choose a stage; Space drops it there;
 * Escape puts it back. Enter opens the AV. Every step is said in a live region ("… is over In QA."), and
 * after a move focus follows the card to its new stage. If a card that had focus goes (deleted, or moved by
 * someone else), focus goes to the card that took its place, or to its stage.
 *
 * Every class below resolves to a design token from the VCP Figma variables.
 * If you need a value that isn't here, add the token in `tokens/` first —
 * never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export type KanbanCardAction = 'copy-id' | 'copy-link' | 'view' | 'edit' | 'delete';

export interface KanbanBoardCard
  extends Pick<
    KanbanCardProps,
    'reference' | 'title' | 'href' | 'tags' | 'urgency' | 'type' | 'points' | 'people' | 'dueDate' | 'dueProximity'
  > {
  /** Unique on the board. Passed back in `onMove` and `onAction`. */
  id: string;
  /** The stages (column `id`s) this person may move it to. Empty or left out: it cannot be picked up. */
  moveTo?: readonly string[];
  /** This person may edit it: the menu has Edit. */
  canEdit?: boolean;
  /** This person may delete it: the menu has Delete. */
  canDelete?: boolean;
}

export interface KanbanBoardColumn {
  /** The stage's id: what `moveTo` and `onMove` use. */
  id: string;
  /** The stage's name: "In QA". */
  name: string;
  /** The cards it shows, in order. */
  cards: readonly KanbanBoardCard[];
  /** With a search or filter on: how many it holds in all, so the count reads "shown/total". */
  total?: number;
}

export interface KanbanBoardProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  columns: readonly KanbanBoardColumn[];
  /**
   * A card was dropped on a stage it may go to (or sent there with Move to…), before the card at `index`.
   * Return `false` when it has not moved yet (a dialog opened first); the board then says nothing.
   */
  onMove?: (cardId: string, toColumnId: string, index: number) => boolean | void;
  /** A choice in a card's ⋯ menu other than Move to…. Copying is the page's (it knows the link and says so). */
  onAction?: (cardId: string, action: KanbanCardAction) => void;
  /** A search or filter is on: empty stages say "No matches". */
  filtered?: boolean;
  /** Clear filters in an empty, filtered stage. */
  onClearFilters?: () => void;
}

type Drag = {
  cardId: string;
  from: string;
  over: string | null;
  index: number;
  mode: 'pointer' | 'keyboard';
  /** Its place in the stage it started in: where it goes back to. */
  fromIndex: number;
  /** It had focus when the drag began, so focus goes back to it if the drag does not move it. */
  refocus: boolean;
  height: number;
  /* Pointer only: where the pointer is, where it holds the card, and the card's width. */
  x: number;
  y: number;
  dx: number;
  dy: number;
  width: number;
};

type Press = { cardId: string; from: string; x: number; y: number; pointerId: number; el: HTMLElement };

/** How far the pointer moves before a press becomes a drag, so a click on a card stays a click. */
const DRAG_THRESHOLD = 4;
/** How near the board's edge the pointer is before the board scrolls sideways, and by how much. */
const EDGE = 48;
const EDGE_STEP = 16;
/** The space between two cards (`gap-2`): the gap's own share when working out where a card would land. */
const CARD_GAP = 8;

const cssEscape = (value: string) => (typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(value) : value);

export const KanbanBoard = React.forwardRef<HTMLDivElement, KanbanBoardProps>(
  ({ className, columns, onMove, onAction, filtered = false, onClearFilters, ...props }, ref) => {
    const uid = React.useId();
    const howId = `${uid}-how`;
    const boardRef = React.useRef<HTMLDivElement | null>(null);
    const [drag, setDrag] = React.useState<Drag | null>(null);
    const dragRef = React.useRef<Drag | null>(null);
    const press = React.useRef<Press | null>(null);
    const justDragged = React.useRef(false);
    const pendingFocus = React.useRef<string | null>(null);
    const lastFocus = React.useRef<{ cardId: string; columnId: string; index: number } | null>(null);
    const [message, setMessage] = React.useState('');

    const setBoth = React.useCallback((next: Drag | null) => {
      dragRef.current = next;
      setDrag(next);
    }, []);

    const setRefs = (node: HTMLDivElement | null) => {
      boardRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    };

    /* The same words twice in a row must still be read: empty the region first. */
    const say = React.useCallback((text: string) => {
      setMessage('');
      requestAnimationFrame(() => setMessage(text));
    }, []);

    const find = React.useCallback(
      (cardId: string) => {
        for (const column of columns) {
          const index = column.cards.findIndex((c) => c.id === cardId);
          if (index >= 0) return { card: column.cards[index], column, index };
        }
        return null;
      },
      [columns],
    );
    const columnById = (id: string | null) => columns.find((c) => c.id === id) ?? null;
    const canGo = (card: KanbanBoardCard, columnId: string) => !!card.moveTo?.includes(columnId);

    const commit = (cardId: string, toColumnId: string, index: number) => {
      const found = find(cardId);
      const to = columnById(toColumnId);
      if (!found || !to) return;
      pendingFocus.current = cardId;
      const moved = onMove?.(cardId, toColumnId, index);
      /* A dialog opened instead, and the board says nothing until the card moves. After a keyboard drop or Move to… focus
         is already on the card or its menu, and the dialog takes it from there. After a mouse drop nothing has focus, so
         the dialog would have nowhere to give it back on Cancel: the card takes it once it is drawn in its stage again
         (the dragged card is drawn anew), before the dialog opens, and the dialog returns it there. */
      if (moved === false) {
        if (boardRef.current?.contains(document.activeElement)) pendingFocus.current = null;
      } else say(`${found.card.title} moved to ${to.name}.`);
    };

    const cancelled = (title: string) => say(`Moving ${title} was cancelled. It stays where it was.`);

    /* Where on a stage the pointer would put the card: before the first card whose middle is below it. The
       gap already drawn pushes the cards after it down, so their middles are read as if it were not there. */
    const indexAt = (columnEl: HTMLElement, y: number, current: Drag) => {
      const cards = [...columnEl.querySelectorAll<HTMLElement>('[data-kanban-card]')].filter(
        (el) => el.dataset.kanbanCard !== current.cardId,
      );
      const gapAt = current.over === columnEl.dataset.kanbanColumn ? current.index : -1;
      for (let i = 0; i < cards.length; i++) {
        const rect = cards[i].getBoundingClientRect();
        const shift = gapAt >= 0 && i >= gapAt ? current.height + CARD_GAP : 0;
        if (y < rect.top - shift + rect.height / 2) return i;
      }
      return cards.length;
    };

    const columnAt = (x: number, y: number) => {
      const board = boardRef.current;
      if (!board) return null;
      for (const el of board.querySelectorAll<HTMLElement>('[data-kanban-column]')) {
        const r = el.getBoundingClientRect();
        if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return el;
      }
      return null;
    };

    /* ---- Pointer ---- */

    const onPointerDown = (cardId: string, from: string) => (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 || dragRef.current) return;
      /* The ⋯ button and its menu keep their own clicks. The title link may start a drag. */
      if ((e.target as HTMLElement).closest('button, [role="menu"]')) return;
      press.current = { cardId, from, x: e.clientX, y: e.clientY, pointerId: e.pointerId, el: e.currentTarget };
    };

    const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      const p = press.current;
      const current = dragRef.current;
      if (!current && p && p.pointerId === e.pointerId) {
        /* Let go without dragging: the press is over. */
        if (!(e.buttons & 1)) {
          press.current = null;
          return;
        }
        if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < DRAG_THRESHOLD) return;
        const rect = p.el.getBoundingClientRect();
        /* The board holds the pointer, not the card: the card leaves its stage while it is dragged (K5), and
           letting go anywhere still ends the drag. */
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          /* A pointer the browser no longer tracks: the drag still follows the board's own moves. */
        }
        const fromIndex = find(p.cardId)?.index ?? 0;
        setBoth({
          cardId: p.cardId,
          from: p.from,
          over: p.from,
          index: fromIndex,
          mode: 'pointer',
          fromIndex,
          refocus: document.activeElement === p.el,
          height: rect.height,
          x: e.clientX,
          y: e.clientY,
          dx: p.x - rect.left,
          dy: p.y - rect.top,
          width: rect.width,
        });
        return;
      }
      if (!current || current.mode !== 'pointer') return;
      const board = boardRef.current;
      if (board) {
        const r = board.getBoundingClientRect();
        if (e.clientX < r.left + EDGE) board.scrollLeft -= EDGE_STEP;
        else if (e.clientX > r.right - EDGE) board.scrollLeft += EDGE_STEP;
      }
      const columnEl = columnAt(e.clientX, e.clientY);
      const over = columnEl?.dataset.kanbanColumn ?? null;
      /* Back over its own stage, it would go back where it was: a stage's order is the page's. */
      const index = !columnEl ? 0 : over === current.from ? current.fromIndex : indexAt(columnEl, e.clientY, current);
      setBoth({ ...current, x: e.clientX, y: e.clientY, over, index });
    };

    const endPointer = (e: React.PointerEvent<HTMLDivElement>, dropped: boolean) => {
      const current = dragRef.current;
      press.current = null;
      if (!current || current.mode !== 'pointer') return;
      setBoth(null);
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
      justDragged.current = true;
      setTimeout(() => {
        justDragged.current = false;
      });
      const found = find(current.cardId);
      if (!found) return;
      /* The card is back in its stage: if it had focus, it gets it back. A move sets this again in `commit`. */
      if (current.refocus) pendingFocus.current = current.cardId;
      const over = columnById(current.over);
      if (!dropped || !over || over.id === current.from) return;
      if (!canGo(found.card, over.id)) {
        say(`${found.card.title} can't move to ${over.name}. It stays where it was.`);
        return;
      }
      commit(current.cardId, over.id, current.index);
    };

    /* ---- Keyboard ---- */

    const onKeyDown = (card: KanbanBoardCard, from: string) => (e: React.KeyboardEvent<HTMLDivElement>) => {
      /* Only the card itself: its link and ⋯ button keep their own keys. */
      if (e.target !== e.currentTarget) return;
      const current = dragRef.current;
      const lifted = current?.mode === 'keyboard' && current.cardId === card.id ? current : null;
      const fromName = columnById(from)?.name ?? '';

      if (e.key === 'Enter' && !lifted) {
        e.preventDefault();
        const link = e.currentTarget.querySelector<HTMLAnchorElement>('a[href]');
        if (link) link.click();
        else onAction?.(card.id, 'view');
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        if (!lifted) {
          if (!card.moveTo?.length || current) return;
          setBoth({
            cardId: card.id,
            from,
            over: from,
            index: 0,
            mode: 'keyboard',
            fromIndex: columnById(from)?.cards.findIndex((c) => c.id === card.id) ?? 0,
            refocus: true,
            height: e.currentTarget.getBoundingClientRect().height,
            x: 0,
            y: 0,
            dx: 0,
            dy: 0,
            width: 0,
          });
          say(`Picked up ${card.title}, in ${fromName}.`);
          return;
        }
        const over = columnById(lifted.over);
        setBoth(null);
        if (!over || over.id === from) {
          cancelled(card.title);
          return;
        }
        if (!canGo(card, over.id)) {
          say(`${card.title} can't move to ${over.name}. It stays where it was.`);
          return;
        }
        commit(card.id, over.id, over.cards.length);
        return;
      }
      if (!lifted) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setBoth(null);
        cancelled(card.title);
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') return;
        const at = columns.findIndex((c) => c.id === lifted.over);
        const next = columns[Math.max(0, Math.min(columns.length - 1, at + (e.key === 'ArrowRight' ? 1 : -1)))];
        if (!next || next.id === lifted.over) return;
        setBoth({ ...lifted, over: next.id, index: next.cards.length });
        if (next.id === from) say(`${card.title} is back in ${next.name}, where it started.`);
        else if (canGo(card, next.id)) say(`${card.title} is over ${next.name}.`);
        else say(`${card.title} is over ${next.name}. It can't go there.`);
      }
    };

    /* A keyboard drag ends if focus leaves the card (a click elsewhere, Tab). */
    const onBlur = (card: KanbanBoardCard) => () => {
      const current = dragRef.current;
      if (current?.mode === 'keyboard' && current.cardId === card.id) {
        setBoth(null);
        cancelled(card.title);
      }
    };

    /* ---- Focus that must not be dropped ---- */

    React.useEffect(() => {
      const board = boardRef.current;
      if (!board) return;
      const focusCard = (id: string) => {
        const el = board.querySelector<HTMLElement>(`[data-kanban-card="${cssEscape(id)}"]`);
        el?.focus();
        return !!el;
      };
      if (pendingFocus.current) {
        const id = pendingFocus.current;
        if (find(id)) {
          pendingFocus.current = null;
          focusCard(id);
          return;
        }
      }
      const last = lastFocus.current;
      if (!last) return;
      const now = find(last.cardId);
      if (now && now.column.id === last.columnId) return;
      /* The card that last had focus moved (after a dialog, or someone else moved it) or went (deleted).
         Once whatever closed has let focus go (a dialog returns it to a button that is no longer there),
         follow the card; if it is gone, give focus to the card that took its place, or to the stage. */
      const frame = requestAnimationFrame(() => {
        const active = document.activeElement;
        if (active && active !== document.body) return;
        if (now && focusCard(last.cardId)) return;
        const column = columns.find((c) => c.id === last.columnId);
        const replacement = column?.cards[Math.min(last.index, column.cards.length - 1)];
        lastFocus.current = null;
        if (replacement && focusCard(replacement.id)) return;
        board.querySelector<HTMLElement>(`[data-kanban-column="${cssEscape(last.columnId)}"]`)?.focus();
      });
      return () => cancelAnimationFrame(frame);
    }, [columns, find, drag]);

    /* ---- Drawing ---- */

    const dragged = drag ? find(drag.cardId)?.card ?? null : null;

    const dropStateOf = (column: KanbanBoardColumn): KanbanDropState => {
      if (!drag || !dragged) return 'idle';
      if (column.id === drag.from) {
        /* Dragged with the pointer, the card has left its stage, and may go back to it (K5). Lifted with the
           keyboard, it is still there. */
        if (drag.mode === 'keyboard') return 'idle';
        return drag.over === column.id ? 'over' : 'can-drop';
      }
      if (!canGo(dragged, column.id)) return 'cannot-drop';
      return drag.over === column.id ? 'over' : 'can-drop';
    };

    const menuFor = (card: KanbanBoardCard, columnId: string): NonNullable<KanbanCardProps['menuItems']> => {
      const items: NonNullable<KanbanCardProps['menuItems']> = [
        {
          key: 'copy',
          label: 'Copy',
          items: [
            { key: 'copy-id', label: 'Copy ID' },
            { key: 'copy-link', label: 'Copy Link' },
          ],
        },
        { key: 'view', label: 'View Details' },
      ];
      if (card.canEdit) items.push({ key: 'edit', label: 'Edit' });
      const targets = columns.filter((c) => c.id !== columnId && canGo(card, c.id));
      if (targets.length > 0)
        items.push({ key: 'move', label: 'Move to…', items: targets.map((c) => ({ key: `move:${c.id}`, label: c.name })) });
      /* One list, as K2 draws it: no rule above Delete. */
      if (card.canDelete) items.push({ key: 'delete', label: 'Delete', tone: 'critical', icon: false });
      return items;
    };

    const onMenuSelect = (card: KanbanBoardCard) => (key?: string) => {
      if (!key) return;
      if (key.startsWith('move:')) {
        const to = columnById(key.slice('move:'.length));
        if (to) commit(card.id, to.id, to.cards.length);
        return;
      }
      onAction?.(card.id, key as KanbanCardAction);
    };

    const cardProps = (card: KanbanBoardCard) => ({
      reference: card.reference,
      title: card.title,
      href: card.href,
      tags: card.tags,
      urgency: card.urgency,
      type: card.type,
      points: card.points,
      people: card.people,
      dueDate: card.dueDate,
      dueProximity: card.dueProximity,
    });

    return (
      /* `relative` makes the board the containing block of anything absolutely placed on it that has no positioned
         parent of its own, such as a card's `sr-only` "3 points": the board's sideways scroll then clips it. Without
         it, that text is placed against the page (`AppShell`'s scroll region), reaches past the last stage and lets the
         whole page slide sideways, title and filters included (9 Dec 2026). */
      <div
        ref={setRefs}
        className={cn('relative flex min-h-0 items-stretch gap-4 overflow-x-auto pb-2', className)}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => endPointer(e, true)}
        onPointerCancel={(e) => endPointer(e, false)}
        onClickCapture={(e) => {
          /* The click that ends a drag is not a click on what is under it. */
          if (justDragged.current) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
        {...props}
      >
        {columns.map((column) => {
          const pointer = drag?.mode === 'pointer' && dragged ? drag : null;
          /* Dragged with the pointer, the card is out of its stage (K5)… */
          const left = !!pointer && column.id === pointer.from;
          const cards = left ? column.cards.filter((c) => c.id !== pointer.cardId) : column.cards;
          /* …and is counted where it would land: its own stage when it is back over it, or a stage it may go to. */
          const lands = !!pointer && pointer.over === column.id && (left || canGo(dragged!, column.id));
          const shift = (lands ? 1 : 0) - (left ? 1 : 0);
          const gap = lands
            ? { index: pointer!.index, height: pointer!.height }
            : drag && drag.mode === 'keyboard' && drag.over === column.id && column.id !== drag.from && dragged && canGo(dragged, column.id)
              ? { index: column.cards.length, height: drag.height }
              : undefined;
          return (
            <KanbanColumn
              key={column.id}
              data-kanban-column={column.id}
              tabIndex={-1}
              name={column.name}
              count={cards.length + (lands ? 1 : 0)}
              total={column.total === undefined ? undefined : column.total + shift}
              filtered={filtered}
              onClearFilters={onClearFilters}
              dropState={dropStateOf(column)}
              dragging={!!drag}
              gap={gap}
              className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused"
            >
              {cards.map((card, index) => {
                const movable = !!card.moveTo?.length;
                const isDragged = drag?.cardId === card.id;
                return (
                  <KanbanCard
                    key={card.id}
                    data-kanban-card={card.id}
                    {...cardProps(card)}
                    movable={movable}
                    state={isDragged && drag?.mode === 'keyboard' ? 'lifted' : 'default'}
                    menuItems={menuFor(card, column.id)}
                    onMenuSelect={onMenuSelect(card)}
                    aria-describedby={movable ? howId : undefined}
                    className={cn(movable && 'select-none')}
                    onFocus={() => {
                      lastFocus.current = { cardId: card.id, columnId: column.id, index };
                    }}
                    onKeyDown={onKeyDown(card, column.id)}
                    onBlur={onBlur(card)}
                    onPointerDown={movable ? onPointerDown(card.id, column.id) : undefined}
                    onDragStart={(e) => e.preventDefault()}
                  />
                );
              })}
            </KanbanColumn>
          );
        })}
        {drag?.mode === 'pointer' && dragged ? (
          /* The card under the pointer. A picture of it: inert, so nothing in it can be reached. */
          <div
            inert
            aria-hidden="true"
            className="pointer-events-none fixed z-50"
            style={{ left: drag.x - drag.dx, top: drag.y - drag.dy, width: drag.width }}
          >
            <KanbanCard {...cardProps(dragged)} movable state="lifted" />
          </div>
        ) : null}
        <p id={howId} hidden>
          Press Space to pick the card up, Left and Right to choose a stage, Space to drop it and Escape to cancel.
          Enter opens it.
        </p>
        <div aria-live="assertive" aria-atomic="true" className="sr-only">
          {message}
        </div>
      </div>
    );
  },
);
KanbanBoard.displayName = 'KanbanBoard';
