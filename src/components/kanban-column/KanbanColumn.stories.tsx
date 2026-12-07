import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { KanbanCard } from '../kanban-card';
import { KanbanColumn } from './KanbanColumn';

const card = (n: number, title: string) => (
  <KanbanCard
    key={n}
    reference={`VCP-${14260 + n}`}
    title={title}
    href={`#VCP-${14260 + n}`}
    tags={['Planning']}
    urgency="Normal"
    type="Type 1"
    points={3}
    people={['Hamza Pourmand']}
    dueDate="2026-12-10"
    movable
  />
);

const CARDS = [
  card(1, 'Show the cycle’s capacity on the Planning page'),
  card(2, 'Let an Admin reorder the stages of a flow'),
  card(3, 'Add a bulk export of planned added values'),
];

const meta = {
  title: 'Components/Display/KanbanColumn',
  component: KanbanColumn,
  parameters: {
    docs: {
      description: {
        component:
          'One stage of the Kanban Board: its name and count, then its cards, or a dashed “No added values” ' +
          'when it has none. With a filter on the count reads “matches/total” and an empty column says “No ' +
          'matches”, with Clear filters. While a card is dragged it shows whether the card can land here ' +
          '(`dropState`) and where (`gap`). Figma `_Kanban_Column_Header (new)` `2217:3850`, ' +
          '`_Kanban_Column_Empty (new)` `2217:3883`.',
      },
    },
  },
  args: { name: 'In Progress', count: 3, children: CARDS },
  argTypes: {
    dropState: { control: 'radio', options: ['idle', 'can-drop', 'over', 'cannot-drop'] },
    headingLevel: { control: 'radio', options: [2, 3] },
    children: { control: false },
  },
} satisfies Meta<typeof KanbanColumn>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A stage with cards. The column is a group named by its heading, which also reads the count. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('heading', { level: 2, name: 'In Progress, 3 added values' })).toBeVisible();
    await expect(c.getByRole('group', { name: 'In Progress, 3 added values' })).toBeVisible();
    /* The column's own list: one item per card (each card's tags are a list of their own). */
    const list = canvasElement.querySelector('[role="list"]') as HTMLElement;
    await expect(list.querySelectorAll(':scope > [role="listitem"]')).toHaveLength(3);
    /* A name that fits is not a tab stop and has no tooltip. */
    await expect(c.getByRole('heading', { level: 2 })).not.toHaveAttribute('tabindex');
  },
};

/** No cards: a dashed "No added values" (Figma K1, Code Review). */
export const Empty: Story = {
  args: { name: 'Code Review', count: 0, children: undefined },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByText('No added values')).toBeVisible();
    await expect(c.getByRole('heading', { name: 'Code Review, 0 added values' })).toBeVisible();
    await expect(c.queryByRole('list')).toBeNull();
  },
};

/** One card: "1 added value", singular. */
export const OneCard: Story = {
  args: { count: 1, children: CARDS[0] },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('heading', { name: 'In Progress, 1 added value' })).toBeVisible();
  },
};

/** With a search or filter on, the count reads matches/total (Figma K7). */
export const Filtered: Story = {
  args: { count: 1, total: 3, filtered: true, children: CARDS[2] },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByText('1/3')).toBeVisible();
    await expect(c.getByRole('heading', { name: 'In Progress, 1 of 3 added values' })).toBeVisible();
  },
};

/** Filtered to nothing: "No matches", with Clear filters in the column (V2’s, kept 3 Dec 2026, Figma K7). */
export const FilteredNoMatches: Story = {
  args: { count: 0, total: 3, filtered: true, onClearFilters: fn(), children: undefined },
  play: async ({ args, canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByText('No matches')).toBeVisible();
    await expect(c.getByText('0/3')).toBeVisible();
    await userEvent.click(c.getByRole('button', { name: 'Clear filters' }));
    await expect(args.onClearFilters).toHaveBeenCalled();
  },
};

/**
 * A long stage name — a real one, Development's "Ready for Deploy (For Merging)" — stays on one line and ends in an
 * ellipsis, as Figma draws it; the count never moves. Hover or focus the name and a tooltip says it whole. The heading is
 * a tab stop only while it is cut, so a keyboard user can reach the full name too.
 */
export const LongName: Story = {
  args: { name: 'Ready for Deploy (For Merging)', count: 1, children: CARDS[0] },
  play: async ({ canvasElement }) => {
    const heading = within(canvasElement).getByRole('heading', { level: 2, name: 'Ready for Deploy (For Merging), 1 added value' });
    await waitFor(() => expect(heading).toHaveAttribute('tabindex', '0'));
    await expect(heading.scrollWidth).toBeGreaterThan(heading.clientWidth);
    await userEvent.tab();
    await expect(heading).toHaveFocus();
    /* The card's avatars have tooltips of their own; this is the name's, and it is open. */
    const tip = await screen.findByRole('tooltip', { name: 'Ready for Deploy (For Merging)' });
    await waitFor(() => expect(tip.parentElement).not.toHaveClass('opacity-0'));
    /* The heading already reads the whole name, so the tooltip does not describe it a second time. */
    await expect(heading).not.toHaveAttribute('aria-describedby');
  },
};

/**
 * While a card is dragged (Figma K5): `can-drop` columns get a dashed brand edge, the one under the card
 * (`over`) a solid edge on a faint fill with the dashed gap where it would land, and `cannot-drop` fades.
 * An empty column drops its "No added values" so the gap has room.
 */
export const DropStates: Story = {
  parameters: { layout: 'fullscreen', controls: { disable: true } },
  render: () => (
    <div className="flex items-start gap-4 bg-surface-canvas p-8">
      <KanbanColumn name="To Do" count={2} dropState="can-drop" dragging>
        {CARDS.slice(0, 2)}
      </KanbanColumn>
      <KanbanColumn name="In Progress" count={1} dropState="over" dragging gap={{ index: 1, height: 160 }}>
        {CARDS[0]}
      </KanbanColumn>
      <KanbanColumn name="Code Review" count={0} dropState="can-drop" dragging />
      <KanbanColumn name="Completed" count={1} dropState="cannot-drop" dragging>
        {CARDS[2]}
      </KanbanColumn>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('group', { name: /^In Progress/ })).toHaveAttribute('data-drop-state', 'over');
    const completed = c.getByRole('group', { name: /^Completed/ });
    await expect(completed).toHaveAttribute('data-drop-state', 'cannot-drop');
    /* Not available for this drag: said, not only faded. */
    await expect(completed).toHaveAttribute('aria-disabled', 'true');
    /* The gap is drawn, not read. */
    const gap = canvasElement.querySelector('[data-kanban-gap]') as HTMLElement;
    await expect(gap).toHaveAttribute('aria-hidden', 'true');
    await expect(c.queryByText('No added values')).toBeNull();
  },
};

/** Tokens throughout, so dark is free — including the drop states. */
export const LightAndDark: Story = {
  parameters: { layout: 'fullscreen', controls: { disable: true } },
  render: () => (
    <div className="grid grid-cols-2">
      {[false, true].map((isDark) => (
        <div key={String(isDark)} className={isDark ? 'dark' : undefined}>
          <div className="flex items-start gap-4 bg-surface-canvas p-8">
            <KanbanColumn name="In Progress" count={1} dropState="over" dragging gap={{ index: 0, height: 120 }}>
              {card(isDark ? 5 : 4, 'Let an Admin reorder the stages of a flow')}
            </KanbanColumn>
            <KanbanColumn name="Code Review" count={0} />
          </div>
        </div>
      ))}
    </div>
  ),
};
