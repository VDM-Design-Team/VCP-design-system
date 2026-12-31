import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { FilterBar, type FilterBarProps } from './FilterBar';

const STATUSES = ['Pending', 'Accepted', 'In progress', 'Design Review', 'Review', 'Rejected', 'Backlog'];
const PRIORITIES = [
  { value: 'all', label: 'All priorities' },
  { value: 'low', label: 'Low' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];
const TAGS = [
  { value: 'bug', label: 'Bug', group: 'Global (Cross-Domain)' },
  { value: 'feature', label: 'New Feature', group: 'Global (Cross-Domain)' },
  { value: 'improvement', label: 'Improvement', group: 'Global (Cross-Domain)' },
  { value: 'vcp', label: 'VCP', group: 'Domain-Specific (In-Domain)' },
  { value: 'offerpump', label: 'OfferPump', group: 'Domain-Specific (In-Domain)' },
  { value: 'whu', label: 'WHU', group: 'Domain-Specific (In-Domain)' },
  { value: 'nt', label: 'NT', group: 'Domain-Specific (In-Domain)' },
  { value: 'caf', label: 'CAF', group: 'Domain-Specific (In-Domain)' },
];
const PEOPLE = [
  { value: 'unassigned', label: 'Unassigned', unassigned: true },
  { value: 'adam', label: 'Adam' },
  { value: 'adrian', label: 'Adrian Cruz' },
  { value: 'amy', label: 'Amy Lee' },
  { value: 'liam', label: 'Liam Carter' },
];
const CYCLES = [
  { value: 'c34', code: 'C34', start: '2026-06-09', end: '2026-06-23' },
  { value: 'c33', code: 'C33', start: '2026-05-25', end: '2026-06-08' },
  { value: 'c32', code: 'C32', start: '2026-05-11', end: '2026-05-24' },
  { value: 'c18', code: 'C18', start: '2025-09-20', end: '2026-10-02' },
];
const PRESETS = [
  { label: 'Today', value: '2026-09-15' },
  { label: 'Last 7 days', value: '2026-09-09', rangeEnd: '2026-09-15' },
  { label: 'This Month', value: '2026-09-01', rangeEnd: '2026-09-30' },
  { label: 'Last Month', value: '2026-08-01', rangeEnd: '2026-08-31' },
];

const meta = {
  title: 'Patterns/FilterBar',
  component: FilterBar,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The row of filters above a list: search, period, status, priority and tags, then ' +
          'Reset and a Filters button that shows or hides the fields (hidden at first). Every filter is ' +
          'controlled by the page; the bar draws the fields and reports changes. Leave a ' +
          'filter out and its field is not drawn.',
      },
    },
  },
  /* Most stories are about the fields, so they start open; StartsCollapsed shows the default. */
  args: { onReset: fn(), onSearchChange: fn(), defaultFiltersOpen: true },
} satisfies Meta<typeof FilterBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A page's filter state, so each story is the real thing: values go in, and come back out. */
function Page(
  props: FilterBarProps & {
    initial?: Partial<State>;
    /** Filters this page does not have: it leaves their props out, which is how the bar hides them. */
    without?: Array<'period' | 'cycle' | 'status' | 'priority' | 'tags' | 'users'>;
  },
) {
  const { initial, without = [], ...rest } = props;
  const has = (name: 'period' | 'cycle' | 'status' | 'priority' | 'tags' | 'users') => !without.includes(name);
  const [s, setS] = React.useState<State>({
    search: '',
    period: {},
    status: [],
    priority: '',
    tags: [],
    assignee: '',
    initiator: '',
    cycle: '',
    ...initial,
  });
  const set = (patch: Partial<State>) => setS((prev) => ({ ...prev, ...patch }));
  return (
    <FilterBar
      {...rest}
      search={s.search}
      onSearchChange={(search) => {
        set({ search });
        rest.onSearchChange?.(search);
      }}
      period={has('period') ? { value: s.period, onChange: (period) => set({ period }), presets: PRESETS } : undefined}
      cycle={has('cycle') ? { options: CYCLES, value: s.cycle, onChange: (cycle) => set({ cycle }) } : undefined}
      status={has('status') ? { options: STATUSES, value: s.status, onChange: (status) => set({ status }) } : undefined}
      priority={
        has('priority') ? { options: PRIORITIES, value: s.priority, onChange: (priority) => set({ priority }) } : undefined
      }
      tags={has('tags') ? { options: TAGS, value: s.tags, onChange: (tags) => set({ tags }) } : undefined}
      users={
        has('users')
          ? (rest.users ?? [
              { label: 'Assignee', options: PEOPLE, value: s.assignee, onChange: (assignee) => set({ assignee }) },
              { label: 'Initiator', options: PEOPLE, value: s.initiator, onChange: (initiator) => set({ initiator }) },
            ])
          : undefined
      }
      onReset={() => {
        set({ search: '', period: {}, status: [], priority: '', tags: [], cycle: '', assignee: '', initiator: '' });
        rest.onReset?.();
      }}
    />
  );
}
interface State {
  search: string;
  period: { start?: string; end?: string };
  status: string[];
  priority: string;
  cycle: string;
  tags: string[];
  assignee: string;
  initiator: string;
}

/** Figma's Filters-shown bar, empty: search at the left, the fields, Reset and Filters at the right. */
export const Default: Story = {
  render: (args) => <Page {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.type(canvas.getByRole('searchbox'), 'pump');
    await expect(args.onSearchChange).toHaveBeenLastCalledWith('pump');

    /* Priority: the native select, with an explicit "All priorities". */
    /* Cycle: the row says the code and the dates, the field keeps just the code. */
    await userEvent.click(canvas.getByRole('button', { name: /^Cycle/ }));
    await userEvent.click(canvas.getByRole('option', { name: 'C33 (25/05/2026 - 08/06/2026)' }));
    await expect(canvas.getByRole('button', { name: /^Cycle/ })).toHaveTextContent('C33');

    await userEvent.selectOptions(canvas.getByRole('combobox', { name: 'Priority' }), 'high');
    await expect(canvas.getByRole('combobox', { name: 'Priority' })).toHaveValue('high');

    /* Status: a draft until Apply. */
    await userEvent.click(canvas.getByRole('combobox', { name: /^Status/ }));
    await userEvent.click(canvas.getByRole('option', { name: 'In progress' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Apply' }));
    await expect(canvas.getByRole('combobox', { name: /^Status/ })).toHaveTextContent('In progress');

    /* Tags: removable tags in the field. */
    /* Tags has a search box, so its trigger is a button; status has none, so its trigger is the combobox. */
    await userEvent.click(canvas.getByRole('button', { name: 'Tags' }));
    await userEvent.click(canvas.getByRole('option', { name: 'VCP' }));
    await userEvent.keyboard('{Escape}');
    await expect(canvas.getByRole('button', { name: 'Remove VCP' })).toBeVisible();

    /* Every field fits its labelled cell: none spills into the next (a SearchSelect's own minimum is wider than a cell). */
    for (const label of Array.from(canvasElement.querySelectorAll<HTMLLabelElement>('label[for]'))) {
      const cell = label.parentElement!.getBoundingClientRect();
      const control = (label.parentElement!.children[1] as HTMLElement).getBoundingClientRect();
      await expect(Math.round(control.right)).toBeLessThanOrEqual(Math.round(cell.right));
    }

    /* Date (the period): a preset closes the calendar and fills the field. */
    await userEvent.click(canvas.getByRole('button', { name: 'Date' }));
    await userEvent.click(within(canvasElement.ownerDocument.body).getByRole('button', { name: 'Last 7 days' }));
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: /Date, 09\/09\/2026-15\/09\/2026/ })).toBeVisible(),
    );

    /* Users: a searchable list that then says who. */
    await userEvent.click(canvas.getByRole('button', { name: /^Assignee/ }));
    await userEvent.click(canvas.getByRole('option', { name: 'Amy Lee' }));
    /* Filled, the label above still says which person it is; the field holds the name (Figma 940:171256). */
    await expect(canvas.getByRole('button', { name: /^Assignee/ })).toHaveTextContent('Amy Lee');
    await expect(canvas.getByRole('button', { name: /^Assignee/ })).toHaveAccessibleName('Assignee Amy Lee');

    /* Reset clears every value the page holds. */
    await userEvent.click(canvas.getByRole('button', { name: 'Reset Filters' }));
    await expect(args.onReset).toHaveBeenCalledTimes(1);
    await expect(canvas.getByRole('searchbox')).toHaveValue('');
    await expect(canvas.queryByRole('button', { name: 'Remove VCP' })).toBeNull();
    await expect(canvas.getByRole('combobox', { name: /^Status/ })).toHaveTextContent('Select status');
    await expect(canvas.getByRole('button', { name: /^Assignee/ })).toHaveTextContent('Select assignee');
    await expect(canvas.getByRole('button', { name: /^Cycle/ })).toHaveTextContent('Select cycle');
  },
};

/**
 * The default: on top of a table the bar starts collapsed — the search, Reset and Filters, and the
 * table leads. Filters opens the fields.
 */
export const StartsCollapsed: Story = {
  args: { defaultFiltersOpen: false },
  render: (args) => <Page {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole('button', { name: 'Filters' });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(canvas.getByRole('searchbox')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Reset Filters' })).toBeVisible();
    await expect(canvas.getByRole('combobox', { name: /^Status/, hidden: true })).not.toBeVisible();

    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(canvas.getByRole('combobox', { name: /^Status/ })).toBeVisible();
  },
};

/** Filters pressed: only the search field, Reset and Filters. The fields stay mounted, so their values survive. */
export const FiltersHidden: Story = {
  render: (args) => <Page {...args} initial={{ status: ['Pending'] }} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole('button', { name: 'Filters' });
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(canvas.getByRole('combobox', { name: /^Status/ })).toBeVisible();

    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(canvas.getByRole('combobox', { name: /^Status/, hidden: true })).not.toBeVisible();
    /* The search keeps its row; the labels fold away with their fields. */
    await expect(canvas.getByText('Status', { selector: 'label' })).not.toBeVisible();

    await userEvent.click(toggle);
    await expect(canvas.getByRole('combobox', { name: /^Status/ })).toHaveTextContent('Pending');
  },
};

/** Figma's filled row: every field holds a value; the tags field grows and wraps the rest. */
export const Filled: Story = {
  render: (args) => (
    <Page
      {...args}
      initial={{
        period: { start: '2026-02-01', end: '2026-03-01' },
        status: ['In progress'],
        priority: 'normal',
        cycle: 'c33',
        tags: ['vcp', 'offerpump', 'whu', 'nt', 'caf'],
        assignee: 'adrian',
        initiator: 'amy',
      }}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    /* A picked value reads regular, as every filter does; the label above keeps its medium. */
    await expect(canvas.getByRole('combobox', { name: /^Priority/ })).toHaveClass('text-body-sm-regular');
    await expect(canvas.getByRole('combobox', { name: /^Priority/ })).not.toHaveClass('text-body-sm-medium');
    await expect(canvas.getByRole('combobox', { name: /^Status/ })).toHaveClass('text-body-sm-regular');
    await expect(canvas.getByRole('button', { name: /^Assignee/ })).toHaveClass('text-body-sm-regular');
    await expect(canvas.getByRole('button', { name: /^Date/ }).querySelector('span')).toHaveClass('text-body-sm-regular');
    await expect(canvas.getByText('Priority', { selector: 'label' })).toHaveClass('text-label-sm-medium');
  },
};

/** A `users` entry with `multiple`: several people, the panel stays open, the field counts them. */
export const MultipleUsers: Story = {
  render: function Render(args) {
    const [watchers, setWatchers] = React.useState<string[]>([]);
    return (
      <FilterBar
        {...args}
        users={[
          { label: 'Watchers', options: PEOPLE, multiple: true, value: watchers, onChange: setWatchers },
        ]}
      />
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole('button', { name: 'Watchers' });
    await expect(field).toHaveTextContent('Select watchers');
    await userEvent.click(field);
    await userEvent.click(canvas.getByRole('option', { name: 'Adam' }));
    await userEvent.click(canvas.getByRole('option', { name: 'Amy Lee' }));
    await expect(field).toHaveTextContent('2 selected');
    /* Said once to a screen reader: its name is its label and its value, the prefix is only drawn. */
    await expect(field).toHaveAccessibleName('Watchers 2 selected');
  },
};

/**
 * Which filters show is which props the page passes. A draft page has no status filter (every row is a
 * draft), so it leaves `status` out and the bar closes up around the rest. A page does the same for
 * anything its user may not use; the bar knows nothing about roles.
 */
export const WithoutStatus: Story = {
  render: (args) => <Page {...args} without={['status']} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('combobox', { name: /^Status/ })).toBeNull();
    await expect(canvas.getByRole('combobox', { name: 'Priority' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Tags' })).toBeVisible();
  },
};

/**
 * An admin view can also filter by person (`users`); a regular user's view of the same page leaves
 * `users` out. The default story is the admin view; this is what a regular user sees.
 */
export const WithoutUsers: Story = {
  render: (args) => <Page {...args} without={['users']} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('button', { name: /^Assignee/ })).toBeNull();
    await expect(canvas.queryByRole('button', { name: 'Initiator' })).toBeNull();
    await expect(canvas.getByRole('combobox', { name: /^Status/ })).toBeVisible();
  },
};

/** Just a search field and the two buttons, for a page with nothing to filter by. */
export const SearchOnly: Story = {
  render: (args) => {
    const [value, setValue] = React.useState('');
    return <FilterBar {...args} search={value} onSearchChange={setValue} />;
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('combobox')).toBeNull();
    /* Nothing to show or hide, so the button claims no panel. */
    await expect(canvas.getByRole('button', { name: 'Filters' })).not.toHaveAttribute('aria-expanded');
  },
};

/** `children` adds a field to the row — here a page's own assignee picker. */
export const WithExtraField: Story = {
  render: (args) => (
    <FilterBar {...args} status={{ options: STATUSES }}>
      <div className="w-40">
        <select aria-label="Assignee" className="h-10 w-full rounded-md border border-stroke-strong bg-surface-elevated px-3 text-body-sm-regular">
          <option>Anyone</option>
          <option>Eve Kestrel</option>
        </select>
      </div>
    </FilterBar>
  ),
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('combobox', { name: /^Assignee/ })).toBeVisible();
  },
};

/**
 * The Kanban Board's bar (Figma K1): the cycle in the top row with its dates and a calendar (`cycle.placement:
 * 'top'`), always shown; then Assignee, Team, Urgency and Tags, people first as V2 has them (`fieldOrder`), and
 * priority labelled "Urgency" (`priority.label`).
 */
export const KanbanBoardBar: Story = {
  args: {
    cycle: { options: [{ value: 'c46', code: 'C46', start: '2026-11-27', end: '2026-12-10' }], value: 'c46', placement: 'top' },
    users: [
      { label: 'Assignee', options: PEOPLE, placeholder: 'Select user' },
      { label: 'Team', options: [{ value: 'dev', label: 'Development' }], placeholder: 'Select team', rows: 'text' },
    ],
    priority: { label: 'Urgency', placeholder: 'Select urgency', options: PRIORITIES.slice(1) },
    tags: { options: TAGS },
    fieldOrder: ['users', 'priority', 'tags'],
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const cycle = canvasElement.querySelector('button[aria-haspopup="listbox"][aria-label="Cycle"]') as HTMLElement;
    await expect(cycle).toHaveTextContent('C46 (27/11/2026 - 10/12/2026)');
    const labels = [...canvasElement.querySelectorAll('label')].map((l) => l.textContent);
    await expect(labels).toEqual(['Assignee', 'Team', 'Urgency', 'Tags']);
    /* Folding the fields away keeps the cycle: it is what the page is of. */
    await userEvent.click(c.getByRole('button', { name: 'Filters' }));
    await expect(cycle).toBeVisible();
    await expect(c.queryByText('Urgency')).not.toBeVisible();
  },
};

/**
 * The Planning bar (Figma's `_Planning_Filter_Bar`, VCP-design-system#572): **View Cycles** in the top row after Filters (`actions`), then Assignee,
 * Initiator, **Type** and Urgency, Status and **Domain**. Urgency's placeholder follows its label ("Select urgency"). `PlanningPage` sets this up itself.
 */
export const PlanningBar: Story = {
  args: {
    users: [
      { label: 'Assignee', options: PEOPLE },
      { label: 'Initiator', options: PEOPLE },
    ],
    type: { options: ['Type 1', 'Type 2', 'Type 3'] },
    priority: { label: 'Urgency', options: PRIORITIES.slice(1) },
    status: { options: STATUSES },
    domain: { options: ['VCP', 'OfferPump'] },
    fieldOrder: ['users', 'type', 'priority', 'status', 'domain'],
    actions: <button type="button">View Cycles</button>,
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByLabelText('Domain')).toBeVisible();
    const labels = [...canvasElement.querySelectorAll('label')].map((l) => l.textContent);
    await expect(labels).toEqual(['Assignee', 'Initiator', 'Type', 'Urgency', 'Status', 'Domain']);
    const shows = (label: string) => (c.getByLabelText(label) as HTMLSelectElement).selectedOptions[0]?.textContent;
    await expect(shows('Urgency')).toBe('Select urgency');
    await expect(shows('Type')).toBe('All Types');
    await expect(shows('Domain')).toBe('Select domain');
    await expect(c.getByRole('button', { name: 'View Cycles' })).toBeVisible();
  },
};

/** Below `md`, as Figma's Mobile: Reset and Filters, then search, then the fields two across. */
export const Mobile: Story = {
  parameters: { viewport: { defaultViewport: 'mobile1' }, chromatic: { viewports: [375] } },
  render: (args) => <Page {...args} initial={{ priority: 'normal', tags: ['vcp'] }} />,
};

/** Tokens only, so dark is free. */
export const LightAndDark: Story = {
  parameters: { layout: 'fullscreen' },
  render: (args) => (
    <div className="flex flex-col">
      {[false, true].map((isDark) => (
        <div key={String(isDark)} className={isDark ? 'dark' : undefined}>
          <div className="bg-surface-canvas p-6">
            <Page {...args} initial={{ status: ['Accepted'], priority: 'high', tags: ['bug', 'vcp'] }} />
          </div>
        </div>
      ))}
    </div>
  ),
};
