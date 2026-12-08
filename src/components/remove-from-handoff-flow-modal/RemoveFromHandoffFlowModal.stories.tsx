import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { RemoveFromHandoffFlowModal, removeFromHandoffFlowMessage } from './RemoveFromHandoffFlowModal';

const meta = {
  title: 'Components/Overlays/RemoveFromHandoffFlowModal',
  component: RemoveFromHandoffFlowModal,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The question an Admin answers before an AV is taken off its flow (Figma VCP Pages - Flows, 07): in red when the flow is ' +
          'under way, since removing it ends the flow and can’t be undone; in blue when it is only proposed, since only the proposal ' +
          'is cleared. It asks and reports; the page removes it and raises `toast(removedFromHandoffFlow())`.',
      },
    },
  },
  args: {
    open: true,
    onClose: fn(),
    onConfirm: fn(),
    avTitle: 'Checkout redesign',
    flowName: 'Build, test, then final review',
    state: 'under-way',
    domain: 'Product',
    at: 'Development',
  },
} satisfies Meta<typeof RemoveFromHandoffFlowModal>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Under way (07b): Product's AV is Completed there, and the flow is at Development. Removing it ends the flow; every
 * domain's AV of it stays where it is. It can't be undone, so it asks in red, as an alert dialog with no ✕.
 */
export const UnderWay: Story = {
  play: async ({ canvasElement, args }) => {
    const body = within(canvasElement.ownerDocument.body);
    const dialog = await body.findByRole('alertdialog', { name: 'Remove “Checkout redesign” from its flow?' });
    await expect(dialog).toHaveAccessibleDescription(
      '“Build, test, then final review” is under way: it’s at Development now. Removing it ends the flow. The AV stays where ' +
        'it is in Product and in Development, as an ordinary AV, and nothing moves on by itself. This can’t be undone.',
    );
    await expect(within(dialog).queryByRole('button', { name: /close/i })).toBeNull();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Remove from flow' }));
    await expect(args.onConfirm).toHaveBeenCalledTimes(1);
  },
};

/**
 * Proposed (07c): "Order history export" is Pending in Product with a proposed flow. Only the proposal is cleared and a flow
 * can still be chosen when it's accepted, so it asks in blue.
 */
export const Proposed: Story = {
  args: { avTitle: 'Order history export', state: 'proposed', at: undefined },
  play: async ({ canvasElement, args }) => {
    const body = within(canvasElement.ownerDocument.body);
    const dialog = await body.findByRole('dialog', { name: 'Remove “Order history export” from its flow?' });
    await expect(dialog).toHaveAccessibleDescription(
      'Its proposed flow, “Build, test, then final review”, is cleared. It stays Pending in Product, and a flow can still be ' +
        'chosen when it’s accepted.',
    );
    await expect(within(dialog).queryByRole('button', { name: /close/i })).toBeNull();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await expect(args.onClose).toHaveBeenCalledTimes(1);
    await expect(args.onConfirm).not.toHaveBeenCalled();
  },
};

/** The removal in flight: the button spins and the dialog stays until it is done. */
export const Removing: Story = { args: { loading: true } };

/** Both questions in the dark theme. */
export const UnderWayInDark: Story = { globals: { theme: 'dark' } };

/**
 * The words for the other cases: proposed in the Backlog or Rejected, and a flow under way with AVs in three domains (each
 * named once, in route order).
 */
export const TheWords: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: { open: false },
  play: async () => {
    const base = { flowName: 'Build, test, then final review', domain: 'Product' };
    await expect(removeFromHandoffFlowMessage({ ...base, state: 'proposed', status: 'Backlog' })).toContain('It stays Backlog in Product');
    await expect(removeFromHandoffFlowMessage({ ...base, state: 'proposed', status: 'Rejected' })).toContain('It stays Rejected in Product');
    await expect(
      removeFromHandoffFlowMessage({ ...base, state: 'under-way', at: 'Quality Assurance', domains: ['Product', 'Development', 'Quality Assurance'] }),
    ).toContain('it’s at Quality Assurance now. Removing it ends the flow. The AV stays where it is in Product, in Development and in Quality Assurance,');
    /* Still at its own domain's step: one domain. */
    await expect(removeFromHandoffFlowMessage({ ...base, state: 'under-way', at: 'Product' })).toContain('stays where it is in Product, as an ordinary AV');
  },
};
