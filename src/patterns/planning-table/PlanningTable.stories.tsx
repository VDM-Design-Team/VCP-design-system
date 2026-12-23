import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test';
import { Button } from '../../atoms/button';
import { PlanningTable, type PlanningRow, type PlanningSection } from './PlanningTable';

const TITLES = ['Automated Planning Workspace', 'Billing export', 'Calendar sync', 'Dashboard filters', 'Email digests'];
const titleFor = (n: number) => `[VCP] ${TITLES[(n - 1) % TITLES.length]} for VCP Planning List - DESIGN`;

const row = (n: number, extra: Partial<PlanningRow> = {}): PlanningRow => ({
  id: `vcp-${n}`,
  ref: `VCP-${1230 + n}`,
  title: titleFor(n),
  domain: 'VCP',
  urgency: 'Normal',
  type: 'Type 3',
  initiator: { name: 'Marvin Reed' },
  assignee: { name: 'John Doe', availability: 'available' },
  start: { value: '2026-03-04' },
  points: 1,
  due: { value: '2026-03-04' },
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
    rows: [
      row(1),
      row(2, { assignee: { name: 'John Doe', availability: 'busy' }, status: { status: 'Review' } }),
      row(3, { assignee: { name: 'John Doe', availability: 'unavailable' }, due: { value: '2026-03-16', estimated: true } }),
    ],
  },
  {
    id: 'backlog',
    kind: 'backlog',
    title: 'Backlog',
    rows: [row(4, { status: { status: 'Backlog' } }), row(5, { status: { status: 'Backlog' } })],
  },
];

const meta = {
  title: 'Patterns/PlanningTable',
  component: PlanningTable,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The Planning list: Added Values in collapsible Cycle and Backlog sections, ten columns, ' +
          'with Start Date, Points and Due Date editable in place and the assignee’s availability on ' +
          'their avatar. `DataTable` specialised, as `AVTable` is; it owns no vocabulary.',
      },
    },
  },
  args: { sections: SECTIONS },
  /* Every story edits in place, as the product does: a cell is editable once its handler exists. */
  render: (args) => <Editable {...args} />,
  decorators: [
    (Story) => (
      <div className="bg-surface-canvas p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PlanningTable>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Cycle open, Backlog folded — the Planning page as it opens. */
export const Default: Story = { args: { defaultCollapsed: ['backlog'] } };

/** Each section is its own card with its own table; one with no rows says so. */
export const EmptySection: Story = {
  args: {
    sections: [SECTIONS[0]!, { id: 'backlog', title: 'Backlog', rows: [] }],
    empty: 'Nothing in the backlog.',
  },
};

/**
 * **Each section pages on its own**, at the bottom right of its card, once it has more than 10 rows, 10 a page
 * (Figma's Expanded variants; VCP-design-system#572). Each pagination is a navigation named for its section.
 * Folded, it folds with the rows.
 */
export const PagedSections: Story = {
  args: {
    sections: [
      { ...SECTIONS[0]!, rows: Array.from({ length: 10 }, (_, i) => row(11 + i)), pagination: { page: 2, pageCount: 3, onChange: fn(), itemCount: 23, pageSize: 10 } },
      { ...SECTIONS[1]!, rows: Array.from({ length: 10 }, (_, i) => row(41 + i, { status: { status: 'Backlog' } })), pagination: { page: 1, pageCount: 2, onChange: fn(), itemCount: 14, pageSize: 10 } },
    ],
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const cycle = within(c.getByRole('region', { name: /Cycle 27/ }));
    await expect(cycle.getByRole('navigation', { name: 'Cycle 27 pages' })).toBeVisible();
    await expect(cycle.getByText('11-20 of 23')).toBeVisible();
    await expect(c.getByRole('navigation', { name: 'Backlog pages' })).toBeVisible();
    /* Folding the Backlog folds its pages with it. */
    await userEvent.click(c.getByRole('button', { name: /Backlog/ }));
    await expect(c.queryByRole('navigation', { name: 'Backlog pages' })).toBeNull();
  },
};

/**
 * Every header glyph has the design's tooltip by default: Start Date, Points and Due Date the formula
 * copy under a ƒ in a ring; Urgency and Type Figma's own; Status a placeholder (Figma has none). Pass a
 * string to change a column's copy, or `''` to drop its glyph.
 */
export const WithHints: Story = {
  args: { defaultCollapsed: ['backlog'], hints: { status: '' } },
};

export const DarkTheme: Story = { args: { defaultCollapsed: ['backlog'] }, globals: { theme: 'dark' } };

function Editable(args: React.ComponentProps<typeof PlanningTable>) {
  const [sections, setSections] = React.useState(args.sections);
  const patch = (id: string, change: Partial<PlanningRow>) =>
    setSections((now) =>
      now.map((s) => ({ ...s, rows: s.rows.map((r) => (r.id === id ? { ...r, ...change } : r)) })),
    );
  return (
    <PlanningTable
      {...args}
      sections={sections}
      onStartChange={(r, iso) => patch(r.id, { start: { value: iso } })}
      onDueChange={(r, iso) => patch(r.id, { due: { value: iso } })}
      onPointsChange={(r, points) => patch(r.id, { points })}
      onMoveRow={args.onMoveRow}
    />
  );
}

/** Fold a section from its caret, pick a row's points from the dropdown. */
export const FoldingAndEditing: Story = {
  args: { defaultCollapsed: ['backlog'] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const cycle = canvas.getByRole('button', { name: /Cycle 27/ });
    const backlog = canvas.getByRole('button', { name: /Backlog/ });
    await expect(cycle).toHaveAttribute('aria-expanded', 'true');
    await expect(backlog).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(backlog);
    await expect(backlog).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(backlog);
    await expect(backlog).toHaveAttribute('aria-expanded', 'false');

    /* Points: the pen, a new number, confirm. */
    const firstRow = canvas.getAllByRole('row')[1]!;
    await userEvent.hover(firstRow);
    await userEvent.click(within(firstRow).getByRole('button', { name: 'Edit points' }));
    const field = within(firstRow).getByRole('combobox', { name: /Points for/ });
    await userEvent.selectOptions(field, '5');
    await userEvent.click(within(firstRow).getByRole('button', { name: 'Save' }));
    await expect(within(firstRow).getByText('5')).toBeInTheDocument();
  },
};

/** More than one Cycle can be on the page at once: each is a drop target, and a Backlog row can go to any of them. */
export const MultipleCycles: Story = {
  args: {
    defaultCollapsed: ['cycle-28'],
    sections: [
      SECTIONS[0]!,
      {
        id: 'cycle-28',
        kind: 'cycle',
        title: 'Cycle 28',
        dates: '(16/03/2026 - 30/03/2026)',
        totalCapacity: 240,
        remainingCapacity: 212,
        rows: [row(6)],
      },
      SECTIONS[1]!,
    ],
    onMoveRow: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const source = canvas.getByText('VCP-1234').closest('tr')!;
    const next = canvas.getByRole('region', { name: /Cycle 28/ });
    const first = canvas.getByRole('region', { name: /Cycle 27/ });
    const data = new DataTransfer();
    await fireEvent.dragStart(source, { dataTransfer: data });
    await fireEvent.dragOver(next, { dataTransfer: data });
    /* Only the Cycle it is over lights up. A drag-over is not an urgent update, so outside `act` (a built Storybook, which Chromatic tests)
       React paints it a moment later: wait for it. */
    await waitFor(() => expect(next).toHaveClass('outline-2'));
    await expect(first).not.toHaveClass('outline-2');
    await fireEvent.drop(next, { dataTransfer: data });
    const [row, from, to] = (args.onMoveRow as ReturnType<typeof fn>).mock.calls[0]!;
    await expect([row.ref, from.id, to.id]).toEqual(['VCP-1234', 'backlog', 'cycle-28']);
  },
};

/**
 * The table moves nothing itself: this is what a page does with `onMoveRow`. After a move from a row's
 * menu, the table puts focus on that row's button in its new place.
 */
function Moving(args: React.ComponentProps<typeof PlanningTable>) {
  const [sections, setSections] = React.useState(args.sections);
  return (
    <PlanningTable
      {...args}
      sections={sections}
      onMoveRow={(row, from, to) => {
        args.onMoveRow?.(row, from, to);
        setSections((now) =>
          now.map((s) =>
            s.id === from.id
              ? { ...s, rows: s.rows.filter((r) => r.id !== row.id) }
              : s.id === to.id
                ? { ...s, rows: [...s.rows, row] }
                : s,
          ),
        );
      }}
    />
  );
}

const THREE_SECTIONS: PlanningSection[] = [
  SECTIONS[0]!,
  {
    id: 'cycle-28',
    kind: 'cycle',
    title: 'Cycle 28',
    dates: '(16/03/2026 - 30/03/2026)',
    totalCapacity: 240,
    remainingCapacity: 212,
    rows: [row(6, { status: { status: 'Completed' } })],
  },
  SECTIONS[1]!,
];

/**
 * `moves="anywhere"`: any row goes to any other section — a Cycle row to another Cycle, or back to the
 * Backlog. `canMove` keeps a row where it is: here a Completed one (no button, no drag).
 */
export const MoveAnywhere: Story = {
  args: {
    sections: THREE_SECTIONS,
    moves: 'anywhere',
    canMove: (r) => r.status?.status !== 'Completed',
    onMoveRow: fn(),
  },
  render: (args) => <Moving {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const source = canvas.getByText('VCP-1231').closest('tr')!;
    const backlog = canvas.getByRole('region', { name: /Backlog/ });
    const data = new DataTransfer();
    await fireEvent.dragStart(source, { dataTransfer: data });
    await fireEvent.dragOver(backlog, { dataTransfer: data });
    /* The Backlog takes a drop now, and lights up (a moment later outside `act`, as in MultipleCycles). */
    await waitFor(() => expect(backlog).toHaveClass('outline-2'));
    await fireEvent.drop(backlog, { dataTransfer: data });
    const [moved, from, to] = (args.onMoveRow as ReturnType<typeof fn>).mock.calls[0]!;
    await expect([moved.ref, from.id, to.id]).toEqual(['VCP-1231', 'cycle-27', 'backlog']);
    await waitFor(() => expect(within(backlog).getByText('VCP-1231')).toBeInTheDocument());

    /* The Completed row stays put: no button, not draggable. */
    const done = canvas.getByText('VCP-1236').closest('tr')!;
    await expect(within(done).queryByRole('button', { name: /Move VCP-1236/ })).not.toBeInTheDocument();
    await expect(done).not.toHaveAttribute('draggable', 'true');
  },
};

/**
 * Without dragging: each movable row's "Move … to…" button opens a menu of the sections it can go to —
 * the keyboard's way (and a screen reader's, a switch's). Here, a Cycle 27 row to Cycle 28 by keyboard;
 * focus follows the row.
 */
export const MoveWithoutDragging: Story = {
  args: { sections: THREE_SECTIONS, moves: 'anywhere', onMoveRow: fn() },
  render: (args) => <Moving {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole('button', { name: 'Actions for VCP-1232' });
    button.focus();
    await userEvent.keyboard('{Enter}');
    const menu = await within(document.body).findByRole('menu');
    /* Move to is a submenu (with the Backlog among the choices it says only "Move to"; with only Cycles, "Move to Cycle"): its choices open beside it. */
    await userEvent.click(within(menu).getByRole('menuitem', { name: 'Move to' }));
    const submenu = (await within(document.body).findAllByRole('menu')).at(-1)!;
    /* Its own section is not a choice. */
    await expect(within(submenu).queryByRole('menuitem', { name: /Cycle 27/ })).not.toBeInTheDocument();
    await userEvent.click(within(submenu).getByRole('menuitem', { name: /Cycle 28/ }));
    const [moved, from, to] = (args.onMoveRow as ReturnType<typeof fn>).mock.calls[0]!;
    await expect([moved.ref, from.id, to.id]).toEqual(['VCP-1232', 'cycle-27', 'cycle-28']);
    const cycle28 = canvas.getByRole('region', { name: /Cycle 28/ });
    await waitFor(() => expect(within(cycle28).getByText('VCP-1232')).toBeInTheDocument());
    await waitFor(() =>
      expect(document.activeElement).toBe(within(cycle28).getByRole('button', { name: 'Actions for VCP-1232' })),
    );
  },
};

/** A Cycle that has ended takes no rows (`acceptsRows: false`): it is no drop target and no choice in the menu. Its own rows can still leave. */
export const EndedCycle: Story = {
  args: {
    sections: [{ ...SECTIONS[0]!, id: 'cycle-26', title: 'Cycle 26', acceptsRows: false, rows: [row(7)] }, ...THREE_SECTIONS],
    moves: 'anywhere',
    onMoveRow: fn(),
  },
  render: (args) => <Moving {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Actions for VCP-1234' }));
    const menu = await within(document.body).findByRole('menu');
    await userEvent.click(within(menu).getByRole('menuitem', { name: 'Move to Cycle' }));
    const submenu = (await within(document.body).findAllByRole('menu')).at(-1)!;
    await expect(within(submenu).queryByRole('menuitem', { name: /Cycle 26/ })).not.toBeInTheDocument();
    await userEvent.keyboard('{Escape}{Escape}');
    /* Its own row can still go. */
    await expect(canvas.getByRole('button', { name: 'Actions for VCP-1237' })).toBeInTheDocument();
  },
};

/** The default, `to-cycle`: only Backlog rows move, and only onto a Cycle — so only they carry the Actions menu (with no other actions given). */
export const MoveToCycleOnly: Story = {
  args: { sections: THREE_SECTIONS, onMoveRow: fn() },
  render: (args) => <Moving {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('button', { name: 'Actions for VCP-1231' })).not.toBeInTheDocument();
    /* A Cycle where nothing can move has no Actions column, not a column of empty cells; the Backlog, where rows can, has one. */
    await expect(within(canvas.getByRole('region', { name: /Cycle 27/ })).queryByRole('columnheader', { name: 'Actions' })).not.toBeInTheDocument();
    await expect(within(canvas.getByRole('region', { name: /Backlog/ })).getByRole('columnheader', { name: 'Actions' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Actions for VCP-1234' }));
    const menu = await within(document.body).findByRole('menu');
    await userEvent.click(within(menu).getByRole('menuitem', { name: 'Move to Cycle' }));
    const submenu = (await within(document.body).findAllByRole('menu')).at(-1)!;
    await expect(within(submenu).getAllByRole('menuitem').map((i) => i.textContent)).toEqual([
      'Cycle 27(02/03/2026 - 16/03/2026)',
      'Cycle 28(16/03/2026 - 30/03/2026)',
    ]);
    await userEvent.keyboard('{Escape}{Escape}');
  },
};

/** A Backlog row has nothing planned yet: no dates, no points — each reads as a hyphen. */
export const EmptyDates: Story = {
  args: {
    sections: [
      {
        id: 'backlog',
        kind: 'backlog',
        title: 'Backlog',
        rows: [
          row(4, { start: undefined, due: undefined, points: undefined, status: { status: 'Backlog' } }),
          row(5, { start: undefined, due: undefined, status: { status: 'Backlog' } }),
        ],
      },
    ],
  },
};

const addDays = (iso: string, days: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

/**
 * The animation is a signal for *this session's* auto-calculation, never a reminder. Here VCP-1233 already
 * carries `animated` when the page loads (an old flag left in someone's state) and does **not** play; press the
 * button — the page calculating dates — and VCP-1239's start and due dates do (press it again for a new calculation): a sweep and a blue → white flash,
 * three times, stopping early when the pointer enters. Each date reports itself seen (`onAnimationDismiss`) and
 * the page clears its flag; it never plays again.
 */
export const AnimatedDates: Story = {
  args: { onAnimationDismiss: fn() },
  render: function AnimatedDatesStory(args) {
    const flagged = (extra: Partial<PlanningRow>): PlanningRow => ({
      ...row(3),
      status: { status: 'Accepted' },
      ...extra,
    });
    const [rows, setRows] = React.useState<PlanningRow[]>([
      row(1),
      flagged({
        start: { value: '2026-03-04', estimated: true, animated: true },
        due: { value: '2026-03-16', estimated: true, animated: true },
      }),
      flagged({ id: 'vcp-9', ref: 'VCP-1239', start: { value: '2026-03-02' }, due: { value: '2026-03-09' } }),
    ]);
    const [runs, setRuns] = React.useState(0);
    const clear = (r: PlanningRow, field: 'start' | 'due') => {
      setRows((now) =>
        now.map((x) => (x.id === r.id && x[field] ? { ...x, [field]: { ...x[field]!, animated: false } } : x)),
      );
      args.onAnimationDismiss?.(r, field);
    };
    return (
      <div className="flex flex-col gap-4">
        <Button
          variant="secondary"
          onClick={() => {
            /* Each press is a fresh calculation — new dates — because the same value twice is not a new signal. */
            const next = runs + 1;
            setRuns(next);
            setRows((now) =>
              now.map((x) =>
                x.id === 'vcp-9'
                  ? {
                      ...x,
                      start: { value: addDays('2026-03-06', next), estimated: true, animated: true },
                      due: { value: addDays('2026-03-19', next), estimated: true, animated: true },
                    }
                  : x,
              ),
            );
          }}
        >
          Auto-calculate VCP-1239’s dates
        </Button>
        <PlanningTable
          {...args}
          sections={[{ ...SECTIONS[0]!, rows }]}
          onStartChange={() => {}}
          onDueChange={() => {}}
          onAnimationDismiss={clear}
        />
      </div>
    );
  }
};

/** The behaviour, tested (hidden): an old flag does not play on load, a new one does, the first touch dismisses, and editing works. */
export const AnimatedDatesBehaviour: Story = {
  ...AnimatedDates,
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const playing = () =>
      document.getAnimations().filter((a) => (a.effect as KeyframeEffect | null)?.getTiming().duration === 2500);
    /* Loaded with an old flag: nothing plays. */
    await expect(playing()).toHaveLength(0);

    await userEvent.click(canvas.getByRole('button', { name: /Auto-calculate/ }));
    await waitFor(() => expect(playing().length).toBeGreaterThan(0));
    await expect((playing()[0]!.effect as KeyframeEffect).getTiming().iterations).toBe(3);

    /* The text changes colour too, not only its wrapper: 35% through a loop the date itself is white (the sweep's peak), where at rest it is ink. */
    const loops = playing();
    loops.forEach((a) => {
      a.pause();
      a.currentTime = 0.35 * 2500;
    });
    const dateText = canvasElement.querySelector('td.isolate span.whitespace-nowrap') as HTMLElement;
    await expect(getComputedStyle(dateText).color).toBe('rgb(255, 255, 255)');
    loops.forEach((a) => a.play());

    /* Entering a cell dismisses it, and only it. */
    const [sweepCell] = Array.from(canvasElement.querySelectorAll('td.isolate'));
    await userEvent.hover(sweepCell!);
    await waitFor(() => expect(args.onAnimationDismiss).toHaveBeenCalledTimes(1));
    await expect(args.onAnimationDismiss).toHaveBeenCalledWith(expect.objectContaining({ ref: 'VCP-1239' }), 'start');

    /* The cell stays editable while it plays: reaching for its button opens the picker and dismisses it. */
    const edit = canvas.getByRole('button', { name: 'Change due date for VCP-1239' });
    await userEvent.click(edit);
    await expect(edit).toHaveAttribute('aria-expanded', 'true');
    await waitFor(() => expect(args.onAnimationDismiss).toHaveBeenCalledTimes(2));
    await expect(args.onAnimationDismiss).toHaveBeenLastCalledWith(expect.objectContaining({ ref: 'VCP-1239' }), 'due');
  },
};

/** **Flow:** what a screen reader gets: the initiator's name once, and an empty cell as "Not set", not "dash". */
export const ReadsCleanly: Story = {
  ...EmptyDates,
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true }, controls: { disable: true } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const initiator = canvas.getAllByRole('img', { name: 'Initiator: Marvin Reed' })[0]!;
    await expect(initiator).toHaveAccessibleDescription('');
    const empty = canvas.getAllByText('Not set')[0]!;
    await expect(empty.previousElementSibling).toHaveAttribute('aria-hidden', 'true');
    await expect(empty.previousElementSibling).toHaveTextContent('-');
  },
};
