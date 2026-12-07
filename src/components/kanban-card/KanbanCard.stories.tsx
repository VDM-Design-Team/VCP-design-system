import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, userEvent, within } from 'storybook/test';
import type { MenuItem } from '../menu';
import { KanbanCard } from './KanbanCard';

/** The ⋯ menu the board builds for a Development Admin (Figma K1, `⋯` open). */
const ADMIN_MENU: MenuItem[] = [
  {
    key: 'copy',
    label: 'Copy',
    items: [
      { key: 'copy-id', label: 'Copy ID' },
      { key: 'copy-link', label: 'Copy Link' },
    ],
  },
  { key: 'view', label: 'View Details' },
  { key: 'edit', label: 'Edit' },
  {
    key: 'move',
    label: 'Move to…',
    items: [
      { key: 'move:In Progress', label: 'In Progress' },
      { key: 'move:Code Review', label: 'Code Review' },
      { key: 'move:In QA', label: 'In QA' },
    ],
  },
  { divider: true },
  { key: 'delete', label: 'Delete', tone: 'critical', icon: false },
];

const PEOPLE = [
  { name: 'Hamza Pourmand', role: 'Assignee' },
  { name: 'Emily Johnson', role: 'Assignee' },
  { name: 'Asel Nurlanovna', role: 'Assignee' },
  { name: 'Marvin Reed', role: 'Assignee' },
];

const meta = {
  title: 'Components/Display/KanbanCard',
  component: KanbanCard,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'One Added Value on the Kanban Board: its ID and ⋯ menu, the title (three lines at most, a link to ' +
          'the AV), tags, Urgency, Type and points, the people on it and its due date. V2’s card, drawn with ' +
          'our pieces (Figma `_Kanban_Card (new)`, `2217:3849`). The card draws; the board decides what its ' +
          'menu holds and whether it can be picked up.',
      },
    },
  },
  decorators: [
    (Story, { parameters }) =>
      parameters.frame === 'none' || parameters.layout === 'fullscreen' ? (
        <Story />
      ) : (
        <div className="w-60">
          <Story />
        </div>
      ),
  ],
  args: {
    reference: 'VCP-14262',
    title: 'Add a bulk export of planned added values to the Planning page',
    href: '#VCP-14262',
    tags: ['Planning', 'Export'],
    urgency: 'High',
    type: 'Type 2',
    points: 8,
    people: PEOPLE.slice(0, 2),
    dueDate: '2026-12-10',
    dueProximity: 'due-soon',
    menuItems: ADMIN_MENU,
    onMenuSelect: fn(),
    movable: true,
  },
  argTypes: {
    state: { control: 'radio', options: ['default', 'lifted'] },
    urgency: { control: 'select', options: ['Low', 'Normal', 'High', 'Urgent'] },
    type: { control: 'select', options: ['Type 1', 'Type 2', 'Type 3'] },
    dueProximity: { control: 'radio', options: ['default', 'due-soon', 'overdue'] },
  },
} satisfies Meta<typeof KanbanCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The card as the board shows it: named by its title, the title a link to the AV. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const card = c.getByRole('group', { name: 'Add a bulk export of planned added values to the Planning page' });
    await expect(card).toHaveAttribute('tabindex', '0');
    await expect(c.getByRole('link', { name: /bulk export/ })).toHaveAttribute('href', '#VCP-14262');
    await expect(c.getByText('VCP-14262')).toBeVisible();
    await expect(c.getByRole('list', { name: 'Tags' })).toBeVisible();
    /* "8 pts" is drawn; "8 points" is read. */
    await expect(c.getByText('8 points')).toBeInTheDocument();
    await expect(c.getByText('10/12/2026')).toBeVisible();
  },
};

/** The ⋯ menu: Copy › and Move to… › open beside it. The board decides which items there are. */
export const WithMenu: Story = {
  play: async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'More actions for VCP-14262' }));
    await expect(await screen.findByRole('menuitem', { name: 'View Details' })).toBeVisible();
    await expect(screen.getByRole('menuitem', { name: /Move to/ })).toHaveAttribute('aria-haspopup', 'menu');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
    await expect(args.onMenuSelect).toHaveBeenCalledWith('edit');
  },
};

/** Lifted: what the card looks like while it is dragged. Tilted, with Elevation 6 (Figma K5). */
export const Lifted: Story = {
  args: { state: 'lifted' },
  play: async ({ canvasElement }) => {
    const card = within(canvasElement).getByRole('group');
    await expect(card).toHaveAttribute('data-state', 'lifted');
    await expect(card.className).toContain('cursor-grabbing');
  },
};

/**
 * Not movable: a person who cannot change this AV's stage (a User on someone else's AV, Figma K11). The card
 * takes no focus and has no grab cursor; its link and menu still work.
 */
export const NotMovable: Story = {
  args: { movable: false, menuItems: [{ key: 'copy-link', label: 'Copy Link' }, { key: 'view', label: 'View Details' }] },
  play: async ({ canvasElement }) => {
    const card = within(canvasElement).getByRole('group');
    await expect(card).not.toHaveAttribute('tabindex');
    await expect(card.className).not.toContain('cursor-grab');
  },
};

/** With no menu items there is no ⋯ button at all. */
export const NoMenu: Story = {
  args: { menuItems: undefined },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole('button', { name: /More actions/ })).toBeNull();
  },
};

/** A long title stops at three lines with an ellipsis; the whole title is still its name. */
export const LongTitle: Story = {
  args: {
    title:
      'Let a Development Admin plan the same added value into two cycles when its work runs over, and show ' +
      'both cycles on its page, on the Planning table and on the Kanban Board without counting its points twice',
  },
  play: async ({ canvasElement }) => {
    /* The clamp is on the link, so the title still stops at three lines… */
    const link = within(canvasElement).getByRole('link');
    await expect(link.className).toContain('line-clamp-3');
    await expect(link.scrollHeight).toBeGreaterThan(link.clientHeight);
    /* …and nothing between the link and the card clips its focus ring. */
    const card = within(canvasElement).getByRole('group');
    for (let el = link.parentElement; el && el !== card; el = el.parentElement) {
      await expect(getComputedStyle(el).overflow).toBe('visible');
    }
    for (let i = 0; i < 4 && document.activeElement !== link; i++) await userEvent.tab();
    await expect(link).toHaveFocus();
  },
};

/** More than three people collapse into "+N", the same stack as everywhere else. */
export const ManyPeople: Story = {
  args: { people: PEOPLE, dueProximity: 'overdue', dueDate: '2026-11-28' },
};

/** Only what the AV has: no tags, points, people or due date yet. Rows that would be empty are left out. */
export const Minimal: Story = {
  args: {
    tags: [],
    urgency: 'Normal',
    type: undefined,
    points: undefined,
    people: [],
    dueDate: undefined,
    href: undefined,
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.queryByRole('list', { name: 'Tags' })).toBeNull();
    await expect(c.queryByRole('link')).toBeNull();
    await expect(c.queryByText(/pts/)).toBeNull();
  },
};

/**
 * The longest meta row: "Normal", "Type 1" and "13 pts" in a card as wide as a column's. With the default
 * 28/14 tags "Normal" was cut to "Nor…"; the small tags fit (decided 3 Dec 2026).
 */
export const LongestMetaRow: Story = {
  args: { urgency: 'Normal', type: 'Type 1', points: 13 },
  play: async ({ canvasElement }) => {
    const labels = [...canvasElement.querySelectorAll<HTMLElement>('.truncate')].filter((el) =>
      ['Normal', 'Type 1'].includes(el.textContent ?? ''),
    );
    await expect(labels).toHaveLength(2);
    for (const label of labels) await expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
  },
};

/** Every urgency and type, as the board shows them. */
export const UrgenciesAndTypes: Story = {
  parameters: { frame: 'none', controls: { disable: true } },
  render: (args) => (
    <div className="grid grid-cols-2 gap-4">
      {(['Low', 'Normal', 'High', 'Urgent'] as const).map((urgency, i) => (
        <KanbanCard
          key={urgency}
          className="w-60"
          {...args}
          reference={`VCP-1426${i}`}
          urgency={urgency}
          type={(['Type 1', 'Type 2', 'Type 3', 'Type 1'] as const)[i]}
          points={[2, 3, 5, 13][i]}
        />
      ))}
    </div>
  ),
};

/** Tokens throughout, so dark is free. */
export const LightAndDark: Story = {
  parameters: { layout: 'fullscreen', controls: { disable: true } },
  render: (args) => (
    <div className="grid grid-cols-2">
      {[false, true].map((isDark) => (
        <div key={String(isDark)} className={isDark ? 'dark' : undefined}>
          <div className="flex flex-col gap-4 bg-surface-canvas p-8">
            <div className="w-60">
              <KanbanCard {...args} reference={isDark ? 'VCP-14263' : 'VCP-14262'} />
            </div>
            <div className="w-60">
              <KanbanCard {...args} reference={isDark ? 'VCP-14265' : 'VCP-14264'} state="lifted" />
            </div>
          </div>
        </div>
      ))}
    </div>
  ),
};
