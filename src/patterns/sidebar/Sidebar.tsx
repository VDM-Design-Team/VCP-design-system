import * as React from 'react';
import { cn } from '../../lib/cn';
import { Logo } from '../../atoms/logo';
import { Icon } from '../../atoms/icon';
import { Menu } from '../../components/menu';
import { Tooltip } from '../../atoms/tooltip';
import { SidebarItem, type SidebarSubItem } from '../../components/sidebar-item';
import type { IconName } from '../../atoms/icon';

/**
 * Sidebar — the app's primary navigation rail: logo, the nav set for whoever
 * is looking, and "Report a problem" pinned to the bottom. The last piece
 * `AppShell` is waiting on.
 *
 * Read off the Figma `SideBar` section (`2349:935`, audit batch 3, 8 Sep
 * 2026). `VCP_SideBar` has eight variants — **four user types, each with a
 * minimised twin** at 76 against 256 expanded.
 *
 * **This owns the nav vocabulary, and that is deliberate.** The design does:
 * `_VCP_SideBar_Item_Preset` is twelve named rows, and which of them each user
 * type sees is drawn, not configured. That makes it unlike the status chains,
 * where a domain names its own steps and the component had to take them as
 * data (issue #68). Here the list is the design's, so it lives in
 * `NAV_BY_USER_TYPE` — one place, the way `StatusTag` owns status → tone.
 * `items` overrides it for the cases the design has not drawn.
 *
 * `Status` is in the preset set but in no rail. **Confirmed 8 Sep 2026: not a
 * nav item**, so it is not here.
 *
 * **Collapsed rows get a `Tooltip`.** `SidebarItem` deliberately does not wrap
 * itself — a tooltip on every row of an expanded rail would be noise — so the
 * promise its docs make is kept here.
 *
 * Every class below resolves to a design token from the VCP Figma variables.
 * If you need a value that isn't here, add the token in `tokens/` first —
 * never hardcode a hex, px value, or arbitrary Tailwind class. ds-lint-ignore
 */

/** Who is looking. The design draws a rail per type; `Admin Dev` is one of them. */
export type SidebarUserType = 'user' | 'user-dev' | 'admin' | 'admin-dev' | 'super-admin';

/**
 * A row under `Archive` or `Planning`. With a `key` and no `href` or
 * `onNavigate` of its own, it is a destination like any top-level row:
 * pressing it calls the rail's `onNavigate` with the key, and it is the
 * current page when `active` is that key.
 */
export interface SidebarNavSubItem extends SidebarSubItem {
  /** Stable identity, never shown. What `active` matches and `onNavigate` reports. */
  key?: string;
}

export interface SidebarNavItem {
  /** Stable identity, never shown. What `active` matches and `onNavigate` reports. */
  key: string;
  label: string;
  icon: IconName;
  href?: string;
  /** Sub-rows. `Archive` and `Planning` are the two the design gives them to. */
  items?: readonly SidebarNavSubItem[];
}

/* The twelve presets, less `Status`. Labels are the design's own; the glyphs
   are Phosphor's, chosen by rendering them beside the Figma frame. Dashboard is
   the one the design draws with a Heroicons glyph Phosphor has no equivalent
   for, so `rectangle-group` is an in-house redraw — see docs/icon.md. */
const DASHBOARD: SidebarNavItem = { key: 'dashboard', label: 'Dashboard', icon: 'rectangle-group' };
const MY_VALUES: SidebarNavItem = { key: 'my-values', label: 'My Values', icon: 'lightbulb' };
const ASSIGNED: SidebarNavItem = { key: 'assigned', label: 'Assigned', icon: 'assigned-value' };
const DRAFTS: SidebarNavItem = { key: 'drafts', label: 'Drafts', icon: 'file' };
const TASK_LOG: SidebarNavItem = { key: 'task-log', label: 'Task Log Trail', icon: 'list-dashes' };
const MANAGE: SidebarNavItem = { key: 'manage', label: 'Manage', icon: 'rectangle-stack' };
/* V2 Handoff Flows (AV VCP-14289): the routes that send an AV through several domains. An Admin's after Task Log Trail, a
   super admin's before Contact List, where V2 had it (decided 2 December 2026). The `git-branch` glyph is the one
   `HandoffFlowJourney` heads its card with. */
const FLOWS: SidebarNavItem = { key: 'flows', label: 'Handoff Flows', icon: 'git-branch' };
const ARCHIVE: SidebarNavItem = {
  key: 'archive',
  label: 'Archive',
  icon: 'archive',
  items: [
    { key: 'archive/completed', label: 'Completed' },
    { key: 'archive/rejected', label: 'Rejected' },
    { key: 'archive/backlogs', label: 'Backlogs' },
    /* Deleted Values (AV VCP-14510): in every rail with Archive. Everyone can open it; what each person sees there, and
       whether they can restore, is the page's to say (decided 23 December 2026). */
    { key: 'archive/deleted', label: 'Deleted' },
  ],
};
const PLANNING: SidebarNavItem = {
  key: 'planning',
  label: 'Planning',
  icon: 'rows',
  items: [
    { key: 'planning/planning-list', label: 'Planning List' },
    { key: 'planning/gantt-chart', label: 'Gantt Chart' },
    { key: 'planning/holiday-registry', label: 'Holiday Registry' },
  ],
};

/* V2's Kanban Board (AV VCP-14299): the Development domain's stages of a cycle. Right after My Values, for the
   domain's Admins and its Users, as the Kanban frames draw it (K1, K11; decided 3 December 2026). Only Development has
   it, so it is in the two `-dev` rails; Page access can still turn it off for a domain's Users or Admins (`hiddenRows`). */
const KANBAN: SidebarNavItem = { key: 'kanban', label: 'Kanban Board', icon: 'kanban' };

/* A user reads the Holiday Registry but has no Planning group, so for them it is a row of its own (decided
   9 Nov 2026; Figma's user rail drew it, twice). Same key as the Planning sub-row: one page, one route. */
const HOLIDAY_REGISTRY: SidebarNavItem = { key: 'planning/holiday-registry', label: 'Holiday Registry', icon: 'calendar-dots' };

/** Which rows each user type sees. From the eight `VCP_SideBar` variants, plus the user's Holiday Registry. */
export const NAV_BY_USER_TYPE: Record<SidebarUserType, readonly SidebarNavItem[]> = {
  user: [DASHBOARD, MY_VALUES, ASSIGNED, DRAFTS, TASK_LOG, HOLIDAY_REGISTRY, ARCHIVE],
  'user-dev': [DASHBOARD, MY_VALUES, KANBAN, ASSIGNED, DRAFTS, TASK_LOG, HOLIDAY_REGISTRY, ARCHIVE],
  admin: [DASHBOARD, MY_VALUES, MANAGE, ASSIGNED, DRAFTS, TASK_LOG, FLOWS, ARCHIVE],
  'admin-dev': [DASHBOARD, MY_VALUES, KANBAN, PLANNING, MANAGE, ASSIGNED, DRAFTS, TASK_LOG, FLOWS, ARCHIVE],
  'super-admin': [
    DASHBOARD,
    { key: 'accounts', label: 'Accounts', icon: 'users-three' },
    /* What a Project Manager can do, for all of them at once (VCP v2, Figma's Project Manager section, screen 05, 9 Dec 2026):
       under Accounts, where the role is given. */
    { key: 'permissions', label: 'Permissions', icon: 'shield-check' },
    { key: 'domains', label: 'Domains', icon: 'globe' },
    /* Where a super admin sets each domain's points for a quarter (Figma's Domain Budget Edit, 696:54963). */
    { key: 'domain-budget', label: 'Domain Budget', icon: 'wallet' },
    FLOWS,
    { key: 'contact-list', label: 'Contact List', icon: 'list-dashes' },
  ],
};

/* Leaves out the rows that are off for this person, and a group whose rows are all off. A sub-row with no key can't be
   named, so it stays. */
const withoutHidden = (nav: readonly SidebarNavItem[], hidden?: readonly string[]): readonly SidebarNavItem[] => {
  if (!hidden?.length) return nav;
  return nav.flatMap((item) => {
    if (hidden.includes(item.key)) return [];
    if (!item.items) return [item];
    const kept = item.items.filter((sub) => sub.key === undefined || !hidden.includes(sub.key));
    return kept.length ? [{ ...item, items: kept }] : [];
  });
};

/* The Admin rail a User's given rows take their place from: a Development User's is Admin Dev's. */
const GIVEN_FROM: Partial<Record<SidebarUserType, SidebarUserType>> = { user: 'admin', 'user-dev': 'admin-dev' };

/* Adds the rows Page access gives this person, each where the Admin rail has it: just after the nearest row above it
   there that this rail has too. A given sub-row brings its group holding only what was given, and the group takes in
   any row of this rail that is one of its own pages, so a User's Holiday Registry moves into Planning and no page is
   listed twice. A key the Admin rail doesn't have, or a row this rail has already, changes nothing (decided
   9 Dec 2026; Figma 13e). */
const withGiven = (
  nav: readonly SidebarNavItem[],
  given: readonly string[] | undefined,
  admin: readonly SidebarNavItem[] | undefined,
): readonly SidebarNavItem[] => {
  if (!given?.length || !admin) return nav;
  let out = [...nav];
  const has = (key: string) => out.some((row) => row.key === key);
  admin.forEach((row, i) => {
    if (has(row.key)) return;
    let add: SidebarNavItem | undefined;
    if (given.includes(row.key)) add = row;
    else if (row.items && row.items.some((sub) => sub.key !== undefined && given.includes(sub.key))) {
      add = { ...row, items: row.items.filter((sub) => sub.key !== undefined && (given.includes(sub.key) || has(sub.key))) };
    }
    if (!add) return;
    const own = new Set(add.items?.map((sub) => sub.key));
    out = out.filter((r) => !own.has(r.key));
    const above = admin.slice(0, i).reverse().find((r) => has(r.key));
    out.splice(above ? out.findIndex((r) => r.key === above.key) + 1 : 0, 0, add);
  });
  return out;
};

export interface SidebarProps extends Omit<React.HTMLAttributes<HTMLElement>, 'onChange'> {
  /** Which rail the design draws. Ignored when `items` is given. */
  userType?: SidebarUserType;
  /** Override the nav set — for a rail the design has not drawn yet. */
  items?: readonly SidebarNavItem[];
  /**
   * Keys of the rows this person can't open here: a page Page access turns off for them, or a page whose module is off
   * for the domain. A top-level row (`'task-log'`) or a sub-row (`'planning/gantt-chart'`). Each is left out, and a group
   * with none of its rows left goes too, so the rail shows only what opens (decided 9 Dec 2026; Figma 13a–13c). Applies
   * to `items` as well.
   */
  hiddenRows?: readonly string[];
  /**
   * Keys of the Admin rows Page access gives this domain's Users: `'manage'` for Manage AVs, or a Planning page
   * (`'planning/planning-list'`, `'planning/gantt-chart'`). Each comes in where the Admin rail has it (Admin Dev's for
   * `user-dev`): Planning and Manage after Kanban Board. A given Planning page brings the Planning group with only what
   * was given, and the User's own Holiday Registry row moves into it (decided 9 Dec 2026; Figma 13e). For the `user` and
   * `user-dev` rails only; ignored with `items`. A key that's also in `hiddenRows` isn't given, and brings nothing with it.
   */
  givenRows?: readonly string[];
  /**
   * The person is a Project Manager here: a User's rail gets **Manage**, where the Admin rail has it (after My Values;
   * after Kanban Board in Development), listing only their projects' AVs (decided 9 Dec 2026; Figma's Project Manager
   * section, 10). For the `user` and `user-dev` rails; an Admin has Manage already, and Admin wins (Figma 09). Ignored with
   * `items`; `hiddenRows` still takes it away.
   */
  projectManager?: boolean;
  /**
   * The `key` of the current row — a top-level row (`'drafts'`) or a sub-row
   * (`'planning/gantt-chart'`). A sub-row's group starts open.
   */
  active?: string;
  /**
   * Keys of the rows with sub-items that start open — `'archive'`,
   * `'planning'`. Each still opens and closes on its own after that.
   */
  defaultOpen?: readonly string[];
  /** A row press, for rows without an `href`: a top-level row's key or a sub-row's. */
  onNavigate?: (key: string) => void;
  /** The 76-wide rail: glyphs only, labels in tooltips. */
  collapsed?: boolean;
  /** Omit to hide the floating toggle entirely. */
  onToggleCollapse?: () => void;
  /**
   * The domain switcher above the nav. **Off by default**, matching the
   * design, where it sits in the rail as a hidden layer.
   */
  showDomainSelector?: boolean;
  /** The domain the person is in. Leave it out when they are in none, and the switcher says `domainPlaceholder`. */
  domain?: string;
  domains?: readonly string[];
  onDomainChange?: (domain: string) => void;
  /**
   * What the switcher says while no `domain` is chosen. Default "Choose a domain": the domain they were in was
   * switched off, and they pick another (decided 8 Dec 2026; Figma 12a).
   */
  domainPlaceholder?: string;
  /** The accessible name of the `<nav>`. Say what it navigates. */
  label?: string;
}

export const Sidebar = React.forwardRef<HTMLElement, SidebarProps>(
  (
    {
      className,
      userType = 'user',
      items,
      hiddenRows,
      givenRows,
      projectManager,
      active,
      defaultOpen,
      onNavigate,
      collapsed,
      onToggleCollapse,
      showDomainSelector,
      domain,
      domains,
      onDomainChange,
      domainPlaceholder = 'Choose a domain',
      label = 'Main',
      ...props
    },
    ref,
  ) => {
    const givenFrom = GIVEN_FROM[userType];
    /* A page that's off isn't given, so it brings nothing with it: with Cycles off, a given Planning List doesn't pull
       the User's Holiday Registry into a Planning group of one (decided 9 Dec 2026, #564's review). */
    const given = [...(givenRows ?? []), ...(projectManager ? [MANAGE.key] : [])].filter((key) => !hiddenRows?.includes(key));
    const nav = withoutHidden(
      items ?? withGiven(NAV_BY_USER_TYPE[userType], given, givenFrom && NAV_BY_USER_TYPE[givenFrom]),
      hiddenRows,
    );

    const renderItem = (item: SidebarNavItem) => {
      /* A keyed sub-row is a destination like a top-level row: the rail reports
         it and marks it current. A sub-row's own href, onNavigate or selected
         still wins, so an `items` override behaves as it always has. */
      const subRows = item.items?.map(({ key, ...sub }): SidebarSubItem => {
        if (key === undefined) return sub;
        return {
          ...sub,
          onNavigate: sub.href ? undefined : (sub.onNavigate ?? (() => onNavigate?.(key))),
          selected: sub.selected ?? active === key,
        };
      });
      const holdsActive = !!item.items?.some((sub) => sub.key !== undefined && sub.key === active);
      const row = (
        <SidebarItem
          label={item.label}
          icon={item.icon}
          href={item.href}
          onNavigate={item.href ? undefined : () => onNavigate?.(item.key)}
          selected={active === item.key}
          collapsed={collapsed}
          items={subRows}
          /* The current page's group starts open, so the selected sub-row shows —
             in the expanded rail only: collapsed, the group is a flyout, which
             must not pop open over the page on load. */
          defaultOpen={defaultOpen?.includes(item.key) || (holdsActive && !collapsed)}
        />
      );
      /* The label is hidden in the rail, so the tooltip is the only way a
         sighted user learns what the glyph means. Expanded rows show their
         label already, and a tooltip on each would be noise. */
      return collapsed ? (
        /* The row is named by the same label: shown, not described again. */
        <Tooltip key={item.key} content={item.label} placement="right" describe={false}>
          {row}
        </Tooltip>
      ) : (
        <React.Fragment key={item.key}>{row}</React.Fragment>
      );
    };

    return (
      <aside
        ref={ref}
        className={cn(
          'relative flex shrink-0 flex-col border-r border-stroke-default bg-surface-elevated',
          'py-5 transition-[width] duration-200',
          collapsed ? 'w-19' : 'w-64',
          className,
        )}
        {...props}
      >
        {/* The design gives the wordmark 200 of the rail's 256. At the atom's
            default `h-7` it wants 212 and flex squeezes it to fit — a distorted
            logo — so the width is set and the height follows. Collapsed, the
            diamond is 20 wide: the size it is inside that 200 lockup, so it
            does not grow when the rail collapses (design review, 7 Oct 2026).
            Both start 22 in, which centres the diamond on the nav glyphs' axis
            (12 rail padding + 8 row padding + half a 24 glyph box = 32), so
            the mark stays put and the wordmark simply appears beside it. */}
        <div className={cn('flex items-center pl-5.5', !collapsed && 'pr-8')}>
          <Logo
            collapsed={collapsed}
            decorative
            className={cn('h-auto shrink-0', collapsed ? 'w-5' : 'w-50')}
          />
        </div>

        <div className="mt-10 flex flex-1 flex-col gap-8 px-3">
          {showDomainSelector && !collapsed && (
            /* Figma's `_Domain_Selection_Dropdown`: a filled trigger with a
               `neutral.outline.border` stroke and an up-down caret, opening the
               system's `Menu`, which marks the current domain. Not the native
               `Select`, whose popup cannot be drawn. */
            <Menu
              className="w-full"
              panelClassName="w-full"
              /* `absolute`, so `w-full` is the trigger's width: a `fixed` panel's
                 `w-full` is the whole screen's. The rail has no `overflow` to clip it. */
              strategy="absolute"
              align="left"
              items={(domains ?? []).map((name) => ({
                key: name,
                label: name,
                selected: name === domain,
              }))}
              onSelect={(key) => key && onDomainChange?.(key)}
              trigger={
                <button
                  type="button"
                  disabled={!domains?.length}
                  /* The visible words lead the name, so a voice user can say what they see. */
                  aria-label={domain ? `Domain: ${domain}. Change domain` : `${domainPlaceholder}. No domain chosen`}
                  className={cn(
                    /* h-10: the 40 minimum target; the 14/20 text centres in it. */
                    'group flex h-10 w-full items-center justify-between gap-2.5 rounded-md px-3',
                    'bg-surface-neutral-subtle text-left font-sans text-body-sm-medium text-text-secondary',
                    /* The neutral outline family's states, as the outline Button
                       uses: the border steps darker on hover, and stays at the
                       pressed step while the menu is open. */
                    'cursor-pointer border border-neutral-outline-border-default transition-colors',
                    'hover:bg-neutral-outline-surface-hover hover:border-neutral-outline-border-hover',
                    'active:bg-neutral-outline-surface-pressed active:border-neutral-outline-border-pressed',
                    'aria-expanded:bg-neutral-outline-surface-pressed aria-expanded:border-neutral-outline-border-pressed',
                    'disabled:cursor-not-allowed disabled:border-neutral-outline-border-disabled disabled:bg-surface-neutral-subtle disabled:text-neutral-outline-content-disabled',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
                  )}
                >
                  <span className="min-w-0 truncate">{domain ?? domainPlaceholder}</span>
                  <Icon
                    name="caret-up-down"
                    size="md"
                    /* Follows the border through every state, so the two always
                       read as one control. */
                    className={cn(
                      'shrink-0 text-neutral-outline-border-default transition-colors',
                      'group-hover:text-neutral-outline-border-hover',
                      'group-active:text-neutral-outline-border-pressed',
                      'group-aria-expanded:text-neutral-outline-border-pressed',
                      'group-disabled:text-neutral-outline-border-disabled',
                    )}
                  />
                </button>
              }
            />
          )}
          <nav aria-label={label} className="flex flex-col gap-2">
            {nav.map(renderItem)}
          </nav>
        </div>

        {/* The design pins one row to the bottom of every rail. At least 32
            above it (`mt-8`), so even a rail with no room to spare shows a gap
            and the row reads as pinned to the bottom, not as the last nav item. */}
        <div className="mt-8 flex flex-col px-3">
          {renderItem({ key: 'report', label: 'Report a problem', icon: 'warning' })}
        </div>

        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'}
            aria-expanded={!collapsed}
            /* Straddles the rail's right edge, as the design draws it. */
            className={cn(
              'absolute -right-4 top-4 grid size-8 place-items-center rounded-pill',
              'border border-stroke-default bg-surface-elevated text-text-secondary shadow-card',
              'hover:bg-surface-brand-faint active:bg-surface-brand-subtle',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
            )}
          >
            <Icon name={collapsed ? 'caret-double-right' : 'caret-double-left'} size="sm" />
          </button>
        )}
      </aside>
    );
  },
);
Sidebar.displayName = 'Sidebar';
