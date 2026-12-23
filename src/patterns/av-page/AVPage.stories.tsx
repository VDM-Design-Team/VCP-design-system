import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { AVPage, type AVPageProps } from './AVPage';
import { DescriptionCard } from '../../components/description-card';
import type { HandoffFlowChoiceValue } from '../../components/handoff-flow-choice';
import type { DetailCardValue } from '../detail-card';
import { Button } from '../../atoms/button';
import { AppShell } from '../../templates/app-shell';
import { Sidebar } from '../sidebar';
import { TopBar } from '../top-bar';
import { backloggedBanner, deletedBanner, inactiveDomainBanner, rejectedBanner } from './avBanners';
import { PROJECT_MANAGER_DEFAULT_RIGHTS } from '../../lib/project-manager-rights';

const PEOPLE = [{ name: 'Marvin R' }, { name: 'John Kestrel' }, { name: 'Jane Doe' }, { name: 'Amy Lee' }];
const OPTIONS = {
  people: PEOPLE,
  roles: ['QA', 'Design', 'Assignee'],
  cycles: [
    { value: 'c18', code: 'C18', start: '2025-09-20', end: '2026-10-02' },
    { value: 'c19', code: 'C19', start: '2026-10-03', end: '2026-10-16' },
  ],
  projects: ['VCP', 'OfferPump', 'WHU', 'NT', 'CAF'],
  categories: ['Bug', 'Improvement', 'New Feature'],
  tags: ['Governance', 'HR', 'Finance', 'Legal', 'PM'],
};
const VIEWING: DetailCardValue = {
  initiators: [{ name: 'Marvin R' }],
  assignees: [{ name: 'John Kestrel', points: 5 }, { name: 'Jane Doe', points: 5 }],
  startDate: '2025-10-01',
  dueDate: '2099-10-01',
  cycle: 'c18',
  status: 'Accepted',
  urgency: 'Low',
  type: 'Type 1',
  project: 'VCP',
  category: 'Bug',
  tags: ['Governance'],
  capacityPoints: 10,
  dateInitiated: '2025-09-01',
  dateAccepted: '2025-09-12',
};
const EDITING: DetailCardValue = { initiators: [{ name: 'Marvin R' }], project: 'VCP', category: 'Bug', tags: ['Governance'], type: 'Type 1', urgency: 'Low' };

const read = (type: 'problem' | 'solution' | 'deliverable' | 'desired-outcome', text = 'Some Paragraph Here') => ({
  children: <DescriptionCard type={type} position={1}>{text}</DescriptionCard>,
});
const edit = (type: 'problem' | 'solution' | 'deliverable' | 'desired-outcome') => ({
  onAdd: fn(),
  onAttach: fn(),
  children: (
    <>
      <DescriptionCard editing type={type} position={1} defaultValue="Some Paragraph Here" />
      <DescriptionCard editing type={type} position={2} defaultValue="" />
    </>
  ),
});

const MEMBERS = [{ id: 'me', name: 'John Smith' }, { id: 'amy', name: 'Amy Lee' }];

/** The page to read: an Added Value that has been accepted. */
const VIEW: AVPageProps = {
  header: { title: 'VCP-123', backLabel: 'Back to Assigned', onBack: fn(), role: 'assignee', status: 'Accepted', onTransition: fn(), menu: { onEdit: fn(), onDelete: fn() } },
  title: { reference: 'VCP-1234', value: 'Some Title Here' },
  description: { problem: { ...read('problem') }, solution: { ...read('solution') }, deliverable: { ...read('deliverable') }, 'desired-outcome': { ...read('desired-outcome') } },
  history: { count: 3 },
  comments: { currentUser: { id: 'me', name: 'John Smith' }, members: MEMBERS, comments: [] },
  details: { type: 'viewing', domain: 'development', value: VIEWING, viewerCount: 3 },
  deliverables: {
    domain: 'design',
    mode: 'view',
    links: [{ id: 'l1', title: 'Some Link Goes Here', url: 'https://www.example.com/one', domain: 'design' }],
    files: [{ id: 'f1', name: '2)-Current-and-Su....pdf', kind: 'pdf', domain: 'design' }],
  },
};

/** The page to edit: a draft being written. */
const EDIT: AVPageProps = {
  mode: 'edit',
  header: { title: 'Added Value Creation', type: 'new', backLabel: 'Back to Drafts', onBack: fn() },
  title: { value: '' },
  description: { problem: { ...edit('problem') }, solution: { ...edit('solution') }, deliverable: { ...edit('deliverable') }, 'desired-outcome': { ...edit('desired-outcome') } },
  initiate: { options: [{ value: 'development', name: 'Development' }, { value: 'content', name: 'Content' }], onChange: fn() },
  details: { type: 'new', domain: 'design', value: EDITING, options: OPTIONS, onChange: fn() },
  actions: { onDiscard: fn(), progression: { role: 'assignee-initiator', status: 'Draft', onTransition: fn() } },
};

const meta = {
  title: 'Patterns/AVPage',
  component: AVPage,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The main content of an Added Value’s page, to read or to edit: the header, then the left column (title, multipart, the four description blocks, status history, ' +
          'comments or initiate) and the right (the detail card and the deliverables). The page passes each piece’s own props; a section shows only when it is passed.',
      },
    },
  },
  args: VIEW,
  decorators: [
    (Story) => (
      <div className="min-h-screen bg-surface-canvas">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AVPage>;

export default meta;
type Story = StoryObj<typeof meta>;

const headings = (c: ReturnType<typeof within>) => c.getAllByRole('heading').map((h: HTMLElement) => h.textContent ?? '');
const inOrder = (c: ReturnType<typeof within>, names: string[]) => {
  const all = headings(c);
  const at = names.map((n) => all.findIndex((h: string) => h.includes(n)));
  return at.every((i) => i >= 0) && [...at].sort((a, b) => a - b).every((v, i) => v === at[i]);
};

/** To read: an accepted Added Value. The status button is in the header; the comments follow the history; the deliverables are under the details. */
export const Reading: Story = {
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('heading', { level: 1, name: 'VCP-123' })).toBeVisible();
    await expect(c.getByRole('heading', { name: 'Some Title Here' })).toBeVisible();
    await expect(c.getByText('VCP-1234')).toBeVisible();
    /* The left column's order. */
    await expect(inOrder(c, ['Some Title Here', 'Problems', 'Solutions', 'Acceptance', 'Desired outcome', 'Status History', 'Comments'])).toBe(true);
    /* The Comments title and its sort chip are centred on each other, and Comments sits 32 below the Status History card. */
    const heading = c.getByRole('heading', { name: 'Comments' });
    const chip = within(heading.parentElement!).getByRole('button');
    const mid = (el: Element) => el.getBoundingClientRect().top + el.getBoundingClientRect().height / 2;
    await expect(Math.abs(mid(heading) - mid(chip))).toBeLessThan(1);
    const history = c.getByRole('heading', { name: /Status History/ }).closest('section, div[class*="rounded"]')!;
    await expect(Math.round(heading.closest('section')!.getBoundingClientRect().top - history.getBoundingClientRect().bottom)).toBe(32);
    /* The status buttons are the header's when reading. */
    await userEvent.click(c.getByRole('button', { name: 'Move to In Progress' }));
    await expect(args.header.onTransition).toHaveBeenCalled();
    /* The ⋮ menu is on their right: after the status buttons, in the same band. */
    const move = c.getByRole('button', { name: 'Move to In Progress' });
    const options = c.getByRole('button', { name: 'AV options' });
    await expect(options.getBoundingClientRect().left).toBeGreaterThanOrEqual(move.getBoundingClientRect().right);
    await expect(Boolean(move.compareDocumentPosition(options) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    await expect(c.getByRole('heading', { name: 'Deliverables' })).toBeVisible();
    await expect(c.queryByRole('button', { name: 'Discard' })).toBeNull();
  },
};

/**
 * The glyphs beside the reference (`header.referenceActions`, VCP-design-system#567): a Development AV that has passed Product and has a Jira
 * issue gets the Passed Product Domain seal, Copy link to task and View Jira issue counterpart, in Figma's order, right after the reference.
 */
export const WithReferenceActions: Story = {
  args: {
    header: {
      ...VIEW.header,
      referenceActions: { productPassed: true, link: 'https://vcp.example/av/VCP-123', jiraHref: 'https://jira.example/browse/DEV-321' },
    },
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const title = c.getByRole('heading', { level: 1, name: 'VCP-123' });
    const seal = c.getByRole('button', { name: 'Passed Product Domain' });
    const copy = c.getByRole('button', { name: 'Copy link to task' });
    const jira = c.getByRole('link', { name: 'View Jira issue counterpart (opens in a new tab)' });
    /* Right after the reference, in that order, on its line. */
    await expect(seal.getBoundingClientRect().left).toBeGreaterThan(title.getBoundingClientRect().right);
    await expect(copy.getBoundingClientRect().left).toBeGreaterThan(seal.getBoundingClientRect().right);
    await expect(jira.getBoundingClientRect().left).toBeGreaterThan(copy.getBoundingClientRect().right);
    const mid = (el: Element) => el.getBoundingClientRect().top + el.getBoundingClientRect().height / 2;
    await expect(Math.abs(mid(title) - mid(copy))).toBeLessThan(2);
    /* The status buttons stay on the right of the band. */
    await expect(c.getByRole('button', { name: 'Move to In Progress' }).getBoundingClientRect().left).toBeGreaterThan(jira.getBoundingClientRect().right);
  },
};

/**
 * A Project Manager reading a Pending AV of a project they manage, with the default rights (VCP v2, decided 9 Dec 2026; Figma's
 * Note · 12): `role="admin"` and `projectManager` on the header. The Admin's Reject and Accept, and the Admin's ⋮ without Delete
 * (Delete AVs is off until a Super Admin turns it on). The same prop reaches both, so each follows its own right.
 */
export const ReadingAsAProjectManager: Story = {
  args: {
    header: { ...VIEW.header, role: 'admin', status: 'Pending', projectManager: { rights: PROJECT_MANAGER_DEFAULT_RIGHTS } },
    details: { ...VIEW.details!, value: { ...VIEWING, status: 'Pending' } },
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const moves = c.getByRole('group', { name: /Move this Added Value on/ });
    await expect(within(moves).getAllByRole('button').map((b) => b.textContent)).toEqual(['Reject', 'Accept']);
    await userEvent.click(c.getByRole('button', { name: 'AV options' }));
    const items = within(document.body).getAllByRole('menuitem').map((i) => i.textContent);
    await expect(items).toEqual(['Move to Backlog', 'Move to Draft', 'Edit']);
    await userEvent.keyboard('{Escape}');
  },
};

/** A rejected AV: a critical banner above the title, the width of the left column: "This Added Value was rejected" and the reason. */
export const Rejected: Story = {
  args: {
    banner: rejectedBanner({ message: 'Out of scope for this cycle; resubmit with a narrower brief.' }),
    header: { ...VIEW.header, status: 'Rejected' },
    details: { ...VIEW.details!, value: { ...VIEWING, status: 'Rejected' } },
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const banner = c.getByText('This Added Value was rejected');
    await expect(banner).toBeVisible();
    await expect(c.getByText('Out of scope for this cycle; resubmit with a narrower brief.')).toBeVisible();
    /* Above the title card, in the same column. */
    const title = c.getByRole('heading', { name: 'Some Title Here' });
    await expect(banner.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  },
};

/** An AV sent back to the backlog in another domain: a warning banner that names it, "This Added Value was moved to the backlog in Development Domain", and the feedback. */
export const BackloggedInAnotherDomain: Story = {
  args: {
    banner: backloggedBanner({ domain: 'Development', message: 'Waiting on the new design tokens.' }),
    header: { ...VIEW.header, status: 'Backlog' },
    details: { ...VIEW.details!, value: { ...VIEWING, status: 'Backlog' } },
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByText('This Added Value was moved to the backlog in Development Domain')).toBeVisible();
    await expect(c.getByText('Waiting on the new design tokens.')).toBeVisible();
  },
};

/** An AV initiated to other domains, turned down in two of them: one banner for each, one under another, above the title. */
export const SeveralBanners: Story = {
  args: {
    banner: [
      rejectedBanner({ domain: 'Development', message: 'Out of scope for this cycle.' }),
      backloggedBanner({ domain: 'Content', message: 'Waiting on the new copy guidelines.' }),
    ],
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const rejected = c.getByText('This Added Value was rejected in Development Domain');
    const backlogged = c.getByText('This Added Value was moved to the backlog in Content Domain');
    await expect(rejected).toBeVisible();
    await expect(backlogged).toBeVisible();
    /* In the order given, both above the title. */
    await expect(rejected.compareDocumentPosition(backlogged) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await expect(backlogged.compareDocumentPosition(c.getByRole('heading', { name: 'Some Title Here' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  },
};

/**
 * A deleted AV, opened by an Admin from Deleted Values (AV VCP-14510, 23 Dec 2026): the notice with **Restore**, above the banner the AV already had. No status buttons, and the ⋮ has
 * only **Delete permanently**.
 */
export const Deleted: Story = {
  name: 'Deleted · Admin',
  args: {
    banner: [deletedBanner({ onRestore: fn() }), rejectedBanner({ message: 'Out of scope for this cycle; resubmit with a narrower brief.' })],
    header: { ...VIEW.header, role: 'admin', status: 'Rejected', deleted: true, menu: { onDeletePermanently: fn() } },
    details: { ...VIEW.details!, value: { ...VIEWING, status: 'Rejected' } },
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const notice = c.getByText('This Added Value was deleted');
    await expect(notice.compareDocumentPosition(c.getByText('This Added Value was rejected')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await expect(c.getByRole('button', { name: 'Restore' })).toBeVisible();
    await userEvent.click(c.getByRole('button', { name: 'AV options' }));
    const items = within(document.body).getAllByRole('menuitem');
    await expect(items).toHaveLength(1);
    await expect(items[0]).toHaveTextContent('Delete permanently');
    await userEvent.keyboard('{Escape}');
  },
};

/**
 * A User opens a deleted AV they initiated (AV VCP-14510; Figma VCP Pages - Flows `2574:6076`). They can't restore it, so the notice says how to get it
 * back, with no button, and there is no ⋮. The same for a Project Manager without the Delete right.
 */
export const DeletedUser: Story = {
  name: 'Deleted · User',
  args: {
    banner: [deletedBanner(), rejectedBanner({ message: 'Out of scope for this cycle; resubmit with a narrower brief.' })],
    header: { ...VIEW.header, role: 'initiator', status: 'Rejected', deleted: true },
    details: { ...VIEW.details!, value: { ...VIEWING, status: 'Rejected' } },
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByText('To have it restored, send its link to your domain admin.')).toBeVisible();
    await expect(c.queryByRole('button', { name: 'Restore' })).toBeNull();
    await expect(c.queryByRole('button', { name: 'AV options' })).toBeNull();
  },
};

/** A parent of a multipart set: its parts come first, under the title, then the four blocks. */
export const ReadingAParent: Story = {
  args: {
    multipart: {
      hint: 'This Added Value is split into parts. Each part is tracked on its own; the Added Value is done when every part is completed.',
      parts: [
        { id: 1, title: '(1/2) Parent AV Title is Here', status: 'Completed' },
        { id: 2, title: '(2/2) Parent AV Title is Here', status: 'In Progress' },
      ],
      onOpenPart: fn(),
    },
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(inOrder(c, ['Some Title Here', 'Multipart', 'Problems', 'Solutions', 'Acceptance', 'Desired outcome', 'Status History'])).toBe(true);
  },
};

/** `actions.confirmDiscard`: Discard asks first ("Are you sure you want to discard this Added Value?"), and `onDiscard` fires only on Confirm. */
export const DiscardAsksFirst: Story = {
  args: { ...EDIT, actions: { ...EDIT.actions!, onDiscard: fn(), confirmDiscard: true } },
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(c.getByRole('button', { name: 'Discard' }));
    const dialog = await body.findByRole('alertdialog', { name: 'Are you sure you want to discard this Added Value?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await expect(args.actions!.onDiscard).not.toHaveBeenCalled();
    await userEvent.click(c.getByRole('button', { name: 'Discard' }));
    await userEvent.click(within(await body.findByRole('alertdialog')).getByRole('button', { name: 'Confirm' }));
    await expect(args.actions!.onDiscard).toHaveBeenCalledTimes(1);
  },
};

/** To edit: the Title is a field, the header has no status buttons, and Discard, Save as Draft and Submit are at the bottom. */
export const Editing: Story = {
  args: EDIT,
  render: function Render(args: AVPageProps) {
    const [value, setValue] = React.useState('');
    /* `history` is given on purpose: an editing page never draws it. */
    return <AVPage {...args} history={{ count: 1 }} title={{ value, onChange: setValue }} />;
  },
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('heading', { level: 1, name: 'Added Value Creation' })).toBeVisible();
    await expect(c.queryByText(/Status History/)).toBeNull();
    /* The section's cards, passed in a Fragment, are each their own list item, 16 apart (they once shared one and touched). */
    const items = Array.from(canvasElement.querySelectorAll('ol')[0]!.querySelectorAll(':scope > li'));
    await expect(items).toHaveLength(2);
    await expect(Math.round(items[1]!.getBoundingClientRect().top - items[0]!.getBoundingClientRect().bottom)).toBe(16);
    const title = c.getByRole('textbox', { name: 'Title' });
    await userEvent.type(title, 'A new Added Value');
    await expect(title).toHaveValue('A new Added Value');
    /* Not in the header; in the bar below the columns. The ⋮ menu is for reading too. */
    await expect(c.queryByRole('button', { name: 'AV options' })).toBeNull();
    await expect(c.getByRole('button', { name: 'Save as Draft' })).toBeVisible();
    await expect(c.getByRole('button', { name: 'Submit' })).toBeVisible();
    await userEvent.click(c.getByRole('button', { name: 'Discard' }));
    await expect(args.actions?.onDiscard).toHaveBeenCalled();
    /* Comments and deliverables are for reading; initiating is for editing. */
    await expect(c.queryByRole('heading', { name: 'Comments' })).toBeNull();
    await expect(c.queryByRole('heading', { name: 'Deliverables' })).toBeNull();
    await expect(c.getByText('Initiate to other Domains')).toBeVisible();
  },
};

const DESIGN_FLOWS = [
  { id: 'd-dev', name: 'Design, then build', steps: ['Design', 'Development'] },
  { id: 'd-dev-d', name: 'Design, build, design review', steps: ['Product', 'Development', 'Product'] },
];

/**
 * To edit, with flows (V2 Handoff Flows, AV VCP-14289): the **Flow** card under "Initiate to other Domains". Initiating makes a
 * copy for each domain at once; a flow sends this one through domains in turn. The Admin sees the choice when accepting.
 */
export const EditingWithAFlow: Story = {
  args: {
    ...EDIT,
    flow: {
      domain: 'Product',
      flows: DESIGN_FLOWS,
      value: { mode: 'local' },
      onChange: fn(),
      flowHint: 'Product works on it first, then the flow’s other domains, one after another. The Admin sees your choice when accepting it, and can change it.',
    },
  },
  render: function Render(args: AVPageProps) {
    const [value, setValue] = React.useState<HandoffFlowChoiceValue>({ mode: 'flow', flowId: 'd-dev-d' });
    return <AVPage {...args} flow={args.flow && { ...args.flow, value, onChange: setValue }} />;
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const initiate = c.getByText('Initiate to other Domains');
    const flow = c.getByRole('group', { name: 'Flow' });
    // The Flow card comes after "Initiate to other Domains".
    await expect(initiate.compareDocumentPosition(flow) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await expect(c.getByRole('list', { name: 'Route of Design, build, design review' })).toBeInTheDocument();
  },
};

/**
 * Reading an AV that goes through a flow (V2 Handoff Flows): the **Flow** card under the detail card. This is Product's visit,
 * Completed, while the flow carries on in Development: the card selects Development, where the flow is now.
 */
export const ReadingOnAFlow: Story = {
  args: {
    journey: {
      flowName: 'Build, test, then final review',
      activeId: 'v2',
      flowStatus: 'in-progress',
      visits: [
        { id: 'v1', domain: 'Product', status: 'Completed' },
        { id: 'v2', domain: 'Development', status: 'In Progress' },
        { id: 'v3', domain: 'Quality Assurance' },
        { id: 'v4', domain: 'Product' },
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const flow = c.getByRole('region', { name: 'Flow' });
    // In the right column, after the detail card and before the deliverables.
    const deliverables = c.getAllByRole('heading', { name: /Deliverables/ }).at(-1) as HTMLElement;
    await expect(flow.compareDocumentPosition(deliverables) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const steps = within(within(flow).getByRole('list', { name: 'Route of Build, test, then final review' })).getAllByRole('listitem');
    await expect(steps[1]).toHaveTextContent('Development, now here: In Progress');
  },
};

/**
 * A Super Admin looking at an AV in a domain that was deactivated (decided 8 Dec 2026, Figma 12c). The page's `notice`, across both
 * columns, says why nothing can be done; there are no status buttons and no ⋮ menu, and the comments are read-only.
 */
const LOOK_ONLY: Partial<AVPageProps> = {
  header: { title: 'VCP-123', backLabel: 'Back to Domains', onBack: fn(), showStatusActions: false },
  notice: inactiveDomainBanner({ domain: 'Product' }),
  details: { type: 'viewing', domain: 'design', value: { initiators: [{ name: 'Marvin R' }], status: 'Pending', urgency: 'Low', type: 'Type 1', project: 'VCP', category: 'Improvement', tags: ['Governance'], dateInitiated: '2025-09-01' }, viewerCount: 3 },
  deliverables: undefined,
  comments: {
    currentUser: { id: 'me', name: 'John Smith' },
    members: MEMBERS,
    readOnly: true,
    onAddComment: fn(),
    onReply: fn(),
    comments: [{ id: 'c1', author: { id: 'amy', name: 'Amy Lee' }, time: '2 days ago', body: [{ type: 'text', text: 'Ready for review.' }] }],
  },
};

export const LookOnly: Story = {
  args: LOOK_ONLY,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const notice = c.getByText('Product is inactive');
    await expect(notice).toBeVisible();
    /* Under the header, across both columns: wider than the left column's title card. */
    const title = c.getByRole('heading', { name: 'Some Title Here' });
    const box = (el: Element) => el.getBoundingClientRect();
    const banner = notice.closest('[class*="rounded"]')!;
    await expect(box(banner).bottom).toBeLessThanOrEqual(box(title).top);
    await expect(box(banner).width).toBeGreaterThan(box(title.closest('[class*="rounded"]')!).width + 100);
    /* Nothing to do here: no status buttons, no ⋮ menu, no box to comment in, no Reply. */
    await expect(c.queryByRole('button', { name: /^Move to/ })).toBeNull();
    await expect(c.queryByRole('button', { name: 'AV options' })).toBeNull();
    await expect(c.queryByRole('textbox')).toBeNull();
    await expect(c.queryByRole('button', { name: /^Reply\b/ })).toBeNull();
    await expect(c.getByText('Ready for review.')).toBeVisible();
  },
};

/** As Figma 12c draws it: in the Super Admin's shell, with Create Added Value disabled in the top bar. */
export const LookOnlyInTheShell: Story = {
  args: LOOK_ONLY,
  parameters: { chromatic: { disableSnapshot: true } },
  render: (args) => (
    <AppShell
      sidebar={<Sidebar userType="super-admin" />}
      topBar={
        <TopBar
          primaryAction={
            <Button size="sm" disabled>
              Create Added Value
            </Button>
          }
          notifications={1}
          user={{ name: 'Francis M.' }}
        />
      }
      page={<AVPage {...args} />}
    />
  ),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('button', { name: 'Create Added Value' })).toBeDisabled();
    await expect(c.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  },
};

/**
 * A draft being read: its ⋮ menu and no status buttons, as Figma draws it (`AV in Draft Status`, 1331:26533): a Draft is submitted from its
 * edit page. The pattern leaves them out for a Draft by itself. Only the sections it has.
 */
export const ReadingADraft: Story = {
  args: {
    ...VIEW,
    header: { ...VIEW.header, status: 'Draft', role: 'assignee-initiator' },
    history: undefined,
    comments: undefined,
    deliverables: undefined,
    details: { type: 'viewing', domain: 'design', value: { ...VIEWING, status: 'Draft', assignees: [] } },
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.queryByRole('heading', { name: 'Comments' })).toBeNull();
    await expect(c.queryByRole('heading', { name: 'Status History (3)' })).toBeNull();
    await expect(c.getByRole('heading', { name: 'Some Title Here' })).toBeVisible();
    await expect(c.getByRole('button', { name: 'AV options' })).toBeVisible();
    await expect(c.queryByRole('group', { name: /^Move this Added Value on/ })).toBeNull();
    await expect(c.queryByRole('button', { name: /^(Save as Draft|Submit)$/ })).toBeNull();
  },
};

/** Only some sections: the page draws what it is given, and the right column is gone when it has nothing. */
export const OnlySomeSections: Story = {
  args: { ...VIEW, details: undefined, deliverables: undefined, comments: undefined, history: undefined },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('heading', { name: 'Some Title Here' })).toBeVisible();
    await expect(c.queryByRole('heading', { name: 'Deliverables' })).toBeNull();
  },
};

export const DarkTheme: Story = { globals: { theme: 'dark' } };
