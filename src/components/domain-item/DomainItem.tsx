import * as React from 'react';
import { cn } from '../../lib/cn';
import { Icon } from '../../atoms/icon';
import { IconButton } from '../../atoms/icon-button';
import { Tag } from '../../atoms/tag';
import { DomainStatusTag, type DomainStatus } from '../domain-status-tag';
import { Menu, type MenuItem } from '../menu';
import { TruncatedText } from '../truncated-text';

/**
 * DomainItem — one row in a Tag Management card: a name, with its actions in
 * one ⋯ menu at the far end. Built to Figma's `_Domains_Item` (`7463:91894`),
 * three types:
 *
 * - **default** — the name in `text.primary`, then ⋯: Rename and Delete.
 * - **locked** — the name in `text.tertiary` and a "Default" `Tag` in place of
 *   the ⋯. A value the product ships with: it shows in the list so
 *   nobody adds a duplicate, but it cannot be renamed, deleted or moved.
 * - **draggable** — default, plus a six-dot grip at the left to reorder it.
 *
 * **One ⋯, not a row of icons** (review of DS #509, 3 Dec 2026; Figma `2195:3867`, `2244:5585`): a pencil and a bin on every row, and a
 * gear on domains, repeated down a long list were too many. The ⋯ is the quiet neutral `IconButton` the Flow library's cards use, named
 * "Actions for {name}"; its menu lists Settings (a domain's own page), a rule, Rename, then Delete in red.
 *
 * **Reordering has a keyboard path, and it is deliberate.** The grip is a real
 * toggle button, not a drag-only affordance, and an arrow key alone never moves
 * a row: Space or Enter *picks it up* (`grabbed`, `aria-pressed`), ↑ / ↓ then
 * call `onMove`, Space or Enter drops it (`onGrabToggle`), and Escape — or
 * leaving the grip — cancels (`onCancel`). So a stray key cannot reorder
 * anything. The pointer path (dragging the row) is the caller's to wire through
 * the plain `draggable` / `onDrag*` attributes this row passes down to its
 * `<div>`; `DomainCard` does both and announces each step.
 *
 * The row is 40 tall, the same as the 40 ⋯ in it, so the button meets the
 * touch minimum without growing the row past the design. A row with an address is 60: 8 above and below its two lines, as Figma's 62.
 *
 * **A domain's row** (the Super Admin's Domains list, V2 Domains AV VCP-14294, designed 3 Dec 2026) adds three things, each
 * only when given: its `status` as a `DomainStatusTag` after the name, in words, since inactive domains stay in the list; its
 * `address` on a second line, cut with "…" when it does not fit (`TruncatedText` says the whole of it); and **Settings** first in
 * its ⋯ menu, which opens the domain's own page (`onSettings`).
 *
 * Every class below resolves to a design token from the VCP Figma variables.
 * If you need a value that isn't here, add the token in `tokens/` first —
 * never hardcode a hex, px value, or arbitrary Tailwind class. ds-lint-ignore
 */
export type DomainItemVariant = 'default' | 'locked' | 'draggable';

export interface DomainItemProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The item's name. A string on purpose — it names the edit, delete and move buttons. */
  label: string;
  variant?: DomainItemVariant;
  /** The tag on a `locked` row. */
  lockedLabel?: string;
  /** A domain's status, as a `DomainStatusTag` after the name. */
  status?: DomainStatus;
  /** A domain's address, on a line under the name: "product.valuechainplus.com". */
  address?: string;
  /** Puts **Settings** first in the ⋯ menu: it opens the domain's own page. */
  onSettings?: () => void;
  /** Puts **Rename** in the ⋯ menu (default and draggable rows). */
  onEdit?: () => void;
  /** Puts **Delete**, in red, last in the ⋯ menu (default and draggable rows). */
  onDelete?: () => void;
  /** The row is picked up for a keyboard move: ↑ / ↓ call `onMove` only while this is true. */
  grabbed?: boolean;
  /** Space, Enter or a click on the grip — pick the row up, or drop it. */
  onGrabToggle?: () => void;
  /**
   * ↑ and ↓ while `grabbed`. Whether the move is possible is the caller's; the
   * grip only reports the direction.
   */
  onMove?: (direction: 'up' | 'down') => void;
  /** Escape, or focus leaving the grip, while `grabbed` — put the row back. */
  onCancel?: () => void;
  /** This row is the one being dragged — it takes a neutral fill. */
  dragging?: boolean;
  /** A dragged row is over this one — it takes the drop-target fill. */
  dropTarget?: boolean;
  /** Stable key for the grip, so a parent can return focus to it after a move. */
  handleId?: string;
}

export const DomainItem = React.forwardRef<HTMLDivElement, DomainItemProps>(
  (
    {
      className,
      label,
      variant = 'default',
      lockedLabel = 'Default',
      status,
      address,
      onSettings,
      onEdit,
      onDelete,
      grabbed,
      onGrabToggle,
      onMove,
      onCancel,
      dragging,
      dropTarget,
      handleId,
      ...props
    },
    ref,
  ) => {
    const hintId = React.useId();
    const locked = variant === 'locked';
    const draggable = variant === 'draggable';
    const actions: MenuItem[] = [
      ...(onSettings ? [{ key: 'settings', label: 'Settings', onClick: onSettings }] : []),
      ...(onSettings && (onEdit || onDelete) ? [{ key: 'rule', divider: true as const }] : []),
      ...(onEdit ? [{ key: 'rename', label: 'Rename', onClick: onEdit }] : []),
      ...(onDelete ? [{ key: 'delete', label: 'Delete', tone: 'critical' as const, icon: false as const, onClick: onDelete }] : []),
    ];

    return (
      <div
        ref={ref}
        className={cn(
          'flex min-h-10 items-center justify-between gap-4 bg-surface-elevated pr-7 font-sans transition-colors',
          address && 'py-2',
          draggable ? 'pl-5' : 'pl-7',
          (dragging || grabbed) && 'bg-surface-neutral-subtle',
          dropTarget && 'bg-surface-brand-faint',
          className,
        )}
        {...props}
      >
        <div className="flex min-w-0 items-center">
          {draggable && (
            <>
              <button
                type="button"
                data-domain-handle={handleId}
                aria-label={`Move ${label}`}
                aria-describedby={hintId}
                aria-pressed={grabbed ?? false}
                onClick={onGrabToggle}
                onBlur={() => grabbed && onCancel?.()}
                onKeyDown={(event) => {
                  if (!grabbed) return;
                  if (event.key === 'Escape') {
                    /* Cancels the move, not an enclosing dialog. */
                    event.preventDefault();
                    event.stopPropagation();
                    onCancel?.();
                    return;
                  }
                  if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
                  event.preventDefault();
                  onMove?.(event.key === 'ArrowUp' ? 'up' : 'down');
                }}
                className={cn(
                  '-ml-1 inline-flex size-10 shrink-0 cursor-grab items-center justify-center rounded-sm hover:text-text-primary',
                  grabbed ? 'text-text-primary' : 'text-text-tertiary',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
                )}
              >
                <Icon name="dots-six-vertical" size="lg" aria-hidden="true" />
              </button>
              <span id={hintId} className="sr-only">
                Press space to pick up, then the up or down arrow keys to move, space to drop, escape to cancel
              </span>
            </>
          )}
          <div className="flex min-w-0 flex-col">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className={cn(
                  'truncate text-title-sm-regular',
                  locked ? 'text-text-tertiary' : 'text-text-primary',
                )}
              >
                {label}
              </span>
              {status && <DomainStatusTag status={status} className="shrink-0" />}
            </div>
            {address && <TruncatedText className="text-body-sm-regular text-text-secondary">{address}</TruncatedText>}
          </div>
        </div>

        {locked ? (
          <Tag size="sm" tone="neutral">
            {lockedLabel}
          </Tag>
        ) : (
          actions.length > 0 && (
            <Menu
              align="right"
              className="shrink-0"
              trigger={<IconButton variant="neutral-tertiary" icon="dots-three" label={`Actions for ${label}`} />}
              items={actions}
            />
          )
        )}
      </div>
    );
  },
);
DomainItem.displayName = 'DomainItem';
