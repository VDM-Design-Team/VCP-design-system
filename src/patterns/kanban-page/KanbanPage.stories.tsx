import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import type { KanbanBoardCard, KanbanBoardColumn } from '../kanban-board';
import { KanbanPage, type KanbanPageFilters, type KanbanPageState } from './KanbanPage';

/* The Development stages, as the board frames draw them (K1): V2's nine. */
const STAGES = [
  'To Do',
  'In Progress',
  'For Review',
  'For QA',
  'In QA',
  'Ready for Deploy (For Merging)',
  'Confirmed Prod',
  'Handoff',
  'Completed',
];
const ids = STAGES.map((s) => s.toLowerCase().replace(/[^a-z]+/g, '-').replace(/-$/, ''));

/* V2's moves, as K2 and K3 draw them (and the board's stories have them): a card in the chain may go to any other
   stage of the chain; a Handoff card only on to Completed; a Completed card does not move. Handoff is reached from the
   AV's page (the handoff form), not by dragging. */
const CHAIN = ids.filter((id) => id !== 'handoff' && id !== 'completed');
const movesFrom = (from: string): string[] =>
  from === 'handoff' ? ['completed'] : from === 'completed' ? [] : CHAIN.filter((id) => id !== from);

const card = (n: number, title: string, extra: Partial<KanbanBoardCard> = {}): KanbanBoardCard => ({
  id: `VCP-${n}`,
  reference: `VCP-${n}`,
  title,
  href: `#VCP-${n}`,
  tags: ['VCP'],
  urgency: 'Normal',
  type: 'Type 2',
  points: 3,
  people: ['Amy Lee'],
  dueDate: '2026-12-09',
  canEdit: true,
  canDelete: true,
  ...extra,
});

const CARDS: Record<string, KanbanBoardCard[]> = {
  'to-do': [card(14321, 'Export the AV list as CSV with the filters you set'), card(14318, 'Show the cycle’s capacity on the Planning list', { urgency: 'High', type: 'Type 3', points: 5 })],
  'in-progress': [card(14299, '[VCP v2] Kanban board for the Development domain', { urgency: 'High', points: 8, dueProximity: 'due-soon', dueDate: '2026-12-04' })],
  'for-review': [card(14294, '[VCP v2] Domains: per-domain settings and status', { points: 5 })],
  'for-qa': [card(14262, 'Task Log Trail: filter by person', { type: 'Type 3', dueProximity: 'overdue', dueDate: '2026-12-02' })],
};
const COLUMNS: KanbanBoardColumn[] = STAGES.map((name, i) => ({
  id: ids[i],
  name,
  cards: (CARDS[ids[i]] ?? []).map((c) => ({ ...c, moveTo: movesFrom(ids[i]) })),
}));

const CYCLES = [
  { value: 'c46', code: 'C46', start: '2026-11-27', end: '2026-12-10' },
  { value: 'c47', code: 'C47', start: '2026-12-11', end: '2026-12-24' },
];
const PEOPLE = [
  { value: 'amy', label: 'Amy Lee' },
  { value: 'ravi', label: 'Ravi Shah' },
  { value: 'jon', label: 'Jon Park' },
];
const URGENCIES = ['Low', 'Normal', 'High', 'Urgent'].map((u) => ({ value: u.toLowerCase(), label: u }));
const TAGS = [
  { value: 'vcp', label: 'VCP' },
  { value: 'bug', label: 'Bug' },
];

/** An Admin's filters: Assignee and Team, then Urgency and Tags (K1). */
const ADMIN_FILTERS: KanbanPageFilters = {
  search: '',
  onSearchChange: fn(),
  cycle: { options: CYCLES, value: 'c46', onChange: fn() },
  users: [
    { label: 'Assignee', options: PEOPLE, placeholder: 'Select user' },
    { label: 'Team', options: [{ value: 'dev', label: 'Development' }], placeholder: 'Select team', rows: 'text' },
  ],
  urgency: { options: URGENCIES },
  tags: { options: TAGS },
  onReset: fn(),
};

const meta = {
  title: 'Patterns/KanbanPage',
  component: KanbanPage,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The Kanban Board page’s content: the title, the filter row with the cycle, and the board — or, while there ' +
          'is nothing to show, an empty panel, the loading skeleton, or the error banner. It goes in `AppShell`’s ' +
          '`page` slot. Kanban frames K1, K6–K11, decided 3 Dec 2026.',
      },
    },
  },
  decorators: [
    (Story, { parameters }) => (
      <div className={parameters.theme === 'dark' ? 'dark' : undefined}>
        <div className="flex h-screen flex-col bg-surface-canvas">
          <Story />
        </div>
      </div>
    ),
  ],
  args: {
    className: 'flex-1',
    filters: ADMIN_FILTERS,
    board: { columns: COLUMNS, onMove: fn(), onAction: fn() },
    onRetry: fn(),
    onPlanCycle: fn(),
  },
  argTypes: {
    state: { control: 'radio', options: ['ready', 'loading', 'error', 'no-cycle', 'empty'] },
    filters: { control: false },
    board: { control: false },
  },
} satisfies Meta<typeof KanbanPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An Admin's board in a cycle under way (K1): the cycle in the top row, then Assignee, Team, Urgency and Tags. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('heading', { level: 1, name: 'Kanban Board' })).toBeVisible();
    await expect(c.getByText('Drag added values between stages to update their workflow status')).toBeVisible();
    const cycle = canvasElement.querySelector('button[aria-label="Cycle"]') as HTMLElement;
    await expect(cycle).toHaveTextContent('C46 (27/11/2026 - 10/12/2026)');
    /* The dates fit: nothing is cut. */
    const text = cycle.querySelector('.truncate') as HTMLElement;
    await expect(text.scrollWidth).toBeLessThanOrEqual(text.clientWidth);
    await expect([...canvasElement.querySelectorAll('label')].map((l) => l.textContent)).toEqual(['Assignee', 'Team', 'Urgency', 'Tags']);
    await expect(c.getByRole('heading', { name: 'To Do, 2 added values' })).toBeVisible();
    /* V2's nine stages, Confirmed Prod among them. */
    await expect(c.getAllByRole('heading', { level: 2 })).toHaveLength(9);
    await expect(c.getByRole('heading', { level: 2, name: 'Confirmed Prod, 0 added values' })).toBeInTheDocument();
  },
};

/** A User (K11): Urgency and Tags only. */
export const UserView: Story = {
  args: { filters: { ...ADMIN_FILTERS, users: undefined } },
  play: async ({ canvasElement }) => {
    await expect([...canvasElement.querySelectorAll('label')].map((l) => l.textContent)).toEqual(['Urgency', 'Tags']);
  },
};

/** The cycle has nothing planned yet (K6). Plan this cycle is for people who can plan. */
export const EmptyCycle: Story = {
  args: { state: 'empty', filters: { ...ADMIN_FILTERS, cycle: { ...ADMIN_FILTERS.cycle, value: 'c47' } } },
  play: async ({ args, canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('heading', { level: 2, name: 'No added values in this cycle yet' })).toBeVisible();
    await userEvent.click(c.getByRole('button', { name: 'Plan this cycle' }));
    await expect(args.onPlanCycle).toHaveBeenCalled();
    /* The filters stay, as in V2. */
    await expect(c.getByRole('searchbox')).toBeVisible();
  },
};

/** The same, for someone who cannot plan: no button. */
export const EmptyCycleCannotPlan: Story = {
  args: { state: 'empty', onPlanCycle: undefined },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole('button', { name: 'Plan this cycle' })).toBeNull();
  },
};

/** No cycle (K10): the cycle field says "Select cycle" and is the way on. */
export const NoCycle: Story = {
  args: { state: 'no-cycle', filters: { ...ADMIN_FILTERS, cycle: { ...ADMIN_FILTERS.cycle, value: '' } } },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('heading', { level: 2, name: 'No cycle selected' })).toBeVisible();
    await expect(canvasElement.querySelector('button[aria-label="Cycle"]')).toHaveTextContent('Select cycle');
  },
};

/** Loading (K8): skeletons for the filter row and six columns; "Loading the board…" is said once. */
export const Loading: Story = {
  args: { state: 'loading' },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('status')).toHaveTextContent('Loading the board…');
    await expect(c.getByRole('group', { name: 'Board' })).toHaveAttribute('aria-busy', 'true');
    await expect(c.queryByRole('searchbox')).toBeNull();
  },
};

/** The board could not load (K9): the filters go, a critical Banner with Retry. */
export const LoadFailed: Story = {
  args: { state: 'error' },
  play: async ({ args, canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByText("We couldn't load the board")).toBeVisible();
    await expect(c.queryByRole('searchbox')).toBeNull();
    await userEvent.click(c.getByRole('button', { name: 'Retry' }));
    await expect(args.onRetry).toHaveBeenCalled();
  },
};

/** Retry loads again; focus stays on the board area through the loading, so it is there when the board lands. */
export const RetryKeepsFocus: Story = {
  render: function Render(args) {
    const [state, setState] = React.useState<KanbanPageState>('error');
    return (
      <KanbanPage
        {...args}
        state={state}
        onRetry={() => {
          setState('loading');
          setTimeout(() => setState('ready'), 200);
        }}
      />
    );
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('button', { name: 'Retry' }));
    const area = c.getByRole('group', { name: 'Board' });
    await expect(area).toHaveFocus();
    await waitFor(() => expect(c.getByRole('heading', { name: 'To Do, 2 added values' })).toBeVisible());
    await expect(area).toHaveFocus();
  },
};

/** Tokens throughout, so dark is free. */
export const Dark: Story = {
  parameters: { theme: 'dark' },
};
