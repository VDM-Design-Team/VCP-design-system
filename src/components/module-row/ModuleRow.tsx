import * as React from 'react';
import { cn } from '../../lib/cn';
import { Icon } from '../../atoms/icon';
import { Toggle, type ToggleProps } from '../../atoms/toggle';

/**
 * ModuleRow — one area a domain can have or not: its title, a line on what it is, and a switch on the right. Built to the
 * Modules tab of Figma's domain page (VCP Pages - Flows → Domain Page, "Domain settings · VCP v2", 3 Dec 2026), and used again
 * on its Settings tab for "Announcements to other domains".
 *
 * - **The switch is named by the title** (`aria-labelledby`) and described by the line under it, so a screen reader hears
 *   "Handoff Flows, switch, on, Send AVs through other domains in turn…" and never the title twice.
 * - **A note** (`note`) goes under the line with an info glyph: what flipping it will do ("Off when you save. Nothing in it is
 *   deleted."). It joins the switch's description, and it sits in a polite live region, so it is heard when it appears.
 * - **Disabled** greys the title and the switch. The line and the note stay readable: they are often the reason.
 * - It draws the rule under itself, as the design draws one under every row, the last one too.
 *
 * It is controlled and saves nothing: `onChange` reports a flip. A switch here usually waits for the page's Save; when it
 * saves on the spot, pass the save's `status` (see `Toggle`).
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add the
 * token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export interface ModuleRowProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title' | 'onChange'> {
  /** The area's name: "Handoff Flows". It names the switch. */
  title: React.ReactNode;
  /** One line on what the area is. It describes the switch; don't repeat the title in it. */
  description?: React.ReactNode;
  /** On or off. */
  checked: boolean;
  /** The switch was flipped. */
  onChange?: (checked: boolean) => void;
  /** A note under the line, with an info glyph: what the flip will do. Announced when it appears. */
  note?: React.ReactNode;
  /** Greys the title and locks the switch. */
  disabled?: boolean;
  /** How a save of the switch is going, when it saves on the spot. See `Toggle`. */
  status?: ToggleProps['status'];
}

export const ModuleRow = React.forwardRef<HTMLDivElement, ModuleRowProps>(
  ({ className, title, description, checked, onChange, note, disabled = false, status, ...props }, ref) => {
    const id = React.useId();
    const titleId = `${id}-title`;
    const descriptionId = `${id}-description`;
    const noteId = `${id}-note`;
    const hasDescription = description !== undefined && description !== null && description !== false;
    const hasNote = note !== undefined && note !== null && note !== false;
    const describedBy = [hasDescription && descriptionId, hasNote && noteId].filter(Boolean).join(' ') || undefined;

    return (
      <div
        ref={ref}
        className={cn('flex items-center gap-4 border-b border-stroke-subtle py-4 font-sans', className)}
        {...props}
      >
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p id={titleId} className={cn('text-body-md-medium', disabled ? 'text-text-disabled' : 'text-text-primary')}>
            {title}
          </p>
          {hasDescription && (
            <p id={descriptionId} className="text-body-sm-regular text-text-secondary">
              {description}
            </p>
          )}
          {/* Always in the page, so a note that appears is announced: a region mounted with its first message is not. */}
          <div aria-live="polite" aria-atomic="true">
            {hasNote && (
              <p id={noteId} className="mt-1 flex items-center gap-1.5 text-body-sm-regular text-text-secondary">
                <Icon name="info" size={16} />
                <span>{note}</span>
              </p>
            )}
          </div>
        </div>
        <Toggle
          checked={checked}
          onChange={onChange}
          disabled={disabled}
          status={status}
          aria-labelledby={titleId}
          aria-describedby={describedBy}
          /* The pill sits on the row's right edge; its 40 target reaches out past it. */
          className="-mr-2 shrink-0"
        />
      </div>
    );
  },
);
ModuleRow.displayName = 'ModuleRow';
