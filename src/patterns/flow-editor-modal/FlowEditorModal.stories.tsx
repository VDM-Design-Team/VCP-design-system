import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { OVERLAY_DOCS_STORY } from '../../lib/story-docs';
import { FlowEditorModal } from './FlowEditorModal';

const DOMAINS = ['Design (BESA)', 'Development', 'Content', 'Governance', 'Partners', 'Quality Assurance'];
const DOMAIN_STAGES = {
  Development: ['For review', 'For QA', 'In QA', 'Ready for deploy', 'Confirmed prod'],
  'Design (BESA)': ['In design', 'Design review'],
};

const meta = {
  title: 'Patterns/FlowEditorModal',
  component: FlowEditorModal,
  parameters: {
    layout: 'centered',
    docs: {
      story: OVERLAY_DOCS_STORY,
      description: {
        component:
          'Add, edit or duplicate a flow: its name, then its **Steps** (a Start and a Last step, any between, each one’s stages customizable), ' +
          'then the domain it is for. A Super Admin chooses that domain and customizes any step; an Admin’s flows are their own domain’s, ' +
          'and they customize its steps only. Rules are checked on Save and never fixed silently; Cancel asks before losing changes.',
      },
    },
  },
  args: { open: true, onClose: fn(), onSave: fn(), domains: DOMAINS, domainStages: DOMAIN_STAGES, owner: 'Development' },
} satisfies Meta<typeof FlowEditorModal>;

export default meta;
type Story = StoryObj<typeof meta>;

const dialog = async (name: string) => within(await screen.findByRole('dialog', { name }));

/** What a Super Admin sees on Add Flow: Name, an empty Start and Last step with the + between them, then Assign to. */
export const NewFlow: Story = { args: { owner: undefined } };

/**
 * A Super Admin adds a flow: the name, then the steps (Design first, then Development), then the domain it is for. They
 * customize Development's step, leaving out For QA and In QA. The route starts at Design though the flow is Development's.
 */
export const SuperAdminAdd: Story = {
  args: { owner: undefined },
  play: async ({ args }) => {
    const d = await dialog('Add Flow');
    await waitFor(() => expect(d.getByRole('textbox', { name: /^Name/ })).toHaveFocus());
    await userEvent.keyboard('Design, then build');
    await userEvent.selectOptions(d.getByRole('combobox', { name: 'First step' }), 'Design (BESA)');
    await userEvent.selectOptions(d.getByRole('combobox', { name: 'Last step' }), 'Development');
    await userEvent.click(d.getByRole('button', { name: 'Customize the stages of last step, Development' }));
    await userEvent.click(d.getByRole('checkbox', { name: 'For QA' }));
    await userEvent.click(d.getByRole('checkbox', { name: 'In QA' }));
    await userEvent.selectOptions(d.getByRole('combobox', { name: /^Assign to/ }), 'Development');
    await userEvent.click(d.getByRole('button', { name: 'Add Flow' }));
    await expect(args.onSave).toHaveBeenCalledWith({
      name: 'Design, then build',
      owner: 'Development',
      route: ['Design (BESA)', 'Development'],
      skip: [[], ['For QA', 'In QA']],
    });
  },
};

/**
 * A Development Admin adds a flow. There is nothing to assign: it says the flow will be created only in Development.
 * They can customize the Development step, not the Design one.
 */
export const AdminAdd: Story = {
  play: async ({ args }) => {
    const d = await dialog('Add Flow');
    await expect(d.queryByRole('combobox', { name: /^Assign to/ })).not.toBeInTheDocument();
    await expect(d.getByText(/This flow will be created only in/)).toHaveTextContent('This flow will be created only in Development.');
    await userEvent.type(d.getByRole('textbox', { name: /^Name/ }), 'Build, then check');
    await userEvent.selectOptions(d.getByRole('combobox', { name: 'First step' }), 'Development');
    await userEvent.selectOptions(d.getByRole('combobox', { name: 'Last step' }), 'Quality Assurance');
    await expect(d.getByRole('button', { name: 'Customize the stages of last step, Quality Assurance' })).toHaveAttribute('aria-disabled', 'true');
    await expect(d.getByRole('button', { name: 'Customize the stages of first step, Development' })).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(d.getByRole('button', { name: 'Add Flow' }));
    await expect(args.onSave).toHaveBeenCalledWith({ name: 'Build, then check', owner: 'Development', route: ['Development', 'Quality Assurance'], skip: [[], []] });
  },
};

/** Save with nothing filled in: each field says what it needs, and focus goes to the first, Name. Nothing is saved. */
export const SaveBlocked: Story = {
  args: { owner: undefined },
  play: async ({ args }) => {
    const d = await dialog('Add Flow');
    await userEvent.click(d.getByRole('button', { name: 'Add Flow' }));
    await expect(d.getByText('Give the flow a name.')).toBeInTheDocument();
    await expect(d.getByText('Choose the domain this flow starts at.')).toBeInTheDocument();
    await expect(d.getByText('Choose the domain this flow ends at.')).toBeInTheDocument();
    await expect(d.getByText('Choose the domain this flow is for.')).toBeInTheDocument();
    await waitFor(() => expect(d.getByRole('textbox', { name: /^Name/ })).toHaveFocus());
    await expect(args.onSave).not.toHaveBeenCalled();
  },
};

/** The name is already one of Development's flows. Another domain may use it; the same domain may not. */
export const NameTaken: Story = {
  args: { takenNames: { Development: ['Build and check'] } },
  play: async ({ args }) => {
    const d = await dialog('Add Flow');
    await userEvent.type(d.getByRole('textbox', { name: /^Name/ }), 'Build and check');
    await userEvent.selectOptions(d.getByRole('combobox', { name: 'First step' }), 'Development');
    await userEvent.selectOptions(d.getByRole('combobox', { name: 'Last step' }), 'Quality Assurance');
    await userEvent.click(d.getByRole('button', { name: 'Add Flow' }));
    await expect(d.getByText('Development already has a flow called “Build and check”.')).toBeInTheDocument();
    await expect(args.onSave).not.toHaveBeenCalled();
  },
};

/**
 * Editing a flow that 4 AVs are on: those AVs keep the route they started with, and the dialog says so before anything
 * changes. Its domain stays. Changing a step and pressing Cancel asks first; "Keep editing" goes back with the change there.
 */
export const EditInUse: Story = {
  args: {
    owner: undefined,
    mode: 'edit',
    flow: { name: 'Build and check', owner: 'Development', steps: ['Development', 'Quality Assurance'], skip: [['For QA', 'In QA']], usedBy: 4 },
  },
  play: async ({ args }) => {
    const d = await dialog('Edit Flow');
    await expect(d.getByText('In use on 4 AVs')).toBeInTheDocument();
    await expect(d.getByText(/This flow is assigned to/)).toHaveTextContent('This flow is assigned to Development');
    await expect(d.getByText('2 stages left out:')).toBeInTheDocument();
    await userEvent.click(d.getByRole('button', { name: 'Add a step before the last step' }));
    await userEvent.click(d.getByRole('button', { name: 'Cancel' }));
    const confirm = within(await screen.findByRole('alertdialog', { name: 'Discard your changes?' }));
    await userEvent.click(confirm.getByRole('button', { name: 'Keep editing' }));
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(d.getAllByRole('combobox')).toHaveLength(3);
  },
};

/** Cancel with nothing changed closes at once: there is nothing to lose. */
export const CancelUnchanged: Story = {
  args: { mode: 'edit', flow: { name: 'Build and check', steps: ['Development', 'Quality Assurance'] } },
  play: async ({ args }) => {
    const d = await dialog('Edit Flow');
    await userEvent.click(d.getByRole('button', { name: 'Cancel' }));
    await expect(args.onClose).toHaveBeenCalled();
    await expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  },
};

/** Duplicating keeps the steps, what they leave out and the domain, and names the copy. A Super Admin may assign it elsewhere. */
export const Duplicate: Story = {
  args: {
    owner: undefined,
    mode: 'duplicate',
    flow: { name: 'Build and check', owner: 'Development', steps: ['Development', 'Quality Assurance'], skip: [['For QA']], usedBy: 4 },
  },
  play: async ({ args }) => {
    const d = await dialog('Duplicate Flow');
    await expect(d.getByRole('textbox', { name: /^Name/ })).toHaveValue('Build and check (copy)');
    await expect(d.getByRole('combobox', { name: /^Assign to/ })).toHaveValue('Development');
    await userEvent.selectOptions(d.getByRole('combobox', { name: /^Assign to/ }), 'Content');
    await userEvent.click(d.getByRole('button', { name: 'Add Flow' }));
    await expect(args.onSave).toHaveBeenCalledWith({
      name: 'Build and check (copy)',
      owner: 'Content',
      route: ['Development', 'Quality Assurance'],
      skip: [['For QA'], []],
    });
  },
};

/** While the save is in flight: Save spins, the steps are locked and nothing closes the dialog. */
export const Saving: Story = {
  args: { mode: 'edit', flow: { name: 'Build and check', steps: ['Development', 'Quality Assurance'] }, saving: true },
};

/** The save failed: the dialog says so, and everything entered is still there to try again. */
export const SaveFailed: Story = {
  args: {
    mode: 'edit',
    flow: { name: 'Design, then build', steps: ['Design (BESA)', 'Development', 'Quality Assurance'] },
    error: 'The connection dropped before the flow was saved.',
  },
};
