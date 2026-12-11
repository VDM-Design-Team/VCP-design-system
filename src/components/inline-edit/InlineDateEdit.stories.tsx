import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { InlineDateEdit } from './InlineDateEdit';

const meta = {
  title: 'Components/Forms/InlineDateEdit',
  component: InlineDateEdit,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          '`InlineEdit` for a date: a calendar button opens a picker in a popover, and picking a day is the decision, so there is no confirm step. ' +
          'On a touchscreen the button is always drawn and presses as 40. See docs/inline-edit.md.',
      },
    },
  },
  args: { label: 'due date of AV-2041', value: '2026-09-28', onChange: fn(), picker: { today: '2026-09-15' } },
  decorators: [
    (Story) => (
      <div className="flex min-h-96 w-72 items-start p-8">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof InlineDateEdit>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The date, and a calendar button drawn on hover, keyboard focus or touch. */
export const Default: Story = {};

/** Pick a day: it commits at once and the picker closes. The caller owns the value. */
export const PickADay: Story = {
  render: (args) => {
    const [value, setValue] = React.useState(args.value);
    return (
      <InlineDateEdit
        {...args}
        value={value}
        onChange={(iso) => {
          setValue(iso);
          args.onChange?.(iso);
        }}
      />
    );
  },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Change due date of AV-2041' }));
    await userEvent.click(await screen.findByRole('button', { name: /^30 September 2026/ }));
    await waitFor(() => expect(args.onChange).toHaveBeenCalledWith('2026-09-30'));
    /* No confirm: the picker closes on the pick. */
    await waitFor(() => expect(screen.queryByRole('button', { name: /^30 September 2026/ })).toBeNull());
  },
};

/** No date yet: the placeholder, in `text.tertiary`. */
export const Empty: Story = { args: { value: undefined } };

/** Disabled: the date, with no button. */
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole('button')).toBeNull();
  },
};

export const DarkTheme: Story = { globals: { theme: 'dark' } };
