import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import { OVERLAY_DOCS_STORY } from '../../lib/story-docs';
import type { FlowEditorResult } from '../flow-editor-modal';
import type { FlowLibraryFlow } from '../flow-library';
import { FlowsPage, type FlowsPageProps, type FlowsPageSaveContext } from './FlowsPage';

const DOMAINS = ['Design (BESA)', 'Development', 'Content', 'Governance', 'Partners', 'Quality Assurance'];
const DOMAIN_STAGES = {
  Development: ['For review', 'For QA', 'In QA', 'Ready for deploy', 'Confirmed prod'],
  'Design (BESA)': ['In design', 'Design review'],
};

const DEVELOPMENT_FLOWS: FlowLibraryFlow[] = [
  { id: 'd-qa', name: 'Build and check', owner: 'Development', steps: ['Development', 'Quality Assurance'], usedBy: 4 },
  { id: 'd-design', name: 'Design, then build', owner: 'Development', steps: ['Design (BESA)', 'Development'], skip: [[], ['For QA', 'In QA']] },
];
const ALL_FLOWS: FlowLibraryFlow[] = [
  ...DEVELOPMENT_FLOWS,
  { id: 'c-dev', name: 'Build and check', owner: 'Content', steps: ['Content', 'Development'], usedBy: 2 },
  { id: 'g-round', name: 'Review round trip', owner: 'Governance', steps: ['Development', 'Content', 'Governance', 'Development'] },
];

let made = 0;
/** What the app does with a save. */
function apply(flows: FlowLibraryFlow[], { name, owner, route, skip }: FlowEditorResult, { mode, flow }: FlowsPageSaveContext): FlowLibraryFlow[] {
  if (mode === 'edit' && flow) return flows.map((f) => (f.id === flow.id ? { ...f, name, owner, steps: route, skip } : f));
  return [...flows, { id: `new-${(made += 1)}`, name, owner, steps: route, skip }];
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
          'The Flows page: the title, the list of flows and the dialogs behind it (add, edit, duplicate, delete). A domain’s page lists the flows assigned to it; the ' +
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
} satisfies Meta<typeof FlowsPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A domain's Admin: the page is "Flows", and the card says whose flows they are. */
export const DomainAdmin: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('heading', { level: 1, name: 'Flows' })).toBeInTheDocument();
    await expect(canvas.getByRole('region', { name: 'Development’s flows' })).toBeInTheDocument();
  },
};

/**
 * Deleting a flow that AVs are on: the dialog says they keep their route, and the flow goes once the delete is done.
 * Focus goes to the flow now in its place, never to the page.
 */
export const Deleting: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Actions for Build and check' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: /^Delete/ }));
    const confirm = within(await screen.findByRole('alertdialog', { name: 'Delete this flow?' }));
    await expect(confirm.getByText(/4 AVs are on this flow\. They keep their route and carry on/)).toBeInTheDocument();
    await userEvent.click(confirm.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(canvas.queryByRole('heading', { name: 'Build and check' })).not.toBeInTheDocument());
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    // Its ⋮ went with the row: focus goes to the flow now in its place.
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Actions for Design, then build' })).toHaveFocus());
  },
};

/** Duplicating opens the editor with the route and "(copy)"; Save adds the new flow to the list. */
export const Duplicating: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Actions for Design, then build' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Duplicate' }));
    const d = within(await screen.findByRole('dialog', { name: 'Duplicate Flow' }));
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
    await userEvent.selectOptions(d.getByRole('combobox', { name: 'First step' }), 'Content');
    await userEvent.selectOptions(d.getByRole('combobox', { name: 'Last step' }), 'Partners');
    await userEvent.selectOptions(d.getByRole('combobox', { name: /^Assign to/ }), 'Content');
    await userEvent.click(d.getByRole('button', { name: 'Add Flow' }));
    const row = (await canvas.findByRole('heading', { name: 'Write, then publish' })).closest('li') as HTMLElement;
    await expect(row).toHaveTextContent('Assigned to Content');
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
