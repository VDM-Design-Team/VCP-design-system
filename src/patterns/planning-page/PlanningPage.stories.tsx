import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fireEvent, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { PlanningPage, type PlanningPageProps } from './PlanningPage';
import { Button } from '../../atoms/button';
import type { PlanningRow, PlanningSection } from '../planning-table';

const TITLES = ['Automated Planning Workspace', 'Billing export', 'Calendar sync', 'Dashboard filters', 'Email digests'];
const row = (n: number, extra: Partial<PlanningRow> = {}): PlanningRow => ({
  id: `vcp-${n}`,
  ref: `VCP-${1230 + n}`,
  title: `[VCP] ${TITLES[(n - 1) % TITLES.length]} for VCP Planning List - DESIGN`,
  domain: 'VCP',
  urgency: 'Normal',
  type: 'Type 3',
  initiator: { name: 'Marvin Reed' },
  assignee: { name: 'John Doe', availability: 'available' },
  start: { value: '2026-03-04' },
  points: 1,
  due: { value: '2026-03-16' },
  status: { custom: 'For QA' },
  ...extra,
});

const SECTIONS: PlanningSection[] = [
  {
    id: 'cycle-27',
    kind: 'cycle',
    title: 'Cycle 27',
    dates: '(02/03/2026 - 16/03/2026)',
    totalCapacity: 237,
    remainingCapacity: 130,
    rows: [row(1), row(2), row(3, { due: { value: '2026-03-16', estimated: true } })],
  },
  { id: 'backlog', kind: 'backlog', title: 'Backlog', rows: [row(4, { status: { status: 'Backlog' } }), row(5, { status: { status: 'Backlog' } })] },
];

/* The page as the app writes it pages each section: Cycle 27 has 23 rows, 10 a page. */
const PAGE_SIZE = 10;
const LONG_CYCLE: PlanningSection = { ...SECTIONS[0]!, rows: Array.from({ length: 23 }, (_, i) => row(101 + i)) };

/* Two-week cycles from Monday 22 December 2025 (C22), so Cycle 27 runs 2–15 March 2026. */
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const CYCLES = Array.from({ length: 30 }, (_, i) => {
  const start = new Date(2025, 11, 22 + i * 14);
  return { value: `c${22 + i}`, code: `C${22 + i}`, start: iso(start), end: iso(new Date(start.getFullYear(), start.getMonth(), start.getDate() + 13)) };
});

const STATUSES = ['Backlog', 'Accepted', 'In Progress', 'For QA', 'Completed'];
const PEOPLE = [
  { value: 'john', label: 'John Doe' },
  { value: 'marvin', label: 'Marvin Reed' },
  { value: 'amy', label: 'Amy Lee' },
];
const NONE = { search: '', assignee: '', initiator: '', type: '', urgency: '', status: [] as string[], domain: '' };
const nameOf = (value: string) => PEOPLE.find((p) => p.value === value)?.label;

const meta = {
  title: 'Patterns/PlanningPage',
  component: PlanningPage,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The main content of the Planning page: the title, the filter row on the canvas, the Cycle and Backlog sections (each its own card, paging on its own) and the View Cycles selector. ' +
          'The table keeps editing in place, drag and move, and folding; the page owns the data and lays them out. It goes in `AppShell`’s `page` slot.',
      },
    },
  },
  args: { table: { sections: SECTIONS } },
  decorators: [
    (Story) => (
      <div className="min-h-screen bg-surface-canvas">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PlanningPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/* A page as the app writes it: it owns the filters, narrows the rows by them, pages each section, edits a cell in place, and opens View Cycles. */
function Page({ withFilters = true, withPagination = true, ...props }: Partial<PlanningPageProps> & { withFilters?: boolean; withPagination?: boolean }) {
  const [filters, setFilters] = React.useState(NONE);
  const [sections, setSections] = React.useState([LONG_CYCLE, SECTIONS[1]!]);
  const [pages, setPages] = React.useState<Record<string, number>>({});
  const [viewing, setViewing] = React.useState(false);
  const [cycles, setCycles] = React.useState(['c27']);
  const q = filters.search.trim().toLowerCase();
  const shown = sections
    /* A Cycle shows only when it is picked in View Cycles. */
    .filter((s) => s.kind !== 'cycle' || cycles.includes(`c${s.title.replace(/\D/g, '')}`))
    .map((s) => {
      const rows = s.rows.filter(
        (r) =>
          (!q || `${r.ref} ${r.title}`.toLowerCase().includes(q)) &&
          (!filters.assignee || r.assignee?.name === nameOf(filters.assignee)) &&
          (!filters.initiator || r.initiator?.name === nameOf(filters.initiator)) &&
          (!filters.type || r.type === filters.type) &&
          (!filters.urgency || r.urgency === filters.urgency) &&
          (!filters.status.length || filters.status.includes(r.status?.custom ?? r.status?.status ?? '')) &&
          (!filters.domain || r.domain === filters.domain),
      );
      /* More than 10 rows: the section pages on its own, 10 a page. */
      const pageCount = Math.ceil(rows.length / PAGE_SIZE);
      const page = Math.min(pages[s.id] ?? 1, Math.max(pageCount, 1));
      const paged = withPagination && rows.length > PAGE_SIZE;
      return {
        ...s,
        rows: paged ? rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) : rows,
        pagination: paged
          ? { page, pageCount, onChange: (n: number) => setPages((now) => ({ ...now, [s.id]: n })), itemCount: rows.length, pageSize: PAGE_SIZE }
          : undefined,
      };
    });
  const patch = (id: string, change: Partial<PlanningRow>) =>
    setSections((now) => now.map((s) => ({ ...s, rows: s.rows.map((r) => (r.id === id ? { ...r, ...change } : r)) })));
  return (
    <PlanningPage
      filterBar={
        withFilters
          ? {
              search: filters.search,
              onSearchChange: (search) => setFilters((f) => ({ ...f, search })),
              assignee: { options: PEOPLE, value: filters.assignee, onChange: (assignee) => setFilters((f) => ({ ...f, assignee })) },
              initiator: { options: PEOPLE, value: filters.initiator, onChange: (initiator) => setFilters((f) => ({ ...f, initiator })) },
              type: { options: ['Type 1', 'Type 2', 'Type 3'], value: filters.type, onChange: (type) => setFilters((f) => ({ ...f, type })) },
              urgency: { options: ['Low', 'Normal', 'High', 'Urgent'], value: filters.urgency, onChange: (urgency) => setFilters((f) => ({ ...f, urgency })) },
              status: { options: STATUSES, value: filters.status, onChange: (status) => setFilters((f) => ({ ...f, status })) },
              domain: { options: ['VCP', 'OfferPump'], value: filters.domain, onChange: (domain) => setFilters((f) => ({ ...f, domain })) },
              onReset: () => setFilters(NONE),
              onViewCycles: () => setViewing(true),
            }
          : undefined
      }
      table={{
        sections: shown,
        defaultCollapsed: ['backlog'],
        onPointsChange: (r, points) => patch(r.id, { points }),
        onStartChange: (r, iso) => patch(r.id, { start: { value: iso } }),
        onDueChange: (r, iso) => patch(r.id, { due: { value: iso } }),
        empty: <p className="px-4 py-6 text-body-sm-medium text-text-secondary">No added values match.</p>,
      }}
      viewCycles={{
        open: viewing,
        onClose: () => setViewing(false),
        cycles: CYCLES,
        selected: cycles,
        today: '2026-03-09',
        onRefresh: fn(),
        onApply: (picked) => {
          setCycles(picked);
          setViewing(false);
        },
      }}
      noCycleSelected={cycles.length === 0}
      {...props}
    />
  );
}

/** The whole page: filters on the canvas, the sections as cards, each paging on its own at the bottom right. */
export const Default: Story = {
  render: () => <Page />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('heading', { level: 1, name: 'Planning List' })).toBeVisible();
    await expect(c.getByRole('search', { name: 'Filter the planning list' })).toBeVisible();
    await expect(c.getByRole('button', { name: 'View Cycles' })).toBeVisible();
    await expect(c.getByText('Cycle 27')).toBeVisible();
    /* Cycle 27 has 23 rows: it pages on its own, at the bottom of its card. There is no pagination under the sections. */
    const cycle = c.getByRole('region', { name: /Cycle 27/ });
    await expect(within(cycle).getByRole('navigation', { name: 'Cycle 27 pages' })).toBeVisible();
    await expect(c.getAllByRole('navigation')).toHaveLength(1);
  },
};

/** Each section pages on its own: Cycle 27's second page shows rows 11 to 20. */
export const PagingASection: Story = {
  render: () => <Page />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const cycle = within(c.getByRole('region', { name: /Cycle 27/ }));
    await expect(cycle.getByText('1-10 of 23')).toBeVisible();
    await userEvent.click(cycle.getByRole('button', { name: 'Page 2' }));
    await expect(cycle.getByText('11-20 of 23')).toBeVisible();
    await expect(cycle.getByText('VCP-1341')).toBeVisible();
  },
};

/** View Cycles opens the selector; Apply shows the picked cycles. Applying with nothing picked shows "No cycle selected" in place of the Cycle sections, and the Backlog stays. */
export const ViewCycles: Story = {
  render: () => <Page />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('button', { name: 'View Cycles' }));
    const d = within(await screen.findByRole('dialog', { name: 'View Cycles' }));
    await expect(d.getByRole('button', { name: /^C27,.*current cycle/ })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(d.getByRole('button', { name: 'Clear' }));
    await userEvent.click(d.getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(c.queryByText('Cycle 27')).toBeNull());
    await waitFor(() => expect(c.getByRole('button', { name: 'View Cycles' })).toHaveFocus());
    await expect(c.getByRole('heading', { level: 2, name: 'No cycle selected' })).toBeVisible();
    await expect(c.getByRole('heading', { level: 2, name: /Backlog/ })).toBeVisible();
  },
};

/** No cycle selected: the panel takes the place of the Cycle sections; the Backlog stays below it. No button: View Cycles above is the way on. */
export const NoCycleSelected: Story = {
  args: { noCycleSelected: true, table: { sections: [SECTIONS[1]!] } },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const heading = c.getByRole('heading', { level: 2, name: 'No cycle selected' });
    await expect(heading).toBeVisible();
    await expect(c.getByText('Pick a cycle in View Cycles to see its added values on the list.')).toBeVisible();
    /* It comes before the Backlog. */
    const backlog = c.getByRole('heading', { level: 2, name: /Backlog/ });
    await expect(heading.compareDocumentPosition(backlog) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await expect(c.queryByRole('button', { name: /cycle/i })).toBeNull();
  },
};

/**
 * Figma's `_Planning_Filter_Bar` (VCP-design-system#572): search, Reset Filters, Filters and View Cycles; Filters shows **Assignee, Initiator, Type, Urgency, Status
 * and Domain**, each labelled, in that order. Urgency says "Select urgency".
 */
export const TheFilterRow: Story = {
  render: () => <Page />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const row = within(c.getByRole('search', { name: 'Filter the planning list' }));
    await expect(row.getAllByRole('button').map((b) => b.textContent)).toEqual(['Reset Filters', 'Filters', 'View Cycles']);
    await userEvent.click(row.getByRole('button', { name: 'Filters' }));
    const labels = [...canvasElement.querySelectorAll('[role="search"] label')].map((l) => l.textContent);
    await expect(labels).toEqual(['Assignee', 'Initiator', 'Type', 'Urgency', 'Status', 'Domain']);
    /* A native select: its placeholder is the option it shows. */
    const shows = (label: string) => (row.getByLabelText(label) as HTMLSelectElement).selectedOptions[0]?.textContent;
    await expect(shows('Urgency')).toBe('Select urgency');
    await expect(shows('Type')).toBe('All Types');
    await expect(shows('Domain')).toBe('Select domain');
  },
};

/** The page narrows the rows by the filters it owns; Reset puts them back. */
export const Filtering: Story = {
  render: () => <Page />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getAllByText(/Billing export/).length).toBeGreaterThan(0);
    await userEvent.type(c.getByRole('searchbox', { name: 'Search by title or ID' }), 'Calendar');
    await expect(c.queryByText(/Billing export/)).toBeNull();
    await expect(c.getAllByText(/Calendar sync/).length).toBeGreaterThan(0);
    await userEvent.click(c.getByRole('button', { name: 'Reset Filters' }));
    await expect(c.getAllByText(/Billing export/).length).toBeGreaterThan(0);
    /* A field narrows them too: nothing in Cycle 27 is urgent. */
    await userEvent.click(c.getByRole('button', { name: 'Filters' }));
    await userEvent.selectOptions(c.getByLabelText('Urgency'), 'Urgent');
    await expect(c.queryByText(/Billing export/)).toBeNull();
    await userEvent.click(c.getByRole('button', { name: 'Reset Filters' }));
    await expect(c.getAllByText(/Billing export/).length).toBeGreaterThan(0);
  },
};

/** A notice about the plan as a whole sits between the filters and the sections, the column's width: here, people booked past their capacity cap. */
export const WithABanner: Story = {
  render: () => (
    <Page
      banner={{
        tone: 'warning',
        title: '2 people are over their cap',
        children: 'Jack Lee: 34 of 30 points in Cycle 27 · Mia Park: 22 of 20 points in Cycle 28. Move work to another cycle or person.',
      }}
    />
  ),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const banner = c.getByText('2 people are over their cap');
    await expect(banner).toBeVisible();
    /* It sits after the filters and before the first section. */
    const search = c.getByRole('search', { name: 'Filter the planning list' });
    const cycle = c.getByText('Cycle 27');
    await expect(search.compareDocumentPosition(banner) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await expect(banner.compareDocumentPosition(cycle) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  },
};

/** The older `filters` prop (`PlanningFilters`) is deprecated but still drawn, until a major release removes it. */
export const DeprecatedFiltersProp: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => (
    <Page
      withFilters={false}
      filters={{ value: { search: '', status: '', priority: '' }, onChange: fn(), statusOptions: STATUSES, onReset: fn(), onViewCycle: fn() }}
    />
  ),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('search', { name: 'Filter the planning list' })).toBeVisible();
    await expect(c.queryByRole('button', { name: 'Filters' })).toBeNull();
  },
};

/** Typed sections: leave out the filters and the pagination and the page is the title and the sections. */
export const SectionsOnly: Story = {
  render: () => <Page withFilters={false} withPagination={false} />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.queryByRole('search')).toBeNull();
    await expect(c.queryByRole('navigation')).toBeNull();
    await expect(c.getByText('Cycle 27')).toBeVisible();
  },
};

/*
 * The page's part of the animated cells (`PlanningTable`'s one-shot signal): when moving a Backlog row onto a Cycle calculates its dates, the page marks them `estimated` and `animated`, and clears
 * `animated` when the table reports the date seen. The table plays the three loops and never replays one (not on filtering, paging or a refresh).
 */
function MovingPage() {
  const [sections, setSections] = React.useState<PlanningSection[]>([
    SECTIONS[0]!,
    { id: 'backlog', kind: 'backlog', title: 'Backlog', rows: [row(6, { status: { status: 'Backlog' }, start: undefined, due: undefined, points: 3 })] },
  ]);
  const clear = (r: PlanningRow, field: 'start' | 'due') =>
    setSections((now) => now.map((sec) => ({ ...sec, rows: sec.rows.map((x) => (x.id === r.id && x[field] ? { ...x, [field]: { ...x[field]!, animated: false } } : x)) })));
  return (
    <PlanningPage
      table={{
        sections,
        onAnimationDismiss: clear,
        onMoveRow: (moved, from, to) =>
          setSections((now) =>
            now.map((sec) => {
              if (sec.id === from.id) return { ...sec, rows: sec.rows.filter((x) => x.id !== moved.id) };
              if (sec.id !== to.id) return sec;
              /* The calculation that moves it into the Cycle: estimated dates, flagged to play once. */
              const calculated = { ...moved, start: { value: '2026-03-04', estimated: true, animated: true }, due: { value: '2026-03-16', estimated: true, animated: true } };
              return { ...sec, rows: [...sec.rows, calculated] };
            }),
          ),
      }}
    />
  );
}

/**
 * Try it: **drag the Backlog row (VCP-1236) onto Cycle 27**. Its dates are calculated, so they play the cell animation (the sweep and the text colour, three loops, stopping if you hover them) and then never again.
 * The page flags the dates and clears the flag when the table says they were seen. **Start over** puts the row back.
 */
export const BacklogRowMovedToACycle: Story = {
  render: function Render() {
    const [run, setRun] = React.useState(0);
    return (
      <div>
        <div className="px-8 pt-4">
          <Button variant="secondary" onClick={() => setRun((n) => n + 1)}>
            Start over
          </Button>
        </div>
        <MovingPage key={run} />
      </div>
    );
  },
};

/** The behaviour, tested (hidden): a drop onto a Cycle plays the animation, and touching a cell ends it. */
export const BacklogRowMovedToACycleBehaviour: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => <MovingPage />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const playing = () => document.getAnimations().filter((a) => (a.effect as KeyframeEffect | null)?.getTiming().duration === 2500);
    await expect(playing()).toHaveLength(0);
    /* Dragged from the Backlog onto the Cycle, as the design draws it. */
    const data = new DataTransfer();
    await fireEvent.dragStart(c.getByText('VCP-1236').closest('tr')!, { dataTransfer: data });
    await fireEvent.dragOver(c.getByRole('region', { name: /Cycle 27/ }), { dataTransfer: data });
    await fireEvent.drop(c.getByRole('region', { name: /Cycle 27/ }), { dataTransfer: data });
    const cycle = c.getByRole('region', { name: /Cycle 27/ });
    await waitFor(() => expect(within(cycle).getByText('VCP-1236')).toBeInTheDocument());
    await waitFor(() => expect(playing().length).toBeGreaterThan(0));
    /* Touching the cell ends it, and the page clears the flag. */
    const before = playing().length;
    await userEvent.hover(Array.from(canvasElement.querySelectorAll('td.isolate'))[0]!);
    await waitFor(() => expect(playing().length).toBeLessThan(before));
  },
};

/** Tokens only, so dark comes for free. */
export const DarkTheme: Story = { render: () => <Page />, globals: { theme: 'dark' } };
