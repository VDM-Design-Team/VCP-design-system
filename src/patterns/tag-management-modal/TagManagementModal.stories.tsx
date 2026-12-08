import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { OVERLAY_DOCS_STORY } from '../../lib/story-docs';
import { TagManagementModal } from './TagManagementModal';
import { Button } from '../../atoms/button';

const meta = {
  title: 'Patterns/TagManagementModal',
  component: TagManagementModal,
  parameters: {
    layout: 'centered',
    docs: {
      story: OVERLAY_DOCS_STORY,
      description: {
        component:
          'The dialogs behind Tag Management: add a tag, add a domain, confirm deleting a domain. ' +
          '`type` picks one; the add forms share a shape, the delete is an alert dialog.',
      },
    },
  },
  args: { open: true, type: 'tag', onClose: fn(), onSubmit: fn(), onConfirm: fn() },
  argTypes: { type: { control: 'radio', options: ['tag', 'domain', 'delete-domain'] } },
} satisfies Meta<typeof TagManagementModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AddTag: Story = {};

export const AddDomain: Story = { args: { type: 'domain' } };

/**
 * V2 (VCP-14294, designed 3 Dec 2026): under the name, the address it makes, read-only, and whether it can be had. Submit stays on
 * whatever the check says: it checks again.
 */
export const AddDomainWithAddress: Story = {
  args: { type: 'domain', address: { state: 'available', address: 'design-ops.valuechainplus.com' }, onNameChange: fn() },
  play: async ({ args }) => {
    const dialog = within(await screen.findByRole('dialog', { name: 'Add a new Domain' }));
    await expect(dialog.getByText('design-ops.valuechainplus.com')).toBeVisible();
    await expect(dialog.getByRole('status')).toHaveTextContent('Available');
    await userEvent.type(dialog.getByRole('textbox', { name: 'Domain Name' }), 'Design Ops');
    await expect(args.onNameChange).toHaveBeenLastCalledWith('Design Ops');
  },
};

/** A taken address doesn't turn Submit off: Submit checks again, and the page keeps the dialog open. */
export const AddDomainAddressTaken: Story = {
  args: { type: 'domain', address: { state: 'taken', address: 'product.valuechainplus.com', takenBy: 'Product' } },
  play: async () => {
    const dialog = within(await screen.findByRole('dialog', { name: 'Add a new Domain' }));
    await userEvent.type(dialog.getByRole('textbox', { name: 'Domain Name' }), 'Product');
    await expect(dialog.getByRole('button', { name: 'Submit' })).toBeEnabled();
  },
};

export const DeleteDomain: Story = { args: { type: 'delete-domain', initialName: 'Product' } };

/** Not in the Figma: the pencil's dialog is the add form, reused — name prefilled, Save off until it changes. */
export const RenameTag: Story = { args: { mode: 'edit', initialName: 'Bug' } };

export const Submitting: Story = { args: { loading: true, type: 'domain' } };

export const DarkTheme: Story = { globals: { theme: 'dark' } };

/** Type a name and send it: trimmed, once, and Submit stays off until there is one. */
export const AddingATag: Story = {
  args: { open: false },
  render: function Story(args) {
    const [open, setOpen] = React.useState(false);
    return (
      <>
        <Button variant="secondary" onClick={() => setOpen(true)}>
          Add New
        </Button>
        <TagManagementModal {...args} open={open} onClose={() => setOpen(false)} />
      </>
    );
  },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Add New' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add a new Tag' });
    const submit = within(dialog).getByRole('button', { name: 'Submit' });
    await expect(submit).toBeDisabled();
    await userEvent.type(within(dialog).getByLabelText('Tag Name'), '  Bug  ');
    await userEvent.click(submit);
    await expect(args.onSubmit).toHaveBeenCalledWith('Bug');
  },
};

/** It names the domain; a backdrop click does nothing; Escape closes it, Delete answers yes. */
export const ConfirmingTheDelete: Story = {
  args: { open: false, type: 'delete-domain', initialName: 'Product' },
  render: AddingATag.render,
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Add New' }));
    const dialog = await screen.findByRole('alertdialog', {
      name: 'Are you sure you want to delete this domain?',
    });
    await expect(within(dialog).getByRole('textbox', { name: 'Domain' })).toHaveValue('Product');
    /* The backdrop is the dialog's parent grid; clicking it must not close it. */
    await userEvent.click(dialog.parentElement as HTMLElement);
    await expect(args.onClose).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
    await expect(args.onConfirm).toHaveBeenCalledTimes(1);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  },
};
