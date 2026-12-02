import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import { OVERLAY_DOCS_STORY } from '../../lib/story-docs';
import type { FlowEditorResult } from '../flow-editor-modal';
import type { FlowLibraryFlow } from '../flow-library';
import { FlowsPage, type FlowsPageProps, type FlowsPageSaveContext } from './FlowsPage';

const DOMAINS = ['Besa Digital Funnels', 'Content', 'Development', 'Governance', 'Partners', 'Product', 'Quality Assurance'];

const PRODUCT_FLOWS: FlowLibraryFlow[] = [
  { id: 'p-dev', name: 'Build in Development', steps: ['Product', 'Development'], usedBy: 4 },
  { id: 'p-dev-p', name: 'Build, then final review', steps: ['Product', 'Development', 'Product'] },
];
const ALL_FLOWS: FlowLibraryFlow[] = [
  ...PRODUCT_FLOWS,
  { id: 'c-dev', name: 'Build in Development', steps: ['Content', 'Development'], usedBy: 2 },
  { id: 'd-c-p-d', name: 'Dev, Content, Product, Dev', steps: ['Development', 'Content', 'Product', 'Development'] },
];

let made = 0;
/** What the app does with a save: one flow, or one per starting domain. */
function apply(flows: FlowLibraryFlow[], result: FlowEditorResult, { mode, flow }: FlowsPageSaveContext): FlowLibraryFlow[] {
  if (result.kind === 'bulk') {
    return [...flows, ...result.owners.map((o) => ({ id: `new-${(made += 1)}`, name: result.name, steps: [o, ...result.next] }))];
  }
  if (mode === 'edit' && flow) return flows.map((f) => (f.id === flow.id ? { ...f, name: result.name, steps: result.route } : f));
  return [...flows, { id: `new-${(made += 1)}`, name: result.name, steps: result.route }];
}

type PageArgs = Omit<FlowsPageProps, 'flows' | 'onSave' | 'onDelete'> & { initial: FlowLibraryFlow[]; failSaves?: boolean };

/** The app: it owns the flows, saves after a short wait, and can be told to fail. */
function Page({ initial, failSaves, ...props }: PageArgs) {
  const [flows, setFlows] = React.useState(initial);
  const wait = () => new Promise((r) => setTimeout(r, 300));
  return (
    <FlowsPage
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
  title: 'Patterns/FlowsPage',
  component: FlowsPage,
  parameters: {
    layout: 'fullscreen',
    docs: {
      story: OVERLAY_DOCS_STORY,
      description: {
        component:
          'The Flows page: the title, the list of flows and the dialogs behind it (add, edit, duplicate, delete). A domain’s page lists its own flows; the Super ' +
          'Admin’s lists every domain’s, with owners, a filter and the bulk Add. Return a promise from `onSave` / `onDelete` and the page shows the save in flight and any failure.',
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
  args: { flows: PRODUCT_FLOWS, domains: DOMAINS, domain: 'Product', onSave: () => {}, onDelete: () => {} },
  render: ({ flows, onSave: _s, onDelete: _d, ...args }) => <Page {...args} initial={[...flows]} />,
} satisfies Meta<typeof FlowsPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A Product Admin's page: Product's flows, all four actions. */
/** A domain's Admin: the page is "Flows", and the card says whose flows they are. */
export const DomainAdmin: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('heading', { level: 1, name: 'Flows' })).toBeInTheDocument();
    await expect(canvas.getByRole('region', { name: 'Product’s flows' })).toBeInTheDocument();
  },
};

/**
 * Deleting a flow that AVs are on: the dialog says they keep their route, and the flow goes once the delete is done.
 * Focus goes to the flow now in its place, never to the page.
 */
export const Deleting: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Actions for Build in Development' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: /^Delete/ }));
    const confirm = within(await screen.findByRole('alertdialog', { name: 'Delete this flow?' }));
    await expect(confirm.getByText(/4 AVs are on this flow\. They keep their route and carry on/)).toBeInTheDocument();
    await userEvent.click(confirm.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(canvas.queryByRole('heading', { name: 'Build in Development' })).not.toBeInTheDocument());
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    // Its ⋮ went with the row: focus goes to the flow now in its place.
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Actions for Build, then final review' })).toHaveFocus());
  },
};

/** Duplicating opens the editor with the route and "(copy)"; Save adds the new flow to the list. */
export const Duplicating: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Actions for Build, then final review' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Duplicate' }));
    const d = within(await screen.findByRole('dialog', { name: 'Duplicate Flow' }));
    await userEvent.click(d.getByRole('button', { name: 'Add Flow' }));
    await waitFor(() => expect(canvas.getByRole('heading', { name: 'Build, then final review (copy)' })).toBeInTheDocument());
  },
};

/** The Super Admin's page: every domain's flows with their owners, the filter, and Add with a choice of starting domain or several. */
export const SuperAdmin: Story = {
  args: { domain: undefined, flows: ALL_FLOWS },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('region', { name: 'All flows' })).toBeInTheDocument();
  },
};

/** A User the Super Admin let in: the list, read-only. */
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
    await userEvent.click(canvas.getByRole('button', { name: 'Actions for Build, then final review' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Edit' }));
    const d = within(await screen.findByRole('dialog', { name: 'Edit Flow' }));
    await userEvent.click(d.getByRole('button', { name: 'Save Changes' }));
    await expect(await d.findByText('The flow wasn’t saved')).toBeInTheDocument();
    await expect(d.getByRole('textbox', { name: /^Name/ })).toHaveValue('Build, then final review');
  },
};

/** No flows yet. */
export const Empty: Story = { args: { flows: [] } };
