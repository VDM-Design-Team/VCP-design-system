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

/** Tokens only, so dark comes for free. */
export const DarkTheme: Story = { globals: { theme: 'dark' } };

const DELETED = [
  { ref: 'VCP-13987', title: '[VCP] Dark theme for the notification inbox', reason: 'Its project was removed.' },
  { ref: 'VCP-13954', title: '[VCP] Remember the last filters used on My Values' },
];

/** **Deleted Values**: `action` in place of `property` and `value`. The second has no reason from the system, so its line says what an Admin (`admin`) can do. */
export const DeletedValues: Story = {
  render: ({ open, onClose }) => <BulkActionFailedModal open={open} onClose={onClose} action="delete-permanently" total={5} failures={DELETED} admin />,
  play: async () => {
    const d = within(await within(document.body).findByRole('dialog', { name: 'Some Added Values weren’t deleted' }));
    await expect(d.getByText('2 of 5 weren’t deleted permanently. They stay selected.')).toBeVisible();
    await expect(d.getByText('Something went wrong. Try again, or report a problem.')).toBeVisible();
  },
};

/** **Deleted Values, for a Project Manager**: they have a domain admin to contact, so a line without a reason says so (no `admin`). */
export const DeletedValuesProjectManager: Story = {
  render: ({ open, onClose }) => <BulkActionFailedModal open={open} onClose={onClose} action="restore" total={5} failures={DELETED} />,
  play: async () => {
    const d = within(await within(document.body).findByRole('dialog', { name: 'Some Added Values weren’t restored' }));
    await expect(d.getByText('Something went wrong. Contact your domain admin.')).toBeVisible();
    await expect(d.queryByText('Something went wrong. Try again, or report a problem.')).toBeNull();
  },
};

/** **No reason given**, for anyone who isn't an Admin: contact the domain admin. Never an empty line. */
export const NoReason: Story = {
  args: { failures: [{ ref: 'VCP-12345', title: 'Added Value Title Here', reason: ' ' }] },
  play: async () => {
    const d = within(await within(document.body).findByRole('dialog'));
    await expect(d.getByText('Something went wrong. Contact your domain admin.')).toBeVisible();
  },
};
