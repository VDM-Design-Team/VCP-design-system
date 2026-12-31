import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, userEvent, within } from 'storybook/test';
import { AVListPage, type AVListPageProps } from './AVListPage';
import type { AVTableRow } from '../av-table';
import type { BulkAction } from '../bulk-action-bar';
import { PROJECT_MANAGER_DEFAULT_RIGHTS, type ProjectManagerRights } from '../../lib/project-manager-rights';

const row = (n: number, status: AVTableRow['status'] = { custom: 'Ready for Deploy' }): AVTableRow => ({
  id: `av-${n}`,
  ref: `VCP-${12340 + n}`,
  title: '[VCP] Collapsible Sidebar for Improved Table Workspace in VCP Admin Dashboard',
  domain: 'VCP',
  attachments: 3,
  comments: 1,
  due: { date: '2025-10-01', proximity: 'due-soon' },
  urgency: 'Normal',
  type: 'Type 3',
  status,
  members: ['Ali Rahman'],
  lastUpdated: '7 days ago',
});
const rows = (count: number, status?: AVTableRow['status']) => Array.from({ length: count }, (_, i) => row(i + 1, status));

const STATS = {
  user: { name: 'Username' },
  total: 65,
  completed: 47,
  segments: [
    { id: 'draft', label: 'Draft', count: 12, tone: 'neutral' as const },
    { id: 'pending', label: 'Pending', count: 0, tone: 'yellow' as const },
    { id: 'accepted', label: 'Accepted', count: 4, tone: 'blue' as const },
    { id: 'active', label: 'Active', count: 1, tone: 'brand' as const },
    { id: 'overdue', label: 'Overdue', count: 1, tone: 'critical' as const },
  ],
};

const PEOPLE = ['Ali Rahman', 'Eve Lange', 'Ada Lovelace'].map((name) => ({ value: name, label: name }));
/** The bar starts collapsed (as on the real pages); a story about the fields presses Filters first. */
const openFilters = (c: ReturnType<typeof within>) => userEvent.click(c.getByRole('button', { name: 'Filters' }));

/** The filter row of My Values, Assigned, Drafts and the Archive: search, Reset, Filters, then Priority, Tags, Status and Date. */
const baseFilters = (extra: Partial<NonNullable<AVListPageProps['filters']>> = {}): NonNullable<AVListPageProps['filters']> => ({
  priority: { options: ['Urgent', 'High', 'Normal', 'Low'], placeholder: 'Search priority' },
  tags: { options: ['Bug', 'Feature', 'Improvement'], placeholder: 'Select tags' },
  status: { options: ['Draft', 'In Progress', 'Review', 'Completed'], placeholder: 'Select status' },
  period: { placeholder: 'Select period' },
  ...extra,
});

/** The Archive tabs hold one status each, so there is no Status filter: just Priority, Tags and Date. */
const archiveFilters = (): NonNullable<AVListPageProps['filters']> => ({
  priority: { options: ['Urgent', 'High', 'Normal', 'Low'], placeholder: 'Search priority' },
  tags: { options: ['Bug', 'Feature', 'Improvement'], placeholder: 'Select tags' },
  period: { placeholder: 'Select period' },
});

/** In the Development domain, Manage and Assigned also filter by cycle, and the page starts on the current one so nobody has to pick it (they can still change it). */
const CYCLES = [
  { value: 'c36', code: 'C36', start: '2026-07-06', end: '2026-07-20' },
  { value: 'c37', code: 'C37', start: '2026-07-20', end: '2026-08-03' },
  { value: 'c38', code: 'C38', start: '2026-08-03', end: '2026-08-17' },
];
const withCurrentCycle = (filters: NonNullable<AVListPageProps['filters']>): NonNullable<AVListPageProps['filters']> => ({
  ...filters,
  cycle: { options: CYCLES, value: 'c37', placeholder: 'Select cycle' },
});

/** What the bar offers. The page owns the choices (statuses differ by domain, cycles by date); here each only asks. */
const BULK_ACTIONS = [
  { key: 'urgency', label: 'Urgency', heading: 'Urgency', items: ['Urgent', 'High', 'Normal', 'Low'].map((label) => ({ key: label.toLowerCase(), label })), onSelect: fn() },
  { key: 'type', label: 'Type', heading: 'Type', items: ['Type 1', 'Type 2', 'Type 3'].map((label) => ({ key: label, label })), onSelect: fn() },
];

const pager = (count: number) => ({ page: 2, pageCount: 25, itemCount: 1250, pageSize: 50, pageSizeOptions: [25, 50, 100], onPageChange: fn(), onPageSizeChange: fn(), caption: `${count} Added Values` });

/** A page owns what it lists: here the search narrows the rows. */
function Page(props: Omit<AVListPageProps, 'filters'> & { filters?: AVListPageProps['filters']; all: AVTableRow[] }) {
  const { all, filters, table, ...rest } = props;
  const [search, setSearch] = React.useState('');
  const [open, setOpen] = React.useState(false);
  const shown = all.filter((r) => `${r.ref} ${r.title}`.toLowerCase().includes(search.toLowerCase()));
  return (
    <AVListPage
      {...rest}
      filters={filters && { ...filters, search, onSearchChange: setSearch, onReset: () => setSearch(''), filtersOpen: open, onFiltersOpenChange: setOpen }}
      table={{ ...table, rows: shown }}
    />
  );
}

const meta = {
  title: 'Patterns/AVListPage',
  component: AVListPage,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The main content of a page that lists Added Values: the title, an optional totals strip, and the table with its filters inside its card. ' +
          'My Values, Assigned, Drafts, Manage and the Archive tabs are this one layout; each passes what it has. It goes in `AppShell`’s `page` slot.',
      },
    },
  },
  args: { page: 'assigned', table: { rows: [] } },
  decorators: [
    (Story) => (
      <div className="min-h-screen bg-surface-canvas">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AVListPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** My Values (`page="my-values"`): the totals strip, the filters, and a ⋯ in every row, its menu the AV's own (`DetailCardMenu`). */
export const MyValues: Story = {
  args: { page: 'my-values' },
  render: (args) => (
    <Page
      {...args}
      all={rows(3)}
      stats={STATS}
      filters={baseFilters()}
      table={{ rows: [], ...pager(3) }}
      /* The pattern draws each row's ⋯: the AV's own DetailCardMenu, for its role and status. */
      rowMenu={(r) => ({ role: 'user', status: r.status?.status, onEdit: fn(), onDelete: fn(), onMoveToBacklog: fn(), onMoveToDraft: fn(), onMoveToPending: fn() })}
    />
  ),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('heading', { level: 1, name: 'My Values' })).toBeVisible();
    await expect(c.getByRole('region', { name: 'My Values statistics' })).toBeVisible();
    await expect(c.getAllByRole('button', { name: /^Actions for VCP-/ })).toHaveLength(3);
    /* The statistics come first, then the filters in the table's card. */
    const stats = c.getByRole('region', { name: 'My Values statistics' });
    const search = c.getByRole('searchbox', { name: 'Search by title or ID' });
    await expect(stats.compareDocumentPosition(search) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  },
};

/**
 * The stats are filters. Pressing one filters the table below; pressing it again clears it. **Active** is every custom status between Accepted and Completed, **Overdue** is by due date, and a
 * stat with a count of 0 (Pending) cannot be pressed. The strip only reports which stat; what each one lists is this page's.
 */
export const MyValuesFilteredByStat: Story = {
  args: { page: 'my-values' },
  render: (args) => {
    const all: AVTableRow[] = [
      { ...row(1, { status: 'Draft' }), title: 'A draft' },
      { ...row(2, { status: 'Draft' }), title: 'Another draft' },
      { ...row(3, { status: 'Accepted' }), title: 'An accepted one' },
      { ...row(4, { custom: 'In QA' }), title: 'In the middle of its chain' },
      { ...row(5, { status: 'Completed' }), title: 'A finished one' },
      { ...row(6, { custom: 'Ready for Deploy' }), title: 'Late', due: { date: '2025-01-01', proximity: 'overdue' } },
    ];
    const [selected, setSelected] = React.useState<string | number | null>(null);
    const matches: Record<string, (r: AVTableRow) => boolean> = {
      completed: (r) => r.status?.status === 'Completed',
      draft: (r) => r.status?.status === 'Draft',
      pending: (r) => r.status?.status === 'Pending',
      accepted: (r) => r.status?.status === 'Accepted',
      /* Every custom status between Accepted and Completed. */
      active: (r) => Boolean(r.status?.custom),
      overdue: (r) => r.due?.proximity === 'overdue',
    };
    const count = (key: string) => all.filter(matches[key]!).length;
    const shown = selected === null ? all : all.filter(matches[String(selected)]!);
    return (
      <AVListPage
        {...args}
        stats={{
          user: { name: 'Username' },
          total: all.length,
          completed: count('completed'),
          segments: [
            { id: 'draft', label: 'Draft', count: count('draft'), tone: 'neutral' },
            { id: 'pending', label: 'Pending', count: count('pending'), tone: 'yellow' },
            { id: 'accepted', label: 'Accepted', count: count('accepted'), tone: 'blue' },
            { id: 'active', label: 'Active', count: count('active'), tone: 'brand' },
            { id: 'overdue', label: 'Overdue', count: count('overdue'), tone: 'critical' },
          ],
          selected,
          onSelectedChange: setSelected,
        }}
        table={{ rows: shown, caption: 'Added Values' }}
      />
    );
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getAllByRole('row')).toHaveLength(1 + 6);
    /* Draft filters the table to the drafts. */
    await userEvent.click(c.getByRole('button', { name: /Draft/ }));
    await expect(c.getByRole('button', { name: /Draft/ })).toHaveAttribute('aria-pressed', 'true');
    await expect(c.getAllByRole('row')).toHaveLength(1 + 2);
    /* Active is every custom status between Accepted and Completed. */
    await userEvent.click(c.getByRole('button', { name: /Active/ }));
    await expect(c.getAllByRole('row')).toHaveLength(1 + 2);
    /* A second press clears it. */
    await userEvent.click(c.getByRole('button', { name: /Active/ }));
    await expect(c.getAllByRole('row')).toHaveLength(1 + 6);
    /* Pending has none, so it is not a button. Overdue and Completed are. */
    await expect(c.queryByRole('button', { name: /Pending/ })).toBeNull();
    await userEvent.click(c.getByRole('button', { name: /Overdue/ }));
    await expect(c.getAllByRole('row')).toHaveLength(1 + 1);
    await userEvent.click(c.getByRole('button', { name: /Completed/ }));
    await expect(c.getAllByRole('row')).toHaveLength(1 + 1);
  },
};

/** Assigned: no strip; the checkboxes and the bulk bar, for everyone (AV · 09). */
export const Assigned: Story = {
  args: { page: 'assigned' },
  render: function Render(args) {
    const [selected, setSelected] = React.useState<string[]>([]);
    return (
      <Page
        {...args}
        all={rows(4)}
        filters={baseFilters()}
        table={{ rows: [], selectable: true, selected, onSelectedChange: setSelected, ...pager(4) }}
        bulk={{ count: selected.length, onClear: () => setSelected([]), onDelete: fn(), actions: BULK_ACTIONS }}
      />
    );
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.queryByRole('region', { name: 'My Values statistics' })).toBeNull();
    /* Everyone's Assigned has the checkboxes, for the bulk bar (AV · 09). */
    await expect(c.getByLabelText('Select all rows')).toBeVisible();
    await expect(c.getAllByRole('row')).toHaveLength(1 + 4);
    /* The search narrows what the page lists; the page owns it. */
    await userEvent.type(c.getByRole('searchbox', { name: 'Search by title or ID' }), 'VCP-12341');
    await expect(c.getAllByRole('row')).toHaveLength(1 + 1);
    await userEvent.click(c.getByRole('button', { name: 'Reset Filters' }));
    await expect(c.getAllByRole('row')).toHaveLength(1 + 4);
  },
};

/**
 * Drafts: the leading checkbox column, and the bar over the table while rows are selected. Selecting is the page's; the bar only asks. Every row is a draft, so
 * there is no Status filter, even when one is passed; and the bar has no Status, since a draft leaves Draft only by Submit, on its own page.
 */
export const Drafts: Story = {
  args: { page: 'drafts' },
  render: function Render(args) {
    const [selected, setSelected] = React.useState<string[]>([]);
    return (
      <Page
        {...args}
        all={rows(3, { status: 'Draft' })}
        filters={baseFilters()}
        table={{ rows: [], selectable: true, selected, onSelectedChange: setSelected, ...pager(3) }}
        bulk={{ count: selected.length, onClear: () => setSelected([]), onArchive: fn(), onDelete: fn(), actions: BULK_ACTIONS }}
      />
    );
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    /* No rows selected: no bar. */
    await expect(c.queryByText(/Selected/)).toBeNull();
    await userEvent.click(c.getAllByRole('checkbox')[1]);
    await expect(c.getAllByRole('checkbox')[1]).toBeChecked();
    /* One selected: the bar, with Delete (the table's own Delete Selected is left out). */
    await expect(c.getByText(/1 Selected/)).toBeVisible();
    await expect(c.getByRole('button', { name: 'Delete' })).toBeVisible();
    await expect(c.queryByRole('button', { name: /Delete Selected/ })).toBeNull();
    /* Drafts are never archived: no Move to Archive, although the page passed `onArchive`. */
    await expect(c.queryByRole('button', { name: 'Move to Archive' })).toBeNull();
    /* The chip clears the selection and the bar goes; focus is not dropped but lands on the table's select-all checkbox. */
    await userEvent.click(c.getByRole('button', { name: /Selected/ }));
    await expect(c.queryByText(/Selected/)).toBeNull();
    await expect(c.getByLabelText('Select all rows')).toHaveFocus();
    /* The filter row: Priority, Tags and Date, and no Status, although the page passed one. */
    await openFilters(c);
    await expect(c.getByText('Select tags')).toBeVisible();
    await expect(c.queryByText('Select status')).toBeNull();
  },
};

/** Manage Added Values: the filter row also has Assignee and Initiator, and rows can be selected for the bar. */
export const Manage: Story = {
  args: { page: 'manage' },
  render: function Render(args) {
    const [selected, setSelected] = React.useState<string[]>([]);
    return (
      <Page
        {...args}
        all={rows(4)}
        filters={baseFilters({
          users: [
            { label: 'Assignee', options: PEOPLE, placeholder: 'Select User' },
            { label: 'Initiator', options: PEOPLE, placeholder: 'Select User' },
          ],
        })}
        table={{ rows: [], selectable: true, selected, onSelectedChange: setSelected, ...pager(4) }}
        bulk={{ count: selected.length, onClear: () => setSelected([]), onDelete: fn(), actions: BULK_ACTIONS }}
      />
    );
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await openFilters(c);
    await expect(c.getByText('Assignee')).toBeVisible();
    await expect(c.getByText('Initiator')).toBeVisible();
    await userEvent.click(c.getAllByRole('checkbox')[1]);
    await userEvent.click(c.getAllByRole('checkbox')[2]);
    await expect(c.getByText(/2 Selected/)).toBeVisible();
  },
};

/* Figma's Project Manager section, screen 10 (2407:2314): Francis manages two projects, VCP and OfferPump, and Manage lists only their AVs. */
const PM_ROWS: AVTableRow[] = (
  [
    [12345, 'VCP', 'Collapsible Sidebar for Improved Table Workspace in VCP'],
    [12391, 'OfferPump', 'Faster offer import from partner feeds'],
    [12402, 'VCP', 'Weekly digest email for assignees'],
    [12417, 'OfferPump', 'Remove duplicate offers from the export'],
    [12433, 'VCP', 'Saved filters on the Manage page'],
    [12448, 'OfferPump', 'Partner payout report by month'],
    [12460, 'VCP', 'Keyboard shortcuts for the Kanban board'],
    [12475, 'OfferPump', 'Landing page A/B test for new offers'],
    [12489, 'VCP', 'Clearer empty states in Archive'],
  ] as const
).map(([n, project, title]) => ({ ...row(n - 12340), ref: `VCP-${n}`, title: `[${project}] ${title}`, domain: project }));

const MANAGE_FILTERS = (): NonNullable<AVListPageProps['filters']> =>
  baseFilters({
    users: [
      { label: 'Assignee', options: PEOPLE, placeholder: 'Select User' },
      { label: 'Initiator', options: PEOPLE, placeholder: 'Select User' },
    ],
  });

/* The whole bar, as an Admin's Manage passes it: Figma 11's Status list (a submenu on Pending Review and on Review), Urgency and Type. Each choice only asks. */
const review = (key: string, label: string) => ({ key, label, items: [{ key: `${key}/accept`, label: 'Accept' }, { key: `${key}/reject`, label: 'Reject' }] });
const STATUS_ACTION: BulkAction = {
  key: 'status',
  label: 'Status',
  heading: 'Move to Status',
  items: [
    { key: 'draft', label: 'Save as Draft' },
    { key: 'submit', label: 'Submit' },
    review('pending-review', 'Pending Review'),
    { key: 'in-progress', label: 'In Progress' },
    { key: 'handoff', label: 'Handoff' },
    { key: 'for-review', label: 'For Review' },
    review('review', 'Review'),
    { key: 'backlog', label: 'Backlog' },
  ],
  onSelect: fn(),
};
const CYCLE_ACTION: BulkAction = {
  key: 'cycle',
  label: 'Cycle',
  searchable: true,
  items: CYCLES.map((c) => ({ key: c.value, label: c.code })),
  onSelect: fn(),
};

/** A Project Manager's Manage, with the rows the app chose and the whole bar an Admin gets. `select` ticks that many rows first. */
function ProjectManagerPage({
  projects,
  rights,
  actions = [STATUS_ACTION, ...BULK_ACTIONS],
  all = PM_ROWS,
  select = 0,
  ...args
}: Omit<AVListPageProps, 'table' | 'projectManager'> & {
  projects: readonly string[];
  rights: ProjectManagerRights;
  actions?: BulkAction[];
  all?: AVTableRow[];
  select?: number;
}) {
  const [selected, setSelected] = React.useState<string[]>(() => all.slice(1, 1 + select * 2).filter((_, i) => i % 2 === 0).map((r) => r.id));
  return (
    <Page
      {...args}
      page="manage"
      all={all}
      filters={MANAGE_FILTERS()}
      projectManager={{ projects, rights }}
      table={{ rows: [], selectable: true, selected, onSelectedChange: setSelected, ...(all.length ? pager(all.length) : {}) }}
      bulk={{ count: selected.length, onClear: () => setSelected([]), onDelete: fn(), actions }}
    />
  );
}

const bar = (c: ReturnType<typeof within>) => within(c.getByRole('toolbar', { name: 'Bulk actions' }));

/**
 * **A Project Manager's Manage** (Figma's Project Manager section, 10 `2407:2314` and 11 `2407:6191`; decided 9 Dec 2026). The subtitle names the projects they manage, and the
 * rows are only those projects' AVs (the app's choice). With the default rights the bar is an Admin's without **Delete**: Status, with Pending Review › Accept / Reject, Urgency
 * and Type. No Cycle here: this domain doesn't use cycles.
 */
export const ProjectManager: Story = {
  args: { page: 'manage' },
  render: () => <ProjectManagerPage projects={['VCP', 'OfferPump']} rights={PROJECT_MANAGER_DEFAULT_RIGHTS} select={2} />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('heading', { level: 1, name: 'Manage Added Values' })).toBeVisible();
    await expect(c.getByText('Only the Added Values of the projects you manage: VCP and OfferPump.')).toBeVisible();
    await expect(c.getByText(/2 Selected/)).toBeVisible();
    const actions = bar(c);
    for (const name of ['Status', 'Urgency', 'Type']) await expect(actions.getByRole('button', { name })).toBeVisible();
    await expect(actions.queryByRole('button', { name: 'Delete' })).toBeNull();
    await userEvent.click(actions.getByRole('button', { name: 'Status' }));
    const menu = await screen.findByRole('menu', { name: 'Move to Status' });
    await expect(within(menu).getAllByRole('menuitem')).toHaveLength(8);
    await userEvent.click(within(menu).getByRole('menuitem', { name: 'Pending Review' }));
    const sub = await screen.findByRole('menu', { name: 'Pending Review' });
    await expect(within(sub).getByRole('menuitem', { name: 'Accept' })).toBeVisible();
    await expect(within(sub).getByRole('menuitem', { name: 'Reject' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await userEvent.keyboard('{Escape}');
  },
};

/**
 * **Fewer rights**: a Super Admin has switched off *Accept or reject pending AVs*, *Edit any of the project's AVs* and *Move AVs into a cycle*, and switched on *Delete AVs*. In
 * Development, where the bar also has Cycle, it keeps only what is left: Status without Pending Review, and Delete. One project, so the subtitle says "the project".
 */
export const ProjectManagerFewerRights: Story = {
  args: { page: 'manage' },
  render: () => (
    <ProjectManagerPage
      projects={['OfferPump']}
      rights={{ ...PROJECT_MANAGER_DEFAULT_RIGHTS, 'accept-pending': false, 'edit-any': false, 'move-to-cycle': false, delete: true }}
      actions={[STATUS_ACTION, ...BULK_ACTIONS, CYCLE_ACTION]}
      all={PM_ROWS.filter((r) => r.domain === 'OfferPump')}
      select={1}
    />
  ),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByText('Only the Added Values of the project you manage: OfferPump.')).toBeVisible();
    const actions = bar(c);
    await expect(actions.getByRole('button', { name: 'Status' })).toBeVisible();
    await expect(actions.getByRole('button', { name: 'Delete' })).toBeVisible();
    for (const name of ['Urgency', 'Type', 'Cycle']) await expect(actions.queryByRole('button', { name })).toBeNull();
    await userEvent.click(actions.getByRole('button', { name: 'Status' }));
    const menu = await screen.findByRole('menu', { name: 'Move to Status' });
    await expect(within(menu).queryByRole('menuitem', { name: 'Pending Review' })).toBeNull();
    /* Review is a handoff's review: Accept or reject a handoff is still on. */
    await expect(within(menu).getByRole('menuitem', { name: 'Review' })).toHaveAttribute('aria-haspopup', 'menu');
    await expect(within(menu).getAllByRole('menuitem')).toHaveLength(7);
    await userEvent.keyboard('{Escape}');
  },
};

/**
 * **Nothing left on the bar**: every right that puts something on it is off (only *Assign and remove people* and the flow rights are on, and they aren't bulk actions). The
 * page then has no bar and no checkbox column: there is nothing to select rows for.
 */
export const ProjectManagerNothingToDoInBulk: Story = {
  args: { page: 'manage' },
  render: () => (
    <ProjectManagerPage
      projects={['VCP', 'OfferPump']}
      rights={{
        ...PROJECT_MANAGER_DEFAULT_RIGHTS,
        'accept-pending': false,
        'move-backlog-pending': false,
        'edit-any': false,
        'move-stages': false,
        'move-to-cycle': false,
        'accept-handoff': false,
      }}
      select={1}
    />
  ),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.queryByLabelText('Select all rows')).toBeNull();
    await expect(c.queryByRole('toolbar', { name: 'Bulk actions' })).toBeNull();
    await expect(c.getByText('VCP-12345')).toBeVisible();
  },
};

/**
 * **No projects left**: the last project they managed was deleted from the Projects list. They stay a Project Manager, and Manage shows its empty state; the next Submit in Edit
 * User asks for a project (decided 9 Dec 2026, FigJam Admin · 08, review answer 9).
 */
export const ProjectManagerNoProjects: Story = {
  args: { page: 'manage' },
  render: () => <ProjectManagerPage projects={[]} rights={PROJECT_MANAGER_DEFAULT_RIGHTS} all={[]} />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByText('You don’t manage any projects yet.')).toBeVisible();
    await expect(c.getByText('No added values yet.')).toBeVisible();
  },
};

/** The Archive tabs: the plain page with Priority, Tags and Date filters (no Status: each tab holds one). Only the status the rows carry changes. */
export const ArchiveCompleted: Story = {
  args: { page: 'archive-completed' },
  render: (args) => <Page {...args} all={rows(3, { status: 'Completed' })} filters={archiveFilters()} table={{ rows: [], ...pager(3) }} />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getAllByText('Completed').length).toBeGreaterThanOrEqual(3);
    /* Priority, Tags and Date; no Status. */
    await openFilters(c);
    await expect(c.getByText('Priority')).toBeVisible();
    await expect(c.getByText('Tags')).toBeVisible();
    await expect(c.getByText('Date')).toBeVisible();
    await expect(c.queryByText('Select status')).toBeNull();
  },
};

export const ArchiveRejected: Story = {
  args: { page: 'archive-rejected' },
  render: (args) => <Page {...args} all={rows(3, { status: 'Rejected' })} filters={archiveFilters()} table={{ rows: [], ...pager(3) }} />,
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('heading', { level: 1, name: 'Archived Values: Rejected' })).toBeVisible();
  },
};

export const ArchiveBacklogged: Story = {
  args: { page: 'archive-backlogged' },
  render: (args) => <Page {...args} all={rows(3, { status: 'Backlog' })} filters={archiveFilters()} table={{ rows: [], ...pager(3) }} />,
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('heading', { level: 1, name: 'Archived Values: Backlogged' })).toBeVisible();
  },
};

/**
 * A preset keeps only what its page has, whatever is passed: an Archive tab is given the checkbox column, the bulk bar and a totals strip, and draws none of them
 * (nor a Status filter: its preset's `filters` leave Status out). So an app cannot set a page up differently from its preset.
 */
export const PresetsLeaveOutWhatAPageHasNot: Story = {
  args: { page: 'archive-completed' },
  render: (args) => (
    <Page
      {...args}
      all={rows(2)}
      stats={STATS}
      filters={baseFilters()}
      table={{ rows: [], selectable: true, selected: [], onSelectedChange: fn(), ...pager(2) }}
      bulk={{ count: 1, onClear: fn(), onDelete: fn(), actions: BULK_ACTIONS }}
    />
  ),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('heading', { level: 1, name: 'Archived Values: Completed' })).toBeVisible();
    await expect(c.queryByRole('region', { name: 'My Values statistics' })).toBeNull();
    await expect(c.queryByLabelText('Select all rows')).toBeNull();
    await expect(c.queryByText(/Selected/)).toBeNull();
  },
};

/** The Development domain's Assigned: the cycle filter is there, already on the current cycle. */
export const AssignedInDevelopment: Story = {
  args: { page: 'assigned' },
  render: (args) => <Page {...args} all={rows(4)} filters={withCurrentCycle(baseFilters())} table={{ rows: [], ...pager(4) }} />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await openFilters(c);
    await expect(c.getByText('Cycle')).toBeVisible();
    /* The current cycle is picked without the person doing anything: the field shows it, not its placeholder. */
    await expect(c.getAllByText(/C37/).length).toBeGreaterThanOrEqual(1);
    await expect(c.queryByText('Select cycle')).toBeNull();
  },
};

/** The Development domain's Manage: the cycle filter, on the current cycle, beside Assignee and Initiator. */
export const ManageInDevelopment: Story = {
  args: { page: 'manage' },
  render: (args) => (
    <Page
      {...args}
      all={rows(4)}
      filters={withCurrentCycle(
        baseFilters({
          users: [
            { label: 'Assignee', options: PEOPLE, placeholder: 'Select User' },
            { label: 'Initiator', options: PEOPLE, placeholder: 'Select User' },
          ],
        }),
      )}
      table={{ rows: [], ...pager(4) }}
    />
  ),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await openFilters(c);
    await expect(c.getByText('Cycle')).toBeVisible();
    await expect(c.getAllByText(/C37/).length).toBeGreaterThanOrEqual(1);
    await expect(c.queryByText('Select cycle')).toBeNull();
    await expect(c.getByText('Assignee')).toBeVisible();
  },
};

/** A search that matches nothing: the table says so in the system's words, with Reset, and focus goes to the search box when Reset removes itself. */
export const NothingMatches: Story = {
  args: { page: 'assigned' },
  render: (args) => <Page {...args} all={rows(3)} filters={baseFilters()} table={{ rows: [], ...pager(0) }} />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const search = c.getByRole('searchbox', { name: 'Search by title or ID' });
    await userEvent.type(search, 'zzz');
    await expect(c.getByText('No added values match “zzz”.')).toBeVisible();
    /* Two Resets: the filter bar's, and the empty table's. The empty one is the second. */
    const resets = c.getAllByRole('button', { name: 'Reset Filters' });
    await expect(resets).toHaveLength(2);
    await userEvent.click(resets[1]);
    await expect(c.getAllByRole('row')).toHaveLength(1 + 3);
    await expect(search).toHaveFocus();
  },
};

export const DarkTheme: Story = {
  args: { page: 'my-values' },
  globals: { theme: 'dark' },
  render: (args) => <Page {...args} all={rows(3)} stats={STATS} filters={baseFilters()} table={{ rows: [], ...pager(3) }} />,
};
