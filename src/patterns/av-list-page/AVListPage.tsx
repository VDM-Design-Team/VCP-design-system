import * as React from 'react';
import { cn } from '../../lib/cn';
import { PROJECT_MANAGER_BULK_RIGHTS, type ProjectManagerRight, type ProjectManagerRights } from '../../lib/project-manager-rights';
import { Button } from '../../atoms/button';
import { Icon } from '../../atoms/icon';
import { EmptyState } from '../../components/empty-state';
import { MyValuesStats, type MyValuesStatsProps } from '../../components/my-values-stats';
import { PageTitle } from '../../components/page-title';
import { TableEmpty } from '../../components/table-empty';
import { DetailCardMenu, type DetailCardMenuProps } from '../../components/detail-card-menu';
import { AVTable, type AVTableProps, type AVTableRow } from '../av-table';
import { BulkActionBar, type BulkActionBarProps } from '../bulk-action-bar';
import { FilterBar, type FilterBarProps } from '../filter-bar';

/**
 * AVListPage — the main content of a page that lists Added Values: the title, an optional strip of totals, and the table with its filters. It goes in `AppShell`'s
 * `page` slot; the shell draws the sidebar, the top bar and the footer. Built to Figma's list pages: **My Values**, **Assigned**, **Drafts**, **Manage Added Values** and the
 * three **Archive** tabs (Completed, Rejected, Backlogged), and **Deleted Values** under them.
 *
 * **One layout, and the pages differ by what they pass** (the same typed sections as `DashboardPage`):
 *
 * - **My Values** passes `stats` (the totals strip, `MyValuesStats`) and `table.actions` (the ⋯ column).
 * - **Assigned** passes a title ("Assigned Values"), `table.selectable` and `bulk`: everyone's Assigned has the checkboxes and the bulk bar, as Figma draws the bar on it
 *   (`1707:168089`) with no role rules (design lead, 9 November 2026, confirmed 7 December).
 * - **The Archive tabs** are titled "Archived Values: Completed", "…: Rejected" and "…: Backlogged", and filter by **Priority, Tags and Date** only: each tab holds one status, so there is no Status filter.
 * - **Deleted Values** (`page="archive-deleted"`, AV VCP-14510) lists deleted AVs, each with the status it had. No Due Date. What is in it is the app's to choose, by who is
 *   looking: an Admin sees everything deleted in the domain; a Project Manager with the Delete right their projects' AVs and the ones they initiated (`projectManager`, which
 *   names the projects under the title); a User, or a Project Manager without the right, the ones they initiated (`viewOnly`). Whoever can restore gets a ⋯ in every row
 *   (View details, Restore) and a bar with Restore and Delete permanently; a row they can only view is `viewOnly` (its checkbox disabled, with why). `viewOnly` has no
 *   checkboxes and no bar, and View details alone in each ⋯. Its select-all says what it selects, "Select all on this page". A page clears the selection whenever
 *   the search, a filter, the sort, the page or its size changes, and says so (`toast(selectionCleared())`).
 * - **Drafts** passes `table.selectable` (the checkbox column).
 * - **Manage Added Values** passes a `filters` with the Assignee and Initiator fields.
 * - **In the Development domain**, **Manage** and **Assigned** also pass a `cycle` filter, preselected to the current cycle so nobody has to pick it (it can still be changed).
 *
 * **The filters sit inside the table's card**, above the rows (`TableCard`'s rule, as `AccountsTable` and `TaskLogTrail` do): the search, **Reset Filters** and **Filters** button, then the
 * field row the button opens. Figma draws them on the canvas above the card; the system puts them in it, so every table reads the same.
 *
 * **Bulk actions** (Drafts and Manage): pass `bulk` (`BulkActionBar`'s props) along with `table.selectable`, and the bar is stuck to the bottom of the table, centred over it, while rows
 * are selected. The table's own **Delete Selected** is left out (`table.onDeleteSelected`): the bar's **Delete** replaces it. When the selection empties and the bar goes, focus goes to the table's
 * select-all checkbox, so it is never dropped. Opening the confirmation and doing the change are the page's: the bar only asks.
 *
 * **A Project Manager's Manage** (Figma's Project Manager section, 10–11; decided 9 Dec 2026): pass `projectManager`, their projects and their rights. The subtitle names the
 * projects ("Only the Added Values of the projects you manage: VCP and OfferPump."), and the bar holds only what the rights allow (`PROJECT_MANAGER_BULK_RIGHTS`): by default
 * everything but **Delete**. The rows are the app's to choose: only those projects' AVs, in the domain the person is in.
 *
 * **An empty table says why**, through `TableEmpty` ("No added values yet.", or "No added values match “…”." with **Reset Filters** while a search is typed). Pass `table.empty` for other words.
 *
 * **It is controlled and holds no data.** The page owns the rows, the sort, the page, the search and which filters are open; this puts them in order, 16 apart and 32 in
 * from the sides.
 *
 * **Presets: `page` owns each page's setup** (2 December 2026). Pass `page="drafts"` (or `my-values`, `assigned`, `manage`, `archive-completed`, `archive-rejected`,
 * `archive-backlogged`, `archive-deleted`) and the pattern applies that page's own setup from `AV_LIST_PAGES`: its title, which filter fields it has, whether it has the checkbox column and the
 * bulk bar, the totals strip and the ⋯ column. The page then passes only its data and handlers; anything its page does not have is left out even if passed. So the app
 * and the stories share one setup, and a change to a page's setup here reaches every app with the release. Without `page` it is the typed sections as before.
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add the
 * token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class. ds-lint-ignore
 */
/** The list pages, each with its own preset. */
export type AVListPageKind =
  | 'my-values'
  | 'assigned'
  | 'drafts'
  | 'manage'
  | 'archive-completed'
  | 'archive-rejected'
  | 'archive-backlogged'
  | 'archive-deleted';

type FilterField = 'status' | 'priority' | 'tags' | 'period' | 'users' | 'cycle';

export interface AVListPagePreset {
  title: string;
  /** The filter fields this page has. The search, Reset and the Filters button are every page's. */
  filters: readonly FilterField[];
  /** The checkbox column and the bulk bar. */
  bulk: boolean;
  /** The totals strip (`MyValuesStats`). */
  stats: boolean;
  /** The ⋯ column, each row's `DetailCardMenu`. */
  rowMenu: boolean;
  /**
   * The rows are deleted AVs: each ⋯ is a deleted AV's menu, there is no Due Date column, select-all is "Select all on this page", and an empty list is a message in place of
   * the table, in its own words.
   */
  deleted?: boolean;
}

const BASE: readonly FilterField[] = ['priority', 'tags', 'status', 'period'];
/** A page whose rows all hold one status (Drafts, each Archive tab) has no Status filter: it could only ever offer that one. */
const ONE_STATUS: readonly FilterField[] = ['priority', 'tags', 'period'];

/**
 * Each list page's setup, as Figma's list pages draw them and as the stories show them. `cycle` is only drawn when the page passes it (the Development domain).
 */
export const AV_LIST_PAGES: Readonly<Record<AVListPageKind, AVListPagePreset>> = {
  'my-values': { title: 'My Values', filters: BASE, bulk: false, stats: true, rowMenu: true },
  assigned: { title: 'Assigned Values', filters: [...BASE, 'cycle'], bulk: true, stats: false, rowMenu: false },
  drafts: { title: 'Drafts', filters: ONE_STATUS, bulk: true, stats: false, rowMenu: false },
  manage: { title: 'Manage Added Values', filters: [...BASE, 'users', 'cycle'], bulk: true, stats: false, rowMenu: false },
  'archive-completed': { title: 'Archived Values: Completed', filters: ONE_STATUS, bulk: false, stats: false, rowMenu: false },
  'archive-rejected': { title: 'Archived Values: Rejected', filters: ONE_STATUS, bulk: false, stats: false, rowMenu: false },
  'archive-backlogged': { title: 'Archived Values: Backlogged', filters: ONE_STATUS, bulk: false, stats: false, rowMenu: false },
  /* Each AV keeps the status it had, so unlike the other Archive tabs it can be filtered by Status. */
  'archive-deleted': { title: 'Deleted Values', filters: BASE, bulk: true, stats: false, rowMenu: true, deleted: true },
};

const FIELDS: readonly FilterField[] = ['status', 'priority', 'tags', 'period', 'users', 'cycle'];

export interface AVListPageProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
  /** Which list page this is: its preset (`AV_LIST_PAGES`) sets the title and what the page has. Leave it out to pass every section yourself. */
  page?: AVListPageKind;
  /** The page's `h1`: "My Values", "Assigned Values", "Drafts"… Required without `page`; with it, the preset's title unless given. */
  title?: string;
  /** My Values and Deleted Values (with their `page`): each row's ⋯ menu, `DetailCardMenu`'s props for that row. The pattern draws the ⋯ and its menu. */
  rowMenu?: (row: AVTableRow) => Omit<DetailCardMenuProps, 'trigger' | 'label'>;
  /** The first load (`loading`: placeholder rows), or it failed (`error`: "Deleted Values couldn’t load" and Retry). The filters stay; the bulk bar waits. Default `ready`. */
  status?: 'ready' | 'loading' | 'error';
  /** Retry, after `status="error"`. Without it there is no Retry button. */
  onRetry?: () => void;
  /** A filter other than the search is on, so an empty list says nothing matches, not that there is nothing yet. */
  filtered?: boolean;
  /** The totals strip above the table. Only My Values has one. */
  stats?: MyValuesStatsProps;
  /** The search, Reset, the Filters button and the field row, in the table's card. Leave it out and the table has no filters. */
  filters?: FilterBarProps;
  /** The table: `AVTable`'s own props, without `filters` (those are the `filters` above). */
  table: Omit<AVTableProps, 'filters'>;
  /** The bar that appears over the table while rows are selected (Drafts, Manage). Pass it with `table.selectable`. `returnFocusRef` is the table's select-all checkbox unless you give another. */
  bulk?: BulkActionBarProps;
  /**
   * Manage, for a Project Manager: the projects they manage, which the subtitle names, and their rights, so the bar holds only what those allow. Pass the whole bar in `bulk`, as for
   * an Admin; this takes away the rest, and with nothing left there is no bar and no checkbox column. Leave it out for an Admin (Admin wins).
   * On Deleted Values (`archive-deleted`) the bar is the whole bar with the Delete right (and the projects are named under the title), and none without it. Ignored on the
   * other presets.
   */
  projectManager?: { projects: readonly string[]; rights: ProjectManagerRights };
  /**
   * Deleted Values (`page="archive-deleted"`), for someone who can only view: a User, or a Project Manager without the Delete right. Their list is
   * the AVs they initiated; there is no checkbox column and no bulk bar, and each row's ⋯ is View details alone (`rowMenu` with `role: 'user'`).
   * Ignored on the other presets.
   */
  viewOnly?: boolean;
}

/* "VCP", "VCP and OfferPump", "VCP, OfferPump and WHU". */
const listed = (names: readonly string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

/** What a Project Manager's Manage lists, as Figma 10's subtitle says it. A Project Manager with no projects left still has the page, empty (FigJam Admin · 08), and the
    subtitle says so (decided 9 Dec 2026, in the review of #576; Figma's Note · 10). */
const managedProjectsLine = (projects: readonly string[]) =>
  projects.length === 0
    ? 'You don’t manage any projects yet.'
    : `Only the Added Values of the ${projects.length === 1 ? 'project' : 'projects'} you manage: ${listed(projects)}.`;

/** What a Project Manager's Deleted Values lists (Figma VCP Pages - Flows `2592:13339`): their projects' deleted AVs, and the ones they initiated elsewhere. */
const deletedProjectsLine = (projects: readonly string[]) =>
  `Added Values from the ${projects.length === 1 ? 'project' : 'projects'} you manage (${listed(projects)}), and the ones you initiated.`;

type BulkChoice = BulkActionBarProps['actions'][number]['items'][number];

/* Rules left at the ends of a menu, or two in a row, once choices are taken out. */
const tidy = (items: readonly BulkChoice[]) => {
  const out: BulkChoice[] = [];
  for (const item of items) if (!item.divider || (out.length && !out[out.length - 1].divider)) out.push(item);
  while (out.length && out[out.length - 1].divider) out.pop();
  return out;
};

/* A Project Manager's bar: each choice only if its right is on (`PROJECT_MANAGER_BULK_RIGHTS`), a menu only while it has a choice left, Delete only with `delete`. A menu the
   mapping doesn't name isn't allowed by any right, so it goes too. Nothing left: no bar. */
function withRights(bulk: BulkActionBarProps, rights: ProjectManagerRights): BulkActionBarProps | undefined {
  const { actions: byAction, statuses, otherStatuses } = PROJECT_MANAGER_BULK_RIGHTS;
  const allowed = (right: ProjectManagerRight | undefined) => right !== undefined && rights[right];
  const actions = bulk.actions.flatMap((action) => {
    if (action.key !== 'status') return allowed(byAction[action.key]) ? [action] : [];
    const items = tidy(action.items.filter((item) => item.divider || allowed((item.key !== undefined && statuses[item.key]) || otherStatuses)));
    return items.some((item) => !item.divider) ? [{ ...action, items }] : [];
  });
  const onDelete = allowed(byAction.delete) ? bulk.onDelete : undefined;
  return actions.length || onDelete ? { ...bulk, actions, onDelete } : undefined;
}

export function AVListPage({
  className,
  page,
  title: titleProp,
  rowMenu,
  stats: statsProp,
  filters: filtersProp,
  table: tableProp,
  bulk: bulkProp,
  projectManager: projectManagerProp,
  viewOnly: viewOnlyProp,
  status = 'ready',
  onRetry,
  filtered,
  ...props
}: AVListPageProps) {
  const preset = page ? AV_LIST_PAGES[page] : undefined;
  /* The deleted AV whose row menu's Restore was pressed (see the effect below). */
  const restoring = React.useRef<string | null>(null);
  const title = titleProp ?? preset?.title ?? '';
  /* A preset keeps only what its page has. */
  const filters =
    preset && filtersProp
      ? (Object.fromEntries(
          Object.entries(filtersProp).filter(([key]) => !FIELDS.includes(key as FilterField) || preset.filters.includes(key as FilterField)),
        ) as FilterBarProps)
      : filtersProp;
  const stats = preset && !preset.stats ? undefined : statsProp;
  /* Deleted Values (decided 23 Dec 2026): an Admin restores and deletes permanently anything deleted in the domain; a Project Manager with the
     Delete right does the same for their own projects' AVs, and only views the ones they initiated elsewhere (the page marks those rows
     `viewOnly`). Without the right, a Project Manager only views, as a User does: no checkbox column, no bar. */
  const deletedPage = page === 'archive-deleted';
  const deletedManager = deletedPage && projectManagerProp?.rights.delete ? projectManagerProp : undefined;
  const viewOnly = deletedPage && (!!viewOnlyProp || (!!projectManagerProp && !deletedManager));
  const offered = (preset && !preset.bulk) || viewOnly ? undefined : bulkProp;
  const projectManager = preset && page !== 'manage' ? undefined : projectManagerProp;
  const bulk = offered && projectManager ? withRights(offered, projectManager.rights) : offered;
  const subtitle = projectManager
    ? managedProjectsLine(projectManager.projects)
    : deletedManager && deletedManager.projects.length > 0
      ? deletedProjectsLine(deletedManager.projects)
      : undefined;
  const presetTable: Omit<AVTableProps, 'filters'> = preset
    ? {
        ...tableProp,
        selectable: preset.bulk && !viewOnly ? (tableProp.selectable ?? !!bulk) : undefined,
        ...(preset.bulk && !viewOnly ? {} : { selected: undefined, onSelectedChange: undefined }),
        actions:
          preset.rowMenu && rowMenu
            ? (row) => {
                const menu = rowMenu(row);
                const own = preset.deleted
                  ? {
                      deleted: true,
                      onRestore: () => {
                        restoring.current = row.id;
                        menu.onRestore?.();
                      },
                    }
                  : {};
                return <DetailCardMenu {...menu} {...own} trigger="row" label={`Actions for ${row.ref}`} />;
              }
            : preset.rowMenu
              ? tableProp.actions
              : undefined,
        ...(preset.deleted ? { dueDate: false, selectAllLabel: 'Select all on this page' } : {}),
      }
    : tableProp;
  /* A Project Manager whose rights leave nothing on the bar has no rows to select; without Delete AVs, the table's own Delete Selected goes too. */
  const table: Omit<AVTableProps, 'filters'> = projectManager
    ? {
        ...presetTable,
        ...(offered && !bulk ? { selectable: undefined, selected: undefined, onSelectedChange: undefined } : {}),
        ...(projectManager.rights.delete ? {} : { onDeleteSelected: undefined }),
      }
    : presetTable;
  const root = React.useRef<HTMLDivElement>(null);
  /* When the selection empties the bar goes, and whatever had focus in it. Focus goes to the table's select-all checkbox, found in the page once it has drawn, or to the search box when
     the last row went and the table with it. */
  const selectAll = React.useRef<HTMLElement | null>(null);
  React.useEffect(() => {
    selectAll.current =
      root.current?.querySelector<HTMLElement>('thead input[type="checkbox"]') ?? root.current?.querySelector<HTMLElement>('input[type="search"]') ?? null;
  });
  /* A restored row takes its own ⋯ away, and focus with it. It goes to the same place, and only when it was lost. */
  React.useEffect(() => {
    if (restoring.current === null || table.rows.some((row) => row.id === restoring.current)) return undefined;
    restoring.current = null;
    const timer = setTimeout(() => {
      const active = document.activeElement;
      if (!active || active === document.body) selectAll.current?.focus();
    }, 0);
    return () => clearTimeout(timer);
  }, [table.rows]);
  const search = filters?.search;
  const onReset = filters?.onReset;
  /* With nothing to show the table says why, in the system's words: nothing yet, or (while a search is typed) nothing matches it. Its Reset puts the filters back
     and then goes away, so focus is handed to the search box, which stays. */
  const toSearch = () => window.requestAnimationFrame(() => root.current?.querySelector<HTMLElement>('input[type="search"]')?.focus());
  const deleted = preset?.deleted;
  const empty =
    table.empty ??
    (
      /* `h2`: the page's next heading after its `h1`, not EmptyState's default `h3`, which skipped a level. */
      <TableEmpty
        headingLevel={2}
        noun={deleted ? 'deleted added values' : 'added values'}
        icon={deleted ? 'trash' : undefined}
        hint={deleted && search?.trim() && !filtered ? 'Try a different title or ID.' : undefined}
        search={search}
        filtered={filtered}
        onReset={
          onReset &&
          (() => {
            onReset();
            toSearch();
          })
        }
      />
    );
  const failed = `${title} couldn’t load`;
  const message =
    status === 'error' ? (
      <EmptyState
        headingLevel={2}
        icon={<Icon name="warning-circle" size="lg" />}
        title={failed}
        description="Nothing was changed. Check your connection and try again."
        action={
          onRetry && (
            <Button
              size="sm"
              variant="secondary"
              /* Retry goes away while the list loads; focus goes to the search box, as after Reset Filters. */
              onClick={() => {
                onRetry();
                toSearch();
              }}
            >
              Retry
            </Button>
          )
        }
      />
    ) : deleted && status === 'ready' && table.rows.length === 0 ? (
      empty
    ) : (
      table.message
    );
  return (
    <div ref={root} className={cn('flex min-w-0 flex-col font-sans', className)} aria-busy={status === 'loading' || undefined} {...props}>
      <PageTitle title={title} subtitle={subtitle} />
      {/* Said once, from a region that is always there: loading, then the failure if it comes. */}
      <span role="status" className="sr-only">
        {status === 'loading' ? `Loading ${title}` : status === 'error' ? failed : ''}
      </span>
      <div className="flex min-w-0 flex-col gap-4 px-8 pb-8">
        {stats && <MyValuesStats {...stats} />}
        <div className="relative min-w-0">
          <AVTable {...table} loading={status === 'loading' || table.loading} message={message} empty={empty} filters={filters ? <FilterBar {...filters} /> : undefined} />
          {bulk && status === 'ready' && (
            /* `z-20`: a sticky box is a layer of its own, and without a z-index it sits under the table's header hints (`z-10`), so the
               bar's menus, which open upwards, went under the ⓘ glyphs. Above them, it carries its menus over the whole table. */
            <div className={cn('sticky bottom-6 z-20 flex justify-center', bulk.count > 0 && 'mt-6')}>
              <BulkActionBar {...bulk} returnFocusRef={bulk.returnFocusRef ?? selectAll} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
AVListPage.displayName = 'AVListPage';
