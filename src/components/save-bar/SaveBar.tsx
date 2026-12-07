import * as React from 'react';
import { cn } from '../../lib/cn';
import { Button } from '../../atoms/button';

/**
 * SaveBar — the foot of a form that saves as a whole: how many changes are waiting ("3 unsaved changes", or "No unsaved
 * changes"), then **Cancel** and **Save Changes**. Built to the domain page in Figma (VCP Pages - Flows → Domain Page, "Domain
 * settings · VCP v2", 3 Dec 2026), where one bar saves all three tabs.
 *
 * - **Save Changes is off until there is something to save** (`canSave`, by default "there are changes"). It is off by
 *   `aria-disabled`, not `disabled`, so it **keeps focus**: after a save it stays the focused control rather than dropping the
 *   person onto the page. Its description is the count, so it is heard as "Save Changes, dimmed, No unsaved changes".
 * - **While saving** (`loading`) Save Changes spins and Cancel is off.
 * - **The count is a polite status**: each change is heard ("1 unsaved change") after the control that made it.
 *
 * It saves nothing and asks nothing: `onSave` and `onCancel` report the presses. What Cancel does (leave, or ask first when there
 * are changes) is the page's.
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add the
 * token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export interface SaveBarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** How many changes are waiting to be saved. */
  changes: number;
  /** Whether Save Changes can be pressed. Default: there are changes. Pass `false` when the changes are not valid yet. */
  canSave?: boolean;
  /** A save is in flight: Save Changes spins, Cancel is off. */
  loading?: boolean;
  /** Save Changes was pressed (and could be). */
  onSave: () => void;
  /** Cancel was pressed. */
  onCancel: () => void;
  /** Save Changes' words. */
  saveLabel?: string;
  /** Cancel's words. */
  cancelLabel?: string;
}

/** "No unsaved changes", "1 unsaved change", "3 unsaved changes". */
export const unsavedChangesLabel = (changes: number): string =>
  changes <= 0 ? 'No unsaved changes' : `${changes} unsaved ${changes === 1 ? 'change' : 'changes'}`;

export const SaveBar = React.forwardRef<HTMLDivElement, SaveBarProps>(
  (
    {
      className,
      changes,
      canSave = changes > 0,
      loading = false,
      onSave,
      onCancel,
      saveLabel = 'Save Changes',
      cancelLabel = 'Cancel',
      ...props
    },
    ref,
  ) => {
    const countId = React.useId();
    const off = !canSave && !loading;
    return (
      <div
        ref={ref}
        className={cn('flex flex-wrap items-center justify-between gap-x-4 gap-y-3 font-sans', className)}
        {...props}
      >
        <p id={countId} role="status" className="text-body-sm-regular text-text-tertiary">
          {unsavedChangesLabel(changes)}
        </p>
        <div className="flex items-center gap-3">
          <Button type="button" variant="secondary" disabled={loading} onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button
            type="button"
            loading={loading}
            /* Off, but focusable: `aria-disabled` swallows the press, and a save that empties the count leaves focus here. */
            aria-disabled={off || undefined}
            aria-describedby={countId}
            onClick={onSave}
          >
            {saveLabel}
          </Button>
        </div>
      </div>
    );
  },
);
SaveBar.displayName = 'SaveBar';
