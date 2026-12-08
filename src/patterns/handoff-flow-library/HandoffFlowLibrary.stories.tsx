import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, userEvent, within } from 'storybook/test';
import { HandoffFlowLibrary, type HandoffFlowLibraryFlow } from './HandoffFlowLibrary';

/** Product's flows, as a Product Admin sees them. */
const PRODUCT_FLOWS: HandoffFlowLibraryFlow[] = [
  { id: 'p-dev', name: 'Build in Development', steps: ['Product', 'Development'], usedBy: 4 },
  { id: 'p-dev-p', name: 'Build, then final review', steps: ['Product', 'Development', 'Product'], usedBy: 1 },
  {
    id: 'p-long',
    name: 'Full launch',
    steps: ['Product', 'Development', 'Content', 'Besa Digital Funnels', 'Governance', 'Partners', 'Product', 'Quality Assurance'],
  },
];

/** Every domain's flows, as a Super Admin sees them. Two share a name; the domains they are assigned to tell them apart. One is Product's but starts at Development. */
const ALL_FLOWS: HandoffFlowLibraryFlow[] = [
  ...PRODUCT_FLOWS,
  { id: 'c-dev', name: 'Build in Development', steps: ['Content', 'Development'], usedBy: 2 },
  { id: 'd-c-p-d', name: 'Dev, Content, Product, Dev', owner: 'Product', steps: ['Development', 'Content', 'Product', 'Development'] },
  { id: 'b-dev', name: 'Funnels to Development', steps: ['Besa Digital Funnels', 'Development'] },
];

const DOMAINS = ['Besa Digital Funnels', 'Content', 'Development', 'Governance', 'Partners', 'Product', 'Quality Assurance'];

const meta = {
  title: 'Patterns/HandoffFlowLibrary',
  component: HandoffFlowLibrary,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A domain’s reusable flows as one card: Add Flow, then each flow’s name, route and ⋮ menu (Edit, Duplicate, Delete). The Super Admin’s view adds each ' +
          'flow’s assigned domain and a domain filter. Rights are the caller’s: leave the handlers out and the list is read-only.',
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="bg-surface-canvas p-8">
        <Story />
      </div>
    ),
  ],
  args: {
    flows: PRODUCT_FLOWS,
    onAdd: fn(),
    onEdit: fn(),
    onDuplicate: fn(),
    onDelete: fn(),
  },
} satisfies Meta<typeof HandoffFlowLibrary>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A domain Admin's view: their domain's flows, each with its route and how many AVs are on it now. */
export const Default: Story = {};

/** The ⋮ menu is named for its flow, and each action hands the flow back. */
export const RowActions: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('region', { name: 'Handoff Flows' })).toBeInTheDocument();
    await expect(canvas.getByRole('list', { name: 'Route of Build, then final review' })).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Actions for Build, then final review' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Duplicate' }));
    await expect(args.onDuplicate).toHaveBeenCalledWith(PRODUCT_FLOWS[1]);
    await userEvent.click(canvas.getByRole('button', { name: 'Add Flow' }));
    await expect(args.onAdd).toHaveBeenCalled();
  },
};

/** The Super Admin's view: every domain's flows, each with the domain it is assigned to, and a filter by that domain. */
export const SuperAdmin: Story = {
  render: (args) => {
    const [domain, setDomain] = React.useState('');
    const flows = ALL_FLOWS.filter((f) => !domain || (f.owner ?? f.steps[0]) === domain);
    return <HandoffFlowLibrary {...args} flows={flows} showOwner domainFilter={{ options: DOMAINS, value: domain, onChange: setDomain }} />;
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Same name, two domains: the domain is read with the row.
    await expect(canvas.getAllByRole('heading', { level: 3, name: 'Build in Development' })).toHaveLength(2);
    await expect(canvas.getAllByText('Assigned to', { exact: false })).toHaveLength(ALL_FLOWS.length);
    await userEvent.selectOptions(canvas.getByRole('combobox', { name: 'Assigned domain' }), 'Governance');
    await expect(canvas.getByRole('heading', { name: 'No flows are assigned to Governance' })).toBeInTheDocument();
  },
};

/** Read-only: no handlers, so the same list with no Add and no menus. Not a User's view: Handoff Flows is for Admins and Super Admins only. */
export const ReadOnly: Story = {
  args: { onAdd: undefined, onEdit: undefined, onDuplicate: undefined, onDelete: undefined },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('button')).not.toBeInTheDocument();
  },
};

/** No flows yet: what a flow is for, and the way to add the first. */
export const Empty: Story = { args: { flows: [] } };

/** While the list loads: placeholder rows, and "Loading flows" for a screen reader. */
export const Loading: Story = {
  args: { status: 'loading' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('status')).toHaveTextContent('Loading flows');
  },
};

/** The list failed to load. Nothing changed, and Retry asks again. */
export const Failed: Story = {
  args: { status: 'error', onRetry: fn() },
  play: async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Retry' }));
    await expect(args.onRetry).toHaveBeenCalled();
  },
};

/** Product's flows when Handoff Flows is off in Quality Assurance and Marketing is inactive (Figma: VCP Pages - Flows, 01). */
const BLOCKED_FLOWS: HandoffFlowLibraryFlow[] = [
  { id: 'p-dqp', name: 'Build, test, then final review', steps: ['Product', 'Development', 'Quality Assurance', 'Product'], usedBy: 3 },
  { id: 'p-mkt', name: 'Marketing first', steps: ['Product', 'Marketing', 'Product'], usedBy: 1 },
  { id: 'p-dev-ok', name: 'Build in Development', steps: ['Product', 'Development'], usedBy: 5 },
  { id: 'p-qa', name: 'Test before release', steps: ['Product', 'Quality Assurance'] },
];

/**
 * Flows that can't take new AVs (designed 7 Dec 2026): a **Can't take new AVs** tag and the reason under the route, in
 * the list's own order. Handoff Flows off: the AVs under way on it still finish the route. Inactive: AVs wait at its step.
 */
export const CantTakeNewAVs: Story = {
  args: { flows: BLOCKED_FLOWS, unavailableDomains: { 'Quality Assurance': 'flows-off', Marketing: 'inactive' } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const rows = canvas.getAllByRole('listitem').filter((li) => li.querySelector('h3'));
    await expect(rows.map((r) => r.querySelector('h3')?.textContent)).toEqual([
      'Build, test, then final review',
      'Marketing first',
      'Build in Development',
      'Test before release',
    ]);
    await expect(within(rows[0]).getByText('Can’t take new AVs')).toBeInTheDocument();
    await expect(
      within(rows[0]).getByText('Handoff Flows is off in Quality Assurance. AVs already under way on this flow still finish the route.'),
    ).toBeInTheDocument();
    await expect(
      within(rows[1]).getByText('Marketing is inactive. AVs that reach its step wait there until it is active again.'),
    ).toBeInTheDocument();
    await expect(within(rows[2]).queryByText('Can’t take new AVs')).not.toBeInTheDocument();
    await expect(within(rows[3]).getByText('Handoff Flows is off in Quality Assurance.')).toBeInTheDocument();
    await expect(within(rows[0]).getByRole('button', { name: 'Actions for Build, test, then final review' })).toBeInTheDocument();
  },
};

/** Every colour is a semantic token, so the dark theme comes for free via `.dark`. */
export const LightAndDark: Story = {
  name: 'Light and dark',
  render: (args) => (
    <div className="grid grid-cols-1 gap-4">
      <HandoffFlowLibrary {...args} flows={ALL_FLOWS.slice(0, 3)} showOwner />
      <div className="dark bg-surface-canvas p-4">
        {/* Two cards on one page need two names: a region's name must be unique. */}
        <HandoffFlowLibrary {...args} title="Handoff Flows (dark)" flows={ALL_FLOWS.slice(0, 3)} showOwner />
      </div>
    </div>
  ),
};
