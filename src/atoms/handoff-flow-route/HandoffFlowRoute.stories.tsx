import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { HandoffFlowRoute } from './HandoffFlowRoute';

const meta = {
  title: 'Atoms/HandoffFlowRoute',
  component: HandoffFlowRoute,
  parameters: {
    docs: {
      description: {
        component:
          'The route a flow sends an Added Value along: its domains in order, an arrow between each. An ordered list, so the order is heard as well as seen; ' +
          'a return visit is its own step, and the route wraps between whole domain names.',
      },
    },
  },
  args: { steps: ['Product', 'Development'], size: 'md', emphasizeFirst: false },
  argTypes: {
    size: { control: 'inline-radio', options: ['sm', 'md'] },
  },
} satisfies Meta<typeof HandoffFlowRoute>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The shortest valid route: where the work starts, then one more domain. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const list = within(canvasElement).getByRole('list', { name: 'Route' });
    const steps = within(list).getAllByRole('listitem');
    await expect(steps.map((s) => s.textContent)).toEqual(['Product', 'Development']);
    // The arrow is decoration: nothing but the domain names is read.
    await expect(list.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(1);
  },
};

/** `md` in a list of flows, `sm` in a preview or a table cell. */
export const Sizes: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <HandoffFlowRoute steps={['Product', 'Development', 'Product']} size="md" />
      <HandoffFlowRoute steps={['Product', 'Development', 'Product']} size="sm" />
    </div>
  ),
};

/** Work goes out and comes back for a final review: the third step is a second visit to Product, shown as its own step. */
export const ReturnVisit: Story = {
  args: { steps: ['Product', 'Development', 'Quality Assurance', 'Product'] },
  play: async ({ canvasElement }) => {
    const steps = within(canvasElement).getAllByRole('listitem');
    await expect(steps).toHaveLength(4);
    await expect(steps[3]).toHaveTextContent('Product');
  },
};

/** A long route in a narrow column wraps between steps; no domain's name is broken. */
export const LongRoute: Story = {
  render: () => (
    <div className="w-80">
      <HandoffFlowRoute steps={['Product', 'Development', 'Content', 'Besa Digital Funnels', 'Governance', 'Partners', 'Product', 'Quality Assurance']} />
    </div>
  ),
};

/** Where the work starts is set apart, in a route that hasn't started yet: the accept dialog, a proposed flow. */
export const EmphasizeFirst: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      <HandoffFlowRoute steps={['Content', 'Development']} size="sm" emphasizeFirst />
      <HandoffFlowRoute steps={['Product', 'Development']} size="sm" emphasizeFirst />
    </div>
  ),
};

/** Every colour is a semantic token, so the dark theme comes for free via `.dark`. */
export const LightAndDark: Story = {
  name: 'Light and dark',
  render: () => {
    const set = (
      <div className="flex flex-col gap-3 bg-surface-elevated p-6">
        <HandoffFlowRoute steps={['Product', 'Development', 'Product']} />
        <HandoffFlowRoute steps={['Content', 'Development']} size="sm" emphasizeFirst />
      </div>
    );
    return (
      <div className="grid grid-cols-1 gap-4">
        <div>{set}</div>
        <div className="dark">{set}</div>
      </div>
    );
  },
};
