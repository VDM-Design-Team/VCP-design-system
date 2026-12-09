import * as React from 'react';
import { cn } from '../../lib/cn';
import { Button } from '../../atoms/button';
import { Icon } from '../../atoms/icon';
import { Skeleton } from '../../atoms/skeleton';
import { Banner } from '../../components/banner';
import { EmptyState } from '../../components/empty-state';
import { PageTitle } from '../../components/page-title';
import {
  FilterBar,
  type FilterBarCycle,
  type FilterBarMulti,
  type FilterBarSelect,
  type FilterBarUser,
} from '../filter-bar';
import { KanbanBoard, type KanbanBoardProps } from '../kanban-board';

/**
 * KanbanPage — the main content of the Kanban Board page: the title, the filter row with the cycle, and the board,
 * or what stands in for it while there is nothing to show. It goes in `AppShell`'s `page` slot; the shell draws the
 * sidebar, the top bar and the footer.
 *
 * Read off the Kanban frames (VCP Pages - Flows → Kanban, decided 3 Dec 2026, V2 AV 13 VCP-14299): V2's page, drawn
 * with our pieces.
 *
 * - **K1, the board.** "Kanban Board" over "Drag added values between stages to update their workflow status". The
 *   filter row has the search, the cycle on the right before Reset Filters and Filters (with its dates and a
 *   calendar, always shown), then Assignee, Team, Urgency and Tags. A User gets Urgency and Tags only (K11): the page
 *   leaves `users` out.
 * - **K6, `empty`.** The cycle has nothing planned yet: one panel in place of the columns, "No added values in this
 *   cycle yet", with Plan this cycle for people who can plan (`onPlanCycle`). The filters stay.
 * - **K10, `no-cycle`.** No cycle (a link to one that doesn't exist): "No cycle selected". The cycle field says "Select
 *   cycle" and is the way on, so there is no button.
 * - **K8, `loading`.** Skeletons for the filter row and six columns, so nothing jumps when the board lands; "Loading the
 *   board…" is said once.
 * - **K9, `error`.** The filters go; a critical Banner, "We couldn't load the board", with Retry. Retry keeps focus on
 *   the board area, so when the board lands focus is there, not lost with the banner.
 * - **K17, `cycles-off`.** Cycles is turned off for the domain, and the board needs it. The page is only "The Kanban
 *   Board is off" (its `h1`, with no title or filters above it) and why. Nothing is lost: turning Cycles on brings the
 *   board back as it was. An Admin or a User is told to ask a Super Admin. **K20:** a Super Admin, who can turn it
 *   on, is told how and gets Open Domain settings (`onOpenDomainSettings`), which opens the domain's Domain settings
 *   at Modules.
 *
 * **It is controlled and holds no data**, like `PlanningPage`: the page passes the filters, the state, and the board.
 *
 * Every class below resolves to a design token from the VCP Figma variables.
 * If you need a value that isn't here, add the token in `tokens/` first —
 * never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export type KanbanPageState = 'ready' | 'loading' | 'error' | 'no-cycle' | 'empty' | 'cycles-off';

export interface KanbanPageFilters {
  search?: string;
  onSearchChange?: (value: string) => void;
  /** The cycle the board shows. It sits in the top row, with its dates. */
  cycle: Omit<FilterBarCycle, 'placement'>;
  /** Assignee and Team (`FilterBar`'s people fields). An Admin's; leave it out for a User (K11). */
  users?: readonly FilterBarUser[];
  /** Urgency: `FilterBar`'s priority field, labelled "Urgency". */
  urgency?: Omit<FilterBarSelect, 'label'>;
  tags?: FilterBarMulti;
  onReset?: () => void;
  filtersOpen?: boolean;
  defaultFiltersOpen?: boolean;
  onFiltersOpenChange?: (open: boolean) => void;
}

export interface KanbanPageProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
  /** The page's `h1`. */
  title?: string;
  /** The line under it. */
  subtitle?: string;
  filters: KanbanPageFilters;
  /** What the board area shows. `ready` by default. */
  state?: KanbanPageState;
  /** The board: `KanbanBoard`'s own props. Shown when `ready`. */
  board: KanbanBoardProps;
  /** The error's Retry. */
  onRetry?: () => void;
  /** The empty cycle's Plan this cycle: opens Planning on this cycle. Only for people who can plan; leave it out otherwise. */
  onPlanCycle?: () => void;
  /** The domain whose board this is, named when Cycles is off. */
  domain?: string;
  /**
   * Cycles off's Open Domain settings: opens the domain's Domain settings at Modules, where Cycles is turned on. Only for
   * a Super Admin (K20); leave it out for everyone else (K17), who is told to ask one.
   */
  onOpenDomainSettings?: () => void;
}

/* The loading board: six columns of a header and a few cards, as K8 draws them. */
const SKELETON_CARDS = [3, 2, 3, 1, 2, 2];

function SkeletonCard() {
  return (
    <div className="flex flex-col gap-2 rounded-sm border border-stroke-default bg-surface-elevated p-3">
      <Skeleton className="h-3 w-16" />
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-3/5" />
      <div className="flex gap-1">
        <Skeleton className="h-4 w-12" radius="pill" />
        <Skeleton className="h-4 w-10" radius="pill" />
      </div>
      <div className="flex items-center justify-between">
        <Skeleton circle className="size-5" />
        <Skeleton className="h-3 w-16" />
      </div>
    </div>
  );
}

/* The filter row while the board loads: search, then the cycle, Reset and Filters; then four labelled fields (K8). */
function LoadingFilters({ fields }: { fields: number }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-10 w-80" radius="md" />
        <div className="flex gap-2">
          <Skeleton className="h-10 w-76" radius="md" />
          <Skeleton className="h-10 w-28" radius="md" />
          <Skeleton className="h-10 w-16" radius="md" />
        </div>
      </div>
      {fields > 0 && (
        <div className="grid grid-cols-6 gap-x-4">
          {Array.from({ length: fields }, (_, i) => (
            <div key={i} className="flex flex-col gap-1.5">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-10 w-full" radius="md" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* The board while it loads: six columns of a header and a few cards (K8). */
function LoadingColumns() {
  return (
    <div className="flex min-h-0 flex-1 gap-4 overflow-hidden">
      {SKELETON_CARDS.map((cards, i) => (
        <div key={i} className="flex w-64 shrink-0 flex-col rounded-md border border-stroke-default bg-surface-elevated">
          <div className="flex items-center justify-between border-b border-stroke-default p-3">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-6" radius="pill" />
          </div>
          <div className="flex flex-col gap-2 p-2">
            {Array.from({ length: cards }, (_, j) => (
              <SkeletonCard key={j} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function KanbanPage({
  className,
  title = 'Kanban Board',
  subtitle = 'Drag added values between stages to update their workflow status',
  filters,
  state = 'ready',
  board,
  onRetry,
  onPlanCycle,
  domain = 'Development',
  onOpenDomainSettings,
  ...props
}: KanbanPageProps) {
  const areaRef = React.useRef<HTMLDivElement>(null);

  /* Cycles off (K17, K20): the whole page is the empty state, centred, so its title is the page's h1. */
  if (state === 'cycles-off') {
    return (
      <div
        className={cn('flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center p-6 font-sans', className)}
        {...props}
      >
        <EmptyState
          headingLevel={1}
          icon={<Icon name="prohibit" size="lg" />}
          title="The Kanban Board is off"
          description={
            onOpenDomainSettings
              ? `Cycles is turned off for ${domain}, and the board needs it. Turn Cycles on in ${domain}'s Domain settings to bring the board back as it was.`
              : `Cycles is turned off for ${domain}, and the board needs it. Your added values haven't changed. Ask a Super Admin if it should be on.`
          }
          action={
            onOpenDomainSettings ? (
              <Button variant="secondary" onClick={onOpenDomainSettings}>
                Open Domain settings
              </Button>
            ) : undefined
          }
        />
      </div>
    );
  }

  const { cycle, users, urgency, tags, ...bar } = filters;
  /* The fields start open, as K1 draws them; the loading row matches whatever the bar shows. */
  const filtersOpen = bar.filtersOpen ?? bar.defaultFiltersOpen ?? true;
  const fieldCount = (users?.length ?? 0) + (urgency ? 1 : 0) + (tags ? 1 : 0);

  const status = state === 'loading' ? 'Loading the board…' : state === 'error' ? "We couldn't load the board." : '';

  let area: React.ReactNode;
  if (state === 'loading') {
    area = <LoadingColumns />;
  } else if (state === 'error') {
    area = (
      <Banner
        tone="critical"
        title="We couldn't load the board"
        actionLabel="Retry"
        onAction={() => {
          /* Keep focus on the board area while it loads again, so it is there when the board lands. */
          areaRef.current?.focus();
          onRetry?.();
        }}
      >
        Check your connection, then try again.
      </Banner>
    );
  } else if (state === 'empty' || state === 'no-cycle') {
    const empty = state === 'empty';
    area = (
      <div className="flex min-h-0 flex-1 items-center justify-center rounded-md border border-stroke-default bg-surface-elevated p-8">
        <EmptyState
          headingLevel={2}
          icon={<Icon name={empty ? 'tray' : 'calendar-blank'} size="lg" />}
          title={empty ? 'No added values in this cycle yet' : 'No cycle selected'}
          description={
            empty
              ? 'Accepted added values planned into this cycle show up here, one column per stage.'
              : 'Pick a cycle to see its added values on the board.'
          }
          action={
            empty && onPlanCycle ? (
              <Button variant="secondary" onClick={onPlanCycle}>
                Plan this cycle
              </Button>
            ) : undefined
          }
        />
      </div>
    );
  } else {
    area = <KanbanBoard {...board} className={cn('min-h-0 flex-1', board.className)} />;
  }

  return (
    <div className={cn('flex min-h-0 min-w-0 flex-col font-sans', className)} {...props}>
      <PageTitle title={title} subtitle={subtitle} />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4 px-8 pb-8">
        {/* Loading draws the filter row's shape; an error has no filters (K9), as V2. */}
        {state === 'loading' ? (
          <LoadingFilters fields={filtersOpen ? fieldCount : 0} />
        ) : state === 'error' ? null : (
          <FilterBar
            defaultFiltersOpen
            {...bar}
            cycle={{ ...cycle, placement: 'top' }}
            users={users}
            priority={urgency ? { placeholder: 'Select urgency', ...urgency, label: 'Urgency' } : undefined}
            tags={tags}
            fieldOrder={['users', 'priority', 'tags']}
          />
        )}
        <div
          ref={areaRef}
          role="group"
          aria-label="Board"
          aria-busy={state === 'loading' || undefined}
          tabIndex={-1}
          className="flex min-h-0 flex-1 flex-col rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused"
        >
          {area}
        </div>
        {/* Said once, from a region that is always there: loading, then the error if it comes. */}
        <p role="status" className="sr-only">
          {status}
        </p>
      </div>
    </div>
  );
}
KanbanPage.displayName = 'KanbanPage';
