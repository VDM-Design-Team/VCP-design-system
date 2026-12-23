import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, userEvent, within } from 'storybook/test';
import { DetailCardMenu } from './DetailCardMenu';
import { PROJECT_MANAGER_DEFAULT_RIGHTS } from '../../lib/project-manager-rights';

const meta = {
  title: 'Components/Overlays/DetailCardMenu',
  component: DetailCardMenu,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'The ⋮ button at the head of an Added Value page and its menu: Edit and Delete for an admin and for the ' +
          'AV\'s initiator, with the moves between Draft, Pending and Backlog that the role and the status allow (an ' +
          'admin can also reopen a Rejected AV and park one that is in progress). A user who didn\'t raise the AV ' +
          'gets nothing, so no ⋮. The component owns which actions are offered; the handlers are the page\'s.',
      },
    },
  },
  args: {
    role: 'user',
    onEdit: fn(),
    onDelete: fn(),
    onMoveToBacklog: fn(),
    onMoveToDraft: fn(),
    onMoveToPending: fn(),
    onRemoveFromFlow: fn(),
  },
  argTypes: {
    role: { control: 'inline-radio', options: ['user', 'admin'] },
    initiator: { control: 'boolean' },
    status: { control: 'select', options: ['Draft', 'Pending', 'Backlog', 'Rejected', 'Accepted', 'In Progress', 'Review', 'Completed'] },
  },
  decorators: [
    (Story) => (
      <div className="flex min-h-72 w-56 justify-end p-4">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DetailCardMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

/* A critical item carries a screen-reader qualifier ("destructive action") after its label. */
const names = () =>
  screen.getAllByRole('menuitem').map((item) => item.textContent?.replace(/destructive action$/, ''));

/** A user on an AV she raised, past Draft: Edit and Delete. */
export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'AV options' }));
    await expect(names()).toEqual(['Edit', 'Delete']);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
    await expect(args.onEdit).toHaveBeenCalledTimes(1);
  },
};

/** An admin on a Pending AV: both moves, then Edit and Delete. */
export const AdminPending: Story = {
  args: { role: 'admin', status: 'Pending' },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'AV options' }));
    await expect(names()).toEqual(['Move to Backlog', 'Move to Draft', 'Edit', 'Delete']);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Move to Draft' }));
    await expect(args.onMoveToDraft).toHaveBeenCalledTimes(1);
  },
};

/** An admin on a Backlog AV: back to Pending or Draft. */
export const AdminBacklog: Story = {
  args: { role: 'admin', status: 'Backlog' },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'AV options' }));
    await expect(names()).toEqual(['Move to Pending', 'Move to Draft', 'Edit', 'Delete']);
  },
};

/**
 * A user who didn't raise the AV (an assignee, say) gets no Edit, no Delete and no Move to Backlog on a Draft: nothing, so no ⋮,
 * on the page or in a My Values row (decided 3 Dec 2026 with the Kanban board; Figma VCP Pages - Flows, `2425:9170`). An
 * admin's menu doesn't depend on it, so the one ⋮ drawn here is the admin's.
 */
export const UserWhoDidNotRaiseIt: Story = {
  args: { initiator: false, status: 'In Progress' },
  render: (args) => (
    <div className="flex gap-4">
      <DetailCardMenu {...args} label="User, in progress" />
      <DetailCardMenu {...args} status="Draft" label="User, Draft" />
      <DetailCardMenu {...args} trigger="row" label="User, My Values row" />
      <DetailCardMenu {...args} role="admin" label="Admin, in progress" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const name of ['User, in progress', 'User, Draft', 'User, My Values row']) {
      await expect(canvas.queryByRole('button', { name })).toBeNull();
    }
    await userEvent.click(canvas.getByRole('button', { name: 'Admin, in progress' }));
    await expect(names()).toEqual(['Move to Backlog', 'Move to Draft', 'Edit', 'Delete']);
  },
};

/** A Draft AV: the one move on offer is the backlog, for a user or an admin. */
export const Draft: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: { status: 'Draft' },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'AV options' }));
    await expect(names()).toEqual(['Move to Backlog', 'Edit', 'Delete']);
  },
};

/** An admin on a Rejected AV: Rejected is not final. It can be parked, reopened as Pending or sent back to Draft. */
export const AdminRejected: Story = {
  args: { role: 'admin', status: 'Rejected' },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'AV options' }));
    await expect(names()).toEqual(['Move to Backlog', 'Move to Pending', 'Move to Draft', 'Edit', 'Delete']);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Move to Pending' }));
    await expect(args.onMoveToPending).toHaveBeenCalledTimes(1);
  },
};

/** An admin on an AV that is accepted or in progress (a domain step, say): it can be parked or sent back to Draft. */
export const AdminInProgress: Story = {
  args: { role: 'admin', status: 'In Progress' },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'AV options' }));
    await expect(names()).toEqual(['Move to Backlog', 'Move to Draft', 'Edit', 'Delete']);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Move to Backlog' }));
    await expect(args.onMoveToBacklog).toHaveBeenCalledTimes(1);
  },
};

/** Accepted and Review are in progress too. */
export const AdminAcceptedAndReview: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: { role: 'admin', status: 'Accepted' },
  render: (args) => (
    <div className="flex gap-4">
      <DetailCardMenu {...args} label="Accepted AV options" />
      <DetailCardMenu {...args} status="Review" label="Review AV options" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const name of ['Accepted AV options', 'Review AV options']) {
      await userEvent.click(within(canvasElement).getByRole('button', { name }));
      await expect(names()).toEqual(['Move to Backlog', 'Move to Draft', 'Edit', 'Delete']);
      await userEvent.keyboard('{Escape}');
    }
  },
};

/** Nothing moves a Completed AV, and a user gets no moves past Draft, Rejected included. */
export const NoMoves: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: { role: 'admin', status: 'Completed' },
  render: (args) => (
    <div className="flex gap-4">
      <DetailCardMenu {...args} label="Completed AV options" />
      <DetailCardMenu {...args} role="user" status="Rejected" label="Rejected AV options" />
      <DetailCardMenu {...args} role="user" status="In Progress" label="In progress AV options" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const name of ['Completed AV options', 'Rejected AV options', 'In progress AV options']) {
      await userEvent.click(within(canvasElement).getByRole('button', { name }));
      await expect(names()).toEqual(['Edit', 'Delete']);
      await userEvent.keyboard('{Escape}');
    }
  },
};

/**
 * An admin on their domain's AV whose flow is under way (Figma VCP Pages - Flows, 07a, 7 Dec 2026): Completed there, so no
 * moves, then Edit, **Remove from flow** and Delete. The page asks first (`RemoveFromHandoffFlowModal`).
 */
export const AdminOnAFlow: Story = {
  args: { role: 'admin', status: 'Completed', flow: 'under-way' },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'AV options' }));
    await expect(names()).toEqual(['Edit', 'Remove from flow', 'Delete']);
  },
};

/**
 * Remove from flow is an admin's, on a live flow, and never on a Draft (its flow is only chosen). With moves it comes after
 * them and Edit, before Delete. It only reports.
 */
export const RemoveFromFlowOnlyWhereLive: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: { role: 'admin', status: 'Pending', flow: 'proposed' },
  render: (args) => (
    <div className="flex gap-4">
      <DetailCardMenu {...args} label="Admin, proposed" />
      <DetailCardMenu {...args} role="user" label="User, proposed" />
      <DetailCardMenu {...args} status="Draft" label="Admin, Draft" />
      <DetailCardMenu {...args} flow={undefined} label="Admin, no flow" />
    </div>
  ),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Admin, proposed' }));
    await expect(names()).toEqual(['Move to Backlog', 'Move to Draft', 'Edit', 'Remove from flow', 'Delete']);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Remove from flow' }));
    await expect(args.onRemoveFromFlow).toHaveBeenCalledTimes(1);
    for (const [name, expected] of [
      ['User, proposed', ['Edit', 'Delete']],
      ['Admin, Draft', ['Move to Backlog', 'Edit', 'Delete']],
      ['Admin, no flow', ['Move to Backlog', 'Move to Draft', 'Edit', 'Delete']],
    ] as const) {
      await userEvent.click(canvas.getByRole('button', { name }));
      await expect(names()).toEqual(expected);
      await userEvent.keyboard('{Escape}');
    }
  },
};

/**
 * A Project Manager on a Pending AV of a project they manage, with the default rights (VCP v2, decided 9 Dec 2026): the Admin's
 * menu without Delete, since Delete AVs is off until a Super Admin turns it on. Each item follows one right
 * (`PROJECT_MANAGER_AV_RIGHTS.menu`; Figma's Note · 12). No `initiator` here: for a Project Manager it defaults to `false`, so a page
 * that forgets it gives nothing past their rights.
 */
export const ProjectManager: Story = {
  args: { role: 'admin', status: 'Pending', flow: 'proposed', projectManager: { rights: PROJECT_MANAGER_DEFAULT_RIGHTS } },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'AV options' }));
    await expect(names()).toEqual(['Move to Backlog', 'Move to Draft', 'Edit', 'Remove from flow']);
  },
};

/**
 * Fewer rights. Without *Move to Backlog or Pending* the moves go together; without *Edit any of the project's AVs* Edit goes; an AV
 * they raised keeps an initiator's own whatever the rights (a Draft's Move to Backlog, Edit, Delete). Left with nothing, there is no ⋮.
 */
export const ProjectManagerFewerRights: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: { role: 'admin', status: 'Draft' },
  render: (args) => {
    const none = { ...PROJECT_MANAGER_DEFAULT_RIGHTS, 'move-backlog-pending': false, 'edit-any': false, 'remove-from-flow': false, delete: false };
    return (
      <div className="flex gap-4">
        <DetailCardMenu {...args} status="Accepted" initiator={false} projectManager={{ rights: { ...PROJECT_MANAGER_DEFAULT_RIGHTS, 'move-backlog-pending': false } }} label="No moves" />
        <DetailCardMenu {...args} initiator projectManager={{ rights: none }} label="Their own Draft" />
        <span data-testid="nothing-left">
          <DetailCardMenu {...args} status="Accepted" initiator={false} projectManager={{ rights: none }} label="Nothing left" />
        </span>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'No moves' }));
    await expect(names()).toEqual(['Edit']);
    await userEvent.keyboard('{Escape}');
    await userEvent.click(canvas.getByRole('button', { name: 'Their own Draft' }));
    await expect(names()).toEqual(['Move to Backlog', 'Edit', 'Delete']);
    await userEvent.keyboard('{Escape}');
    await expect(canvas.queryByRole('button', { name: 'Nothing left' })).toBeNull();
  },
};

/**
 * A deleted AV (AV VCP-14510): on its page the ⋮ has only **Delete permanently**, since Restore is in the notice. In its row of Deleted Values it has **View details** and
 * **Restore**. For whoever can restore: an Admin, and a Project Manager with the Delete right.
 */
export const Deleted: Story = {
  args: { role: 'admin', deleted: true, status: 'Pending', flow: 'under-way', onDeletePermanently: fn(), onRestore: fn(), onViewDetails: fn() },
  render: (args) => (
    <div className="flex gap-4">
      <DetailCardMenu {...args} />
      <DetailCardMenu {...args} trigger="row" label="Actions for VCP-14102" />
      <DetailCardMenu
        {...args}
        trigger="row"
        projectManager={{ rights: { ...PROJECT_MANAGER_DEFAULT_RIGHTS, delete: true } }}
        label="Project Manager's actions"
      />
    </div>
  ),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Actions for VCP-14102' }));
    await expect(names()).toEqual(['View details', 'Restore']);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Restore' }));
    await expect(args.onRestore).toHaveBeenCalledTimes(1);
    await userEvent.click(canvas.getByRole('button', { name: "Project Manager's actions" }));
    await expect(names()).toEqual(['View details', 'Restore']);
    await userEvent.keyboard('{Escape}');
    await userEvent.click(canvas.getByRole('button', { name: 'AV options' }));
    await expect(names()).toEqual(['Delete permanently']);
    await userEvent.click(screen.getByRole('menuitem', { name: /^Delete permanently/ }));
    await expect(args.onDeletePermanently).toHaveBeenCalledTimes(1);
  },
};

/**
 * A deleted AV, for someone who can only read it (AV VCP-14510; Figma `2592:13319`, `2574:6076`): a user, a Project Manager without the Delete
 * right, or one on an AV they initiated in a project they don't manage. In its row, **View details** alone; on its page, no ⋮.
 */
export const DeletedReadOnly: Story = {
  args: { role: 'user', deleted: true, status: 'Pending', onViewDetails: fn(), onRestore: fn() },
  render: (args) => (
    <div className="flex gap-4">
      <DetailCardMenu {...args} trigger="row" label="User's actions" />
      <DetailCardMenu
        {...args}
        role="admin"
        trigger="row"
        projectManager={{ rights: PROJECT_MANAGER_DEFAULT_RIGHTS }}
        label="Project Manager's actions"
      />
      <span data-testid="no-menu">
        <DetailCardMenu {...args} label="User" />
        <DetailCardMenu {...args} role="admin" projectManager={{ rights: PROJECT_MANAGER_DEFAULT_RIGHTS }} label="Project Manager" />
      </span>
    </div>
  ),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: "User's actions" }));
    await expect(names()).toEqual(['View details']);
    await userEvent.click(screen.getByRole('menuitem', { name: 'View details' }));
    await expect(args.onViewDetails).toHaveBeenCalledTimes(1);
    await userEvent.click(canvas.getByRole('button', { name: "Project Manager's actions" }));
    await expect(names()).toEqual(['View details']);
    await userEvent.keyboard('{Escape}');
    await expect(canvas.getByTestId('no-menu')).toBeEmptyDOMElement();
    await expect(args.onRestore).not.toHaveBeenCalled();
  },
};
