import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import { OVERLAY_DOCS_STORY } from '../../lib/story-docs';
import type { HandoffFlowAV } from '../../components/handoff-flow-av-list';
import type { HandoffFlowEditorResult } from '../handoff-flow-editor-modal';
import type { HandoffFlowLibraryFlow } from '../handoff-flow-library';
import { HandoffFlowsPage, type HandoffFlowsPageProps, type HandoffFlowsPageSaveContext } from './HandoffFlowsPage';

const DOMAINS = ['Product', 'Development', 'Content', 'Governance', 'Partners', 'Quality Assurance'];
const DOMAIN_STAGES = {
  Development: ['For review', 'For QA', 'In QA', 'Ready for deploy', 'Confirmed prod'],
  'Product': ['In design', 'Design review'],
};

const DEVELOPMENT_FLOWS: HandoffFlowLibraryFlow[] = [
  { id: 'd-qa', name: 'Build and check', owner: 'Development', steps: ['Development', 'Quality Assurance'], usedBy: 4 },
  { id: 'd-design', name: 'Design, then build', owner: 'Development', steps: ['Product', 'Development'], skip: [[], ['For QA', 'In QA']] },
];
const ALL_FLOWS: HandoffFlowLibraryFlow[] = [
  ...DEVELOPMENT_FLOWS,
  { id: 'c-dev', name: 'Build and check', owner: 'Content', steps: ['Content', 'Development'], usedBy: 2 },
  { id: 'g-round', name: 'Review round trip', owner: 'Governance', steps: ['Development', 'Content', 'Governance', 'Development'] },
];

/** The four AVs "Build and check" is in use on, for the list "4 AVs" opens. */
const ON_BUILD_AND_CHECK: HandoffFlowAV[] = [
  { id: 'VCP-1206', title: 'Checkout redesign', href: '#VCP-1206', state: 'under-way', domain: 'Development', status: 'In Progress', step: 0 },
  { id: 'VCP-1231', title: 'Saved payment cards', href: '#VCP-1231', state: 'under-way', domain: 'Quality Assurance', status: 'In QA', step: 1 },
  { id: 'VCP-1238', title: 'Refund status page', href: '#VCP-1238', state: 'under-way', domain: 'Development', status: 'Review', step: 0 },
  { id: 'VCP-1244', title: 'Order history export', href: '#VCP-1244', state: 'proposed', domain: 'Development', status: 'Backlog' },
];
const withUsedOn = (flows: HandoffFlowLibraryFlow[]) => flows.map((f) => (f.id === 'd-qa' ? { ...f, usedOn: ON_BUILD_AND_CHECK } : f));

let made = 0;
/** What the app does with a save: an edit changes the flow; an add adds every copy, one per domain assigned. */
function apply(flows: HandoffFlowLibraryFlow[], { name, owner, route, skip, copies }: HandoffFlowEditorResult, { mode, flow }: HandoffFlowsPageSaveContext): HandoffFlowLibraryFlow[] {
  if (mode === 'edit' && flow) return flows.map((f) => (f.id === flow.id ? { ...f, name, owner, steps: route, skip } : f));
  return [...flows, ...copies.map((c) => ({ id: `new-${(made += 1)}`, name: c.name, owner: c.owner, steps: c.route, skip: c.skip }))];
}

type PageArgs = Omit<HandoffFlowsPageProps, 'flows' | 'onSave' | 'onDelete'> & { initial: HandoffFlowLibraryFlow[]; failSaves?: boolean };

/** The app: it owns the flows, saves after a short wait, and can be told to fail. */
function Page({ initial, failSaves, ...props }: PageArgs) {
  const [flows, setFlows] = React.useState(initial);
  const wait = () => new Promise((r) => setTimeout(r, 300));
  return (
    <HandoffFlowsPage
      {...props}
      flows={flows}
      onSave={async (result, context) => {
        await wait();
        if (failSaves) throw new Error('The connection dropped before the flow was saved.');
        setFlows((all) => apply(all, result, context));
      }}
      onDelete={async (flow) => {
        await wait();
        setFlows((all) => all.filter((f) => f.id !== flow.id));
      }}
    />
  );
}

const meta = {
  title: 'Patterns/HandoffFlowsPage',
  component: HandoffFlowsPage,
  parameters: {
    layout: 'fullscreen',
    docs: {
      story: OVERLAY_DOCS_STORY,
      description: {
        component:
          'The Handoff Flows page: the title, the list of flows and the dialogs behind it (add, edit, duplicate, delete). A domain’s page lists the flows assigned to it; the ' +
          'Super Admin’s lists every domain’s, with the domain each is for and a filter. The list stops at a reading width. Return a promise from `onSave` / ' +
          '`onDelete` and the page shows the save in flight and any failure.',
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="min-h-screen bg-surface-canvas">
        <Story />
      </div>
    ),
  ],
  args: { flows: DEVELOPMENT_FLOWS, domains: DOMAINS, domainStages: DOMAIN_STAGES, domain: 'Development', onSave: () => {}, onDelete: () => {} },
  render: ({ flows, onSave: _s, onDelete: _d, ...args }) => <Page {...args} initial={[...flows]} />,
} satisfies Meta<typeof HandoffFlowsPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A domain's Admin: the page is "Handoff Flows", and the card says whose flows they are. */
export const DomainAdmin: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('heading', { level: 1, name: 'Handoff Flows' })).toBeInTheDocument();
    await expect(canvas.getByRole('region', { name: 'Development’s flows' })).toBeInTheDocument();
  },
};

/**
 * Deleting a flow no AV uses: "Delete this flow?", and the flow goes once the delete is done. Its ⋮ went with the row, so
 * focus goes to the flow now in its place, else the one before, never to the page.
 */
export const Deleting: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Actions for Design, then build' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: /^Delete/ }));
    const confirm = within(await screen.findByRole('alertdialog', { name: 'Delete this flow?' }));
    await expect(confirm.getByText(/It is no longer offered for new AVs\. This can’t be undone\./)).toBeInTheDocument();
    await userEvent.click(confirm.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(canvas.queryByRole('heading', { name: 'Design, then build' })).not.toBeInTheDocument());
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Actions for Build and check' })).toHaveFocus());
  },
};

/**
 * Deleting a flow 4 AVs use (decided 7 Dec 2026): "You can't delete this flow". "4 AVs" opens the list, each a link to
 * its AV, under way first; Close leaves the flow as it was.
 */
export const CantDeleteInUse: Story = {
  args: { flows: withUsedOn(DEVELOPMENT_FLOWS) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Actions for Build and check' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: /^Delete/ }));
    const d = within(await screen.findByRole('dialog', { name: 'You can’t delete this flow' }));
    await expect(d.getByText(/is in use on/)).toHaveTextContent(
      '“Build and check” is in use on 4 AVs. Remove them from the flow, then delete it.',
    );
    await userEvent.click(d.getByRole('button', { name: '4 AVs' }));
    const list = within(d.getByRole('list', { name: 'AVs on this flow' }));
    await expect(list.getAllByRole('link')).toHaveLength(4);
    await expect(list.getAllByRole('link')[3]).toHaveTextContent('Order history export');
    await expect(d.getByText(/^Open an AV, then/)).toBeInTheDocument();
    await userEvent.click(d.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await expect(canvas.getByRole('heading', { name: 'Build and check' })).toBeInTheDocument();
  },
};

/** Editing a flow 4 AVs use: the name can change, the steps show read-only, and "4 AVs" opens the same list. */
export const EditingInUse: Story = {
  args: { flows: withUsedOn(DEVELOPMENT_FLOWS) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Actions for Build and check' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Edit' }));
    const d = within(await screen.findByRole('dialog', { name: 'Edit Flow' }));
    await expect(d.queryAllByRole('combobox')).toHaveLength(0);
    await userEvent.click(d.getByRole('button', { name: '4 AVs' }));
    await expect(within(d.getByRole('list', { name: 'AVs on this flow' })).getAllByRole('link')).toHaveLength(4);
  },
};

/**
 * Handoff Flows is off in Quality Assurance (Figma: VCP Pages - Flows, 01): "Build and check" can't take new AVs, says why, and
 * its editor won't let a step choose Quality Assurance again.
 */
export const FlowsOffInADomain: Story = {
  args: { unavailableDomains: { 'Quality Assurance': 'flows-off' } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Can’t take new AVs')).toBeInTheDocument();
    await expect(
      canvas.getByText('Handoff Flows is off in Quality Assurance. AVs already under way on this flow still finish the route.'),
    ).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Add Flow' }));
    const d = within(await screen.findByRole('dialog', { name: 'Add Flow' }));
    await expect(d.getAllByRole('option', { name: 'Quality Assurance (Handoff Flows is off)' })[0]).toBeDisabled();
  },
};

/**
 * Duplicating opens the editor with the route and "(copy)"; Save adds the new flow to the list. An Admin's copy starts in
 * their domain (8 Dec 2026): "Design, then build" starts in Product, so its copy starts in Development, which then comes
 * twice in a row, said at once. A new Last step fixes it.
 */
export const Duplicating: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Actions for Design, then build' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Duplicate' }));
    const d = within(await screen.findByRole('dialog', { name: 'Duplicate Flow' }));
    await expect(d.getByText('First step:', { exact: false }).closest('div')).toHaveTextContent('Development');
    await expect(d.getByText(/Development comes twice in a row/)).toBeInTheDocument();
    await userEvent.selectOptions(d.getByRole('combobox', { name: 'Last step' }), 'Quality Assurance');
    await userEvent.click(d.getByRole('button', { name: 'Add Flow' }));
    await waitFor(() => expect(canvas.getByRole('heading', { name: 'Design, then build (copy)' })).toBeInTheDocument());
  },
};

/**
 * The Super Admin's page: every domain's flows, each with the domain it is assigned to (Review round trip is Governance's,
 * though it starts at Development), the filter, and a list that stops at a reading width.
 */
export const SuperAdmin: Story = {
  args: { domain: undefined, flows: ALL_FLOWS },
  play: async ({ canvasElement }) => {
    const list = within(canvasElement).getByRole('region', { name: 'All flows' });
    await expect(list).toBeInTheDocument();
    await expect(list).toHaveClass('max-w-4xl');
  },
};

/** A Super Admin adds a flow and assigns it to Content; the new row carries Content's tag. */
export const SuperAdminAdds: Story = {
  args: { domain: undefined, flows: ALL_FLOWS },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Add Flow' }));
    const d = within(await screen.findByRole('dialog', { name: 'Add Flow' }));
    await userEvent.type(d.getByRole('textbox', { name: /^Name/ }), 'Write, then publish');
    await userEvent.click(d.getByRole('combobox', { name: /^Assign to/ }));
    await userEvent.click(within(await d.findByRole('listbox')).getByRole('option', { name: 'Content' }));
    await userEvent.click(d.getByRole('textbox', { name: /^Name/ }));
    await expect(d.getByRole('combobox', { name: 'First step' })).toHaveValue('Content');
    await userEvent.selectOptions(d.getByRole('combobox', { name: 'Last step' }), 'Partners');
    await userEvent.click(d.getByRole('button', { name: 'Add Flow' }));
    const row = (await canvas.findByRole('heading', { name: 'Write, then publish' })).closest('li') as HTMLElement;
    await expect(row).toHaveTextContent('Assigned to Content');
  },
};

/**
 * A Super Admin adds one flow to three domains (draft A, 8 Dec 2026): Save adds a copy in each, each starting in its own
 * domain, and the list shows all three. The toast is the app's: "“Build in Development” was added to 3 domains."
 */
export const SuperAdminAddsToSeveral: Story = {
  args: { domain: undefined, flows: ALL_FLOWS },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Add Flow' }));
    const d = within(await screen.findByRole('dialog', { name: 'Add Flow' }));
    await userEvent.type(d.getByRole('textbox', { name: /^Name/ }), 'Build in Development');
    await userEvent.click(d.getByRole('combobox', { name: /^Assign to/ }));
    const list = within(await d.findByRole('listbox'));
    for (const domain of ['Content', 'Governance', 'Partners']) await userEvent.click(list.getByRole('option', { name: domain }));
    await userEvent.click(d.getByRole('textbox', { name: /^Name/ }));
    await userEvent.selectOptions(d.getByRole('combobox', { name: 'Last step' }), 'Development');
    await userEvent.click(d.getByRole('button', { name: 'Add 3 Flows' }));
    await waitFor(() => expect(canvas.getAllByRole('heading', { name: 'Build in Development' })).toHaveLength(3));
    const assigned = canvas.getAllByRole('heading', { name: 'Build in Development' }).map((h) => h.closest('li')?.textContent ?? '');
    for (const domain of ['Content', 'Governance', 'Partners']) await expect(assigned.some((t) => t.includes(`Assigned to ${domain}`))).toBe(true);
  },
};

/** Read-only (`canManage={false}`): the list with no Add and no menus. Not a User's view: Handoff Flows is for Admins and Super Admins only. */
export const ReadOnly: Story = {
  args: { canManage: false },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole('button', { name: 'Add Flow' })).not.toBeInTheDocument();
    await expect(within(canvasElement).queryByRole('button', { name: /^Actions for/ })).not.toBeInTheDocument();
  },
};

/** The save fails: the dialog stays open with what was entered and says why. */
export const SaveFails: Story = {
  args: { failSaves: true } as Partial<PageArgs>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Actions for Design, then build' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Edit' }));
    const d = within(await screen.findByRole('dialog', { name: 'Edit Flow' }));
    await userEvent.click(d.getByRole('button', { name: 'Save Changes' }));
    await expect(await d.findByText('The flow wasn’t saved')).toBeInTheDocument();
    await expect(d.getByRole('textbox', { name: /^Name/ })).toHaveValue('Design, then build');
  },
};

/** No flows yet. */
export const Empty: Story = { args: { flows: [] } };
