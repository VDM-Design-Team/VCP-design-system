import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { OVERLAY_DOCS_STORY } from '../../lib/story-docs';
import { HandoffFlowEditorModal } from './HandoffFlowEditorModal';

const DOMAINS = ['Product', 'Development', 'Content', 'Governance', 'Partners', 'Quality Assurance'];
const DOMAIN_STAGES = {
  Development: ['For review', 'For QA', 'In QA', 'Ready for deploy', 'Confirmed prod'],
  'Product': ['In design', 'Design review'],
};

const meta = {
  title: 'Patterns/HandoffFlowEditorModal',
  component: HandoffFlowEditorModal,
  parameters: {
    layout: 'centered',
    docs: {
      story: OVERLAY_DOCS_STORY,
      description: {
        component:
          'Add, edit or duplicate a flow: its name, then (a Super Admin) the domains it is for, then its **Steps** (a Start and a Last step, ' +
          'any between, each one’s stages customizable). A Super Admin assigns one domain or several, each getting its own copy, and ' +
          'customizes any step; an Admin’s flows are their own domain’s, start in it, and they customize its steps only. Rules are checked on Save and never fixed silently; Cancel asks before losing changes.',
      },
    },
  },
  args: { open: true, onClose: fn(), onSave: fn(), domains: DOMAINS, domainStages: DOMAIN_STAGES, owner: 'Development' },
} satisfies Meta<typeof HandoffFlowEditorModal>;

export default meta;
type Story = StoryObj<typeof meta>;

const dialog = async (name: string) => within(await screen.findByRole('dialog', { name }));

/** What Save hands over for one flow: the flow, and itself as the only one to add. */
const one = (flow: { name: string; owner: string; route: string[]; skip: string[][] }) => ({ ...flow, copies: [flow] });

/** Assign to's open list (the step lists are native selects, whose options have the same names). */
const assignList = async (d: ReturnType<typeof within>) => within(await d.findByRole('listbox'));

/** Ticks domains in Assign to, then closes its list with a click on Name. */
const assignTo = async (d: ReturnType<typeof within>, ...domains: string[]) => {
  await userEvent.click(d.getByRole('combobox', { name: /^Assign to/ }));
  const list = await assignList(d);
  for (const domain of domains) await userEvent.click(list.getByRole('option', { name: domain }));
  await userEvent.click(d.getByRole('textbox', { name: /^Name/ }));
};

/** What a Super Admin sees on Add Flow: Name, Assign to, then an empty Start and Last step with the + between them. */
export const NewFlow: Story = { args: { owner: undefined } };

/**
 * A Super Admin adds a flow for one domain (Figma: Handoff Flows, A2, 8 Dec 2026): the name, then the domain it is for,
 * Development, which fills the empty first step; they change it to Product, as one domain's flow can start anywhere. Then
 * the Last step, Development, whose step leaves out For QA and In QA.
 */
export const SuperAdminAdd: Story = {
  args: { owner: undefined },
  play: async ({ args }) => {
    const d = await dialog('Add Flow');
    await waitFor(() => expect(d.getByRole('textbox', { name: /^Name/ })).toHaveFocus());
    await userEvent.keyboard('Design, then build');
    await assignTo(d, 'Development');
    await expect(d.getByText('Only its initiators and Admins can choose this flow for an AV.')).toBeInTheDocument();
    await expect(d.getByRole('combobox', { name: 'First step' })).toHaveValue('Development');
    await userEvent.selectOptions(d.getByRole('combobox', { name: 'First step' }), 'Product');
    await userEvent.selectOptions(d.getByRole('combobox', { name: 'Last step' }), 'Development');
    await userEvent.click(d.getByRole('button', { name: 'Customize the stages of last step, Development' }));
    await userEvent.click(d.getByRole('checkbox', { name: 'For QA' }));
    await userEvent.click(d.getByRole('checkbox', { name: 'In QA' }));
    await userEvent.click(d.getByRole('button', { name: 'Add Flow' }));
    await expect(args.onSave).toHaveBeenCalledWith(
      one({
        name: 'Design, then build',
        owner: 'Development',
        route: ['Product', 'Development'],
        skip: [[], ['For QA', 'In QA']],
      }),
    );
  },
};

/**
 * A Super Admin adds a flow for several domains (Figma: Handoff Flows, draft A, 8 Dec 2026). Assign to takes Product, then
 * Content and Governance: each gets its own copy, which starts in that domain. The first step says "Each assigned domain"
 * and its stages are set in each copy; a box lists the flows Save adds, and Save says how many. Development, step 2,
 * can't be assigned once a domain is (its copy would go to Development twice in a row), nor can a domain that can't take
 * new AVs.
 */
export const SuperAdminSeveral: Story = {
  args: { owner: undefined, unavailableDomains: { 'Quality Assurance': 'flows-off' } },
  play: async ({ args }) => {
    const d = await dialog('Add Flow');
    await expect(d.getByText('Name the flow, choose the domains it’s for, then where it goes from there.')).toBeInTheDocument();
    await userEvent.type(d.getByRole('textbox', { name: /^Name/ }), 'Build in Development');
    await assignTo(d, 'Product');
    await userEvent.selectOptions(d.getByRole('combobox', { name: 'Last step' }), 'Development');

    await userEvent.click(d.getByRole('combobox', { name: /^Assign to/ }));
    const list = await assignList(d);
    await expect(list.getByRole('option', { name: 'Development (its next step)' })).toHaveAttribute('aria-disabled', 'true');
    await expect(list.getByRole('option', { name: 'Quality Assurance (Handoff Flows is off)' })).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(list.getByRole('option', { name: 'Content' }));
    await userEvent.click(list.getByRole('option', { name: 'Governance' }));
    await userEvent.click(d.getByRole('textbox', { name: /^Name/ }));

    await expect(d.getByText('Each domain gets its own copy, which starts in that domain. Its Admins can change their copy.')).toBeInTheDocument();
    await expect(d.getByText('Each domain’s flow starts in that domain. A domain can come back later, never twice in a row.')).toBeInTheDocument();
    await expect(d.queryByRole('combobox', { name: 'First step' })).not.toBeInTheDocument();
    await expect(d.getByText('First step:', { exact: false }).closest('div')).toHaveTextContent('First step: Each assigned domain, can’t be changed');
    const first = d.getByRole('button', { name: 'Customize the stages of first step, Each assigned domain' });
    await expect(first).toHaveAttribute('aria-disabled', 'true');
    await expect(first).toHaveAccessibleDescription('Step 1’s stages are set in each domain’s copy, once it’s added.');

    const adds = within(d.getByRole('list', { name: 'Adds 3 flows, one in each domain' }));
    await expect(adds.getAllByRole('list').map((l) => l.getAttribute('aria-label'))).toEqual(['Product’s flow', 'Content’s flow', 'Governance’s flow']);
    await userEvent.click(d.getByRole('button', { name: 'Add 3 Flows' }));
    const flow = (owner: string) => ({ name: 'Build in Development', owner, route: [owner, 'Development'], skip: [[], []] });
    await expect(args.onSave).toHaveBeenCalledWith({ ...flow('Product'), copies: [flow('Product'), flow('Content'), flow('Governance')] });
  },
};

/**
 * Step 2 changed to a domain already assigned: that domain's copy would go to it twice in a row. Said at once, at Assign
 * to, and Save is blocked until one of them changes.
 */
export const SuperAdminSeveralRepeat: Story = {
  args: { owner: undefined },
  play: async ({ args }) => {
    const d = await dialog('Add Flow');
    await userEvent.type(d.getByRole('textbox', { name: /^Name/ }), 'Write, then publish');
    await assignTo(d, 'Product', 'Content');
    await userEvent.selectOptions(d.getByRole('combobox', { name: 'Last step' }), 'Content');
    await expect(d.getByRole('combobox', { name: /^Assign to/ })).toHaveAccessibleDescription(
      expect.stringContaining('Content is step 2, so its copy would go to Content twice in a row. Remove it here, or change step 2.'),
    );
    await userEvent.click(d.getByRole('button', { name: 'Add 2 Flows' }));
    await expect(args.onSave).not.toHaveBeenCalled();
  },
};

/**
 * A Development Admin adds a flow (Figma: Handoff Flows, H1, 8 Dec 2026). It starts in Development, their domain: the
 * first step is set, locked, "Your domain". There is nothing to assign and no line saying where. They choose the Last
 * step, and can customize the Development step, not Quality Assurance's; the hint says why once that step is there.
 */
export const AdminAdd: Story = {
  play: async ({ args }) => {
    const d = await dialog('Add Flow');
    await expect(d.queryByRole('combobox', { name: /^Assign to/ })).not.toBeInTheDocument();
    await expect(d.queryByText(/will be created only in/)).not.toBeInTheDocument();
    await expect(d.getByText(/^It starts in/)).toHaveTextContent('It starts in Development, your domain. A domain can come back later, never twice in a row.');
    /* The first step is set: no list to choose from. */
    await expect(d.queryByRole('combobox', { name: 'First step' })).not.toBeInTheDocument();
    await expect(d.getByText('First step:', { exact: false }).closest('div')).toHaveTextContent('First step: Development, Your domain, can’t be changed');
    await expect(d.queryByText('You can customize the steps in Development, your domain.')).not.toBeInTheDocument();

    await userEvent.type(d.getByRole('textbox', { name: /^Name/ }), 'Build, then check');
    await userEvent.selectOptions(d.getByRole('combobox', { name: 'Last step' }), 'Quality Assurance');
    const qa = d.getByRole('button', { name: 'Customize the stages of last step, Quality Assurance' });
    await expect(qa).toHaveAttribute('aria-disabled', 'true');
    await expect(qa).toHaveAccessibleDescription('You can customize the steps in Development, your domain.');
    await expect(d.getByRole('button', { name: 'Customize the stages of first step, Development' })).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(d.getByRole('button', { name: 'Add Flow' }));
    await expect(args.onSave).toHaveBeenCalledWith(one({ name: 'Build, then check', owner: 'Development', route: ['Development', 'Quality Assurance'], skip: [[], []] }));
  },
};

/**
 * A Product Admin duplicates a flow a Super Admin made for Product that starts in Development. Their copy is a new flow,
 * so it starts in Product, their domain, like any flow of theirs; the rest of the route stays.
 */
export const AdminDuplicate: Story = {
  args: {
    owner: 'Product',
    mode: 'duplicate',
    flow: { name: 'Build, then review', owner: 'Product', steps: ['Development', 'Quality Assurance', 'Product'] },
  },
  play: async ({ args }) => {
    const d = await dialog('Duplicate Flow');
    await expect(d.queryByRole('combobox', { name: 'First step' })).not.toBeInTheDocument();
    await expect(d.getByText(/^It starts in/)).toHaveTextContent('It starts in Product, your domain.');
    await userEvent.click(d.getByRole('button', { name: 'Add Flow' }));
    await expect(args.onSave).toHaveBeenCalledWith(
      one({
        name: 'Build, then review (copy)',
        owner: 'Product',
        route: ['Product', 'Quality Assurance', 'Product'],
        skip: [[], [], []],
      }),
    );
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
    await expect(d.getByText('Choose at least one domain.')).toBeInTheDocument();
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
    await userEvent.selectOptions(d.getByRole('combobox', { name: 'Last step' }), 'Quality Assurance');
    await userEvent.click(d.getByRole('button', { name: 'Add Flow' }));
    await expect(d.getByText('Development already has a flow called “Build and check”.')).toBeInTheDocument();
    await expect(args.onSave).not.toHaveBeenCalled();
  },
};

/** Three AVs on "Build and check" (Development → Quality Assurance): two under way, one proposed. */
const IN_USE = {
  name: 'Build and check',
  owner: 'Development',
  steps: ['Development', 'Quality Assurance'],
  skip: [['For QA', 'In QA']],
  usedBy: 3,
  usedOn: [
    { id: 'VCP-1244', title: 'Order history export', href: '#VCP-1244', state: 'proposed', domain: 'Development', status: 'Pending' },
    { id: 'VCP-1206', title: 'Checkout redesign', href: '#VCP-1206', state: 'under-way', domain: 'Development', status: 'In Progress', step: 0 },
    { id: 'VCP-1231', title: 'Saved payment cards', href: '#VCP-1231', state: 'under-way', domain: 'Quality Assurance', status: 'Pending', step: 1 },
  ],
} as const;

/**
 * Editing a flow 3 AVs use (decided 7 Dec 2026): the name can change, the steps can't. The Steps card shows the route
 * read-only under "It's in use on 3 AVs"; "3 AVs" opens the list of them. Save Changes saves the new name and the route
 * as it was, with the stages it leaves out.
 */
export const EditInUse: Story = {
  args: { owner: undefined, mode: 'edit', flow: IN_USE },
  play: async ({ args }) => {
    const d = await dialog('Edit Flow');
    await expect(d.getByText(/so its steps can’t change/)).toHaveTextContent(
      'It’s in use on 3 AVs, so its steps can’t change. To change them, remove those AVs from the flow first.',
    );
    await expect(d.queryAllByRole('combobox')).toHaveLength(0);
    await expect(d.queryByRole('button', { name: 'Add a step before the last step' })).not.toBeInTheDocument();
    await expect(d.queryByRole('button', { name: /^Customize/ })).not.toBeInTheDocument();
    await expect(within(d.getByRole('list', { name: 'Route' })).getAllByRole('listitem').map((li) => li.lastElementChild?.textContent)).toEqual([
      'Step 1: Development',
      'Step 2: Quality Assurance',
    ]);

    const toggle = d.getByRole('button', { name: '3 AVs' });
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const list = within(d.getByRole('list', { name: 'AVs on this flow' }));
    await expect(list.getAllByRole('link').map((a) => a.textContent)).toEqual(['Saved payment cards', 'Checkout redesign', 'Order history export']);

    const name = d.getByRole('textbox', { name: /^Name/ });
    await userEvent.clear(name);
    await userEvent.type(name, 'Build, then check');
    await userEvent.click(d.getByRole('button', { name: 'Save Changes' }));
    await expect(args.onSave).toHaveBeenCalledWith(
      one({
        name: 'Build, then check',
        owner: 'Development',
        route: ['Development', 'Quality Assurance'],
        skip: [['For QA', 'In QA'], []],
      }),
    );
  },
};

/** In use, with only the count: "3 AVs" is plain text when the caller has no list to show. */
export const EditInUseCountOnly: Story = {
  args: { mode: 'edit', flow: { ...IN_USE, usedOn: undefined } },
  play: async () => {
    const d = await dialog('Edit Flow');
    await expect(d.queryByRole('button', { name: '3 AVs' })).not.toBeInTheDocument();
    await expect(d.getByText(/so its steps can’t change/)).toHaveTextContent('It’s in use on 3 AVs, so its steps can’t change.');
  },
};

/** A changed name, then Cancel: it asks first, and "Keep editing" goes back with the change still there. */
export const CancelAsksFirst: Story = {
  args: { mode: 'edit', flow: IN_USE },
  play: async ({ args }) => {
    const d = await dialog('Edit Flow');
    await userEvent.type(d.getByRole('textbox', { name: /^Name/ }), ' again');
    await userEvent.click(d.getByRole('button', { name: 'Cancel' }));
    const confirm = within(await screen.findByRole('alertdialog', { name: 'Discard your changes?' }));
    await userEvent.click(confirm.getByRole('button', { name: 'Keep editing' }));
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(d.getByRole('textbox', { name: /^Name/ })).toHaveValue('Build and check again');
  },
};

/**
 * Editing a flow no AV uses whose step can't take new AVs (Figma: VCP Pages - Flows, 02c): Handoff Flows is off in Quality
 * Assurance. The step says so; Quality Assurance and the inactive Marketing are listed but can't be chosen. Saving is
 * still allowed.
 */
export const StepCantTakeNewAVs: Story = {
  args: {
    owner: 'Product',
    mode: 'edit',
    domains: ['Product', 'Development', 'Quality Assurance', 'Marketing'],
    domainStages: {},
    unavailableDomains: { 'Quality Assurance': 'flows-off', Marketing: 'inactive' },
    flow: { name: 'Test before release', owner: 'Product', steps: ['Product', 'Quality Assurance'] },
  },
  play: async ({ args }) => {
    const d = await dialog('Edit Flow');
    /* An Admin's own flow: the first step stays theirs, locked, in Edit too. */
    await expect(d.queryByRole('combobox', { name: 'First step' })).not.toBeInTheDocument();
    await expect(d.getByText('Your domain')).toBeInTheDocument();
    await expect(d.getByRole('combobox', { name: 'Last step' })).toHaveAccessibleDescription(
      'Handoff Flows is off in Quality Assurance. While this step is here, the flow can’t take new AVs. Choose another domain.',
    );
    for (const option of d.getAllByRole('option', { name: 'Marketing (inactive)' })) await expect(option).toBeDisabled();
    await userEvent.click(d.getByRole('button', { name: 'Save Changes' }));
    await expect(args.onSave).toHaveBeenCalledWith(
      one({
        name: 'Test before release',
        owner: 'Product',
        route: ['Product', 'Quality Assurance'],
        skip: [[], []],
      }),
    );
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

/**
 * Duplicating keeps the steps, what they leave out and the domain, and names the copy. A Super Admin may assign it elsewhere
 * (or to several domains, as in Add). A copy of a flow in use is not locked: no AV uses the copy.
 */
export const Duplicate: Story = {
  args: {
    owner: undefined,
    mode: 'duplicate',
    flow: { name: 'Build and check', owner: 'Development', steps: ['Development', 'Quality Assurance'], skip: [['For QA']], usedBy: 4 },
  },
  play: async ({ args }) => {
    const d = await dialog('Duplicate Flow');
    await expect(d.getByRole('textbox', { name: /^Name/ })).toHaveValue('Build and check (copy)');
    /* A copy is a new flow: no AV uses it, so its steps can change. */
    await expect(d.getByRole('combobox', { name: 'First step' })).toHaveValue('Development');
    await expect(d.getByRole('button', { name: 'Remove Development' })).toBeInTheDocument();
    await userEvent.click(d.getByRole('button', { name: 'Remove Development' }));
    await assignTo(d, 'Content');
    await userEvent.click(d.getByRole('button', { name: 'Add Flow' }));
    await expect(args.onSave).toHaveBeenCalledWith(
      one({
        name: 'Build and check (copy)',
        owner: 'Content',
        route: ['Development', 'Quality Assurance'],
        skip: [['For QA'], []],
      }),
    );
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
    flow: { name: 'Design, then build', steps: ['Product', 'Development', 'Quality Assurance'] },
    error: 'The connection dropped before the flow was saved.',
  },
};
