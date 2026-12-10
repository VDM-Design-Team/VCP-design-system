import * as React from 'react';
import { cn } from '../../lib/cn';
import { Pagination, type PaginationProps } from '../../atoms/pagination';
import { Banner, type BannerProps } from '../../components/banner';
import { PageTitle } from '../../components/page-title';
import { PlanningFilters, type PlanningFiltersProps } from '../planning-filters';
import { PlanningTable, type PlanningTableProps } from '../planning-table';
import { ViewCyclesModal, type ViewCyclesModalProps } from '../view-cycles-modal';

/**
 * PlanningPage — the main content of the Planning page: the title, the filter row, an optional notice, the Cycle and Backlog sections, and the pages beneath. It goes in `AppShell`'s `page` slot; the shell draws the
 * sidebar, the top bar and the footer. Built to Figma's `Planning Page` (the `Planning List`, with its inline-editing and drag-from-Backlog flows).
 *
 * **One layout, typed sections** (as `AVListPage` and `DashboardPage` are): a section shows only when it is passed. The filters and the pagination are optional; the table is not.
 *
 * - **The filters sit on the canvas above the sections**, not inside a card, as Figma draws them: each Cycle and the Backlog is its own card, so there is no one card to put them in.
 * - **Each section pages on its own** (`table.sections[].pagination`, at the bottom right of its card), as Figma draws it since December 2026
 *   (VCP-design-system#572). The page-wide `pagination` under the last section is deprecated.
 * - **View Cycles** (`filters.onViewCycle`) opens the selector, passed as `viewCycles` (`ViewCyclesModal`'s props): the page draws it; the app
 *   owns whether it is open, the cycles it shows and what Apply does.
 * - **Everything the table does stays the table's**: editing a date or points in place, dragging a Backlog row onto a Cycle (or the Actions menu's **Move to Cycle** submenu), the sort, folding. The page only lays them out.
 *
 * **It is controlled and holds no data.** The page owns the sections and their rows, the filters, the sort, the page, and what moving a row does (in the design a Backlog row dropped on a Cycle opens *Add Required Details*,
 * `MoveAVToCycleModal`; the move happens when that is confirmed). This puts them in order, 16 apart and 32 in from the sides.
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add the
 * token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class. ds-lint-ignore
 */
export interface PlanningPageProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
  /** The page's `h1`. Figma's frame says "Planning List". */
  title?: string;
  /** The search, status and priority filters, Reset and View Cycles (`PlanningFilters`' props). Leave it out and the page has none. */
  filters?: PlanningFiltersProps;
  /**
   * A notice between the filters and the sections, the column's width: something about the plan as a whole that the person should act on,
   * such as people booked past their capacity cap. `Banner`'s props. Leave it out and there is none.
   */
  banner?: BannerProps;
  /** The Cycle and Backlog sections: `PlanningTable`'s own props. */
  table: PlanningTableProps;
  /**
   * @deprecated Each section pages on its own now: give `table.sections[].pagination` instead (VCP-design-system#572).
   * Still drawn under the last section, on the right, until it is removed in a major release.
   */
  pagination?: PaginationProps;
  /** The View Cycles selector the filter row's button opens (`ViewCyclesModal`'s props). Leave it out and there is none. */
  viewCycles?: ViewCyclesModalProps;
}

export function PlanningPage({ className, title = 'Planning List', filters, banner, table, pagination, viewCycles, ...props }: PlanningPageProps) {
  return (
    <div className={cn('flex min-w-0 flex-col font-sans', className)} {...props}>
      <PageTitle title={title} />
      <div className="flex min-w-0 flex-col gap-4 px-8 pb-8">
        {filters && <PlanningFilters {...filters} />}
        {banner && <Banner {...banner} />}
        <PlanningTable {...table} />
        {pagination && (
          <div className="flex justify-end">
            <Pagination {...pagination} />
          </div>
        )}
      </div>
      {viewCycles && <ViewCyclesModal {...viewCycles} />}
    </div>
  );
}
PlanningPage.displayName = 'PlanningPage';
