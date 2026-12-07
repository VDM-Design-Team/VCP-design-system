import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { DOMAIN_STATUSES, DomainStatusTag } from './DomainStatusTag';

const meta = {
  title: 'Components/Display/DomainStatusTag',
  component: DomainStatusTag,
  parameters: {
    docs: {
      description: {
        component:
          'A domain’s status as a tag: Active (green) or Inactive (grey). The one owner of domain statuses: which there are, what ' +
          'each is called and which colour it wears. The Domains list and a domain’s own page both draw it.',
      },
    },
  },
  args: { status: 'active' },
} satisfies Meta<typeof DomainStatusTag>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('Active')).toBeVisible();
  },
};

/** Both statuses, each in its own colour and its own word. */
export const Statuses: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-4">
      {DOMAIN_STATUSES.map((status) => (
        <DomainStatusTag key={status} status={status} />
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const color = (text: string) => getComputedStyle(c.getByText(text)).color;
    await expect(color('Active')).not.toBe(color('Inactive'));
  },
};
