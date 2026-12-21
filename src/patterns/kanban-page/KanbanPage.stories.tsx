import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { Button } from '../../atoms/button';
import { ToastProvider, addedValueNotMoved, useToast } from '../../components/toast';
import { AppShell } from '../../templates/app-shell';
import type { KanbanBoardCard, KanbanBoardColumn } from '../kanban-board';
import { Sidebar } from '../sidebar';
import { TopBar } from '../top-bar';
import { KanbanPage, type KanbanPageFilters, type KanbanPageProps, type KanbanPageState } from './KanbanPage';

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

/* The moves, as K2 and K3 draw them (and the board's stories have them): a card in the chain may go to any other
   stage of the chain, or to Handoff (the drop opens the handoff form; decided 21 Dec 2026, replacing #513); a Handoff
   card only on to Completed; a Completed card does not move. */
const CHAIN = ids.filter((id) => id !== 'handoff' && id !== 'completed');
const movesFrom = (from: string): string[] =>
  from === 'handoff' ? ['completed'] : from === 'completed' ? [] : [...CHAIN.filter((id) => id !== from), 'handoff'];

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
          'is nothing to show, an empty panel, the loading skeleton, or the error banner. With Cycles off the whole ' +
          'page says so. It goes in `AppShell`’s `page` slot. Kanban frames K1, K6–K11 and K17 (decided 3 Dec 2026); ' +
          'K19, K19b (a refused move) and K20 (Cycles off for a Super Admin), decided 9 Dec 2026.',
      },
    },
  },
  decorators: [
    /* A story that lays itself out (in the app shell) says `frame: 'none'`. */
    (Story, { parameters }) =>
      parameters.frame === 'none' ? (
        <Story />
      ) : (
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
    state: { control: 'radio', options: ['ready', 'loading', 'error', 'no-cycle', 'empty', 'cycles-off'] },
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

/** Cycles is off for Development (K17), seen by an Admin or a User: the whole page says so, and there is no button. */
export const CyclesOff: Story = {
  args: { state: 'cycles-off' },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('heading', { level: 1, name: 'The Kanban Board is off' })).toBeVisible();
    await expect(
      c.getByText(
        'Cycles is turned off for Development, and the board needs it. Your added values haven’t changed. Ask a Super Admin if it should be on.',
      ),
    ).toBeVisible();
    /* Only this: no page title, no filters, no board. */
    await expect(c.getAllByRole('heading')).toHaveLength(1);
    await expect(c.queryByRole('searchbox')).toBeNull();
    await expect(c.queryByRole('button')).toBeNull();
  },
};

/** The same for a Super Admin (K20), who can turn Cycles on: how, and Open Domain settings (Development › Modules). */
export const CyclesOffSuperAdmin: Story = {
  args: { state: 'cycles-off', onOpenDomainSettings: fn() },
  play: async ({ args, canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('heading', { level: 1, name: 'The Kanban Board is off' })).toBeVisible();
    await expect(
      c.getByText(
        'Cycles is turned off for Development, and the board needs it. Turn Cycles on in Development’s Domain settings to bring the board back as it was.',
      ),
    ).toBeVisible();
    await userEvent.click(c.getByRole('button', { name: 'Open Domain settings' }));
    await expect(args.onOpenDomainSettings).toHaveBeenCalled();
  },
};

/* Takes a card out of its stage and puts it last in `to`, with the moves it has from there. */
const moveCard = (columns: readonly KanbanBoardColumn[], cardId: string, to: string): KanbanBoardColumn[] => {
  const moving = columns.flatMap((c) => c.cards).find((c) => c.id === cardId);
  if (!moving) return [...columns];
  return columns.map((c) => {
    const cards = c.cards.filter((x) => x.id !== cardId);
    return { ...c, cards: c.id === to ? [...cards, { ...moving, moveTo: movesFrom(to) }] : cards };
  });
};
const stageName = (id: string) => STAGES[ids.indexOf(id)];
const READY_FOR_DEPLOY = ids[STAGES.indexOf('Ready for Deploy (For Merging)')];

/* A page as the app writes it. The board moves the card when it is dropped; then the server answers, and here it
   refuses the first time. `not-saved`: the save failed, the card goes back and Retry sends the move again (and it
   saves). `moved-first`: someone else moved it to Ready for Deploy (For Merging) first, so the card goes there. */
function RefusingPage({ refuse, ...args }: KanbanPageProps & { refuse: 'not-saved' | 'moved-first' }) {
  const { toast } = useToast();
  const [columns, setColumns] = React.useState<readonly KanbanBoardColumn[]>(COLUMNS);
  const tries = React.useRef(0);

  const save = (card: KanbanBoardCard, from: string, to: string) => {
    window.setTimeout(() => {
      tries.current += 1;
      if (tries.current > 1) return;
      if (refuse === 'moved-first') {
        setColumns((cols) => moveCard(cols, card.id, READY_FOR_DEPLOY));
        toast(addedValueNotMoved(card.reference, { reason: 'moved-first', stage: stageName(READY_FOR_DEPLOY) }));
        return;
      }
      setColumns((cols) => moveCard(cols, card.id, from));
      toast(
        addedValueNotMoved(card.reference, {
          reason: 'not-saved',
          stage: stageName(from),
          onRetry: () => {
            setColumns((cols) => moveCard(cols, card.id, to));
            save(card, from, to);
            /* Retry's button goes with its toast: give focus to the card, where the move has put it. */
            requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-kanban-card="${card.id}"]`)?.focus());
          },
        }),
      );
    }, 300);
  };

  return (
    <KanbanPage
      {...args}
      board={{
        ...args.board,
        columns,
        onMove: (cardId, to) => {
          const from = columns.find((c) => c.cards.some((x) => x.id === cardId));
          const card = from?.cards.find((x) => x.id === cardId);
          if (!from || !card) return;
          setColumns((cols) => moveCard(cols, cardId, to));
          save(card, from.id, to);
        },
      }}
    />
  );
}

const withRefusals = (refuse: 'not-saved' | 'moved-first'): Story['render'] =>
  function Render(args) {
    return (
      <ToastProvider>
        <RefusingPage {...args} refuse={refuse} />
      </ToastProvider>
    );
  };

/* VCP-14262, in For QA, picked up with the keyboard and dropped on In QA. */
const moveToInQa = async (canvasElement: HTMLElement) => {
  const card = canvasElement.querySelector<HTMLElement>('[data-kanban-card="VCP-14262"]') as HTMLElement;
  card.focus();
  await userEvent.keyboard(' ');
  await userEvent.keyboard('{ArrowRight}');
  await userEvent.keyboard(' ');
  await waitFor(() => expect(columnOf(document.activeElement)).toBe('in-qa'));
};
const columnOf = (el: Element | null) => el?.closest<HTMLElement>('[data-kanban-column]')?.dataset.kanbanColumn;
const focusedCard = () => document.activeElement?.getAttribute('data-kanban-card');

/**
 * The save fails (K19): VCP-14262 goes back to For QA, focus with it, and a critical toast says so, with Retry. Retry
 * sends the move again, and this time it saves.
 */
export const MoveNotSaved: Story = {
  render: withRefusals('not-saved'),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const page = within(document.body);
    await moveToInQa(canvasElement);
    await waitFor(() => expect(page.getByText('Added Value not moved')).toBeVisible());
    await expect(page.getByText('VCP-14262 stays in For QA. Check your connection, then try again.')).toBeVisible();
    /* The card is back where it was, and still has focus. */
    await waitFor(() => expect(columnOf(document.activeElement)).toBe('for-qa'));
    await expect(focusedCard()).toBe('VCP-14262');
    await expect(c.getByRole('heading', { name: 'For QA, 1 added value' })).toBeInTheDocument();
    /* Retry: the move goes again, focus goes with the card, and it stays. */
    await userEvent.click(page.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(columnOf(document.activeElement)).toBe('in-qa'));
    await expect(focusedCard()).toBe('VCP-14262');
    await waitFor(() => expect(page.queryByText('Added Value not moved')).toBeNull());
    await new Promise((resolve) => setTimeout(resolve, 400));
    await expect(c.getByRole('heading', { name: 'In QA, 1 added value' })).toBeInTheDocument();
  },
};

/**
 * Someone else moved it first (K19b): the board shows VCP-14262 where it is now, Ready for Deploy (For Merging), and
 * both counts follow. The toast has no Retry: the move asked for no longer fits.
 */
export const MovedBySomeoneElseFirst: Story = {
  render: withRefusals('moved-first'),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const page = within(document.body);
    await moveToInQa(canvasElement);
    await waitFor(() =>
      expect(
        page.getByText('Someone else moved VCP-14262 to Ready for Deploy (For Merging) first. The board now shows where it is.'),
      ).toBeVisible(),
    );
    await expect(page.getByText('Added Value not moved')).toBeVisible();
    await expect(page.queryByRole('button', { name: 'Retry' })).toBeNull();
    await waitFor(() => expect(columnOf(document.activeElement)).toBe(READY_FOR_DEPLOY));
    await expect(focusedCard()).toBe('VCP-14262');
    await expect(c.getByRole('heading', { name: 'For QA, 0 added values' })).toBeInTheDocument();
    await expect(c.getByRole('heading', { name: 'In QA, 0 added values' })).toBeInTheDocument();
    await expect(c.getByRole('heading', { name: 'Ready for Deploy (For Merging), 1 added value' })).toBeInTheDocument();
  },
};

/* A card in every stage, to the last: a board well into its cycle. The far stages are where the page widened. */
const EVERY_STAGE: KanbanBoardColumn[] = COLUMNS.map((column, i) =>
  column.cards.length
    ? column
    : { ...column, cards: [{ ...card(14270 + i, 'Show who handed an added value off, and when'), moveTo: movesFrom(column.id) }] },
);

/* The window the prototype showed the bug in: 1920 wide, so with the rail open the page is 1664 and the board 1600, too
   narrow for nine stages (2432). Under `npm test` (Vitest's browser mode) the play sizes the window to it; in the
   Storybook UI there is no Vitest and the window is yours. */
const APP_WINDOW = { width: 1920, height: 1080 };
const appWindow = async () => {
  let page: typeof import('vitest/browser').page;
  try {
    ({ page } = await import('vitest/browser'));
  } catch {
    return null;
  }
  const before = { width: window.innerWidth, height: window.innerHeight };
  await page.viewport(APP_WINDOW.width, APP_WINDOW.height);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  return () => page.viewport(before.width, before.height);
};

/**
 * In the app, as a page places it: in `AppShell`’s `page` slot, a card in every stage. The nine stages are wider than
 * the board, so the board scrolls sideways inside itself; the page around it never does, and the title and the filters
 * stay put. Each card’s points are also written out for a screen reader (“3 points”), in visually hidden text placed
 * absolutely; the board is that text’s containing block, so the board’s own edge clips it. Before, it was placed against
 * the page, reached past the last stage and let the whole page slide about 500 sideways (9 Dec 2026).
 */
export const InTheApp: Story = {
  parameters: { frame: 'none', controls: { disable: true } },
  args: { board: { columns: EVERY_STAGE, onMove: fn(), onAction: fn() } },
  render: (args) => (
    <AppShell
      sidebar={<Sidebar userType="admin-dev" active="kanban" onNavigate={() => {}} />}
      topBar={<TopBar primaryAction={<Button>Create Added Value</Button>} notifications={3} user={{ name: 'Amy Lee' }} onUserMenu={() => {}} />}
      page={<KanbanPage {...args} />}
    />
  ),
  play: async ({ canvasElement }) => {
    const restore = await appWindow();
    try {
      const page = within(canvasElement).getByRole('group', { name: 'Page' });
      const board = canvasElement.querySelector<HTMLElement>('[data-kanban-column]')!.parentElement!;
      /* The board scrolls sideways… */
      await expect(board.scrollWidth).toBeGreaterThan(board.clientWidth);
      /* …and the page does not: nothing on the board, seen or hidden, reaches past the board’s edge. */
      await expect(page.scrollWidth).toBe(page.clientWidth);
      /* Tab to the last stage’s card: the board scrolls to it, and the page stays where it is. */
      canvasElement.querySelector<HTMLElement>('[data-kanban-column="completed"] [data-kanban-card] a')!.focus();
      await waitFor(() => expect(board.scrollLeft).toBeGreaterThan(0));
      await expect(page.scrollLeft).toBe(0);
    } finally {
      await restore?.();
    }
  },
};

/** Tokens throughout, so dark is free. */
export const Dark: Story = {
  parameters: { theme: 'dark' },
};
