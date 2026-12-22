import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { AVTable, type AVTableRow } from './AVTable';
import { IconButton } from '../../atoms/icon-button';
import { FilterBar } from '../filter-bar';
import { ReviewAVModal } from '../review-av-modal';
import { AlreadyReviewedModal } from '../../components/already-reviewed-modal';
import type { DataTableSort } from '../../components/data-table';

const ROWS: AVTableRow[] = [
  {
    id: 'av-1',
    ref: 'VCP-12345',
    title: '[VCP] Collapsible Sidebar for Improved Table Workspace in VCP Admin Dashboard',
    domain: 'VCP',
    attachments: 3,
    comments: 1,
    due: { date: '2025-10-01', proximity: 'due-soon' },
    urgency: 'Normal',
    type: 'Type 3',
    status: { custom: 'Ready for Deploy' },
    members: ['Ali Rahman'],
    lastUpdated: '7 days ago',
  },
  {
    id: 'av-2',
    ref: 'VCP-12408',
    title: 'Rework the notification bell so unread state survives a reload',
    domain: 'VCP',
    attachments: 1,
    due: { date: '2026-08-03', proximity: 'overdue' },
    urgency: 'Urgent',
    type: 'Type 1',
    status: { status: 'Review' },
    members: [{ name: 'Eve Chen', role: 'Assignee' }, { name: 'Ali Rahman', role: 'Reviewer' }, { name: 'Sam Okafor', role: 'Developer' }, { name: 'Dana Lu', role: 'Designer' }],
    lastUpdated: '2 hours ago',
  },
  {
    id: 'av-3',
    ref: 'VCP-12511',
    title: 'Audit every empty state for copy that blames the reader',
    domain: 'Product',
    comments: 12,
    due: { date: '2027-03-04' },
    urgency: 'Low',
    type: 'Type 3',
    status: { status: 'Draft' },
    members: ['Dana Lu'],
    lastUpdated: 'yesterday',
  },
  {
    id: 'av-4',
    ref: 'VCP-12690',
    title: 'Split the budget table into its own pattern',
    domain: 'VCP',
    attachments: 2,
    comments: 4,
    due: { date: '2026-12-19', proximity: 'due-soon' },
    urgency: 'High',
    type: 'Type 2',
    status: { status: 'In Progress' },
    members: [{ name: 'Sam Okafor', role: 'Assignee' }, { name: 'Eve Chen', role: 'Reviewer' }],
    lastUpdated: '3 days ago',
  },
];

/* All four headers have default copy; this overrides Members' to show a custom line. */
const HINTS = {
  members: 'Everyone assigned to this Added Value.',
};

const meta = {
  title: 'Patterns/AVTable',
  component: AVTable,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The Added Value table — `DataTable` specialised, exactly as the generic table’s ' +
          'own doc says the VCP tables should be. **It owns no mapping**: every cell with a ' +
          'vocabulary defers to the piece that owns it — `StatusTag`, `UrgencyTag`, ' +
          '`TypeTag`, `DueDateTag`. This pattern decides which columns exist and in what ' +
          'order, and nothing else. It does not sort, filter or paginate; `rows` renders in ' +
          'the order given.',
      },
    },
  },
  args: { rows: ROWS, hints: HINTS },
} satisfies Meta<typeof AVTable>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The seven default columns, as the Figma frame draws them. */
export const Default: Story = {
  render: (args) => (
    <div className="bg-surface-canvas p-6">
      <AVTable {...args} onOpen={() => {}} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    /* A row's due date is ISO and reads dd/mm/yyyy, as every date does, in a <time> carrying the ISO date. */
    const due = Array.from(canvasElement.querySelectorAll('time')).find((time) => time.getAttribute('datetime') === '2025-10-01');
    await expect(due).toHaveTextContent('01/10/2025');
    await expect(canvasElement).not.toHaveTextContent('October 1, 2025');
  },
};

/**
 * With `filters` the table is drawn **in a card with its filters above it** and its pagination at its foot — one card, the rule for every table. The page passes a `FilterBar` (or a search box); the table keeps no
 * border of its own then. Without `filters` it is as it always was.
 */
export const WithFilters: Story = {
  render: (args) => (
    <div className="bg-surface-canvas p-6">
      <AVTable {...args} onOpen={() => {}} filters={<FilterBar search="" onSearchChange={() => {}} onReset={() => {}} />} page={1} pageCount={4} onPageChange={() => {}} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    /* The filters, the table and the pagination are in one card: they share the same parent. */
    const table = canvas.getByRole('table', { name: 'Added Values' });
    const card = table.closest('.bg-surface-elevated') as HTMLElement;
    await expect(card.contains(canvas.getByRole('searchbox'))).toBe(true);
    await expect(card.contains(canvas.getByRole('navigation', { name: /pagination/i }))).toBe(true);
  },
};

/**
 * Sorting is the caller's. The table draws the caret and `aria-sort`; what the
 * rows do about it is this story's business, not the pattern's.
 */
export const Sortable: Story = {
  render: (args) => {
    const [sort, setSort] = React.useState<DataTableSort>({ key: 'due', direction: 'asc' });
    return (
      <div className="bg-surface-canvas p-6">
        <AVTable {...args} sort={sort} onSortChange={setSort} onOpen={() => {}} />
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const due = canvas.getByRole('columnheader', { name: /Due Date/ });
    await expect(due).toHaveAttribute('aria-sort', 'ascending');

    /* Clicking the sorted column flips it rather than re-asking for asc. */
    await userEvent.click(canvas.getByRole('button', { name: 'Due Date' }));
    await expect(due).toHaveAttribute('aria-sort', 'descending');

    /* Asking for a different column starts it ascending, and the old one
       stops claiming a direction. */
    await userEvent.click(canvas.getByRole('button', { name: 'Task Title' }));
    await expect(canvas.getByRole('columnheader', { name: /Task Title/ })).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
    await expect(due).not.toHaveAttribute('aria-sort');
  },
};

/**
 * Selection, and the destructive button it unlocks. The button appears only
 * when something is selected and says how many — a bare "Delete Selected" is
 * an unanswerable question.
 */
export const Selectable: Story = {
  render: (args) => {
    const [selected, setSelected] = React.useState<readonly string[]>([]);
    return (
      <div className="bg-surface-canvas p-6">
        <AVTable
          {...args}
          selectable
          selected={selected}
          onSelectedChange={setSelected}
          onDeleteSelected={() => setSelected([])}
          onOpen={() => {}}
        />
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('button', { name: /Delete Selected/ })).not.toBeInTheDocument();

    /* Every checkbox names its AV, so they never announce alike. */
    await userEvent.click(canvas.getByRole('checkbox', { name: /Select VCP-12408/ }));
    await expect(canvas.getByRole('button', { name: 'Delete Selected (1)' })).toBeInTheDocument();

    await userEvent.click(canvas.getByRole('checkbox', { name: 'Select all rows' }));
    await expect(canvas.getByRole('button', { name: 'Delete Selected (4)' })).toBeInTheDocument();

    await userEvent.click(canvas.getByRole('button', { name: 'Delete Selected (4)' }));
    await expect(canvas.queryByRole('button', { name: /Delete Selected/ })).not.toBeInTheDocument();
  },
};

/** The Actions column — Figma's fourth row variant. */
export const WithActions: Story = {
  render: (args) => (
    <div className="bg-surface-canvas p-6">
      <AVTable
        {...args}
        onOpen={() => {}}
        actions={(row) => (
          <IconButton icon="dots-three" label={`Actions for ${row.ref}`} variant="neutral-tertiary" />
        )}
      />
    </div>
  ),
};

/** Everything at once: checkbox column, actions column, pagination. */
export const FullyLoaded: Story = {
  render: (args) => {
    const [selected, setSelected] = React.useState<readonly string[]>([]);
    const [page, setPage] = React.useState(2);
    return (
      <div className="bg-surface-canvas p-6">
        <AVTable
          {...args}
          selectable
          selected={selected}
          onSelectedChange={setSelected}
          onDeleteSelected={() => setSelected([])}
          onOpen={() => {}}
          actions={(row) => (
            <IconButton icon="dots-three" label={`Actions for ${row.ref}`} variant="neutral-tertiary" />
          )}
          page={page}
          pageCount={25}
          onPageChange={setPage}
        />
      </div>
    );
  },
};

/** Figma's Manage table (`940:167946`): the pagination with the Items select and the "1-50 of 1,250" range. */
export const WithPageSize: Story = {
  render: (args) => {
    const [page, setPage] = React.useState(2);
    const [pageSize, setPageSize] = React.useState(50);
    const itemCount = 1250;
    return (
      <div className="bg-surface-canvas p-6">
        <AVTable
          {...args}
          onOpen={() => {}}
          page={page}
          pageCount={Math.ceil(itemCount / pageSize)}
          onPageChange={setPage}
          itemCount={itemCount}
          pageSize={pageSize}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByText('51-100 of 1,250')).toBeInTheDocument();
    await userEvent.selectOptions(c.getByRole('combobox', { name: /Items/i }), '25');
    await expect(c.getByText('1-25 of 1,250')).toBeInTheDocument();
  },
};

/**
 * The reference opens the AV — a real button, not a whole-row click target.
 * Its accessible name carries the title too, so a screen-reader user hears
 * what they are opening rather than a bare code.
 */
export const OpeningAnAV: Story = {
  render: (args) => {
    const [opened, setOpened] = React.useState<string | null>(null);
    return (
      <div className="bg-surface-canvas p-6">
        <AVTable {...args} onOpen={(row) => setOpened(row.ref)} />
        <p className="mt-4 font-sans text-body-sm-regular text-text-secondary">
          {opened ? `Opened ${opened}` : 'Nothing opened yet'}
        </p>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Nothing opened yet')).toBeInTheDocument();
    /* The title opens the AV (the reference copies: see `CopyingTheReference`). */
    await userEvent.click(canvas.getByRole('button', { name: /Audit every empty state/ }));
    await expect(canvas.getByText('Opened VCP-12511')).toBeInTheDocument();
  },
};

/**
 * **The reviewer decides from the table** (decided 27 Nov 2026, as the live product does). The reviewer, the AV's initiator or an admin of its
 * domain, sees an AV in Review as the filled tag, and it is a button: it opens the handoff review (`ReviewAVModal`) over the table. After Accept
 * or Reject the dialog closes, the row's status updates and focus goes back to the row. If someone decided first, the press gets
 * `AlreadyReviewedModal` instead. Everyone else sees the plain, tonal tag (the last row), which is not a button. Pending AVs are still
 * decided on their own page.
 */
export const ReviewingFromTheTable: Story = {
  render: function ReviewingFromTheTableStory(args) {
    const [rows, setRows] = React.useState<AVTableRow[]>(() => [
      { ...ROWS[1], status: { status: 'Review', actionable: true } },
      {
        ...ROWS[3],
        id: 'av-5',
        ref: 'VCP-12702',
        title: 'Let a reviewer accept handed-off work from the table',
        status: { status: 'Review', actionable: true },
      },
      { ...ROWS[2], status: { status: 'Review' } },
    ]);
    /* In this story, someone else has already decided the second AV. */
    const decidedElsewhere = new Set(['av-5']);
    const [reviewing, setReviewing] = React.useState<AVTableRow | null>(null);
    const [already, setAlready] = React.useState(false);
    const decide = (id: string, status: 'Completed' | 'Reopened') =>
      setRows((list) => list.map((r) => (r.id === id ? { ...r, status: { status } } : r)));
    return (
      <div className="bg-surface-canvas p-6">
        <AVTable
          {...args}
          rows={rows}
          onOpen={fn()}
          onReview={(row) => {
            if (decidedElsewhere.has(row.id)) {
              setAlready(true);
              decide(row.id, 'Completed');
            } else setReviewing(row);
          }}
        />
        <ReviewAVModal
          open={reviewing !== null}
          avName={reviewing?.title}
          onClose={() => setReviewing(null)}
          onAccept={() => {
            decide(reviewing!.id, 'Completed');
            setReviewing(null);
          }}
          onReject={() => {
            decide(reviewing!.id, 'Reopened');
            setReviewing(null);
          }}
        />
        <AlreadyReviewedModal open={already} onClose={() => setAlready(false)} />
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    /* Only the reviewer's filled tags are buttons, each named for its AV. */
    const review = canvas.getByRole('button', { name: 'Review Rework the notification bell so unread state survives a reload' });
    await expect(canvas.queryByRole('button', { name: /^Review Audit every empty state/ })).not.toBeInTheDocument();

    /* Accept: the dialog closes, the row says Completed, and focus is back on the row. */
    await userEvent.click(review);
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Accept' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await expect(canvas.queryByRole('button', { name: /^Review Rework the notification bell/ })).not.toBeInTheDocument();
    await expect(canvas.getAllByText('Completed')).toHaveLength(1);
    await waitFor(() =>
      expect(document.activeElement).toBe(canvas.getByRole('button', { name: 'Rework the notification bell so unread state survives a reload' })),
    );

    /* Someone decided first: Already Reviewed, then focus is back on that row too. */
    await userEvent.click(canvas.getByRole('button', { name: 'Review Let a reviewer accept handed-off work from the table' }));
    const already = await screen.findByRole('dialog', { name: 'Already Reviewed' });
    await userEvent.click(within(already).getByRole('button', { name: 'Close' }));
    await waitFor(() =>
      expect(document.activeElement).toBe(canvas.getByRole('button', { name: 'Let a reviewer accept handed-off work from the table' })),
    );
  },
};

/**
 * The reference is click-to-copy (Figma's `_AV_Table_ID`): it underlines on hover, copies on click and says "Copied" for a moment. It does **not** open the AV: that is the title's job.
 */
export const CopyingTheReference: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  render: (args) => {
    const [opened, setOpened] = React.useState<string | null>(null);
    return (
      <div className="bg-surface-canvas p-6 pt-12">
        <AVTable {...args} onOpen={(row) => setOpened(row.ref)} />
        <p className="mt-4 font-sans text-body-sm-regular text-text-secondary">{opened ? `Opened ${opened}` : 'Nothing opened yet'}</p>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    /* Stand in for the clipboard so the test does not depend on browser permissions. */
    const written: string[] = [];
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (t: string) => void written.push(t) },
    });
    const reference = canvas.getByRole('button', { name: 'VCP-12511' });
    await userEvent.click(reference);
    await waitFor(() => expect(reference.parentElement!.querySelector('[role="status"]')).toHaveTextContent('Copied'));
    await expect(written).toEqual(['VCP-12511']);
    /* Copying did not open the AV. */
    await expect(canvas.getByText('Nothing opened yet')).toBeInTheDocument();
    /* The reference keeps its width: it is never squeezed under the title beside it. */
    const title = canvas.getByRole('button', { name: /Audit every empty state/ });
    await expect(reference.getBoundingClientRect().right).toBeLessThanOrEqual(title.getBoundingClientRect().left);
  },
};

/** In a narrow space the title keeps at least 160 to be pressed in (the table scrolls sideways instead): it is the way into the AV. */
export const NarrowTitleStaysClickable: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  render: (args) => (
    <div className="max-w-xl bg-surface-canvas p-6">
      <AVTable {...args} onOpen={() => {}} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const title = canvas.getByRole('button', { name: /Audit every empty state/ });
    await expect(Math.round(title.getBoundingClientRect().width)).toBeGreaterThanOrEqual(160);
  },
};

/** Nothing to show. The copy is the caller's — `EmptyState` fits here. */
export const Empty: Story = {
  render: (args) => (
    <div className="bg-surface-canvas p-6">
      <AVTable {...args} rows={[]} empty="No Added Values match these filters." />
    </div>
  ),
};

/** The four info glyphs have copy by default, Members' too: hover or focus it and the sentence is there. */
export const MembersHeaderSaysWhoTheyAre: Story = {
  args: { hints: undefined },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.hover(canvas.getByRole('button', { name: 'About members' }));
    const tip = await within(canvasElement.ownerDocument.body).findByText('Displays the people assigned to or responsible for the Added Value');
    await waitFor(() => expect(tip).toBeVisible());
  },
};

/**
 * What the row's own state adds: a green seal after the reference when the AV has **passed Product**, and at the end of the details a red warning when it was
 * **rejected** and a grey info glyph when it was **sent back to the backlog**, each with the reason in its tooltip (Figma's `Passed_Product_Domain_AV`, `Rejected_AV_Indicator` and
 * `Backlogged_AV_Indicator`). Each tooltip says what the glyph is first ("Passed Product Domain", "Rejected: the reason", "Backlogged: the reason"). They are buttons so the keyboard reaches the tooltip.
 */
export const Flags: Story = {
  args: {
    rows: [
      { ...ROWS[0], id: 'f-1', ref: 'VCP-12511', productPassed: true },
      { ...ROWS[1], id: 'f-2', ref: 'VCP-12408', rejected: { reason: 'Out of scope for this cycle; resubmit with a narrower brief.' } },
      { ...ROWS[2], id: 'f-3', ref: 'VCP-12519', backlogged: { reason: 'Waiting on the new design tokens.' } },
    ],
  },
  render: (args) => (
    <div className="bg-surface-canvas p-6">
      <AVTable {...args} onOpen={() => {}} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.hover(canvas.getByRole('button', { name: /^Rejected/ }));
    /* The tooltip is drawn outside the table, in the document's body. */
    const reason = await within(canvasElement.ownerDocument.body).findByText('Rejected: Out of scope for this cycle; resubmit with a narrower brief.');
    await waitFor(() => expect(reason).toBeVisible());
    await userEvent.unhover(canvas.getByRole('button', { name: /^Rejected/ }));
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: 'Passed Product Domain' })).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: /^Backlogged/ })).toBeInTheDocument();
    /* The seal comes straight after its own reference, in the same cell. */
    const reference = canvas.getByRole('button', { name: 'VCP-12511' });
    const seal = canvas.getByRole('button', { name: 'Passed Product Domain' });
    await expect(reference.closest('td')).toBe(seal.closest('td'));
    await expect(Boolean(reference.compareDocumentPosition(seal) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
  },
};

/**
 * AVs on a flow (FigJam AV · 12, approved 3 Dec 2026): a neutral tag after the domain with the step the flow is at.
 * Every AV of a flow shows the same tag, as it shows the same Flow card: Product's AV, its part done, says where the flow
 * is now ("2/2 · Paused"), not its own step. A flow that isn't simply under way says so in words: Paused, Stopped,
 * Completed. The flow's name is heard, not shown, so a long one can't push the details under the next column.
 */
export const OnAFlow: Story = {
  args: {
    rows: [
      { ...ROWS[0], id: 'fl-1', ref: 'VCP-1221', domain: 'Product', status: { status: 'Completed' }, flow: { name: 'Build in Development', step: 2, of: 2, state: 'paused' } },
      { ...ROWS[1], id: 'fl-2', ref: 'VCP-1231', domain: 'Development', status: { status: 'Backlog' }, flow: { name: 'Build in Development', step: 2, of: 2, state: 'paused' } },
      { ...ROWS[2], id: 'fl-3', ref: 'VCP-1232', domain: 'Development', status: { status: 'Rejected' }, flow: { name: 'Build in Development', step: 2, of: 2, state: 'stopped' } },
      { ...ROWS[3], id: 'fl-4', ref: 'VCP-1233', domain: 'Development', status: { status: 'Completed' }, flow: { name: 'Build and check', step: 2, of: 2, state: 'completed' } },
      {
        ...ROWS[0],
        id: 'fl-5',
        ref: 'VCP-1240',
        domain: 'Product',
        status: { status: 'In Progress' },
        flow: { name: 'Build, test, then a final review in Product', step: 1, of: 4 },
      },
    ],
  },
  render: (args) => (
    <div className="bg-surface-canvas p-6">
      <AVTable {...args} onOpen={() => {}} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    /* The Tag and its label span both hold the whole text: any match will do. */
    const tag = (text: string) => canvas.getAllByText((_, el) => el?.textContent === text);
    /* Both AVs of the paused flow: the same tag. */
    await expect(new Set(tag('Flow: Build in Development, 2/2 · Paused').map((el) => el.closest('tr'))).size).toBe(2);
    await expect(tag('Flow: Build in Development, 2/2 · Stopped')).not.toHaveLength(0);
    await expect(tag('Flow: Build and check, 2/2 · Completed')).not.toHaveLength(0);
    await expect(tag('Flow: Build, test, then a final review in Product, 1/4')).not.toHaveLength(0);
    /* The name is only in visually hidden text. */
    const name = canvas.getByText((_, el) => el?.textContent === 'Flow: Build, test, then a final review in Product, ' && el.tagName === 'SPAN');
    await expect(name).toHaveClass('sr-only');
  },
};

/**
 * A flow waiting at an inactive domain (Figma VCP Pages - Flows, 05c, 7 Dec 2026): the tag's fourth word, "Waiting".
 * Product's AV, its part done, and Marketing's, Pending there, carry the same tag.
 */
export const OnAFlowThatWaits: Story = {
  args: {
    rows: [
      { ...ROWS[0], id: 'fw-1', ref: 'VCP-1250', domain: 'Product', status: { status: 'Completed' }, flow: { name: 'Marketing first', step: 2, of: 3, state: 'waiting' } },
      { ...ROWS[1], id: 'fw-2', ref: 'VCP-1251', domain: 'Marketing', status: { status: 'Pending' }, flow: { name: 'Marketing first', step: 2, of: 3, state: 'waiting' } },
    ],
  },
  render: (args) => (
    <div className="bg-surface-canvas p-6">
      <AVTable {...args} onOpen={() => {}} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const tags = canvas.getAllByText((_, el) => el?.textContent === 'Flow: Marketing first, 2/3 · Waiting');
    await expect(new Set(tags.map((el) => el.closest('tr'))).size).toBe(2);
  },
};

/**
 * Sparse rows. Every column but the title and the reference is optional, and
 * an absent value draws nothing rather than a dash or an "—" placeholder.
 */
export const SparseRows: Story = {
  render: (args) => (
    <div className="bg-surface-canvas p-6">
      <AVTable
        {...args}
        rows={[
          { id: 'a', ref: 'VCP-10001', title: 'Only a reference and a title' },
          {
            id: 'b',
            ref: 'VCP-10002',
            title: 'A title, a status and nothing else',
            status: { status: 'Backlog' },
          },
        ]}
      />
    </div>
  ),
};

/* A multipart AV and its three parts: the parent shows its progress, each child says which part it is and links back. */
const MULTIPART_ROWS: AVTableRow[] = [
  {
    id: 'mp-parent',
    ref: 'VCP-4321',
    title: '[VCP] Collapsible Sidebar for Improved Table Workspace in VCP Admin Dashboard',
    domain: 'VCP',
    attachments: 3,
    comments: 1,
    multipart: { kind: 'parent', completed: 1, total: 3 },
    due: { date: '2025-10-01', proximity: 'due-soon' },
    urgency: 'Normal',
    type: 'Type 3',
    status: { custom: 'Ready for Deploy' },
    members: ['Ali Rahman'],
    lastUpdated: '7 days ago',
  },
  ...[1, 2, 3].map(
    (position): AVTableRow => ({
      id: `mp-child-${position}`,
      /* A part has its own id (VCP- and a number), not the parent's with a suffix. */
      ref: ['VCP-4322', 'VCP-12409', 'VCP-654320'][position - 1],
      title: `(${position}/3) [VCP] Collapsible Sidebar for Improved Table Workspace in VCP Admin Dashboard`,
      domain: 'VCP',
      attachments: position === 1 ? 3 : undefined,
      comments: position === 1 ? 1 : undefined,
      multipart: { kind: 'child', position, total: 3, parentRef: 'VCP-4321' },
      due: { date: '2025-10-01' },
      urgency: 'Normal',
      type: 'Type 3',
      status: position === 2 ? { status: 'Completed' } : { custom: 'Ready for Deploy' },
      members: ['Ali Rahman'],
      lastUpdated: '7 days ago',
    }),
  ),
];

/**
 * Multipart (Figma's `Multipart in AV Table`). **The parent** has a brand edge on its left and a tag under its reference that shows how many of
 * its parts are done; **each child** has a tag with its place ("2/3") and a **Parent: VCP-4321** chip that opens the parent. The tags' tooltips say
 * what they mean, on hover and on keyboard focus.
 */
export const Multipart: Story = {
  args: { rows: MULTIPART_ROWS, onOpenParent: fn() },
  render: (args) => (
    <div className="bg-surface-canvas p-6">
      <AVTable {...args} onOpen={() => {}} />
    </div>
  ),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    /* The tags say, in words, what the glyph and the ring only draw. */
    await expect(canvas.getByText('Multipart parent, 1 of 3 parts completed')).toBeInTheDocument();
    await expect(canvas.getByText('Multipart child, part 2 of 3')).toBeInTheDocument();
    /* Each child links back to the parent. */
    await userEvent.click(canvas.getAllByRole('button', { name: 'Parent: VCP-4321' })[0]);
    await expect(args.onOpenParent).toHaveBeenCalledWith(expect.objectContaining({ id: 'mp-child-1' }));
    /* The parent carries the edge; a child does not. */
    const rows = canvas.getAllByRole('row');
    await expect(rows[1].children[0].className).toContain('before:bg-surface-brand-medium');
    await expect(rows[2].children[0].className).not.toContain('before:bg-surface-brand-medium');
    /* And it takes no room: every row's first cell starts at the table's left edge, header included. */
    const left = (el: Element) => Math.round(el.getBoundingClientRect().left);
    await expect(new Set([...rows].map((row) => left(row.children[0]))).size).toBe(1);
  },
};


/**
 * A multipart row is one line of metadata, not Figma's two columns: the **24 tag is the first item under the reference**, left-aligned with it, on the same line as the domain tag and
 * the Parent chip. Deliberate (see `docs/av-table.md`): a long reference cannot push the metadata away from the cell's left edge.
 */
export const MultipartLayout: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: { rows: MULTIPART_ROWS },
  render: (args) => (
    <div className="bg-surface-canvas p-6">
      <AVTable {...args} onOpen={() => {}} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const child = canvas.getAllByText('Multipart child, part 2 of 3')[0]!.closest('tr') as HTMLElement;
    const ref = within(child).getAllByRole('button')[0]!;
    const tag = within(child).getByText('2/3').closest('[tabindex]') as HTMLElement;
    const parentChip = within(child).getByText(/^Parent:/);
    const rect = (el: Element) => el.getBoundingClientRect();
    const middle = (el: Element) => rect(el).top + rect(el).height / 2;
    /* The tag is 24 high and sits under the reference, left-aligned with it. */
    await expect(Math.round(rect(tag).height)).toBe(24);
    await expect(rect(tag).top).toBeGreaterThan(rect(ref).bottom - 1);
    await expect(Math.abs(rect(tag).left - rect(ref).left)).toBeLessThanOrEqual(1);
    /* One line: the Parent chip is beside the tag, on the same centre line. */
    await expect(rect(parentChip).left).toBeGreaterThan(rect(tag).right);
    await expect(Math.abs(middle(parentChip) - middle(tag))).toBeLessThanOrEqual(1);
  },
};

/**
 * Uneven reference lengths (four, five and six digits) change nothing about where the details start: the multipart tag and the domain tag begin at the cell's left edge in every row. This is why the
 * metadata is on its own line under the title and not, as in Figma, under the *title*, where it would follow the width of the reference.
 */
export const MultipartUnevenIds: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: {
    rows: ['4321', '54321', '654321'].map((digits): AVTableRow => ({
      ...MULTIPART_ROWS[1]!,
      id: `uneven-${digits}`,
      ref: `VCP-${digits}`,
      title: 'Part of VCP-1234',
      multipart: { kind: 'child', position: 1, total: 3, parentRef: 'VCP-1234' },
    })),
  },
  render: (args) => (
    <div className="bg-surface-canvas p-6">
      <AVTable {...args} onOpen={() => {}} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const lefts = canvas.getAllByText('1/3').map((el) => {
      const row = el.closest('tr') as HTMLElement;
      const cell = row.querySelector('td') as HTMLElement;
      const tag = el.closest('[tabindex]') as HTMLElement;
      const domain = within(row).getByText('VCP');
      return {
        tagHeight: Math.round(tag.getBoundingClientRect().height),
        tag: Math.round(tag.getBoundingClientRect().left - cell.getBoundingClientRect().left),
        domain: Math.round(domain.getBoundingClientRect().left - cell.getBoundingClientRect().left),
      };
    });
    await expect(lefts).toHaveLength(3);
    for (const l of lefts) await expect(l.tagHeight).toBe(24);
    /* The same place in every row, however long the reference. */
    await expect(new Set(lefts.map((l) => l.tag)).size).toBe(1);
    await expect(new Set(lefts.map((l) => l.domain)).size).toBe(1);
  },
};

/** With `parentHref` the Parent chip is a link that opens the parent in a new tab; without it (and without `onOpenParent`) it is plain text, not a button that does nothing. */
export const ParentChipOpensInANewTab: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: {
    rows: [
      { id: 'a', ref: 'VCP-1', title: 'Has a link', multipart: { kind: 'child', position: 1, total: 2, parentRef: 'VCP-9', parentHref: '/added-values/VCP-9' } },
      { id: 'b', ref: 'VCP-2', title: 'Has nowhere to go', multipart: { kind: 'child', position: 2, total: 2, parentRef: 'VCP-9' } },
    ],
  },
  render: (args) => (
    <div className="bg-surface-canvas p-6">
      <AVTable {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const link = canvas.getByRole('link', { name: /Parent: VCP-9/ });
    await expect(link).toHaveAttribute('href', '/added-values/VCP-9');
    await expect(link).toHaveAttribute('target', '_blank');
    /* The other chip has no `href` and no `onOpenParent`: plain text, no focus stop. */
    await expect(canvas.getAllByText(/Parent: VCP-9/)).toHaveLength(2);
    await expect(canvas.queryByRole('button', { name: /Parent: VCP-9/ })).toBeNull();
  },
};

/** A multipart parent's edge is at the row's **far left, before the checkbox** when the table has one, and takes no room: every row's first cell starts at the table's left edge. */
export const ParentEdgeBeforeTheCheckbox: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: { rows: MULTIPART_ROWS, selectable: true },
  render: (args) => (
    <div className="bg-surface-canvas p-6">
      <AVTable {...args} onOpen={() => {}} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const rows = within(canvasElement).getAllByRole('row');
    /* The parent's first cell is the checkbox's: the edge is on it, and no other row has one. */
    await expect(rows[1].children[0].className).toContain('before:bg-surface-brand-medium');
    await expect(rows[1].children[0].querySelector('input[type="checkbox"]')).not.toBeNull();
    await expect(rows[2].children[0].className).not.toContain('before:bg-surface-brand-medium');
    const left = (el: Element) => Math.round(el.getBoundingClientRect().left);
    await expect(new Set([...rows].map((row) => left(row.children[0]))).size).toBe(1);
  },
};
