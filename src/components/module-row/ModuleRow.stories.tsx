import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { ModuleRow } from './ModuleRow';

const NOTE = 'Off when you save. Nothing in it is deleted.';

const meta = {
  title: 'Components/Forms/ModuleRow',
  component: ModuleRow,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'One area a domain can have or not: its title, a line on what it is, and a switch named by the title. An optional note under the line says what ' +
          'the flip will do. Built to the Modules tab of the domain page (Figma, 3 Dec 2026).',
      },
    },
  },
  args: {
    title: 'Handoff Flows',
    description: 'Send AVs through other domains in turn, on routes this domain’s Admins set.',
    checked: true,
    onChange: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-200 max-w-full bg-surface-elevated px-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ModuleRow>;

export default meta;
type Story = StoryObj<typeof meta>;

/** On. The switch is named by the title and described by the line under it. */
export const On: Story = {
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    const flows = c.getByRole('switch', { name: 'Handoff Flows' });
    await expect(flows).toBeChecked();
    await expect(flows).toHaveAccessibleDescription('Send AVs through other domains in turn, on routes this domain’s Admins set.');
    await userEvent.click(flows);
    await expect(args.onChange).toHaveBeenCalledWith(false);
  },
};

/** Off. */
export const Off: Story = {
  args: { title: 'Cycles', description: 'Cycles, the Planning List, the Gantt Chart and Cycle Settings.', checked: false },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('switch', { name: 'Cycles' })).not.toBeChecked();
  },
};

/** Switched off and not saved yet: the note says what Save will do, and joins the switch's description. */
export const WithNote: Story = {
  args: { checked: false, note: NOTE },
  play: async ({ canvasElement }) => {
    const flows = within(canvasElement).getByRole('switch', { name: 'Handoff Flows' });
    await expect(flows).toHaveAccessibleDescription(
      `Send AVs through other domains in turn, on routes this domain’s Admins set. ${NOTE}`,
    );
  },
};

/** Live: flip the switch and the note comes and goes, inside a polite live region that is always there. */
export const NoteFollowsTheSwitch: Story = {
  render: function Render(args) {
    const [on, setOn] = React.useState(true);
    return <ModuleRow {...args} checked={on} onChange={setOn} note={on ? undefined : NOTE} />;
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.queryByText(NOTE)).not.toBeInTheDocument();
    await userEvent.click(c.getByRole('switch', { name: 'Handoff Flows' }));
    await expect(c.getByText(NOTE)).toBeVisible();
    await expect(c.getByText(NOTE).closest('[aria-live="polite"]')).not.toBeNull();
    await userEvent.click(c.getByRole('switch', { name: 'Handoff Flows' }));
    await expect(c.queryByText(NOTE)).not.toBeInTheDocument();
  },
};

/** Disabled: the title greys and the switch locks; the line stays readable. */
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('switch', { name: 'Handoff Flows' })).toBeDisabled();
  },
};

/** With no line under the title. */
export const TitleOnly: Story = { args: { description: undefined } };

/** The Modules tab: rows stack, each drawing the rule under it. */
export const List: Story = {
  render: () => (
    <div>
      <ModuleRow title="Cycles" description="Cycles, the Planning List, the Gantt Chart and Cycle Settings." checked={false} />
      <ModuleRow title="Dashboard" description="Capacity, cycle metrics and burndown charts." checked />
      <ModuleRow title="Handoff Flows" description="Send AVs through other domains in turn, on routes this domain’s Admins set." checked={false} note={NOTE} />
      <ModuleRow title="Announcements" description="Product’s Admins post announcements to Product." checked />
    </div>
  ),
};

/** Tokens only, so dark comes for free. */
export const DarkTheme: Story = { globals: { theme: 'dark' }, args: { checked: false, note: NOTE } };
