import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { HandoffFlowAVList, HandoffFlowAVListToggle, type HandoffFlowAV } from './HandoffFlowAVList';

/** "Build, test, then final review": Product → Development → Quality Assurance → Product. */
const THREE: HandoffFlowAV[] = [
  { id: 'VCP-1244', title: 'Order history export', href: '#VCP-1244', state: 'proposed', domain: 'Product', status: 'Pending' },
  { id: 'VCP-1206', title: 'Checkout redesign', href: '#VCP-1206', state: 'under-way', domain: 'Development', status: 'In Progress', step: 1 },
  { id: 'VCP-1231', title: 'Saved payment cards', href: '#VCP-1231', state: 'under-way', domain: 'Quality Assurance', status: 'Pending', step: 2 },
];

const TITLES = [
  'Refund status page', 'Address autocomplete', 'Gift card balance', 'Delivery slots', 'Wishlist sharing', 'Store pickup',
  'Promo code rules', 'Invoice download', 'Return labels', 'Size guide', 'Order tracking map', 'Loyalty points',
  'Guest checkout', 'Product reviews', 'Back in stock alerts', 'Bundle pricing', 'Saved addresses', 'Payment retries',
  'Tax breakdown', 'Account deletion',
];
/** Twenty more, for a list that pages: a mix of under way and proposed. */
const MORE: HandoffFlowAV[] = TITLES.map((title, i) => {
  const id = `VCP-${1250 + i * 3}`;
  return i % 3 === 2
    ? { id, title, href: `#${id}`, state: 'proposed', domain: 'Product', status: i % 2 ? 'Backlog' : 'Pending' }
    : i % 3 === 1
      ? { id, title, href: `#${id}`, state: 'under-way', domain: 'Quality Assurance', status: 'In QA', step: 2 }
      : { id, title, href: `#${id}`, state: 'under-way', domain: 'Development', status: 'Review', step: 1 };
});
const TWENTY_THREE = [...THREE, ...MORE];

const meta = {
  title: 'Components/Display/HandoffFlowAVList',
  component: HandoffFlowAVList,
  parameters: {
    docs: {
      description: {
        component:
          'The AVs a flow is in use on: ID, title (a link to the AV) and where each is, five at a time, under way first. What “3 AVs” opens in ' +
          'Edit Flow and in “You can’t delete this flow”.',
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="max-w-lg bg-surface-elevated p-6">
        <Story />
      </div>
    ),
  ],
  args: { avs: THREE },
} satisfies Meta<typeof HandoffFlowAVList>;
export default meta;
type Story = StoryObj<typeof meta>;

const titles = (canvas: ReturnType<typeof within>) => canvas.getAllByRole('link').map((a: HTMLElement) => a.textContent);

/** Three AVs: no pages. Under way first, the one furthest along (at Quality Assurance) first, then the proposed one. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(titles(canvas)).toEqual(['Saved payment cards', 'Checkout redesign', 'Order history export']);
    await expect(canvas.getByText('Under way · at Quality Assurance, Pending')).toBeInTheDocument();
    await expect(canvas.getByText('Proposed · Pending in Product')).toBeInTheDocument();
    await expect(canvas.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument();
    await expect(canvas.getByRole('link', { name: 'Checkout redesign' })).toHaveAttribute('href', '#VCP-1206');
  },
};

/** Five fit on one page: still no pages. */
export const FiveOnOnePage: Story = {
  args: { avs: TWENTY_THREE.slice(0, 5) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole('listitem')).toHaveLength(5);
    await expect(canvas.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument();
  },
};

/** Twenty-three: five at a time with the compact pagination. The proposed ones come after every AV under way. */
export const Paged: Story = {
  args: { avs: TWENTY_THREE },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole('listitem')).toHaveLength(5);
    const nav = canvas.getByRole('navigation', { name: 'Pagination' });
    await expect(within(nav).queryByRole('button', { name: 'First page' })).not.toBeInTheDocument();
    const first = titles(canvas);
    await userEvent.click(within(nav).getByRole('button', { name: 'Page 2' }));
    await expect(titles(canvas)).not.toEqual(first);
    await userEvent.click(within(nav).getByRole('button', { name: 'Page 5' }));
    await expect(canvas.getAllByRole('listitem')).toHaveLength(3);
    await expect(canvas.getAllByText(/^Proposed · /)).toHaveLength(3);
  },
};

/** One AV. */
export const OneAV: Story = { args: { avs: [THREE[1]] } };

/** No hint under the list: for a viewer who can't remove AVs from the flow. */
export const WithoutHint: Story = { args: { hint: null } };

/** In a sentence: "3 AVs" opens and closes the list, as Edit Flow and the delete dialog use it. */
export const OpenedFromASentence: Story = {
  render: function Render(args) {
    const [open, setOpen] = React.useState(false);
    const id = React.useId();
    return (
      <div className="flex flex-col gap-3">
        <p className="m-0 text-body-md-regular text-text-secondary">
          “Build, test, then final review” is in use on{' '}
          <HandoffFlowAVListToggle count={args.avs.length} expanded={open} controls={id} onClick={() => setOpen((o) => !o)} />. Remove
          them from the flow, then delete it.
        </p>
        {open && <HandoffFlowAVList {...args} id={id} />}
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole('button', { name: '3 AVs' });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(canvas.queryByRole('list')).not.toBeInTheDocument();
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const controlled = canvasElement.ownerDocument.getElementById(toggle.getAttribute('aria-controls') ?? '');
    await expect(controlled).toContainElement(canvas.getByRole('list', { name: 'AVs on this flow' }));
    await userEvent.click(toggle);
    await expect(canvas.queryByRole('list')).not.toBeInTheDocument();
  },
};
