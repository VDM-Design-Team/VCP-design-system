import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { Select } from './Select';
import { Field } from '../../components/field';

const DOMAINS = ['Development', 'Product', 'Procurement', 'Quality', 'Logistics'];

const meta = {
  title: 'Atoms/Select',
  component: Select,
  parameters: {
    docs: {
      description: {
        component:
          'A choice from a fixed list, on the native `<select>` — the popup, keyboard model ' +
          'and mobile pickers come from the platform. The shell is `Input`’s, class for ' +
          'class, so a form mixes the two seamlessly. The field reads like `SearchSelect`’s (a grey ' +
          'placeholder, a medium-weight value), but the open list is the browser’s: for the styled ' +
          'panel, or search, use `SearchSelect`.',
      },
    },
  },
  args: { options: DOMAINS, placeholder: 'Choose a domain' },
  argTypes: {
    size: { control: 'radio', options: ['sm', 'md'] },
    invalid: { control: 'boolean' },
    fullWidth: { control: 'boolean' },
    disabled: { control: 'boolean' },
    placeholder: { control: 'text' },
  },
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Uncontrolled with a placeholder: starts on it, and it can't be re-picked. The placeholder is
 * `text.subtle` in regular weight, and a chosen value is `text.primary` in medium — the same pairing
 * as `SearchSelect`'s field.
 */
export const Default: Story = {
  render: (args) => (
    <div className="w-72">
      <Select {...args} aria-label="Domain" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const select = within(canvasElement).getByRole('combobox', { name: 'Domain' });
    const placeholder = getComputedStyle(select);
    const [subtleColor, regularWeight] = [placeholder.color, placeholder.fontWeight];

    await userEvent.selectOptions(select, 'Product');
    const chosen = getComputedStyle(select);
    /* Choosing a value darkens the text and sets it in a heavier weight. */
    await expect(chosen.color).not.toBe(subtleColor);
    await expect(Number(chosen.fontWeight)).toBeGreaterThan(Number(regularWeight));
  },
};

/** Controlled — `onChange` hands you the value, nothing else. */
export const Controlled: Story = {
  render: (args) => {
    const [value, setValue] = React.useState('Product');
    return (
      <div className="flex w-72 flex-col gap-3">
        <Select {...args} aria-label="Domain" value={value} onChange={setValue} />
        <span className="font-sans text-caption-md-regular text-text-tertiary">Chosen: {value}</span>
      </div>
    );
  },
};

/** Inside a Field — the label, hint and error wiring come from there. */
export const InAField: Story = {
  render: (args) => (
    <div className="w-72">
      <Field label="Domain" helper="Where this Added Value is initiated.">
        <Select {...args} fullWidth />
      </Field>
    </div>
  ),
};

/** `error` puts a message under the select in the critical colour, as `SearchSelect` does. */
export const WithError: Story = {
  render: (args) => (
    <div className="w-72">
      <Select {...args} aria-label="Domain" error="Choose a domain before submitting." fullWidth />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const select = within(canvasElement).getByRole('combobox', { name: 'Domain' });
    await expect(within(canvasElement).getByText('Choose a domain before submitting.')).toBeVisible();
    await expect(select).toHaveAttribute('aria-invalid', 'true');
    await expect(select).toHaveAccessibleDescription('Choose a domain before submitting.');
  },
};

/**
 * A warning: the value is allowed but worth a second look. Amber edge, the caution under it in the warning colour, read
 * with the select. Not invalid: nothing blocks a save. An error, when there is one, wins.
 */
export const WithWarning: Story = {
  render: (args) => (
    <div className="flex w-72 flex-col gap-4">
      <Select
        {...args}
        aria-label="Step 2"
        value="Quality Assurance"
        options={['Product', { value: 'Quality Assurance', label: 'Quality Assurance (Handoff Flows is off)', disabled: true }]}
        warning="Handoff Flows is off in Quality Assurance. Choose another domain."
        fullWidth
      />
      <Select {...args} aria-label="Both" warning="A warning." error="An error wins." fullWidth />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const select = canvas.getByRole('combobox', { name: 'Step 2' });
    await expect(select).not.toHaveAttribute('aria-invalid');
    await expect(select).toHaveAccessibleDescription('Handoff Flows is off in Quality Assurance. Choose another domain.');
    await expect(canvas.queryByRole('alert', { name: /Handoff Flows is off/ })).not.toBeInTheDocument();
    const both = canvas.getByRole('combobox', { name: 'Both' });
    await expect(both).toHaveAttribute('aria-invalid', 'true');
    await expect(both).toHaveAccessibleDescription('An error wins.');
    await expect(canvas.queryByText('A warning.')).not.toBeInTheDocument();
  },
};

/** Same treatment as Input: critical border, `aria-invalid`, message from Field. */
export const Invalid: Story = {
  render: (args) => (
    <div className="w-72">
      <Field label="Domain" error="Choose a domain before submitting.">
        <Select {...args} invalid fullWidth />
      </Field>
    </div>
  ),
};

/** Disabled options stay listed — visible but unpickable beats vanishing. */
export const DisabledOptions: Story = {
  args: {
    options: [
      { value: 'dev', label: 'Development' },
      { value: 'product', label: 'Product' },
      { value: 'proc', label: 'Procurement (no capacity)', disabled: true },
    ],
  },
  render: (args) => (
    <div className="w-72">
      <Select {...args} aria-label="Domain" />
    </div>
  ),
};

/** `children` is the optgroup escape hatch. */
export const Grouped: Story = {
  args: { options: undefined },
  render: (args) => (
    <div className="w-72">
      <Select {...args} aria-label="Assignee">
        <optgroup label="Designers">
          <option value="eve">Eve Kestrel</option>
          <option value="marvin">Marvin Ode</option>
        </optgroup>
        <optgroup label="Leads">
          <option value="ali">Ali Reza</option>
        </optgroup>
      </Select>
    </div>
  ),
};

/** 32 for dense toolbars, 36 (`compact`) for a toolbar beside a small Button, 40 default; disabled goes quiet, not invisible. */
export const SizesAndDisabled: Story = {
  render: (args) => (
    <div className="flex w-72 flex-col gap-3">
      <Select {...args} aria-label="Domain, small" size="sm" />
      <Select {...args} aria-label="Domain, compact" size="compact" />
      <Select {...args} aria-label="Domain, default" />
      <Select {...args} aria-label="Domain, disabled" disabled />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const height = (name: string) => Math.round(((within(canvasElement).getByRole('combobox', { name }).parentElement) as HTMLElement).getBoundingClientRect().height);
    await expect([height('Domain, small'), height('Domain, compact'), height('Domain, default')]).toEqual([32, 36, 40]);
  },
};

/** Shell and caret are tokens, so dark is free. */
export const LightAndDark: Story = {
  parameters: { layout: 'fullscreen' },
  render: (args) => (
    <div className="grid grid-cols-2">
      {[false, true].map((isDark) => (
        <div key={String(isDark)} className={isDark ? 'dark' : undefined}>
          <div className="flex flex-col gap-3 bg-surface-canvas p-8">
            <Select {...args} aria-label="Domain" />
            <Select {...args} aria-label="Domain, invalid" invalid />
            <Select {...args} aria-label="Domain, disabled" disabled />
          </div>
        </div>
      ))}
    </div>
  ),
};

/**
 * `emphasis="regular"` is for a **filter**: the chosen value reads regular, so a row of filters sits quietly. The default
 * (`medium`) is what a chosen value in a form reads as. The placeholder is regular either way.
 */
export const RegularForFilters: Story = {
  render: (args) => (
    <div className="flex w-72 flex-col gap-3">
      <Select {...args} aria-label="Form field" defaultValue="Product" />
      <Select {...args} aria-label="Filter" emphasis="regular" defaultValue="Product" />
      <Select {...args} aria-label="Filter, empty" emphasis="regular" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const weight = (name: string) => Number(getComputedStyle(c.getByRole('combobox', { name })).fontWeight);
    await expect(weight('Form field')).toBe(500);
    await expect(weight('Filter')).toBe(400);
    await expect(weight('Filter, empty')).toBe(400);
  },
};

/**
 * Review fixes (hidden, tested): a disabled select with its placeholder showing is drawn in the disabled colour, not
 * the enabled placeholder grey; an `error` does not stretch a select sized to its content; and a real option with an
 * empty value reads as a chosen value, not as a placeholder.
 */
export const ReviewFixes: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  render: (args) => (
    <div className="flex w-128 flex-col items-start gap-4">
      <Select {...args} aria-label="Enabled" />
      <Select {...args} aria-label="Disabled" disabled />
      <Select {...args} aria-label="Plain" />
      <Select {...args} aria-label="With error" error="Pick a domain." />
      <Select aria-label="All suppliers" defaultValue="" options={[{ value: '', label: 'All suppliers' }, 'Acme', 'Globex']} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const color = (name: string) => getComputedStyle(canvas.getByRole('combobox', { name })).color;
    await expect(color('Disabled')).not.toBe(color('Enabled'));
    await expect(color('All suppliers')).not.toBe(color('Enabled'));

    const plain = canvas.getByRole('combobox', { name: 'Plain' }).parentElement as HTMLElement;
    const withError = canvas.getByRole('combobox', { name: 'With error' }).parentElement as HTMLElement;
    await expect(withError.offsetWidth).toBe(plain.offsetWidth);

    await expect(canvas.getByRole('alert')).toHaveTextContent('Pick a domain.');
  },
};
