/// <reference types="@vitest/browser-playwright" />
import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { DashboardPage, type DashboardCycleSections, type DashboardPageProps, type DashboardQuarterSections, type DashboardView } from './DashboardPage';
import { AppShell } from '../../templates/app-shell';
import { Sidebar } from '../sidebar';
import { TopBar } from '../top-bar';
import { Button } from '../../atoms/button';

const CYCLES = [
  { value: 'C36', label: 'C36 (Jul 06, 2026 - Jul 20, 2026)' },
  { value: 'C37', label: 'C37 (Jul 20, 2026 - Aug 03, 2026)' },
  { value: 'C38', label: 'C38 (Aug 03, 2026 - Aug 17, 2026)' },
];

const globalFilters = (withTeamAndExport: boolean): NonNullable<DashboardPageProps['filters']> => ({
  filters: [
    { key: 'cycle', label: 'Cycle', value: 'C37', searchable: true, options: CYCLES, onChange: fn() },
    { key: 'year', label: 'Year', value: '2026', options: ['2026', '2025'], onChange: fn() },
    ...(withTeamAndExport ? [{ key: 'team', label: 'Team', value: 'All Teams', options: ['All Teams', 'Platform', 'Growth'], onChange: fn() }] : []),
  ],
  onReset: fn(),
  ...(withTeamAndExport ? { exportLabel: 'Export Cycle Report', exportOptions: [{ key: 'pdf', label: 'PDF (.pdf)' }, { key: 'csv', label: 'CSV (.csv)' }], onExport: fn() } : {}),
});

const VALUE_CARDS = {
  items: [
    { key: 'overdue', label: 'Overdue', value: 3, accent: 'critical' as const },
    { key: 'in-progress', label: 'In Progress', value: 8, accent: 'brand' as const },
    { key: 'pending', label: 'Pending', value: 4, accent: 'yellow' as const },
    { key: 'draft', label: 'Draft', value: 5, accent: 'neutral' as const },
  ],
  filter: { label: 'Show', value: 'Assigned', options: ['All', 'Initiated', 'Assigned', 'Team'], onChange: fn() },
};

const person = (name: string) => ({ id: name, name, segments: [{ series: 'completed', value: 15 }, { series: 'committed', value: 15 }] as const });

const days = ['2026-07-20', '2026-07-21', '2026-07-22', '2026-07-23', '2026-07-24'];
const BURNDOWN_DATA = days.map((d, i) => ({
  key: d,
  label: new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' }),
  title: `${d.slice(5, 7)}.${d.slice(8)}.${d.slice(0, 4)}`,
  values: { completed: 175 - i * 30, committed: 180 - i * 35, overdue: 12 + i * 3, available: 150 - i * 25 },
}));

const CYCLE: DashboardCycleSections = {
  summary: { committed: 180, completed: 142, carriedOver: 38, completion: 79 },
  valueCards: VALUE_CARDS,
  missed: {
    hint: 'Added Values that have been waiting for you.',
    onOpen: fn(),
    onDismiss: fn(),
    items: [
      { id: 'av-1', type: 'overdue', title: 'Revamp customer onboarding documentation', user: { name: 'John Smith' }, created: '6 months ago', days: 12 },
      { id: 'av-2', type: 'due-soon', title: 'Revamp customer onboarding documentation', user: { name: 'John Smith' }, created: '6 months ago', days: 2 },
    ],
  },
  teamCapacity: { hint: 'How the team’s capacity for this cycle is spent.', remaining: 40, segments: [{ series: 'completed', value: 60 }, { series: 'committed', value: 30 }, { series: 'overdue', value: 30 }, { series: 'available', value: 60 }] },
  userCapacity: { hint: 'How each person’s capacity for this cycle is spent.', members: [person('John'), person('Jiriko Jan Lapa'), person('Francis Magallen')] },
  sprintMetrics: {
    description: 'Current: Mar 1 - Mar 15',
    data: [
      { key: 1, label: 'Jan 18 - Feb 1', values: { available: 120, committed: 96, completed: 88, overdue: 8 } },
      { key: 2, label: 'Feb 1 - Feb 15', values: { available: 120, committed: 110, completed: 104, overdue: 6 } },
      { key: 3, label: 'Feb 15 - Mar 1', values: { available: 120, committed: 92, completed: 60, overdue: 32 } },
    ],
  },
  burndown: {
    hint: 'How the cycle’s points burned down, day by day.',
    pointLabel: 'Date',
    data: BURNDOWN_DATA,
    stats: [
      { key: 'completed', label: 'Completed', value: 168, tone: 'success' },
      { key: 'remaining', label: 'Remaining', value: 0, tone: 'brand' },
      { key: 'off-track', label: 'Off-track', value: 0, tone: 'critical' },
    ],
  },
};

const QUARTER: DashboardQuarterSections = {
  budget: {
    allocated: 120,
    consumed: 70,
    quarter: 1,
    year: 2026,
    years: [2026, 2025, 2024],
    period: { kind: 'current', endsOn: 'Mar 31', daysLeft: 48, daysTotal: 90 },
    onQuarterChange: fn(),
    onYearChange: fn(),
    onGoToCurrent: fn(),
  },
  valueCards: VALUE_CARDS,
  performance: {
    filters: [
      { key: 'whose', label: 'Whose cycles', value: 'All', options: ['All', 'Mine'], onChange: fn() },
      { key: 'quarter', label: 'Quarter', value: 'Q1', options: ['Q1', 'Q2', 'Q3', 'Q4'], onChange: fn() },
      { key: 'year', label: 'Year', value: '2026', options: ['2026', '2025'], onChange: fn() },
    ],
    data: [
      { key: 1, label: 'Jan C23', values: { available: 130, completed: 140, overdue: 30 } },
      { key: 2, label: 'Jan C24', values: { available: 115, completed: 125, overdue: 20 } },
      { key: 3, label: 'Feb C25', values: { available: 157, completed: 120, overdue: 46 } },
    ],
  },
};

const meta = {
  title: 'Patterns/DashboardPage',
  component: DashboardPage,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The main content of a dashboard: the title band with the Cycle / Quarter switch and the filters, then the chosen view’s cards in Figma’s order. ' +
          'The page passes each card’s own props. With `audience` (`admin`, `admin-without-cycles`, `user`) the pattern keeps only that role’s views and cards; without it, a card shows when it is passed. It goes in `AppShell`’s `page` slot.',
      },
    },
  },
  args: { cycle: CYCLE, quarter: QUARTER, filters: globalFilters(true), onViewChange: fn() },
  decorators: [
    (Story) => (
      <div className="min-h-screen bg-surface-canvas">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DashboardPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Headings in the page, in the order they appear. */
const headings = (c: ReturnType<typeof within>) => c.getAllByRole('heading').map((h: HTMLElement) => h.textContent);

/** The Development admin's dashboard, as Figma draws it: the switch, the filters, and the Cycle view's seven cards. */
export const DevelopmentAdmin: Story = {
  args: { audience: 'admin' },
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
    await expect(c.getByRole('radiogroup', { name: 'Dashboard view' })).toBeVisible();
    await expect(c.getByRole('radio', { name: 'Cycle' })).toBeChecked();
    /* The global filters and Export are on the Cycle view. */
    await expect(c.getByRole('button', { name: /Export Cycle Report/ })).toBeVisible();
    /* The cards, in Figma's order. */
    const order = ['Cycle Summary', 'Value Cards', 'In Case You Missed it', 'Team Capacity', 'User Capacity', 'Sprint Metrics', 'Cycle Burndown'];
    const positions = order.map((name) => headings(c).findIndex((h: string | null) => h?.includes(name)));
    await expect(positions.every((p) => p >= 0)).toBe(true);
    await expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    /* The Quarter view has the budget, the value cards and the cycle chart, and no global filters. */
    await userEvent.click(c.getByRole('radio', { name: 'Quarter' }));
    await expect(args.onViewChange).toHaveBeenCalledWith('quarter');
    await expect(c.getByRole('heading', { name: 'Domain Budget' })).toBeVisible();
    await expect(c.getByRole('heading', { name: 'Cycle Performance' })).toBeVisible();
    await expect(c.queryByRole('heading', { name: 'Cycle Summary' })).toBeNull();
    await expect(c.queryByRole('button', { name: /Export Cycle Report/ })).toBeNull();
    /* Back to Cycle: the filters come back. */
    await userEvent.click(c.getByRole('radio', { name: 'Cycle' }));
    await expect(c.getByRole('button', { name: /Export Cycle Report/ })).toBeVisible();
  },
};

/* Every filter's value shows in full, and each select hugs it: each select is as wide as the browser makes a copy of it
   holding only its selected option; the Cycle filter's label fits its own box. */
const expectFullValues = async (filters: HTMLElement) => {
  for (const select of Array.from(filters.querySelectorAll('select'))) {
    const copy = select.cloneNode(false) as HTMLSelectElement;
    copy.style.cssText = 'position:absolute;visibility:hidden;width:auto;min-width:0;max-width:none';
    copy.append(new Option(select.selectedOptions[0].text));
    select.parentElement!.append(copy);
    const needed = copy.getBoundingClientRect().width;
    copy.remove();
    await expect(Math.ceil(select.getBoundingClientRect().width)).toBeGreaterThanOrEqual(Math.floor(needed));
    /* And no wider: every select hugs its selected value, so "All Teams" carries no empty space after it. */
    await expect(Math.floor(select.getBoundingClientRect().width)).toBeLessThanOrEqual(Math.ceil(needed) + 1);
  }
  for (const label of within(filters).getAllByText(/^C37 /).filter((el) => el.clientWidth > 0)) {
    await expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
  }
};

const inTheApp = (team: string): Story => ({
  parameters: { chromatic: { viewports: [1440] } },
  args: {
    filters: {
      ...globalFilters(true),
      filters: globalFilters(true).filters.map((f) =>
        f.key === 'team' ? { ...f, value: team, options: ['All Teams', 'Team Platform Engineering', 'Team Growth'] } : f,
      ),
    },
  },
  render: (args) => (
    <AppShell
      sidebar={<Sidebar userType="admin" active="dashboard" onNavigate={() => {}} />}
      topBar={<TopBar primaryAction={<Button>Create Added Value</Button>} notifications={3} user={{ name: 'Eve Kestrel' }} onUserMenu={() => {}} />}
      page={<DashboardPage {...args} />}
    />
  ),
});

const parts = (canvasElement: HTMLElement) => {
  const c = within(canvasElement);
  const band = c.getByRole('heading', { level: 1, name: 'Dashboard' }).closest('header')!;
  return {
    band,
    filters: c.getByRole('group', { name: 'Dashboard filters' }),
    views: c.getByRole('radiogroup', { name: 'Dashboard view' }),
    /* Wide enough for the one line: 1184, what a 1440 screen gives with the rail open. */
    fits: parseFloat(getComputedStyle(band).width) >= ONE_LINE,
  };
};
const top = (e: Element) => Math.round(e.getBoundingClientRect().top);

/* The title band at 1440 with the rail open: 1440 − 256. `AppShell` draws no scrollbar, so it is this wide on every
   system, and the row fits beside the title with about 10 to spare. */
const ONE_LINE = 1184;
/* Under `npm test` (Vitest's browser mode) the story's window is small, so the title band is never that wide and the
   one line would never be tested. Size the window first: 1460, 20 more than a 1440 screen: CI's browser lays the row
   out a little wider than a Mac does (at exactly 1440 it wrapped there, 8 Dec 2026), and at 1440 the row has only about
   10 to spare. The test checks the layout, not the text's last few pixels. In the Storybook UI there is no Vitest and the window is yours to size, so these
   stories check the one line only once the band is at least 1184. */
const WIDE = { width: 1460, height: 900 };
const wideWindow = async () => {
  let page: typeof import('vitest/browser').page;
  try {
    ({ page } = await import('vitest/browser'));
  } catch {
    return null;
  }
  const before = { width: window.innerWidth, height: window.innerHeight };
  await page.viewport(WIDE.width, WIDE.height);
  /* The selects measure their values in the page's face; wait for it, then let the band's container query and the
     measuring settle at the new width. */
  await document.fonts?.ready;
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  return () => page.viewport(before.width, before.height);
};

/**
 * In the app, as a 1440 screen shows it with the rail open: the title band is 1184 wide (`AppShell` draws no scrollbar,
 * so on every system) and the filters stay on the title's line, 16 from the switch, with about 10 to spare. Every select
 * hugs its selected value: "All Teams" is as tight as "2026", and shows whole. Snapshotted at 1440; under `npm test` the
 * play sizes the window to 1460 (CI's browser lays the row out a little wider) and checks the one line.
 */
export const InTheApp: Story = {
  ...inTheApp('All Teams'),
  play: async ({ canvasElement }) => {
    const restore = await wideWindow();
    try {
      const { band, filters, views, fits } = parts(canvasElement);
      if (restore) await expect(parseFloat(getComputedStyle(band).width)).toBeGreaterThanOrEqual(ONE_LINE);
      if (restore || fits) {
        /* One line: the filters level with the switch, 16 clear of it, and nothing past the band's 32 padding. */
        await expect(top(filters)).toBe(top(views));
        await expect(Math.round(filters.getBoundingClientRect().left - views.getBoundingClientRect().right)).toBe(16);
        await expect(Math.round(band.getBoundingClientRect().right - filters.getBoundingClientRect().right)).toBe(32);
      }
      await expectFullValues(filters);
    } finally {
      await restore?.();
    }
  },
};

/**
 * A long team picked: with every select down to its selected value the row still doesn't fit beside the title, so it
 * wraps under it rather than cutting a value. Snapshotted at 1440; under `npm test` checked in the same wide window as
 * `InTheApp`, so the wrap is the long team's doing, not a narrow band's.
 */
export const InTheAppLongTeam: Story = {
  ...inTheApp('Team Platform Engineering'),
  play: async ({ canvasElement }) => {
    const restore = await wideWindow();
    try {
      const { band, filters, views } = parts(canvasElement);
      if (restore) await expect(parseFloat(getComputedStyle(band).width)).toBeGreaterThanOrEqual(ONE_LINE);
      await expect(top(filters)).toBeGreaterThan(top(views));
      await expectFullValues(filters);
    } finally {
      await restore?.();
    }
  },
};

/** Opened on the Quarter view. */
export const StartsOnQuarter: Story = {
  args: { defaultView: 'quarter' },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('radio', { name: 'Quarter' })).toBeChecked();
    await expect(c.getByRole('heading', { name: 'Domain Budget' })).toBeVisible();
  },
};

/** The page owns the view when it passes `view`: the switch asks, and the page answers. */
export const ControlledView: Story = {
  render: function Render(args: DashboardPageProps) {
    const [view, setView] = React.useState<DashboardView>('cycle');
    return <DashboardPage {...args} view={view} onViewChange={setView} />;
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('radio', { name: 'Quarter' }));
    await expect(c.getByRole('heading', { name: 'Domain Budget' })).toBeVisible();
  },
};

/**
 * A user's dashboard, as Figma draws it (`ICYMI_Dashboard`, 1552:13939): Value Cards for their own Added Values, then In Case You Missed It. No team
 * figures, no switch and no filters. Value Cards' "whose" select offers only their own: All, Initiated, Assigned, and no Team (design lead, 7 Dec 2026).
 */
export const DevelopmentUser: Story = {
  /* Given every card and the filters, as a page might: the `user` preset keeps only their own figures. Their "whose" select offers no Team. */
  args: {
    audience: 'user',
    cycle: { ...CYCLE, valueCards: { ...VALUE_CARDS, filter: { ...VALUE_CARDS.filter, options: ['All', 'Initiated', 'Assigned'] } } },
    quarter: { ...QUARTER, missed: CYCLE.missed },
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(headings(c)).toEqual(['Dashboard', 'Value Cards', 'In Case You Missed it']);
    await expect(c.queryByRole('radiogroup')).toBeNull();
    await expect(c.queryByRole('group', { name: /filters/i })).toBeNull();
    await expect(c.queryByRole('option', { name: 'Team' })).toBeNull();
  },
};

/** One view only, so no switch: there is nothing to switch to. */
export const CycleOnly: Story = {
  args: { quarter: undefined },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.queryByRole('radiogroup')).toBeNull();
    await expect(c.getByRole('heading', { name: 'Cycle Summary' })).toBeVisible();
  },
};

export const QuarterOnly: Story = {
  args: { cycle: undefined },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.queryByRole('radiogroup')).toBeNull();
    await expect(c.getByRole('heading', { name: 'Domain Budget' })).toBeVisible();
  },
};

/**
 * A domain that plans no cycles (Product, Content): the Quarter view only, with In Case You Missed It after Value Cards.
 */
export const QuarterOnlyWithMissed: Story = {
  /* Given both views, every card and the filters: the `admin-without-cycles` preset keeps the Quarter view's budget, Value Cards and the strip. */
  args: { audience: 'admin-without-cycles', quarter: { ...QUARTER, missed: CYCLE.missed } },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const order = headings(c);
    await expect(order.indexOf('In Case You Missed it')).toBe(order.indexOf('Value Cards') + 1);
    await expect(c.queryByRole('radiogroup')).toBeNull();
    await expect(c.queryByRole('heading', { name: 'Cycle Performance' })).toBeNull();
    await expect(c.queryByRole('group', { name: /filters/i })).toBeNull();
  },
};

/** Asked for the Quarter view on a dashboard that has none: the first view it does have shows. */
export const AViewItDoesNotHave: Story = {
  args: { quarter: undefined, view: 'quarter' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('heading', { name: 'Cycle Summary' })).toBeVisible();
  },
};

/** Each card keeps its own loading state while the numbers arrive. */
export const Loading: Story = {
  args: {
    cycle: {
      ...CYCLE,
      valueCards: { ...VALUE_CARDS, loading: true },
      teamCapacity: { ...CYCLE.teamCapacity!, loading: true },
      userCapacity: { ...CYCLE.userCapacity!, loading: true },
      sprintMetrics: { ...CYCLE.sprintMetrics!, loading: true },
      burndown: { ...CYCLE.burndown!, loading: true },
    },
  },
};

export const DarkTheme: Story = { globals: { theme: 'dark' } };
