import * as React from 'react';
import { cn } from '../../lib/cn';
import { Button } from '../../atoms/button';
import { Tooltip } from '../../atoms/tooltip';
import { useIsTruncated } from '../truncated-text';

/**
 * KanbanColumn — one stage of the Kanban Board: its name and count, then its
 * cards, or a dashed "No added values" when it has none.
 *
 * Read off the Figma `_Kanban_Column_Header (new)` (`2217:3850`) and
 * `_Kanban_Column_Empty (new)` (`2217:3883`), and the columns of the board
 * frames K1–K7 (VCP Pages - Flows → Kanban Board, decided 3 Dec 2026). 256
 * wide, `radius.md`, `surface.elevated` on `stroke.default`; the header is 12
 * padding over a rule; the cards sit 8 apart inside 8 padding.
 *
 * With a search or filter on, the count reads "matches/total" and an empty
 * column says "No matches", with Clear filters (V2's, kept on 3 Dec 2026).
 *
 * While a card is dragged the column shows where it can go (`dropState`):
 * `can-drop` is a dashed brand edge, `over` (the column under the card) a solid
 * brand edge on a faint brand fill, `cannot-drop` fades to half. The dashed
 * gap where the card would land is `gap`. Empty columns drop their "No added
 * values" while something is dragged. A `cannot-drop` column is also
 * `aria-disabled`: for this drag it is not available, and that is what the fade
 * says (it is also why its faded text is exempt from the contrast minimum).
 *
 * The heading's text is drawn once for the eye and written out once for the
 * ear ("In Progress, 3 added values"), so the name reads without a stray
 * pause and the count pill is not read twice.
 *
 * A name too long for its header ("Ready for Deploy (For Merging)") ends in "…",
 * as Figma draws it, and says itself whole in a `Tooltip` on hover and focus,
 * the way `TruncatedText` does: the heading is a tab stop only while it is cut
 * (decided 7 Dec 2026).
 *
 * Every class below resolves to a design token from the VCP Figma variables.
 * If you need a value that isn't here, add the token in `tokens/` first —
 * never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export type KanbanDropState = 'idle' | 'can-drop' | 'over' | 'cannot-drop';

export interface KanbanColumnProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The stage: "In Progress". */
  name: string;
  /** How many cards it shows. */
  count: number;
  /** With a filter on: how many it holds in all. The count then reads "count/total". */
  total?: number;
  /** A search or filter is on: an empty column says "No matches", with Clear filters. */
  filtered?: boolean;
  /** What Clear filters does. Without it there is no Clear filters. */
  onClearFilters?: () => void;
  /** Where a dragged card could go. */
  dropState?: KanbanDropState;
  /** Something on the board is being dragged: the empty text steps aside. */
  dragging?: boolean;
  /** The dashed gap where a dragged card would land: before the card at `index`, as tall as the card. */
  gap?: { index: number; height: number };
  /** The column name's heading level. The board's title is the `h1`. */
  headingLevel?: 2 | 3;
  /** The cards. */
  children?: React.ReactNode;
}

const DROP_STATE: Record<KanbanDropState, string> = {
  idle: 'border-stroke-default bg-surface-elevated',
  'can-drop': 'border-dashed border-stroke-brand-medium bg-surface-elevated',
  over: 'border-stroke-brand-strong bg-surface-brand-faint',
  'cannot-drop': 'border-stroke-default bg-surface-elevated opacity-50',
};

export const KanbanColumn = React.forwardRef<HTMLDivElement, KanbanColumnProps>(
  (
    {
      className,
      name,
      count,
      total,
      filtered = false,
      onClearFilters,
      dropState = 'idle',
      dragging = false,
      gap,
      headingLevel = 2,
      children,
      ...props
    },
    ref,
  ) => {
    const headingId = React.useId();
    const Heading = `h${headingLevel}` as 'h2' | 'h3';
    const headingRef = React.useRef<HTMLHeadingElement>(null);
    const cut = useIsTruncated(headingRef, [name]);
    const cards = React.Children.toArray(children);
    const showTotal = total !== undefined && total !== count;
    const countText = showTotal ? `${count}/${total}` : String(count);
    const countWords = showTotal
      ? `${count} of ${total} added values`
      : `${count} added ${count === 1 ? 'value' : 'values'}`;
    const gapNode = gap ? (
      <div
        key="kanban-gap"
        aria-hidden="true"
        data-kanban-gap=""
        className="shrink-0 rounded-sm border border-dashed border-stroke-brand-medium bg-surface-elevated"
        style={{ height: gap.height }}
      />
    ) : null;
    const items: React.ReactNode[] = cards.map((card, i) => (
      <div role="listitem" key={(React.isValidElement(card) && card.key) || i}>
        {card}
      </div>
    ));
    if (gapNode) items.splice(Math.max(0, Math.min(gap!.index, items.length)), 0, gapNode);
    return (
      <div
        ref={ref}
        role="group"
        aria-labelledby={headingId}
        aria-disabled={dropState === 'cannot-drop' ? true : undefined}
        data-drop-state={dropState}
        className={cn('flex w-64 shrink-0 flex-col rounded-md border', DROP_STATE[dropState], className)}
        {...props}
      >
        <div className="flex items-center gap-2 border-b border-stroke-default p-3">
          {/* The heading already reads the whole name, so the tooltip does not describe it again. */}
          <Tooltip content={name} describe={false} disabled={!cut} className="min-w-0 flex-1">
            <Heading
              ref={headingRef}
              id={headingId}
              tabIndex={cut ? 0 : undefined}
              className={cn(
                'min-w-0 flex-1 truncate text-label-sm-semibold text-text-primary',
                cut && 'rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
              )}
            >
              <span aria-hidden="true">{name}</span>
              <span className="sr-only">{`${name}, ${countWords}`}</span>
            </Heading>
          </Tooltip>
          <span
            aria-hidden="true"
            className="shrink-0 rounded-pill bg-neutral-tonal-surface-default px-2 text-caption-md-medium text-neutral-tonal-content-default"
          >
            {countText}
          </span>
        </div>
        <div className="flex flex-1 flex-col gap-2 p-2">
          {items.length > 0 ? (
            <div role="list" className="flex flex-col gap-2">
              {items}
            </div>
          ) : dragging ? null : (
            <div className="flex min-h-11 flex-col items-center justify-center gap-1 rounded-sm border border-dashed border-stroke-default py-3">
              <p className="text-caption-md-regular text-text-secondary">{filtered ? 'No matches' : 'No added values'}</p>
              {filtered && onClearFilters ? (
                <Button variant="tertiary" size="sm" onClick={onClearFilters}>
                  Clear filters
                </Button>
              ) : null}
            </div>
          )}
        </div>
      </div>
    );
  },
);
KanbanColumn.displayName = 'KanbanColumn';
