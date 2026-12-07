import * as React from 'react';
import { cn } from '../../lib/cn';
import { IconButton } from '../../atoms/icon-button';
import { Tag } from '../../atoms/tag';
import { AvatarGroup, type AvatarGroupProps } from '../avatar-group';
import { DueDateTag, type DueDateProximity } from '../due-date-tag';
import { Menu, type MenuItem } from '../menu';
import { TypeTag, type AVType } from '../type-tag';
import { UrgencyTag, type AVUrgency } from '../urgency-tag';

/**
 * KanbanCard — one Added Value on the Kanban Board: its ID and a ⋯ menu, the
 * title (up to three lines, a link to the AV), its tags, Urgency, Type and
 * capacity points, the people on it and its due date.
 *
 * Read off the Figma `_Kanban_Card (new)` set (`2217:3849`, VCP Pages - Flows →
 * Kanban Board, decided 3 Dec 2026): V2's card, drawn with our pieces. 12
 * padding, 8 between rows, `radius.sm`, `surface.elevated` on a
 * `stroke.default` edge; on hover the edge steps up to `stroke.strong` with a
 * light shadow. While it is dragged it is `lifted`: tilted, with Elevation 6.
 *
 * Urgency and Type are the small (`sm`, 24 tall, 12 type) textual tags, the
 * same size as the ID and the points: at the default 28/14 size "Normal",
 * "Type 1" and "13 pts" do not fit a 256 column (decided 3 Dec 2026, and
 * redrawn in Figma).
 *
 * The card draws; it does not decide. Which actions its menu holds, whether it
 * can be picked up and what a drop does belong to the board
 * (`KanbanBoard`), which knows the person and the rules.
 *
 * Every class below resolves to a design token from the VCP Figma variables.
 * If you need a value that isn't here, add the token in `tokens/` first —
 * never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export type KanbanCardState = 'default' | 'lifted';

export interface KanbanCardProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
  /** The AV's ID, "VCP-14262". No "#". */
  reference: string;
  /** The AV's title. Wraps to three lines, then ends in an ellipsis. */
  title: string;
  /** The AV's page. The title becomes a link to it, so it also opens in a new tab. */
  href?: string;
  /** The AV's tags, in order. */
  tags?: string[];
  urgency?: AVUrgency;
  type?: AVType;
  /** Capacity points: "8 pts". */
  points?: number;
  /** The people on the AV, in reading order (`AvatarGroup`'s `people`). */
  people?: AvatarGroupProps['people'];
  /** The due date, ISO `yyyy-mm-dd`. */
  dueDate?: string;
  /** How close the due date is (`DueDateTag`). */
  dueProximity?: DueDateProximity;
  /** The ⋯ menu. Leave it out (or empty) and there is no ⋯ button. */
  menuItems?: MenuItem[];
  /** Fires with the chosen item's `key`. */
  onMenuSelect?: (key?: string) => void;
  /** Whether this person can pick the card up. A movable card takes focus and shows the grab cursor. */
  movable?: boolean;
  /** `lifted` while it is being dragged. */
  state?: KanbanCardState;
}

export const KanbanCard = React.forwardRef<HTMLDivElement, KanbanCardProps>(
  (
    {
      className,
      reference,
      title,
      href,
      tags = [],
      urgency,
      type,
      points,
      people = [],
      dueDate,
      dueProximity,
      menuItems,
      onMenuSelect,
      movable = false,
      state = 'default',
      tabIndex,
      ...props
    },
    ref,
  ) => {
    const titleId = React.useId();
    const hasMenu = !!menuItems && menuItems.length > 0;
    const hasMeta = !!urgency || !!type || points !== undefined;
    const hasFoot = people.length > 0 || !!dueDate;
    return (
      <div
        ref={ref}
        role="group"
        aria-labelledby={titleId}
        tabIndex={tabIndex ?? (movable ? 0 : undefined)}
        data-state={state}
        className={cn(
          'flex flex-col gap-2 rounded-sm border bg-surface-elevated p-3 text-left',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
          state === 'lifted'
            ? 'rotate-2 border-stroke-strong shadow-elevation-6'
            : 'border-stroke-default hover:border-stroke-strong hover:shadow-elevation-2',
          movable && (state === 'lifted' ? 'cursor-grabbing' : 'cursor-grab'),
          className,
        )}
        {...props}
      >
        <div className="flex min-h-6 items-center gap-2">
          <span className="text-caption-md-regular text-text-secondary">{reference}</span>
          {hasMenu ? (
            <Menu
              className="ml-auto"
              items={menuItems}
              onSelect={onMenuSelect}
              trigger={
                <IconButton icon="dots-three" size="xs" variant="neutral-tertiary" label={`More actions for ${reference}`} />
              }
            />
          ) : null}
        </div>
        {/* The three-line clamp hides whatever is outside its box, so it sits on the link itself: on the paragraph it
            would cut the link's focus ring to slivers. */}
        <p id={titleId} className={cn('text-label-sm-medium text-text-primary', !href && 'line-clamp-3')}>
          {href ? (
            <a
              href={href}
              className="line-clamp-3 rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused"
            >
              {title}
            </a>
          ) : (
            title
          )}
        </p>
        {tags.length > 0 ? (
          <ul className="flex flex-wrap gap-1" aria-label="Tags">
            {tags.map((tag) => (
              <li key={tag}>
                <Tag size="sm" variant="tonal" tone="brand">
                  {tag}
                </Tag>
              </li>
            ))}
          </ul>
        ) : null}
        {hasMeta ? (
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center">
              {urgency ? <UrgencyTag urgency={urgency} size="sm" /> : null}
              {type ? <TypeTag type={type} size="sm" /> : null}
            </div>
            {points !== undefined ? (
              <span className="shrink-0 text-caption-md-medium text-text-secondary">
                <span aria-hidden="true">{`${points} pts`}</span>
                <span className="sr-only">{`${points} ${points === 1 ? 'point' : 'points'}`}</span>
              </span>
            ) : null}
          </div>
        ) : null}
        {hasFoot ? (
          <div className="flex items-center gap-2">
            {people.length > 0 ? <AvatarGroup people={people} size="md" max={3} label="Assignees" tooltips /> : null}
            {dueDate ? <DueDateTag className="ml-auto" date={dueDate} proximity={dueProximity} size="sm" /> : null}
          </div>
        ) : null}
      </div>
    );
  },
);
KanbanCard.displayName = 'KanbanCard';
