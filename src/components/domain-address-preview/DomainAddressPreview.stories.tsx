import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { DomainAddressPreview } from './DomainAddressPreview';

const meta = {
  title: 'Components/Forms/DomainAddressPreview',
  component: DomainAddressPreview,
  parameters: {
    docs: {
      description: {
        component:
          'Under a new domain’s name, the address the name makes: read-only, never typed, with whether it can be had. The page ' +
          'makes and checks it; this shows the answer. It never blocks Submit.',
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="max-w-md">
        <Story />
      </div>
    ),
  ],
  args: { state: 'available', address: 'design-ops.valuechainplus.com' },
} satisfies Meta<typeof DomainAddressPreview>;

export default meta;
type Story = StoryObj<typeof meta>;

/** No name yet. */
export const Empty: Story = {
  args: { state: 'empty', address: undefined },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('Type a name to see its address')).toBeVisible();
  },
};

/** While the page checks: typing again always comes back here, never to an old result. */
export const Checking: Story = {
  args: { state: 'checking' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('status')).toHaveTextContent('Checking the address…');
  },
};

export const Available: Story = {
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByText('design-ops.valuechainplus.com')).toBeVisible();
    await expect(c.getByRole('status')).toHaveTextContent('Available');
  },
};

/** Another domain has it: named, in red. */
export const Taken: Story = {
  args: { state: 'taken', address: 'product.valuechainplus.com', takenBy: 'Product' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('status')).toHaveTextContent('Product already has this address. Choose another name.');
  },
};

/** The name can't make an address. The rule is a placeholder until engineering confirms how domains are provisioned. */
export const Invalid: Story = {
  args: { state: 'invalid', address: undefined, invalidReason: '[the rule, from the provisioning contract]' },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByText('—')).toBeVisible();
    await expect(c.getByRole('status')).toHaveTextContent('This name can’t make an address: [the rule, from the provisioning contract]');
  },
};

/** The check didn't answer: Try again. */
export const Failed: Story = {
  args: { state: 'failed', onRetry: fn() },
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('status')).toHaveTextContent('The address couldn’t be checked.');
    await userEvent.click(c.getByRole('button', { name: 'Try again' }));
    await expect(args.onRetry).toHaveBeenCalledOnce();
  },
};

/** Every state, as Figma's New pieces draws them. */
export const AllStates: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <DomainAddressPreview state="empty" />
      <DomainAddressPreview state="checking" address="design-ops.valuechainplus.com" />
      <DomainAddressPreview state="available" address="design-ops.valuechainplus.com" />
      <DomainAddressPreview state="taken" address="product.valuechainplus.com" takenBy="Product" />
      <DomainAddressPreview state="invalid" invalidReason="[the rule, from the provisioning contract]" />
      <DomainAddressPreview state="failed" address="design-ops.valuechainplus.com" onRetry={() => {}} />
    </div>
  ),
};
