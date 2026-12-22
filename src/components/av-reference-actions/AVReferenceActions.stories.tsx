import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { AVReferenceActions } from './AVReferenceActions';

const LINK = 'https://vcp.example/av/VCP-1234';
const JIRA = 'https://jira.example/browse/DEV-321';

const meta = {
  title: 'Components/AVReferenceActions',
  component: AVReferenceActions,
  parameters: {
    docs: {
      description: {
        component:
          'The glyphs beside an Added Value’s reference on its page: the **Passed Product Domain** seal, **Copy link to task** and **View Jira issue counterpart**. ' +
          'Each shows only when it applies; the Jira link is for Development AVs that have a Jira issue.',
      },
    },
  },
  args: { productPassed: true, link: LINK, jiraHref: JIRA, onCopyLink: fn() },
  argTypes: { onCopyLink: { control: false } },
  render: (args) => (
    <div className="flex items-center gap-2 p-8 font-sans text-body-sm-regular text-text-primary">
      <span>VCP-1234</span>
      <AVReferenceActions {...args} />
    </div>
  ),
} satisfies Meta<typeof AVReferenceActions>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A Development AV that has passed Product and has a Jira issue: all three, in Figma's order. */
export const All: Story = {
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const names = c.getAllByRole('button').map((b) => b.getAttribute('aria-label'));
    await expect(names).toEqual(['Passed Product Domain', 'Copy link to task']);
    const jira = c.getByRole('link', { name: 'View Jira issue counterpart (opens in a new tab)' });
    await expect(jira).toHaveAttribute('href', JIRA);
    await expect(jira).toHaveAttribute('target', '_blank');
  },
};

/** Any other AV: Copy link only. Every AV, every domain has it. */
export const CopyLinkOnly: Story = {
  args: { productPassed: false, jiraHref: undefined },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.queryByRole('button', { name: 'Passed Product Domain' })).toBeNull();
    await expect(c.queryByRole('link')).toBeNull();
    await expect(c.getByRole('button', { name: 'Copy link to task' })).toBeVisible();
  },
};

/** Stands in for the clipboard, so a story can end in the copied or the refused state. */
const stubClipboard = (writeText: () => Promise<void>) =>
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });

/** A press copies the link; then the tooltip and the live region say "Link copied". */
export const LinkCopied: Story = {
  play: async ({ canvasElement, args }) => {
    stubClipboard(async () => {});
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('button', { name: 'Copy link to task' }));
    await expect(c.getByRole('status')).toHaveTextContent('Link copied');
    await expect(args.onCopyLink).toHaveBeenCalledWith(LINK, true);
  },
};

/** When the clipboard refuses, nothing claims success: the live region says so. */
export const CopyFailed: Story = {
  play: async ({ canvasElement, args }) => {
    stubClipboard(async () => {
      throw new Error('denied');
    });
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('button', { name: 'Copy link to task' }));
    await expect(c.getByRole('status')).toHaveTextContent('Couldn’t copy the link');
    await expect(args.onCopyLink).toHaveBeenCalledWith(LINK, false);
  },
};

/** Nothing applies (no link, no seal, no Jira issue): nothing is drawn. */
export const Nothing: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true }, controls: { disable: true } },
  args: { productPassed: false, link: undefined, jiraHref: undefined },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.queryByRole('button')).toBeNull();
    await expect(c.queryByRole('link')).toBeNull();
  },
};

/** Dark theme: the seal keeps its green, the others the quiet grey. */
export const DarkTheme: Story = {
  decorators: [
    (Story) => (
      <div className="dark bg-surface-canvas">
        <Story />
      </div>
    ),
  ],
};
