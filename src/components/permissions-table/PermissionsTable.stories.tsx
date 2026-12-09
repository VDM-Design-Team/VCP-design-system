import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { PermissionsTable } from './PermissionsTable';
import { PROJECT_MANAGER_DEFAULT_RIGHTS, PROJECT_MANAGER_RIGHTS } from '../../lib/project-manager-rights';

const meta = {
  title: 'Components/Forms/PermissionsTable',
  component: PermissionsTable,
  parameters: {
    docs: {
      description: {
        component:
          'What one role can do: a row per right, in groups, with a switch for the role being set (Project Manager) and a lock with “Always” for the ' +
          'role that always has every right (Admin). Controlled: it reports a flip and saves nothing. Built to the Permissions page in Figma (05, 06).',
      },
    },
  },
  args: {
    groups: PROJECT_MANAGER_RIGHTS,
    values: PROJECT_MANAGER_DEFAULT_RIGHTS,
    caption: 'What a Project Manager can do',
    onChange: fn(),
  },
  decorators: [
    (Story) => (
      <div className="max-w-208 rounded-md bg-surface-elevated p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PermissionsTable>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma 05: the ten rights in five groups, every one on but Delete AVs, and Admins always. */
export const Default: Story = {
  render: function Render(args) {
    const [values, setValues] = React.useState(args.values);
    return <PermissionsTable {...args} values={values} onChange={(id, on) => setValues((v) => ({ ...v, [id]: on }))} />;
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('table', { name: 'What a Project Manager can do' })).toBeVisible();
    for (const name of ['What they can do', 'Project Manager', 'Admin']) await expect(c.getByRole('columnheader', { name })).toBeVisible();
    for (const name of ['Incoming AVs', 'While the work runs', 'Cycles', 'Handoffs and flows', 'Removing'])
      await expect(c.getByRole('rowheader', { name })).toBeVisible();
    await expect(c.getAllByRole('switch')).toHaveLength(10);
    await expect(c.getAllByText('Always')).toHaveLength(10);
    await expect(
      c.getByRole('switch', {
        name: 'Accept or reject pending AVs Project Manager',
      }),
    ).toBeChecked();
    const remove = c.getByRole('switch', {
      name: 'Delete AVs Project Manager',
    });
    await expect(remove).not.toBeChecked();
    await userEvent.click(remove);
    await expect(remove).toBeChecked();
  },
};

/** Reports a flip without changing anything itself: it is controlled. */
export const Controlled: Story = {
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    const move = c.getByRole('switch', {
      name: 'Move stages without being assigned, or skip one Project Manager',
    });
    await userEvent.click(move);
    await expect(args.onChange).toHaveBeenCalledWith('move-stages', false);
    await expect(move).toBeChecked();
  },
};

/** The Admin column is words, not a control: a lock and “Always” on every row, and no switch. */
export const AdminsAlways: Story = {
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.queryByRole('switch', { name: /Admin$/ })).not.toBeInTheDocument();
    const cell = c.getAllByText('Always')[0];
    await expect(cell.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  },
};

/** While a save is in flight every switch is locked. */
export const Saving: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    for (const toggle of within(canvasElement).getAllByRole('switch')) await expect(toggle).toBeDisabled();
  },
};

/** Tokens only, so dark comes for free. */
export const DarkTheme: Story = { globals: { theme: 'dark' } };
