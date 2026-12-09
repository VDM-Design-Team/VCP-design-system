import * as React from 'react';
import { cn } from '../../lib/cn';
import { Icon } from '../../atoms/icon';
import { Toggle } from '../../atoms/toggle';

/**
 * PageAccessTable — who opens which page in a domain: a row per page, grouped by area, with a switch for **Admin** and one for
 * **User**. Built to the Page access tab of Figma's domain page (VCP Pages - Flows → Domain Page, "Domain settings · VCP v2",
 * 3 Dec 2026). Part of the V2 Domains AV (VCP-14294). Modelled on `DomainAccessTable`.
 *
 * - **A page can be Admins only** (`adminsOnly`): the Admin Panel, the Handoff Flows page. Its User cell is a lock and the words "Admins
 *   only", with no switch, so nobody can open it to Users by mistake.
 * - **A group can be off** (`disabled`, with a `note` saying why): its switches lock and its title and pages grey, but the note
 *   stays readable. The domain page turns a group off while the module it belongs to is off ("Cycles is off for Product…").
 * - **Each switch is named by its page and its column** ("Planning List Admin"), from the row's and the column's own headers.
 *
 * It is controlled and saves nothing: `values` come in, `onChange` reports a flip. A real `<table>`, named by `caption`, with
 * column headers, a row header per page and a header per group.
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add the
 * token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class.
 */

/** A page whose access is set here. */
export interface PageAccessPage {
  id: string;
  /** The page's name, as the sidebar says it: "Manage AVs", "Gantt Chart". */
  title: string;
  /** Only Admins can ever open it (the Admin Panel, the Handoff Flows page): the User column shows a lock, not a switch. */
  adminsOnly?: boolean;
}

/** The pages of one area, under its name. */
export interface PageAccessGroup {
  id: string;
  /** The area's name: "Added Values", "Cycles". */
  title: string;
  pages: readonly PageAccessPage[];
  /** Locks the group's switches and greys its title and pages: the area is off. */
  disabled?: boolean;
  /** A line under the group's title, in readable text: why it is off, and where to turn it on. */
  note?: React.ReactNode;
}

/** Who opens a page. */
export interface PageAccess {
  admin: boolean;
  user: boolean;
}

/** Each page's access, by page id. A page that is missing opens to nobody. */
export type PageAccessValues = Readonly<Record<string, PageAccess>>;

/** A column of switches. */
export type PageAccessRole = keyof PageAccess;

export interface PageAccessTableProps extends Omit<React.TableHTMLAttributes<HTMLTableElement>, 'children' | 'onChange'> {
  groups: readonly PageAccessGroup[];
  values: PageAccessValues;
  /** A switch was flipped: the page, the column, and whether that role now opens it. */
  onChange?: (pageId: string, role: PageAccessRole, open: boolean) => void;
  /** Locks every switch: while a save is in flight. */
  disabled?: boolean;
  /** The table's accessible name. */
  caption?: string;
  /** What an Admins-only page's User cell says. */
  adminsOnlyLabel?: string;
}

/* Figma's Page access tab draws its header lighter and tighter than a group's title: label grey, 4 above, 8 below (review of #571,
   9 Dec 2026). */
const head = 'pt-1 pb-2 text-left align-middle text-label-sm-semibold text-text-secondary';
const cell = 'py-1 align-middle';
const CLOSED: PageAccess = { admin: false, user: false };

export const PageAccessTable = React.forwardRef<HTMLTableElement, PageAccessTableProps>(
  (
    { className, groups, values, onChange, disabled = false, caption = 'Page access', adminsOnlyLabel = 'Admins only', ...props },
    ref,
  ) => {
    const id = React.useId();
    const adminHead = `${id}-admin`;
    const userHead = `${id}-user`;

    return (
      <table ref={ref} className={cn('w-full border-collapse font-sans', className)} {...props}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-stroke-subtle">
            <th scope="col" className={head}>
              Page
            </th>
            <th scope="col" id={adminHead} className={cn(head, 'w-40')}>
              Admin
            </th>
            <th scope="col" id={userHead} className={cn(head, 'w-60')}>
              User
            </th>
          </tr>
        </thead>
        {groups.map((group, g) => {
          const off = disabled || Boolean(group.disabled);
          /* A group that is off is inactive as a whole: its rows say so (`aria-disabled` is the row role's own), and its
             greyed title and page names, labels of switches that are off, are exempt from the contrast minimum. */
          const inactive = group.disabled ? true : undefined;
          return (
            <tbody key={group.id}>
              <tr aria-disabled={inactive}>
                <th
                  scope="rowgroup"
                  colSpan={3}
                  className={cn(
                    'pt-5 text-left align-middle text-body-sm-semibold',
                    group.disabled ? 'text-text-disabled' : 'text-text-primary',
                  )}
                >
                  {group.title}
                </th>
              </tr>
              {group.note !== undefined && group.note !== null && group.note !== false && (
                <tr aria-disabled={inactive}>
                  <td colSpan={3} className="pb-1 text-body-sm-regular text-text-secondary">
                    {group.note}
                  </td>
                </tr>
              )}
              {group.pages.map((page, p) => {
                const rowHead = `${id}-g${g}-p${p}`;
                const access = values[page.id] ?? CLOSED;
                return (
                  <tr key={page.id} aria-disabled={inactive} className="border-b border-stroke-subtle">
                    <th
                      scope="row"
                      id={rowHead}
                      className={cn(
                        'py-2 text-left align-middle text-body-md-regular font-normal',
                        group.disabled ? 'text-text-disabled' : 'text-text-primary',
                      )}
                    >
                      {page.title}
                    </th>
                    <td className={cell}>
                      <Toggle
                        checked={access.admin}
                        disabled={off}
                        aria-labelledby={`${rowHead} ${adminHead}`}
                        onChange={(open) => onChange?.(page.id, 'admin', open)}
                        /* The pill lines up with the column's header; its 40 target reaches out past it. */
                        className="-ml-2"
                      />
                    </td>
                    <td className={cell}>
                      {page.adminsOnly ? (
                        <span
                          className={cn(
                            'inline-flex items-center gap-1.5 text-body-sm-regular',
                            group.disabled ? 'text-text-disabled' : 'text-text-secondary',
                          )}
                        >
                          <Icon name="lock-simple" size={16} />
                          {adminsOnlyLabel}
                        </span>
                      ) : (
                        <Toggle
                          checked={access.user}
                          disabled={off}
                          aria-labelledby={`${rowHead} ${userHead}`}
                          onChange={(open) => onChange?.(page.id, 'user', open)}
                          className="-ml-2"
                        />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          );
        })}
      </table>
    );
  },
);
PageAccessTable.displayName = 'PageAccessTable';
