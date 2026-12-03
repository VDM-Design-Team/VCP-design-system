import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test';
import { SaveBar, unsavedChangesLabel } from './SaveBar';

const meta = {
  title: 'Components/Forms/SaveBar',
  component: SaveBar,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The foot of a form that saves as a whole: how many changes are waiting, then Cancel and Save Changes. Save Changes is off until there is ' +
          'something to save, but keeps focus. Built to the domain page (Figma, 3 Dec 2026).',
      },
    },
  },
  args: { changes: 0, onSave: fn(), onCancel: fn() },
  decorators: [
    (Story) => (
      <div className="w-200 max-w-full border-t border-stroke-subtle bg-surface-elevated px-6 py-4">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SaveBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Nothing to save: Save Changes is off (`aria-disabled`, so it can still hold focus) and says why. Cancel still works. */
export const NoChanges: Story = {
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('status')).toHaveTextContent('No unsaved changes');
    const save = c.getByRole('button', { name: 'Save Changes' });
    await expect(save).toHaveAttribute('aria-disabled', 'true');
    await expect(save).not.toBeDisabled();
    await expect(save).toHaveAccessibleDescription('No unsaved changes');
    fireEvent.click(save);
    await expect(args.onSave).not.toHaveBeenCalled();
    await userEvent.click(c.getByRole('button', { name: 'Cancel' }));
    await expect(args.onCancel).toHaveBeenCalled();
  },
};

/** One change. */
export const OneChange: Story = {
  args: { changes: 1 },
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('status')).toHaveTextContent('1 unsaved change');
    await userEvent.click(c.getByRole('button', { name: 'Save Changes' }));
    await expect(args.onSave).toHaveBeenCalled();
  },
};

/** Several. */
export const SeveralChanges: Story = { args: { changes: 3 } };

/** Changes that are not valid yet (an announcement list with no domain ticked): counted, but Save Changes stays off. */
export const CannotSaveYet: Story = {
  args: { changes: 1, canSave: false },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('status')).toHaveTextContent('1 unsaved change');
    await expect(c.getByRole('button', { name: 'Save Changes' })).toHaveAttribute('aria-disabled', 'true');
  },
};

/** Saving: Save Changes spins, Cancel is off. */
export const Saving: Story = {
  args: { changes: 2, loading: true },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('button', { name: 'Save Changes' })).toHaveAttribute('aria-busy', 'true');
    await expect(c.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  },
};

/** **Focus stays on Save Changes after a save**, though the count drops to none and Save Changes goes off. */
export const SaveKeepsFocus: Story = {
  render: function Render(args) {
    const [changes, setChanges] = React.useState(2);
    const [loading, setLoading] = React.useState(false);
    return (
      <SaveBar
        {...args}
        changes={changes}
        loading={loading}
        onSave={() => {
          setLoading(true);
          window.setTimeout(() => {
            setLoading(false);
            setChanges(0);
          }, 200);
        }}
      />
    );
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const save = c.getByRole('button', { name: 'Save Changes' });
    await userEvent.click(save);
    await waitFor(() => expect(c.getByRole('status')).toHaveTextContent('No unsaved changes'));
    await expect(save).toHaveAttribute('aria-disabled', 'true');
    await expect(save).toHaveFocus();
  },
};

/** The count's words (hidden, tested). */
export const CountWords: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => <div />,
  play: async () => {
    await expect(unsavedChangesLabel(0)).toBe('No unsaved changes');
    await expect(unsavedChangesLabel(1)).toBe('1 unsaved change');
    await expect(unsavedChangesLabel(3)).toBe('3 unsaved changes');
  },
};

/** Tokens only, so dark comes for free. */
export const DarkTheme: Story = { globals: { theme: 'dark' }, args: { changes: 1 } };
