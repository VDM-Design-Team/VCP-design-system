import * as React from 'react';
import { cn } from '../../lib/cn';
import { CycleBurndown, type CycleBurndownProps } from '../cycle-burndown';
import { CyclePerformance, type CyclePerformanceProps } from '../cycle-performance';
import { CycleSummary, type CycleSummaryProps } from '../../components/cycle-summary';
import { DashboardFilters, type DashboardFiltersProps } from '../dashboard-filters';
import { DashboardHeader } from '../dashboard-header';
import { DomainBudgetSummary, type DomainBudgetSummaryProps } from '../../components/domain-budget-summary';
import { InCaseYouMissedIt, type InCaseYouMissedItProps } from '../in-case-you-missed-it';
import { SprintMetrics, type SprintMetricsProps } from '../../components/sprint-metrics';
import { TeamCapacity, type TeamCapacityProps } from '../team-capacity';
import { UserCapacity, type UserCapacityProps } from '../user-capacity';
import { ValueCards, type ValueCardsProps } from '../value-cards';

/**
 * DashboardPage — the main content of a dashboard: the title band (with the Cycle / Quarter switch and the filters) and the chosen view's cards in the
 * order Figma draws them. It goes in `AppShell`'s `page` slot; the shell draws the sidebar, the top bar and the footer. Built to Figma's `Main Views: Cycle & Quarter`
 * (the Development admin's dashboard).
 *
 * - **Cycle view**, top to bottom: **Cycle Summary**, **Value Cards**, **In Case You Missed It**, **Team Capacity**, **User Capacity**, **Sprint Metrics**,
 *   **Cycle Burndown**. The global filters (`filters`) sit on the right of the title.
 * - **Quarter view**: **Domain Budget**, **Value Cards**, **In Case You Missed It** (optional), **Cycle Performance**. It has no global filters: the budget and
 *   the chart carry their own. A domain that plans no cycles (Product, Content) is Quarter only, and still has the strip: it is about the person's own late work.
 *
 * **Typed sections.** The page passes each card's own props (`cycle.summary` is `CycleSummary`'s, `quarter.budget` is `DomainBudgetSummary`'s…), and this
 * puts them in order, 16 apart, 32 in from the sides. **A section shows only when the page gives it**, so a role is what the page passes: no `teamCapacity`
 * and no `filters.exportLabel` is a dashboard without team and export. The same goes for the views: pass only `cycle` and there is **no switch**, pass both and
 * the switch shows.
 *
 * **It is controlled and slot-free.** It fetches nothing and holds no data: every number, every filter value and every callback is the page's. It owns only
 * which view shows (controlled with `view`, or uncontrolled from `defaultView`). Changing the view moves no focus: it stays on the switch.
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add the
 * token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class. ds-lint-ignore
 */

export type DashboardView = 'cycle' | 'quarter';

/** The cards of the Cycle view, in the order they are drawn. Each is that card's own props; leave one out and it is not drawn. */
export interface DashboardCycleSections {
  summary?: CycleSummaryProps;
  valueCards?: ValueCardsProps;
  missed?: InCaseYouMissedItProps;
  teamCapacity?: TeamCapacityProps;
  userCapacity?: UserCapacityProps;
  sprintMetrics?: SprintMetricsProps;
  burndown?: CycleBurndownProps;
}

/** The cards of the Quarter view, in the order they are drawn. */
export interface DashboardQuarterSections {
  budget?: DomainBudgetSummaryProps;
  valueCards?: ValueCardsProps;
  /** In Case You Missed It, after Value Cards: for a domain with no Cycle view (one that plans no cycles), where the strip has nowhere else to go. */
  missed?: InCaseYouMissedItProps;
  performance?: CyclePerformanceProps;
}

/** Whose dashboard it is: each has its own preset (`DASHBOARD_AUDIENCES`). */
export type DashboardAudience = 'admin' | 'admin-without-cycles' | 'user';

export interface DashboardAudiencePreset {
  /** The Cycle view's cards, in Figma's order; `null`: no Cycle view. */
  cycle: readonly (keyof DashboardCycleSections)[] | null;
  /** The Quarter view's cards; `null`: no Quarter view. */
  quarter: readonly (keyof DashboardQuarterSections)[] | null;
  /** The global filters on the right of the title (Cycle view). */
  filters: boolean;
}

/**
 * Each dashboard's setup, as Figma draws it and the stories show it (decided by design, 2 December 2026, on top of the typed sections of 12 November):
 * - `admin`: a domain that plans in cycles (Development), both views, every card, and the filters with team and Export.
 * - `admin-without-cycles`: a domain with no cycles (Product, Content): the Quarter view alone, Domain Budget, Value Cards and In Case You Missed it (CDL, 1 Dec 2026).
 * - `user`: only their own figures: Value Cards, then In Case You Missed it. No team figures, no switch, no filters (Figma `ICYMI_Dashboard`, `1552:13939`).
 */
export const DASHBOARD_AUDIENCES: Readonly<Record<DashboardAudience, DashboardAudiencePreset>> = {
  admin: {
    cycle: ['summary', 'valueCards', 'missed', 'teamCapacity', 'userCapacity', 'sprintMetrics', 'burndown'],
    quarter: ['budget', 'valueCards', 'performance'],
    filters: true,
  },
  'admin-without-cycles': { cycle: null, quarter: ['budget', 'valueCards', 'missed'], filters: false },
  user: { cycle: ['valueCards', 'missed'], quarter: null, filters: false },
};

/** Only the cards a preset's view has. */
function pick<T extends object>(sections: T | undefined, keys: readonly (keyof T)[] | null): T | undefined {
  if (!sections || !keys) return undefined;
  return Object.fromEntries(Object.entries(sections).filter(([key]) => keys.includes(key as keyof T))) as T;
}

export interface DashboardPageProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
  /**
   * Whose dashboard: its preset (`DASHBOARD_AUDIENCES`) decides which views and cards there are and whether there are filters. The page passes its data; a card or view its
   * audience doesn't have is left out even if passed. Leave it out to pass every section yourself.
   */
  audience?: DashboardAudience;
  /** The page's `h1`. Default "Dashboard". */
  title?: string;
  /** The Cycle view's cards. Leave it out and the dashboard has no Cycle view. */
  cycle?: DashboardCycleSections;
  /** The Quarter view's cards. Leave it out and the dashboard has no Quarter view. */
  quarter?: DashboardQuarterSections;
  /** The global filters (cycle, year, team, Reset, Export), on the right of the title, **in the Cycle view only**. */
  filters?: DashboardFiltersProps;
  /** Controlled: the view that is showing. If the dashboard has no such view, the first it has shows. */
  view?: DashboardView;
  /** Uncontrolled: the view to start on. */
  defaultView?: DashboardView;
  onViewChange?: (view: DashboardView) => void;
  /** The switch's accessible name. Default "Dashboard view". */
  viewsLabel?: string;
}

const LABEL: Record<DashboardView, string> = { cycle: 'Cycle', quarter: 'Quarter' };

export function DashboardPage({
  className,
  title = 'Dashboard',
  audience,
  cycle: cycleProp,
  quarter: quarterProp,
  filters: filtersProp,
  view,
  defaultView,
  onViewChange,
  viewsLabel,
  ...props
}: DashboardPageProps) {
  const preset = audience ? DASHBOARD_AUDIENCES[audience] : undefined;
  const cycle = preset ? pick(cycleProp, preset.cycle) : cycleProp;
  const quarter = preset ? pick(quarterProp, preset.quarter) : quarterProp;
  const filters = preset && !preset.filters ? undefined : filtersProp;
  const available = (['cycle', 'quarter'] as const).filter((v) => (v === 'cycle' ? cycle : quarter));
  const [own, setOwn] = React.useState<DashboardView | undefined>(defaultView);
  const wanted = view !== undefined ? view : own;
  /* A view the dashboard does not have (Quarter, on a Cycle-only dashboard) falls back to the first it does have. */
  const active = wanted !== undefined && available.includes(wanted) ? wanted : available[0];

  const select = (next: string) => {
    const picked = next as DashboardView;
    if (view === undefined) setOwn(picked);
    onViewChange?.(picked);
  };

  return (
    <div className={cn('flex min-w-0 flex-col font-sans', className)} {...props}>
      <DashboardHeader
        title={title}
        views={available.length > 1 ? available.map((v) => ({ value: v, label: LABEL[v] })) : undefined}
        view={active}
        onViewChange={select}
        viewsLabel={viewsLabel}
        filters={active === 'cycle' && filters ? <DashboardFilters {...filters} /> : undefined}
      />
      <div className="flex min-w-0 flex-col gap-4 px-8 pb-8">
        {active === 'cycle' && cycle && (
          <>
            {cycle.summary && <CycleSummary {...cycle.summary} />}
            {cycle.valueCards && <ValueCards {...cycle.valueCards} />}
            {cycle.missed && <InCaseYouMissedIt {...cycle.missed} />}
            {cycle.teamCapacity && <TeamCapacity {...cycle.teamCapacity} />}
            {cycle.userCapacity && <UserCapacity {...cycle.userCapacity} />}
            {cycle.sprintMetrics && <SprintMetrics {...cycle.sprintMetrics} />}
            {cycle.burndown && <CycleBurndown {...cycle.burndown} />}
          </>
        )}
        {active === 'quarter' && quarter && (
          <>
            {quarter.budget && <DomainBudgetSummary {...quarter.budget} />}
            {quarter.valueCards && <ValueCards {...quarter.valueCards} />}
            {quarter.missed && <InCaseYouMissedIt {...quarter.missed} />}
            {quarter.performance && <CyclePerformance {...quarter.performance} />}
          </>
        )}
      </div>
    </div>
  );
}
DashboardPage.displayName = 'DashboardPage';
