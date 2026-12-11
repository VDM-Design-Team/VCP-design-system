import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { InlineEdit } from './InlineEdit';
import { Input } from '../../atoms/input';
import { Select } from '../../atoms/select';

const meta = {
  title: 'Components/Forms/InlineEdit',
  component: InlineEdit,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'A value you change in place: press the pen, change it with whatever control fits, then confirm or cancel. It owns the frame (pen, buttons, keys, ' +
          'focus), never the control or the draft. On a touchscreen the pen is always drawn and every button presses as 40. See docs/inline-edit.md.',
      },
    },
  },
  args: { label: 'owner', onConfirm: fn(), onCancel: fn(), children: 'Dana Reyes', editor: null },
  decorators: [
    (Story) => (
      <div className="w-72 p-8">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof InlineEdit>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The caller holds the draft and commits it on confirm; the story stands in for the caller. */
function Owner(props: React.ComponentProps<typeof InlineEdit>) {
  const [value, setValue] = React.useState('Dana Reyes');
  const [draft, setDraft] = React.useState(value);
  return (
    <InlineEdit
      {...props}
      onConfirm={() => {
        setValue(draft);
        props.onConfirm?.();
      }}
      onCancel={() => {
        setDraft(value);
        props.onCancel?.();
      }}
      editor={<Input aria-label="Owner of AV-2041" size="sm" value={draft} onChange={(e) => setDraft(e.target.value)} />}
    >
      {value}
    </InlineEdit>
  );
}

/** Reading: the value, and a pen drawn on hover or keyboard focus (always, on a touchscreen). It is always in the tab order. */
export const Default: Story = {
  render: (args) => <Owner {...args} />,
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('button', { name: 'Edit owner' })).toBeInTheDocument();
  },
};

/** Type and confirm: Enter, or the check on the right. Focus moves into the field, and back to the pen after. */
export const TypeAndConfirm: Story = {
  render: (args) => <Owner {...args} />,
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('button', { name: 'Edit owner' }));
    const field = c.getByRole('textbox', { name: 'Owner of AV-2041' });
    await expect(field).toHaveFocus();
    await userEvent.clear(field);
    await userEvent.type(field, 'Sam Ito{Enter}');
    await expect(args.onConfirm).toHaveBeenCalled();
    await expect(c.getByText('Sam Ito')).toBeVisible();
    await waitFor(() => expect(c.getByRole('button', { name: 'Edit owner' })).toHaveFocus());
  },
};

/** Cancel: Escape, or the cross on the left. The value is unchanged. */
export const Cancel: Story = {
  render: (args) => <Owner {...args} />,
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('button', { name: 'Edit owner' }));
    await userEvent.type(c.getByRole('textbox', { name: 'Owner of AV-2041' }), ' Jr');
    await userEvent.keyboard('{Escape}');
    await expect(args.onCancel).toHaveBeenCalled();
    await expect(c.getByText('Dana Reyes')).toBeVisible();
  },
};

/** Editing, as Figma draws it: the control, then cancel on the left and confirm on the right, 24 tonal discs. */
export const Editing: Story = {
  args: { defaultEditing: true },
  render: (args) => <Owner {...args} />,
};

/** Choosing: the same frame around a `Select`. */
export const Choosing: Story = {
  args: { label: 'points', defaultEditing: true },
  render: (args) => {
    const [points, setPoints] = React.useState('21');
    return (
      <InlineEdit
        {...args}
        editor={<Select aria-label="Points for AV-2041" size="sm" value={points} onChange={setPoints} options={['8', '12', '21', '34', '40']} />}
      >
        {points}
      </InlineEdit>
    );
  },
};

/** Disabled: no pen at all, just the value. */
export const Disabled: Story = {
  args: { disabled: true },
  render: (args) => <Owner {...args} />,
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole('button', { name: 'Edit owner' })).toBeNull();
  },
};

export const DarkTheme: Story = { args: { defaultEditing: true }, render: (args) => <Owner {...args} />, globals: { theme: 'dark' } };
