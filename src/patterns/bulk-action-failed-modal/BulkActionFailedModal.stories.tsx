import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { BulkActionFailedModal } from './BulkActionFailedModal';

const meta = {
  title: 'Patterns/BulkActionFailedModal',
  component: BulkActionFailedModal,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'When some of a bulk change did not go through: how many, to what, and each Added Value that failed with why, in red. The ones that worked are not listed.',
      },
    },
  },
  args: {
    open: true,
    onClose: fn(),
    total: 5,
    property: 'Urgency',
    value: 'High',
    failures: [
      { href: '#/added-values/VCP-12345', ref: 'VCP-12345', title: 'Added Value Title Here (if the title is super long, just truncate it so that the row keeps its shape)', reason: 'You do not have permission to change this Added Value.' },
      { href: '#/added-values/VCP-12399', ref: 'VCP-12399', title: 'Rework the notification bell so unread state survives a reload', reason: 'It is in Draft: Urgency cannot be set yet.' },
    ],
  },
} satisfies Meta<typeof BulkActionFailedModal>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma's popup: "2 of 5 added values failed to update Urgency to High", then each with its reason, and Got it. */
export const Default: Story = {
  play: async ({ args }) => {
    const d = within(await within(document.body).findByRole('dialog', { name: 'Added Values Failed to Update' }));
    await expect(d.getByText('2 of 5 added values failed to update Urgency to High')).toBeVisible();
    await expect(d.getByText('You do not have permission to change this Added Value.')).toBeVisible();
    await userEvent.click(d.getByRole('button', { name: 'Got it' }));
    await expect(args.onClose).toHaveBeenCalled();
  },
};

/** Move to Archive: no property and value, so `change` says what failed: "1 of 4 added values failed to move to Archive". */
export const MoveToArchive: Story = {
  args: {
    total: 4,
    property: undefined,
    value: undefined,
    change: 'move to Archive',
    failures: [
      { href: '#/added-values/VCP-12345', ref: 'VCP-12345', title: 'Collapsible Sidebar for Improved Table Workspace in VCP Admin Dashboard', reason: 'It’s In Progress, so it can’t be archived yet.' },
      { href: '#/added-values/VCP-12346', ref: 'VCP-12346', title: 'Rework the notification bell so unread state survives a reload', reason: 'You’re not its initiator or assignee.' },
    ],
  },
  play: async () => {
    const d = within(await within(document.body).findByRole('dialog', { name: 'Added Values Failed to Update' }));
    await expect(d.getByText('2 of 4 added values failed to move to Archive')).toBeVisible();
  },
};

/** Tokens only, so dark comes for free. */
export const DarkTheme: Story = { globals: { theme: 'dark' } };
