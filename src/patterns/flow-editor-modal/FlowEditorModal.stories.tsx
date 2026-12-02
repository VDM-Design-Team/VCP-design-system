import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { OVERLAY_DOCS_STORY } from '../../lib/story-docs';
import { FlowEditorModal } from './FlowEditorModal';

const DOMAINS = ['Besa Digital Funnels', 'Content', 'Development', 'Governance', 'Partners', 'Product', 'Quality Assurance'];

const meta = {
  title: 'Patterns/FlowEditorModal',
  component: FlowEditorModal,
  parameters: {
    layout: 'centered',
    docs: {
      story: OVERLAY_DOCS_STORY,
      description: {
        component:
          'Add, edit or duplicate a flow: a name, the owner fixed as step 1, the steps after it and a route preview. A Super Admin chooses the starting domain, ' +
          'or several: one flow each, every route and the count previewed. Rules are checked on Save and never fixed silently; Cancel asks before losing changes.',
      },
    },
  },
  args: { open: true, onClose: fn(), onSave: fn(), domains: DOMAINS, owner: 'Product' },
} satisfies Meta<typeof FlowEditorModal>;

export default meta;
type Story = StoryObj<typeof meta>;

const dialog = async (name: string) => within(await screen.findByRole('dialog', { name }));

/** A Product Admin adds a flow. Product is step 1, locked; the cursor starts in Name. */
export const AddAsAdmin: Story = {
  play: async ({ args }) => {
    const d = await dialog('Add Flow');
    await waitFor(() => expect(d.getByRole('textbox', { name: /^Name/ })).toHaveFocus());
    await userEvent.keyboard('Build, then final review');
    await userEvent.selectOptions(d.getByRole('combobox', { name: 'Domain to add' }), 'Development');
    await userEvent.click(d.getByRole('button', { name: 'Add step' }));
    await userEvent.selectOptions(d.getByRole('combobox', { name: 'Domain to add' }), 'Product');
    await userEvent.click(d.getByRole('button', { name: 'Add step' }));
    await expect(within(d.getByRole('list', { name: 'Route preview' })).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Product',
      'Development',
      'Product',
    ]);
    await userEvent.click(d.getByRole('button', { name: 'Add Flow' }));
    await expect(args.onSave).toHaveBeenCalledWith({ kind: 'single', name: 'Build, then final review', route: ['Product', 'Development', 'Product'] });
  },
};

/** Save with nothing filled in: each field says what it needs, and focus goes to the first, Name. Nothing is saved. */
export const SaveBlocked: Story = {
  play: async ({ args }) => {
    const d = await dialog('Add Flow');
    await userEvent.click(d.getByRole('button', { name: 'Add Flow' }));
    await expect(d.getByText('Give the flow a name.')).toBeInTheDocument();
    await expect(d.getByText('Add at least one domain after Product.')).toBeInTheDocument();
    await waitFor(() => expect(d.getByRole('textbox', { name: /^Name/ })).toHaveFocus());
    await expect(args.onSave).not.toHaveBeenCalled();
  },
};

/** The name is already one of Product's flows. Another domain may use it; the same owner may not. */
export const NameTaken: Story = {
  args: { takenNames: { Product: ['Build in Development'] } },
  play: async ({ args }) => {
    const d = await dialog('Add Flow');
    await userEvent.type(d.getByRole('textbox', { name: /^Name/ }), 'Build in Development');
    await userEvent.selectOptions(d.getByRole('combobox', { name: 'Domain to add' }), 'Development');
    await userEvent.click(d.getByRole('button', { name: 'Add step' }));
    await userEvent.click(d.getByRole('button', { name: 'Add Flow' }));
    await expect(d.getByText('Product already has a flow called “Build in Development”.')).toBeInTheDocument();
    await expect(args.onSave).not.toHaveBeenCalled();
  },
};

/**
 * Editing a flow that 4 AVs are on: those AVs keep the route they started with, and the dialog says so before anything
 * changes. Changing something and pressing Cancel asks first; "Keep editing" goes back with the change still there.
 */
export const EditInUse: Story = {
  args: { mode: 'edit', flow: { name: 'Build in Development', steps: ['Product', 'Development'], usedBy: 4 } },
  play: async ({ args }) => {
    const d = await dialog('Edit Flow');
    await expect(d.getByText('In use on 4 AVs')).toBeInTheDocument();
    await userEvent.selectOptions(d.getByRole('combobox', { name: 'Domain to add' }), 'Product');
    await userEvent.click(d.getByRole('button', { name: 'Add step' }));
    await userEvent.click(d.getByRole('button', { name: 'Cancel' }));
    const confirm = within(await screen.findByRole('alertdialog', { name: 'Discard your changes?' }));
    await userEvent.click(confirm.getByRole('button', { name: 'Keep editing' }));
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(d.getAllByRole('button', { name: /^Remove / })).toHaveLength(2);
  },
};

/** Cancel with nothing changed closes at once: there is nothing to lose. */
export const CancelUnchanged: Story = {
  args: { mode: 'edit', flow: { name: 'Build in Development', steps: ['Product', 'Development'] } },
  play: async ({ args }) => {
    const d = await dialog('Edit Flow');
    await userEvent.click(d.getByRole('button', { name: 'Cancel' }));
    await expect(args.onClose).toHaveBeenCalled();
    await expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  },
};

/** Duplicating keeps the owner and the route, and names the copy. It is a new flow: Save adds it. */
export const Duplicate: Story = {
  args: { mode: 'duplicate', flow: { name: 'Build in Development', steps: ['Product', 'Development'], usedBy: 4 } },
  play: async ({ args }) => {
    const d = await dialog('Duplicate Flow');
    await expect(d.getByRole('textbox', { name: /^Name/ })).toHaveValue('Build in Development (copy)');
    await userEvent.click(d.getByRole('button', { name: 'Add Flow' }));
    await expect(args.onSave).toHaveBeenCalledWith({ kind: 'single', name: 'Build in Development (copy)', route: ['Product', 'Development'] });
  },
};

/** A Super Admin adds one flow: they choose the domain it starts at, which then stays its step 1. */
export const SuperAdminAdd: Story = {
  args: { owner: undefined, allowBulk: true },
  play: async ({ args }) => {
    const d = await dialog('Add Flow');
    await expect(d.getByText('Choose a starting domain to see the route.')).toBeInTheDocument();
    await userEvent.type(d.getByRole('textbox', { name: /^Name/ }), 'Build in Development');
    await userEvent.selectOptions(d.getByRole('combobox', { name: /^Starting domain/ }), 'Content');
    await userEvent.selectOptions(d.getByRole('combobox', { name: 'Domain to add' }), 'Development');
    await userEvent.click(d.getByRole('button', { name: 'Add step' }));
    await userEvent.click(d.getByRole('button', { name: 'Add Flow' }));
    await expect(args.onSave).toHaveBeenCalledWith({ kind: 'single', name: 'Build in Development', route: ['Content', 'Development'] });
  },
};

/**
 * A Super Admin creates the same flow for several starting domains. Nothing is selected to begin with; the preview
 * lists every route and the count. A starting domain whose next step is itself is flagged and must be changed or
 * deselected: it is never skipped silently.
 */
export const BulkAdd: Story = {
  args: { owner: undefined, allowBulk: true },
  play: async ({ args }) => {
    const d = await dialog('Add Flow');
    await userEvent.click(d.getByRole('checkbox', { name: 'Create for several starting domains' }));
    const bulk = await dialog('Add Flows');
    await expect(bulk.getByText('0 of 7 selected')).toBeInTheDocument();
    await userEvent.type(bulk.getByRole('textbox', { name: /^Name/ }), 'Build in Development');
    await userEvent.click(bulk.getByRole('checkbox', { name: 'Content' }));
    await userEvent.click(bulk.getByRole('checkbox', { name: 'Product' }));
    await userEvent.selectOptions(bulk.getByRole('combobox', { name: 'Domain to add' }), 'Development');
    await userEvent.click(bulk.getByRole('button', { name: 'Add step' }));
    await expect(bulk.getByRole('heading', { name: 'Will create 2 flows' })).toBeInTheDocument();
    await expect(bulk.getByRole('list', { name: 'Route of the flow starting at Content' })).toHaveTextContent('ContentDevelopment');

    // Development can't start a route whose next step is Development.
    await userEvent.click(bulk.getByRole('checkbox', { name: 'Development' }));
    await expect(bulk.getByText('Development can’t start this route: its next step is Development too. Change step 2, or deselect Development.')).toBeInTheDocument();
    await userEvent.click(bulk.getByRole('button', { name: 'Create 3 Flows' }));
    await expect(args.onSave).not.toHaveBeenCalled();

    await userEvent.click(bulk.getByRole('checkbox', { name: 'Development' }));
    await userEvent.click(bulk.getByRole('button', { name: 'Create 2 Flows' }));
    await expect(args.onSave).toHaveBeenCalledWith({ kind: 'bulk', name: 'Build in Development', owners: ['Content', 'Product'], next: ['Development'] });
  },
};

/** Filtering the starting domains never clears what is already selected, and "Select all" says what it covers. */
export const BulkFilter: Story = {
  args: { owner: undefined, allowBulk: true },
  play: async () => {
    const d = await dialog('Add Flow');
    await userEvent.click(d.getByRole('checkbox', { name: 'Create for several starting domains' }));
    const bulk = await dialog('Add Flows');
    await userEvent.click(bulk.getByRole('checkbox', { name: 'Product' }));
    await userEvent.type(bulk.getByRole('textbox', { name: 'Filter starting domains' }), 'co');
    await expect(bulk.queryByRole('checkbox', { name: 'Product' })).not.toBeInTheDocument();
    await userEvent.click(bulk.getByRole('button', { name: 'Select all 1 shown' }));
    await expect(bulk.getByText('2 of 7 selected')).toBeInTheDocument();
  },
};

/** While the save is in flight: Save spins and nothing closes the dialog. */
export const Saving: Story = {
  args: { mode: 'edit', flow: { name: 'Build in Development', steps: ['Product', 'Development'] }, saving: true },
};

/** The save failed: the dialog says so, and everything entered is still there to try again. */
export const SaveFailed: Story = {
  args: {
    mode: 'edit',
    flow: { name: 'Build, then final review', steps: ['Product', 'Development', 'Product'] },
    error: 'The connection dropped before the flow was saved.',
  },
};
