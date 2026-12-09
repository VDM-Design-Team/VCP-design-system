import * as React from 'react';
import { cn } from '../../lib/cn';
import { Icon } from '../../atoms/icon';
import { Toggle } from '../../atoms/toggle';

/**
 * PermissionsTable — what one role can do: a row per right, grouped, with a switch for the role being set (**Project Manager**) and a
 * locked **Always** for the role that always has every right (**Admin**). Built to the Permissions page in Figma (VCP Pages - Flows →
 * Project Manager section 2394:2471, screens 05 and 06, called final 9 Dec 2026), which draws it from the Page access table's rows.
 * Modelled on `PageAccessTable`.
 *
 * - **Each switch is named by its right and its column** ("Delete AVs Project Manager"), from the row's and the column's own headers.
 * - **The Always cell is words, not a switch**: a lock and "Always", so nobody reads it as a control.
 *
 * It is controlled and saves nothing: `values` come in, `onChange` reports a flip. A real `<table>`, named by `caption`, with column
 * headers, a row header per right and a header per group.
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add the token in
 * `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class.
 */

/** One right: something the role can be let do. */
export interface PermissionsTableRight {
  id: string;
  /** What it lets them do, as a line: "Accept or reject pending AVs". */
  title: string;
}

/** The rights of one area, under its name. */
export interface PermissionsTableGroup {
  id: string;
  /** "Incoming AVs". */
  title: string;
  rights: readonly PermissionsTableRight[];
}

export interface PermissionsTableProps extends Omit<React.TableHTMLAttributes<HTMLTableElement>, 'children' | 'onChange'> {
  groups: readonly PermissionsTableGroup[];
  /** Each right on or off, by id. A right that is missing is off. */
  values: Readonly<Record<string, boolean>>;
  /** A switch was flipped: the right, and whether the role now has it. */
  onChange?: (rightId: string, on: boolean) => void;
  /** Locks every switch: while a save is in flight. */
  disabled?: boolean;
  /** The table's accessible name. */
  caption?: string;
  /** The first column's header. */
  rightsLabel?: string;
  /** The role whose rights the switches set: its column's header. */
  role?: string;
  /** The role that always has every right: its column's header. */
  alwaysRole?: string;
  /** What each of its cells says. */
  alwaysLabel?: string;
}

/* Figma 05's header: 4 above, 8 below, in the lighter label grey. */
const head = 'pt-1 pb-2 text-left align-middle text-label-sm-semibold text-text-secondary';

export const PermissionsTable = React.forwardRef<HTMLTableElement, PermissionsTableProps>(
  (
    {
      className,
      groups,
      values,
      onChange,
      disabled = false,
      caption = 'Permissions',
      rightsLabel = 'What they can do',
      role = 'Project Manager',
      alwaysRole = 'Admin',
      alwaysLabel = 'Always',
      ...props
    },
    ref,
  ) => {
    const id = React.useId();
    const roleHead = `${id}-role`;

    return (
      <table ref={ref} className={cn('w-full border-collapse font-sans', className)} {...props}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-stroke-subtle">
            <th scope="col" className={head}>
              {rightsLabel}
            </th>
            <th scope="col" id={roleHead} className={cn(head, 'w-40')}>
              {role}
            </th>
            <th scope="col" className={cn(head, 'w-60')}>
              {alwaysRole}
            </th>
          </tr>
        </thead>
        {groups.map((group, g) => (
          <tbody key={group.id}>
            <tr>
              <th scope="rowgroup" colSpan={3} className="pt-5 text-left align-middle text-body-sm-semibold text-text-primary">
                {group.title}
              </th>
            </tr>
            {group.rights.map((right, r) => {
              const rowHead = `${id}-g${g}-r${r}`;
              return (
                <tr key={right.id} className="border-b border-stroke-subtle">
                  <th
                    scope="row"
                    id={rowHead}
                    className="py-2 pr-4 text-left align-middle text-body-md-regular font-normal text-text-primary"
                  >
                    {right.title}
                  </th>
                  <td className="py-1 align-middle">
                    <Toggle
                      checked={Boolean(values[right.id])}
                      disabled={disabled}
                      aria-labelledby={`${rowHead} ${roleHead}`}
                      onChange={(on) => onChange?.(right.id, on)}
                      /* The pill lines up with the column's header; its 40 target reaches out past it. */
                      className="-ml-2"
                    />
                  </td>
                  <td className="py-1 align-middle">
                    <span className="inline-flex items-center gap-1.5 text-body-sm-regular text-text-secondary">
                      <Icon name="lock-simple" size={16} />
                      {alwaysLabel}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        ))}
      </table>
    );
  },
);
PermissionsTable.displayName = 'PermissionsTable';
